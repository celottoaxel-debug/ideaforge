import { createHash } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";

// Étapes du funnel, dans l'ordre du parcours. Table funnel_events (supabase/funnel.sql).
export const FUNNEL_EVENTS = ["quiz_start", "quiz_done", "email", "signup", "free_unlock", "buy_click", "checkout_start", "paid"] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];
// Étapes que le navigateur peut envoyer lui-même (via /api/track) ; les autres sont enregistrées par le serveur.
export const CLIENT_EVENTS: FunnelEvent[] = ["quiz_start", "quiz_done", "buy_click"];

const DAY_SALT = () => process.env.EMAIL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "ideaforge";

/** Identifiant anonyme du visiteur : hachage (IP + navigateur + date + secret) qui change chaque jour. Aucun cookie. */
export function visitorHash(ip: string, ua: string, day = new Date().toISOString().slice(0, 10)) {
  return createHash("sha256").update(`${DAY_SALT()}|${day}|${ip}|${ua}`).digest("hex").slice(0, 16);
}

/** Même identifiant que /api/track, calculé depuis la requête en cours (null hors requête). */
export function currentVisitor(): string | null {
  try {
    const h = headers();
    const ua = h.get("user-agent") || "";
    if (!ua) return null;
    return visitorHash((h.get("x-forwarded-for") || "").split(",")[0].trim(), ua);
  } catch {
    return null;
  }
}

/** Source de la visite d'après le referrer (ou utm_source / ref). */
export function sourceOf(ref: string, utm: string, self: string) {
  if (utm) return utm.toLowerCase().slice(0, 40);
  if (!ref) return "Direct";
  try {
    const h = new URL(ref).hostname.replace(/^www\./, "");
    if (!h || h === self || h.endsWith(`.${self}`)) return "Direct";
    if (/google\./.test(h)) return "Google";
    if (/bing\./.test(h)) return "Bing";
    if (/chatgpt\.com|openai\.com/.test(h)) return "ChatGPT";
    if (/perplexity/.test(h)) return "Perplexity";
    if (/claude\.ai/.test(h)) return "Claude";
    if (/gemini\.google|bard\.google/.test(h)) return "Gemini";
    if (/facebook|fb\.com/.test(h)) return "Facebook";
    if (/instagram/.test(h)) return "Instagram";
    if (/t\.co$|twitter|x\.com/.test(h)) return "X / Twitter";
    if (/linkedin|lnkd\.in/.test(h)) return "LinkedIn";
    if (/tiktok/.test(h)) return "TikTok";
    if (/youtube|youtu\.be/.test(h)) return "YouTube";
    if (/reddit/.test(h)) return "Reddit";
    return h;
  } catch {
    return "Direct";
  }
}

/** Clé de dédoublonnage pour un e-mail, sans stocker l'adresse elle-même. */
export const emailKey = (email: string) => "e:" + createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 16);

type Opts = {
  visitor?: string | null; // par défaut : visiteur de la requête en cours
  source?: string | null; // par défaut : source de la 1re page vue du jour de ce visiteur
  path?: string | null;
  plan?: string | null;
  userId?: string | null;
  email?: string | null; // sert seulement à repérer le compte admin, jamais stocké
  ref?: string | null; // une seule ligne par (étape, ref) : évite les doublons (webhook rejoué, double clic…)
  meta?: Record<string, unknown>;
};

/** Enregistre une étape du funnel. Ne lève jamais d'erreur : la mesure ne doit pas casser le parcours. */
export async function logFunnel(event: FunnelEvent, o: Opts = {}) {
  try {
    const admin = createAdminClient();
    const visitor = o.visitor === undefined ? currentVisitor() : o.visitor;
    let source = o.source ?? null;
    if (!source && visitor) {
      const { data } = await admin.from("page_views").select("source").eq("visitor", visitor)
        .gte("created_at", new Date(Date.now() - 86_400_000).toISOString()).order("created_at", { ascending: true }).limit(1);
      source = (data?.[0] as { source?: string } | undefined)?.source ?? null;
    }
    const { error } = await admin.from("funnel_events").insert({
      event,
      visitor,
      source,
      path: o.path ? o.path.slice(0, 200) : null,
      plan: o.plan ?? null,
      user_id: o.userId ?? null,
      ref: o.ref ?? null,
      is_admin: isAdminEmail(o.email),
      meta: o.meta ?? null,
    });
    if (error && error.code !== "23505") console.error("[funnel]", event, error.message);
  } catch (e) {
    console.error("[funnel]", event, e);
  }
}
