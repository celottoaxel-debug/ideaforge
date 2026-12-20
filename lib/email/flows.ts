import { createAdminClient } from "@/lib/supabase/admin";
import { IDEAS } from "@/lib/ideas";
import { scoreIdea } from "@/lib/score";
import { ADMIN_EMAILS, PRICE_MONTHLY, isAdminEmail } from "@/lib/admin";
import { SAMPLE_HREF } from "@/lib/sample";
import { legal } from "@/lib/legal";
import { allIdeas } from "@/lib/seo";
import { launchStatus } from "@/lib/launch";
import { sendEmail, sendBatch, emailEnabled, type Email } from "@/lib/email/resend";
import { siteUrl, unsubUrl } from "@/lib/email/unsubscribe";
import {
  lang, dailyEmail, welcomeEmail, saasIdeaEmail, adminSignupEmail, adminPaymentEmail, abandonedEmail, nurtureEmail, dropEmail, memberWelcomeEmail, winbackEmail, referralRewardEmail, adminReferralEmail, top10Email, type MailIdea, type SaasIdea,
} from "@/lib/email/templates";

const DAY = 86_400_000;

function toMail(i: { id: string; title: string; pitch?: string | null; budget?: string | null; revenue?: string | null; sector?: string | null }): MailIdea {
  return { id: i.id, title: i.title, pitch: i.pitch, budget: i.budget, revenue: i.revenue, sector: i.sector };
}

// Les 3 idées les mieux notées parmi celles qu'on peut lancer avec un petit budget.
export function topIdeas(n = 3): MailIdea[] {
  return [...IDEAS]
    .filter((i) => (i.budget_min ?? 0) <= 5000)
    .sort((a, b) => scoreIdea(b).score - scoreIdea(a).score)
    .slice(0, n)
    .map(toMail);
}

// Idées de SaaS « rentables » : secteur SaaS, revenu prouvé par un benchmark public, lançables avec un petit budget.
export function saasIdeas(): SaasIdea[] {
  return IDEAS
    .filter((i) => /saas/i.test(i.sector) && !!i.benchmark && (i.budget_min ?? 0) <= 5000)
    .map((i) => ({ ...toMail(i), benchmark: i.benchmark, model: i.model, delai: i.delai, steps: i.steps }));
}

// Une idée différente selon l'inscrit (choix stable : le même compte retombe toujours sur la même idée).
export function saasIdeaFor(seed: string): SaasIdea | null {
  const list = saasIdeas();
  if (!list.length) return null;
  let h = 2166136261;
  for (let k = 0; k < seed.length; k++) h = Math.imul(h ^ seed.charCodeAt(k), 16777619);
  return list[(h >>> 0) % list.length];
}

// ---------- Inscription : bienvenue + alerte admin (une seule fois par compte) ----------
export async function onSignIn(userId: string, provider?: string) {
  if (!emailEnabled()) return;
  try {
    const admin = createAdminClient();
    // « Réserve » l'envoi de façon atomique : seule la première connexion obtient la ligne.
    const { data } = await admin
      .from("profiles")
      .update({ welcome_sent_at: new Date().toISOString() })
      .eq("id", userId)
      .is("welcome_sent_at", null)
      .select("email, locale, email_opt_out")
      .maybeSingle();
    if (!data?.email) return;

    const site = siteUrl();
    const w = welcomeEmail(lang(data.locale), site);
    const a = adminSignupEmail(data.email, site, provider);
    await Promise.all([
      sendEmail({ to: data.email, ...w, tag: "welcome" }),
      ...ADMIN_EMAILS.map((to) => sendEmail({ to, ...a, tag: "admin_signup" })),
    ]);

    // Juste après la bienvenue : une idée de SaaS rentable, différente pour chaque inscrit.
    const idea = saasIdeaFor(userId);
    if (idea && !data.email_opt_out) {
      const u = unsubUrl(data.email);
      await sendEmail({ to: data.email, ...saasIdeaEmail(idea, lang(data.locale), site, u), unsubscribeUrl: u, tag: "saas_idea" });
    }
  } catch (e) {
    console.error("[email] onSignIn", e);
  }
}

// ---------- Paiement : e-mail de bienvenue membre + alerte admin ----------
export async function onPayment(email: string | null | undefined, plan: string, amountCents: number | null, currency: string | null, locale?: string | null) {
  if (!emailEnabled()) return;
  if (email) {
    const w = memberWelcomeEmail(plan, lang(locale), siteUrl());
    await sendEmail({ to: email, ...w, tag: "member_welcome" });
  }
  const amount = amountCents != null
    ? new Intl.NumberFormat("fr-FR", { style: "currency", currency: (currency || "eur").toUpperCase() }).format(amountCents / 100)
    : "?";
  const m = adminPaymentEmail(email || "(e-mail inconnu)", plan, amount, siteUrl());
  await Promise.all(ADMIN_EMAILS.map((to) => sendEmail({ to, ...m, tag: "admin_payment" })));
}

// ---------- Paiement abandonné (session Stripe expirée) ----------
export async function onCheckoutExpired(userId: string | null | undefined) {
  if (!userId || !emailEnabled()) return;
  const admin = createAdminClient();
  const weekAgo = new Date(Date.now() - 7 * DAY).toISOString();
  // Une relance max par semaine, uniquement si la personne n'a toujours pas payé et n'est pas désinscrite.
  const { data } = await admin
    .from("profiles")
    .update({ abandoned_sent_at: new Date().toISOString() })
    .eq("id", userId)
    .eq("plan", "free")
    .eq("email_opt_out", false)
    .or(`abandoned_sent_at.is.null,abandoned_sent_at.lt.${weekAgo}`)
    .select("email, locale")
    .maybeSingle();
  if (!data?.email) return;
  const m = abandonedEmail(lang(data.locale), siteUrl(), unsubUrl(data.email));
  await sendEmail({ to: data.email, ...m, unsubscribeUrl: unsubUrl(data.email), tag: "abandoned" });
}

// ---------- Séquence des inscrits gratuits : J+1, J+3, J+5, J+7, J+10 ----------
// profiles.nurture_step = dernier e-mail reçu (0 à 5). Fenêtre de 3 jours après chaque échéance :
// un compte plus ancien ne « rattrape » jamais plusieurs e-mails d'un coup, et un seul e-mail par personne et par jour.
const STEPS: { step: 1 | 2 | 3 | 4 | 5; days: number }[] = [
  { step: 1, days: 1 },
  { step: 2, days: 3 },
  { step: 3, days: 5 },
  { step: 4, days: 7 },
  { step: 5, days: 10 },
];
const NURTURE_WINDOW_DAYS = 3;

export async function runNurture() {
  const admin = createAdminClient();
  const site = siteUrl();
  const launch = await launchStatus();
  const base = {
    now: launch.price, full: launch.full, monthly: PRICE_MONTHLY, remaining: launch.remaining, launchActive: launch.active,
    sample: SAMPLE_HREF, contact: legal.email(), count: (await allIdeas()).length,
  };
  const result: Record<string, number> = {};
  const done = new Set<string>(); // une seule relance par personne et par passage

  for (const { step, days } of STEPS) {
    const before = new Date(Date.now() - days * DAY).toISOString();
    const after = new Date(Date.now() - (days + NURTURE_WINDOW_DAYS) * DAY).toISOString();
    const { data: rows, error } = await admin
      .from("profiles")
      .select("id, email, locale, free_unlock_id")
      .eq("plan", "free")
      .eq("email_opt_out", false)
      .eq("nurture_step", step - 1)
      .lte("created_at", before)
      .gte("created_at", after)
      .not("email", "is", null)
      .limit(200);
    if (error) { console.error("[email] nurture", error.message); continue; }
    const todo = (rows ?? []).filter((r) => !done.has(r.id) && !isAdminEmail(r.email as string));
    if (!todo.length) { result[`J+${days}`] = 0; continue; }

    const mails: Email[] = todo.map((r) => {
      const u = unsubUrl(r.email as string);
      return { to: r.email as string, ...nurtureEmail(step, lang(r.locale), site, u, { ...base, freeUsed: !!r.free_unlock_id }), unsubscribeUrl: u, tag: `nurture_${step}` };
    });
    const sent = await sendBatch(mails);
    // On avance l'étape même si un envoi isolé échoue, pour ne jamais spammer quelqu'un en boucle.
    if (sent > 0) await admin.from("profiles").update({ nurture_step: step }).in("id", todo.map((r) => r.id));
    todo.forEach((r) => done.add(r.id));
    result[`J+${days}`] = sent;
  }
  return result;
}

// ---------- Drop hebdo aux abonnés newsletter (le lundi) ----------
export async function runWeeklyDrop() {
  const admin = createAdminClient();
  const site = siteUrl();

  // Idées découvertes cette semaine par l'IA, sinon une sélection du catalogue qui tourne chaque semaine.
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const { data: fresh } = await admin
    .from("ideas")
    .select("id, title, pitch, budget, revenue, sector")
    .eq("is_ai", true)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(3);
  let ideas: MailIdea[] = (fresh ?? []).map(toMail);
  if (ideas.length < 3) {
    const week = Math.floor(Date.now() / (7 * DAY));
    const pool = IDEAS.filter((i) => !ideas.some((x) => x.id === i.id));
    for (let k = 0; ideas.length < 3 && k < pool.length; k++) ideas.push(toMail(pool[(week * 3 + k) % pool.length]));
  }

  const sixDaysAgo = new Date(Date.now() - 6 * DAY).toISOString();
  const { data: subs, error } = await admin
    .from("newsletter_subscribers")
    .select("id, email, locale")
    .is("unsubscribed_at", null)
    .or(`last_drop_at.is.null,last_drop_at.lt.${sixDaysAgo}`)
    .limit(1000);
  if (error) { console.error("[email] drop", error.message); return 0; }
  if (!subs?.length) return 0;

  const mails: Email[] = subs.map((s) => {
    const u = unsubUrl(s.email);
    return { to: s.email, ...dropEmail(lang(s.locale), site, u, ideas), unsubscribeUrl: u, tag: "drop" };
  });
  const sent = await sendBatch(mails);
  if (sent > 0) await admin.from("newsletter_subscribers").update({ last_drop_at: new Date().toISOString() }).in("id", subs.map((s) => s.id));
  return sent;
}

// ---------- Abonnement mensuel résilié : repasse en gratuit + propose l'accès à vie ----------
// Ne touche pas un compte qui a entre-temps pris l'accès à vie.
export async function onSubscriptionEnded(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .update({ plan: "free" })
    .eq("id", userId)
    .eq("plan", "monthly")
    .select("email, locale, email_opt_out")
    .maybeSingle();
  if (!data?.email || data.email_opt_out || !emailEnabled()) return;
  const u = unsubUrl(data.email);
  await sendEmail({ to: data.email, ...winbackEmail(lang(data.locale), siteUrl(), u), unsubscribeUrl: u, tag: "winback" });
}

// ---------- Parrainage : le filleul a payé ----------
export async function onReferralReward(referredEmail: string | null | undefined, r: { referrerEmail: string | null; referrerLocale: string | null; paidCount: number; newTiers: { tier: number; status: string }[] }) {
  if (!emailEnabled()) return;
  const site = siteUrl();
  const jobs: Promise<boolean>[] = [];
  if (r.referrerEmail) jobs.push(sendEmail({ to: r.referrerEmail, ...referralRewardEmail(lang(r.referrerLocale), site, r.paidCount, r.newTiers), tag: "referral_reward" }));
  const a = adminReferralEmail(r.referrerEmail ?? "?", referredEmail ?? "?", r.paidCount, r.newTiers, site);
  ADMIN_EMAILS.forEach((to) => jobs.push(sendEmail({ to, ...a, tag: "admin_referral" })));
  await Promise.all(jobs);
}

// ---------- Aimant à e-mails : envoi immédiat du Top 10 ----------
export function bestIdeas(n = 10): MailIdea[] {
  return [...IDEAS].sort((a, b) => scoreIdea(b).score - scoreIdea(a).score).slice(0, n).map(toMail);
}
export async function sendTop10(email: string, locale?: string | null) {
  if (!emailEnabled()) return false;
  return sendEmail({ to: email, ...top10Email(lang(locale), siteUrl(), unsubUrl(email), bestIdeas(10)), tag: "top10" });
}

// ---------- Idée du jour : inscrits « daily », du mardi au dimanche (le lundi, ils reçoivent le drop hebdo) ----------
// Un seul envoi par jour, même si la tâche est relancée (date du dernier envoi dans app_settings).
export async function runDailyIdea(force = false): Promise<number | string> {
  const { dailyPick, dayNumber } = await import("@/lib/daily");
  if (!force && new Date().getUTCDay() === 1) return "lundi : drop hebdo";
  const admin = createAdminClient();
  const day = String(dayNumber());
  const { data: last } = await admin.from("app_settings").select("value").eq("key", "daily_last").maybeSingle();
  if (!force && last?.value === day) return "déjà envoyé aujourd'hui";

  const { idea, others } = await dailyPick(await allIdeas());
  const { data: subs, error } = await admin
    .from("newsletter_subscribers")
    .select("id, email, locale")
    .eq("source", "daily")
    .is("unsubscribed_at", null)
    .limit(2000);
  if (error) { console.error("[email] daily", error.message); return 0; }
  if (!subs?.length) return 0;

  const site = siteUrl();
  const mails: Email[] = subs.map((s) => {
    const u = unsubUrl(s.email);
    return { to: s.email, ...dailyEmail(lang(s.locale), site, u, toMail(idea), others.slice(0, 2).map(toMail)), unsubscribeUrl: u, tag: "daily" };
  });
  const sent = await sendBatch(mails);
  if (sent > 0) await admin.from("app_settings").upsert({ key: "daily_last", value: day, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return sent;
}
