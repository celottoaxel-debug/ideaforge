import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { isAdminEmail } from "@/lib/admin";
import { emailKey } from "@/lib/funnel";

const DAY = 86_400_000;

// Sources regroupées pour le tableau (le reste va dans « Autres »).
export const FUNNEL_SOURCES = ["Google", "Instagram", "TikTok", "ChatGPT", "Facebook", "Direct", "Autres", "Inconnue"] as const;
export type FunnelSource = (typeof FUNNEL_SOURCES)[number];

export function groupSource(s: string | null | undefined): FunnelSource {
  if (!s) return "Inconnue";
  const v = s.toLowerCase();
  if (v === "direct") return "Direct";
  if (v.includes("google") && !v.includes("gemini")) return "Google";
  if (v === "ig" || v.includes("instagram")) return "Instagram";
  if (v === "tt" || v.includes("tiktok")) return "TikTok";
  if (v.includes("chatgpt") || v.includes("openai")) return "ChatGPT";
  if (v === "fb" || v.includes("facebook")) return "Facebook";
  return "Autres";
}

export const STEPS = [
  { key: "visitors", label: "Visiteurs" },
  { key: "contacts", label: "Contacts (e-mail ou inscription)" },
  { key: "clicks", label: "Clics sur « acheter »" },
  { key: "checkouts", label: "Paiements commencés (Stripe)" },
  { key: "sales", label: "Ventes" },
] as const;
export type StepKey = (typeof STEPS)[number]["key"];
type Counts = Record<StepKey, number>;

const zero = (): Counts => ({ visitors: 0, contacts: 0, clicks: 0, checkouts: 0, sales: 0 });

type Ev = { event: string; visitor: string | null; source: string | null; user_id: string | null; ref: string | null; is_admin: boolean; created_at: string };

async function all<T>(q: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 100_000; from += 1000) {
    const { data, error } = await q(from, from + 999);
    if (error) throw new Error(error.message);
    const rows = (data as T[]) ?? [];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

/**
 * Funnel sur `days` jours : visiteurs → contacts → clics acheter → paiements commencés → ventes, par source.
 * - Visiteurs : page_views (un visiteur compté une fois par jour).
 * - Contacts : adresses distinctes de la newsletter + comptes créés (le compte admin exclu).
 * - Clics acheter : funnel_events (mesuré depuis le 13/12/2026).
 * - Paiements commencés et ventes : directement chez Stripe (sessions Checkout), admin et mode test exclus.
 */
export async function getFunnelStats(days: number) {
  const admin = createAdminClient();
  const since = new Date(Date.now() - days * DAY);
  since.setUTCHours(0, 0, 0, 0);
  const iso = since.toISOString();
  const total = zero();
  const bySource = new Map<FunnelSource, Counts>(FUNNEL_SOURCES.map((s) => [s, zero()]));
  const add = (src: FunnelSource, k: StepKey) => { total[k]++; bySource.get(src)![k]++; };
  const notes: string[] = [];

  // 1. Visiteurs (source de la 1re page vue du jour)
  const views = await all<{ created_at: string; visitor: string | null; source: string | null }>((a, b) =>
    admin.from("page_views").select("created_at,visitor,source").gte("created_at", iso).order("created_at", { ascending: true }).range(a, b));
  const firstSource = new Map<string, string | null>();
  for (const v of views) {
    if (!v.visitor) continue;
    const k = `${v.created_at.slice(0, 10)}|${v.visitor}`;
    if (!firstSource.has(k)) firstSource.set(k, v.source);
  }
  firstSource.forEach((s) => add(groupSource(s), "visitors"));

  // Événements du funnel sur la période (hors compte admin)
  const events = (await all<Ev>((a, b) =>
    admin.from("funnel_events").select("event,visitor,source,user_id,ref,is_admin,created_at").gte("created_at", iso).order("created_at", { ascending: true }).range(a, b)))
    .filter((e) => !e.is_admin);
  const srcOf = (e: Ev) => groupSource(e.source ?? (e.visitor ? firstSource.get(`${e.created_at.slice(0, 10)}|${e.visitor}`) : null));

  // 2. Contacts : une adresse = un contact
  const [subs, profs, adminProfiles] = await Promise.all([
    all<{ email: string; created_at: string }>((a, b) => admin.from("newsletter_subscribers").select("email,created_at").gte("created_at", iso).range(a, b)),
    all<{ id: string; email: string | null; created_at: string }>((a, b) => admin.from("profiles").select("id,email,created_at").gte("created_at", iso).range(a, b)),
    admin.from("profiles").select("id,email"),
  ]);
  const adminIds = new Set(((adminProfiles.data as { id: string; email: string | null }[]) ?? []).filter((p) => isAdminEmail(p.email)).map((p) => p.id));
  const evByRef = new Map<string, Ev>();
  for (const e of events) if ((e.event === "email" || e.event === "signup") && e.ref && !evByRef.has(e.ref)) evByRef.set(e.ref, e);
  const contacts = new Map<string, FunnelSource>();
  const contactSource = (email: string, userId?: string) => {
    const e = evByRef.get(emailKey(email)) ?? (userId ? evByRef.get(userId) : undefined);
    return e ? srcOf(e) : "Inconnue";
  };
  for (const s of subs) {
    const m = s.email.toLowerCase();
    if (!isAdminEmail(m) && !contacts.has(m)) contacts.set(m, contactSource(m));
  }
  for (const p of profs) {
    const m = (p.email || "").toLowerCase();
    if (!m || isAdminEmail(m) || adminIds.has(p.id)) continue;
    const src = contactSource(m, p.id);
    if (!contacts.has(m) || (contacts.get(m) === "Inconnue" && src !== "Inconnue")) contacts.set(m, src);
  }
  contacts.forEach((s) => add(s, "contacts"));

  // 3. Clics « acheter » : une personne par jour
  const clicked = new Set<string>();
  for (const e of events) {
    if (e.event !== "buy_click") continue;
    const k = e.user_id || (e.visitor ? `${e.created_at.slice(0, 10)}|${e.visitor}` : `${e.created_at}`);
    if (clicked.has(k)) continue;
    clicked.add(k);
    add(srcOf(e), "clicks");
  }

  // 4 et 5. Paiements commencés et ventes : sessions Stripe Checkout
  const startBySession = new Map<string, Ev>();
  for (const e of events) if (e.event === "checkout_start" && e.ref) startBySession.set(e.ref, e);
  let testSales = 0;
  try {
    const sessions: Stripe.Checkout.Session[] = [];
    for await (const s of stripe.checkout.sessions.list({ created: { gte: Math.floor(since.getTime() / 1000) }, limit: 100 })) {
      sessions.push(s);
      if (sessions.length >= 2000) break;
    }
    const started = new Set<string>();
    for (const s of sessions) {
      const email = s.customer_details?.email ?? s.customer_email;
      const uid = s.client_reference_id || s.metadata?.user_id || null;
      if (isAdminEmail(email) || (uid && adminIds.has(uid))) continue;
      const paid = s.status === "complete" && (s.payment_status === "paid" || s.payment_status === "no_payment_required");
      if (!s.livemode) { if (paid) testSales++; continue; }
      const ev = startBySession.get(s.id);
      const src: FunnelSource = ev ? srcOf(ev) : s.metadata?.fv ? groupSource(firstSource.get(`${new Date(s.created * 1000).toISOString().slice(0, 10)}|${s.metadata.fv}`)) : "Inconnue";
      // Une personne qui relance le paiement plusieurs fois le même jour compte une fois.
      const who = `${new Date(s.created * 1000).toISOString().slice(0, 10)}|${uid || email || s.metadata?.fv || s.id}`;
      if (!started.has(who)) { started.add(who); add(src, "checkouts"); }
      if (paid) add(src, "sales");
    }
  } catch (e) {
    notes.push(`Stripe illisible : ${e instanceof Error ? e.message : "erreur"}`);
  }
  if (testSales) notes.push(`${testSales} paiement(s) en mode test Stripe exclu(s).`);

  const sources = FUNNEL_SOURCES.map((s) => ({ source: s, ...bySource.get(s)! })).filter((r) => STEPS.some((st) => r[st.key] > 0));
  return { days, since: iso, total, sources, notes };
}

/** Taux de passage d'une étape à la suivante, en %. */
export function rate(from: number, to: number) {
  if (!from) return "—";
  return `${((to / from) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}
