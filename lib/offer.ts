// Relance des inscrits avec une offre personnelle : l'accès à vie à prix réduit, pendant un temps limité.
// Le lien envoyé par e-mail est signé (impossible à inventer ou à modifier) et lié à l'e-mail de l'inscrit.
import { createHmac, timingSafeEqual } from "crypto";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { PRICE_LIFETIME } from "@/lib/admin";
import { sendBatch, type Email } from "@/lib/email/resend";
import { siteUrl, unsubUrl } from "@/lib/email/unsubscribe";
import { offerEmail, lang } from "@/lib/email/templates";

export const OFFER_COOKIE = "if_offer";
export type Offer = { email: string; price: number; exp: number };

const secret = () => process.env.EMAIL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "ideaforge-dev";
const sign = (s: string) => createHmac("sha256", secret()).update(`offer:${s}`).digest("base64url").slice(0, 32);

export function offerToken(o: Offer) {
  const payload = Buffer.from(`${o.email.trim().toLowerCase()}|${o.price}|${o.exp}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Offre valide et non expirée, sinon null. `allowExpired` sert à afficher « offre expirée ». */
export function readOffer(token?: string | null, allowExpired = false): Offer | null {
  if (!token || token.length > 400) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sign(payload)), b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [email, price, exp] = Buffer.from(payload, "base64url").toString().split("|");
  const o = { email, price: Number(price), exp: Number(exp) };
  if (!email || !Number.isFinite(o.price) || !Number.isFinite(o.exp)) return null;
  if (!allowExpired && Date.now() > o.exp) return null;
  return o;
}

/** Coupon Stripe « -X € » pour amener l'accès à vie au prix de l'offre (créé une seule fois par prix). */
export async function ensureOfferCoupon(price: number): Promise<string | null> {
  const off = PRICE_LIFETIME - price;
  if (off <= 0 || price < 1) return null;
  const id = `RELANCE${price}`;
  try { await stripe.coupons.retrieve(id); return id; } catch {}
  try {
    await stripe.coupons.create({ id, amount_off: off * 100, currency: "eur", duration: "once", name: `Offre personnelle ${price} €` });
    return id;
  } catch (e) { console.error("[offer] coupon", e); return null; }
}

// ── Historique des envois (pour ne jamais relancer deux fois la même personne trop vite) ──
export type OfferLog = { email: string; price: number; exp: number; at: string };
export async function offerLog(): Promise<OfferLog[]> {
  const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "offer_log").maybeSingle();
  try { return JSON.parse((data?.value as string) || "[]"); } catch { return []; }
}
export async function addOfferLog(rows: OfferLog[]) {
  const all = [...(await offerLog()), ...rows].slice(-2000);
  await createAdminClient().from("app_settings").upsert({ key: "offer_log", value: JSON.stringify(all), updated_at: new Date().toISOString() }, { onConflict: "key" });
}

// ── Envoi des relances avec offre ──

export type Lead = { id: string; email: string; locale: string | null; created_at: string; nurture_step: number | null; offered?: string };

/** Inscrits gratuits (jamais payé, pas désinscrits), du plus récent au plus ancien, avec la date de leur dernière offre. */
export async function freeLeads(): Promise<Lead[]> {
  const { data } = await createAdminClient().from("profiles").select("id, email, locale, created_at, nurture_step")
    .eq("plan", "free").eq("email_opt_out", false).not("email", "is", null).order("created_at", { ascending: false }).limit(500);
  const log = await offerLog();
  return ((data ?? []) as Lead[]).map((l) => ({ ...l, offered: log.filter((x) => x.email === l.email.toLowerCase()).map((x) => x.at).sort().pop() }));
}

const untilTxt = (exp: number, l: string) => new Date(exp).toLocaleString(l === "en" ? "en-GB" : l === "es" ? "es-ES" : "fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export function offerMail(email: string, locale: string | null, price: number, hours: number): Email {
  const exp = Date.now() + hours * 3_600_000;
  const site = siteUrl();
  const u = unsubUrl(email);
  const link = `${site}/api/offre?c=${encodeURIComponent(offerToken({ email, price, exp }))}`;
  return { to: email, ...offerEmail(lang(locale), site, u, { price, full: PRICE_LIFETIME, until: untilTxt(exp, lang(locale)), link }), unsubscribeUrl: u, tag: "offer" };
}

/** Envoie l'offre aux e-mails choisis (seulement des inscrits gratuits). */
export async function sendOffers(emails: string[], price: number, hours: number): Promise<{ sent: number }> {
  const wanted = new Set(emails.map((e) => e.toLowerCase()));
  const leads = (await freeLeads()).filter((l) => wanted.has(l.email.toLowerCase()));
  if (!leads.length) return { sent: 0 };
  await ensureOfferCoupon(price);
  const mails = leads.map((l) => offerMail(l.email, l.locale, price, hours));
  const sent = await sendBatch(mails);
  const exp = Date.now() + hours * 3_600_000, at = new Date().toISOString();
  if (sent > 0) await addOfferLog(leads.map((l) => ({ email: l.email.toLowerCase(), price, exp, at })));
  return { sent };
}
