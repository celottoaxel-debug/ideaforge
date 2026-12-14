"use server";
// Création d'un business depuis le formulaire « Je lance ce business ».
import { redirect } from "next/navigation";
import { _ } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan } from "@/lib/plan";
import { findIdea, shortName } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf, cleanHyp } from "@/lib/business/model";
import { maxBusinesses, prioritiesEveryHours, BUSINESS_AI_MODEL } from "@/lib/business/settings";
import { listBusinesses, loadBusiness } from "@/lib/business/load";
import { mondayOf } from "@/lib/business/track";
import { askClaude, extractJsonArray } from "@/lib/anthropic";
import { getLocale } from "@/lib/i18n";
import { revalidatePath } from "next/cache";

export type FormState = { error?: string };

export async function createBusiness(_prev: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi pour lancer ton business.") };

  const plan = await getPlan();
  const max = maxBusinesses(plan);
  if (max <= 0) return { error: _("« Mon business » est réservé aux membres.") };
  const { count } = await supabase.from("businesses").select("id", { count: "exact", head: true }).neq("status", "archived");
  if ((count ?? 0) >= max) {
    return { error: max === 1
      ? _("Ton offre permet de suivre 1 business à la fois. Archive l'actuel ou passe à l'abonnement mensuel pour en suivre jusqu'à 5.")
      : _("Tu suis déjà {n} business, le maximum de ton offre.", { n: max }) };
  }

  const ideaId = String(fd.get("idea") ?? "");
  const it = await findIdea(ideaId);
  if (!it) return { error: _("Idée introuvable.") };
  const { dossier } = getDossier(it);
  const h = cleanHyp({
    price: fd.get("price"), fixed: fd.get("fixed"), budget: fd.get("budget"), target: fd.get("target"),
    churn: fd.get("churn"), cac: fd.get("cac"), margin: fd.get("margin"),
  }, defaultsOf(dossier, it));

  const name = String(fd.get("name") ?? "").trim().slice(0, 120) || shortName(it.title);
  const market = String(fd.get("market") ?? "").trim().slice(0, 120) || null;
  const date = String(fd.get("launch_date") ?? "");
  const launch_date = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : null;

  // Les 13 idées « vitrine » du code ne sont pas dans la table ideas : on garde alors leur identifiant dans les hypothèses.
  let inDb = false;
  try {
    const { data } = await createAdminClient().from("ideas").select("id").eq("id", it.id).maybeSingle();
    inDb = !!data;
  } catch {}

  const { error } = await supabase.from("businesses").insert({
    user_id: user.id,
    idea_id: inDb ? it.id : null,
    name, market, launch_date,
    price: h.price, fixed_costs: h.fixed, budget: h.budget, target_clients: h.target,
    assumptions: { idea: it.id, churn: h.churn, cac: h.cac, margin: h.margin },
  });
  if (error) {
    console.error("[mon-business] insert", error.message);
    return { error: _("Impossible d'enregistrer ton business pour le moment. Réessaie dans un instant.") };
  }
  redirect("/mon-business?nouveau=1");
}

// ---------- Chiffres de la semaine ----------
export type WeekState = { ok?: boolean; error?: string };

export async function saveWeek(_prev: WeekState, fd: FormData): Promise<WeekState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi pour enregistrer tes chiffres.") };
  const businessId = String(fd.get("business") ?? "");
  const week = String(fd.get("week") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || isNaN(Date.parse(week))) return { error: _("Semaine invalide.") };
  const n = (k: string, int = false) => {
    const v = parseFloat(String(fd.get(k) ?? "").replace(",", ".").replace(/\s/g, ""));
    const x = Number.isFinite(v) ? Math.min(1e9, Math.max(0, v)) : 0;
    return int ? Math.round(x) : Math.round(x * 100) / 100;
  };
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  const { error } = await supabase.from("business_metrics").upsert({
    business_id: businessId, user_id: user.id, week_start: mondayOf(new Date(week + "T12:00:00")),
    active_clients: n("active", true), new_clients: n("news", true), revenue: n("revenue"), expenses: n("expenses"), note,
  }, { onConflict: "business_id,week_start" });
  if (error) {
    console.error("[mon-business] week", error.message);
    return { error: _("Impossible d'enregistrer tes chiffres pour le moment. Réessaie dans un instant.") };
  }
  revalidatePath("/mon-business");
  return { ok: true };
}

// ---------- 3 priorités de la semaine (IA) ----------
export type PrioState = { ok?: boolean; error?: string };
const LANG: Record<string, string> = { fr: "en français, en tutoyant", en: "in English, informal \"you\"", es: "en español, tuteando" };

export async function refreshPriorities(_prev: PrioState, fd: FormData): Promise<PrioState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi d'abord.") };
  const plan = await getPlan();
  const every = prioritiesEveryHours(plan);
  if (!Number.isFinite(every)) return { error: _("Réservé aux membres.") };
  const b = (await listBusinesses(supabase)).find((x) => x.id === String(fd.get("business") ?? ""));
  if (!b) return { error: _("Business introuvable.") };
  if (b.priorities_at && Date.now() - Date.parse(b.priorities_at) < every * 3600_000) {
    const next = new Date(Date.parse(b.priorities_at) + every * 3600_000);
    return { error: every >= 24
      ? _("Tes priorités sont recalculées 1 fois par semaine avec ton offre. Prochain calcul possible le {d}.", { d: next.toLocaleDateString() })
      : _("Patiente quelques minutes avant de les recalculer.") };
  }
  const x = await loadBusiness(supabase, b);
  if (!x) return { error: _("Idée introuvable.") };
  const { it, dossier, h, tracked: t } = x;
  const k = t.kpi;
  const r = (v: number | null) => (v == null ? "pas encore saisi" : String(Math.round(v)));
  const facts = [
    `Business : ${b.name}${b.market ? ` (marché : ${b.market})` : ""}. Idée de départ : ${it.title}.`,
    dossier.persona ? `Client idéal : ${dossier.persona}. Problème payé : ${dossier.pain}.` : "",
    `Hypothèses : prix moyen ${h.price} €, coûts fixes ${h.fixed} €/mois, budget ${h.budget} €, objectif ${h.target} clients à 12 mois, coût d'acquisition ${h.cac} €.`,
    `Mois en cours depuis le lancement : ${t.current + 1}. Semaines saisies : ${x.metrics.length}.`,
    `Clients actifs : réel ${r(k.clients.real)}, prévu ${Math.round(k.clients.plan)}.`,
    `Chiffre d'affaires du mois : réel ${r(k.revenue.real)} €, prévu sur la même période ${Math.round(k.revenue.plan)} €.`,
    `Trésorerie (départ = −budget) : réelle ${r(k.cash.real)} €, prévue ${Math.round(k.cash.plan)} €.`,
    `Premier mois rentable prévu : ${k.breakEven.plan ?? "après 24 mois"}.`,
    x.metrics.slice(-3).filter((m) => m.note).map((m) => `Note de la semaine du ${m.week_start} : ${m.note}`).join("\n"),
    (it.steps ?? []).length ? `Feuille de route de l'idée :\n${(it.steps ?? []).map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "",
    dossier.channels.length ? `Canaux d'acquisition conseillés : ${dossier.channels.map((c) => c[0]).join(", ")}.` : "",
  ].filter(Boolean).join("\n");
  const prompt = `Tu es le coach d'un entrepreneur débutant. Voici les données réelles de son business :\n${facts}\n\n` +
    `Donne-lui ses 3 priorités pour cette semaine, ${LANG[getLocale()] ?? LANG.fr}. Pars de l'écart entre le prévu et le réel (ou, sans chiffres saisis, de la feuille de route) et choisis les actions qui le rapprochent le plus vite de son plan.\n` +
    `Règles : actions concrètes faisables en une semaine ; n'invente AUCUN chiffre (utilise seulement ceux ci-dessus) ; aucune promesse de revenus ; phrases simples, sans jargon ni tiret cadratin.\n` +
    `Réponds uniquement avec un tableau JSON de 3 objets : [{"t": "action en 10 mots max", "d": "pourquoi et comment, 1 ou 2 phrases"}]`;
  let items: { t: string; d: string }[];
  try {
    items = (extractJsonArray(await askClaude(prompt, 700, BUSINESS_AI_MODEL)) as { t?: unknown; d?: unknown }[])
      .map((o) => ({ t: String(o?.t ?? "").slice(0, 140), d: String(o?.d ?? "").slice(0, 400) })).filter((o) => o.t).slice(0, 3);
    if (!items.length) throw new Error("vide");
  } catch (e) {
    console.error("[mon-business] priorities", e);
    return { error: _("L'IA n'a pas répondu, réessaie dans un instant.") };
  }
  const { error } = await supabase.from("businesses").update({ priorities: { items, locale: getLocale() }, priorities_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", b.id);
  if (error) return { error: _("Impossible d'enregistrer tes priorités.") };
  revalidatePath("/mon-business");
  return { ok: true };
}
