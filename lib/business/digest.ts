// Point hebdo « Mon business » (tâche du lundi matin) : pour chaque business actif d'un membre,
// un bilan écrit par l'IA, ou un rappel amical s'il n'a pas entré ses chiffres depuis 2 semaines.
// Jamais de publication sur les réseaux : uniquement des e-mails à l'utilisateur lui-même.
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, type Email } from "@/lib/email/resend";
import { siteUrl, unsubUrl } from "@/lib/email/unsubscribe";
import { lang } from "@/lib/email/templates";
import { trReady, tx } from "@/lib/tr";
import { askClaude } from "@/lib/anthropic";
import { listBusinesses, loadBusiness, type BusinessRow } from "./load";
import { businessFacts, AI_LANG, AI_RULES } from "./facts";
import { digestEmail, reminderEmail, type DigestAi } from "./digest-email";
import { contentThisWeek } from "@/lib/content/week";
import { hasDigest, REMINDER_AFTER_DAYS, STOP_REMINDERS_AFTER_DAYS, BUSINESS_AI_MODEL } from "./settings";

const DAY = 86_400_000;
const TAG: Record<string, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };
type Profile = { id: string; email: string | null; locale: string | null; plan: string | null; bonus_until: string | null; email_opt_out: boolean | null };

function planOf(pr: Profile) {
  const plan = pr.plan ?? "free";
  if (plan !== "lifetime" && plan !== "monthly" && pr.bonus_until && Date.parse(pr.bonus_until) > Date.now()) return "bonus";
  return plan;
}

async function aiDigest(facts: string, locale: string): Promise<DigestAi> {
  const prompt = `Tu es le coach d'un entrepreneur débutant. Voici les données réelles de son business :\n${facts}\n\n` +
    `Écris son point hebdo, ${AI_LANG[locale] ?? AI_LANG.fr} : ce qui va (1 ou 2 phrases), ce qui coince (1 ou 2 phrases) et 3 actions concrètes pour cette semaine, tirées de l'écart entre le prévu et le réel et de la feuille de route. ${AI_RULES}\n` +
    `Réponds uniquement avec un objet JSON : {"good": "...", "stuck": "...", "actions": ["...", "...", "..."]}`;
  const out = (await askClaude(prompt, 700, BUSINESS_AI_MODEL)).replace(/```(?:json)?/gi, "");
  const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
  const actions = (Array.isArray(j.actions) ? j.actions : []).map((a: unknown) => String(a).slice(0, 300)).filter(Boolean).slice(0, 3);
  if (!j.good || !j.stuck || !actions.length) throw new Error("réponse incomplète");
  return { good: String(j.good).slice(0, 500), stuck: String(j.stuck).slice(0, 500), actions };
}

/** dry = on prépare sans envoyer (renvoie les e-mails) ; only = un seul business (test). */
export async function runBusinessDigest(o: { dry?: boolean; only?: string; to?: string } = {}) {
  const admin = createAdminClient();
  const site = siteUrl();
  const all = (await listBusinesses(admin)).filter((b) => !o.only || b.id === o.only);
  const { data: owners } = await admin.from("businesses").select("id, user_id, last_digest_at").in("id", all.map((b) => b.id));
  const meta = new Map((owners ?? []).map((r) => [r.id as string, r as { id: string; user_id: string; last_digest_at: string | null }]));
  const ids = [...new Set([...meta.values()].map((r) => r.user_id))];
  const { data: profs } = ids.length ? await admin.from("profiles").select("id, email, locale, plan, bonus_until, email_opt_out").in("id", ids) : { data: [] };
  const people = new Map(((profs ?? []) as Profile[]).map((pr) => [pr.id, pr]));

  const stats = { digest: 0, reminder: 0, skipped: 0, failed: 0 };
  const previews: (Email & { kind: string })[] = [];
  for (const b of all as BusinessRow[]) {
    const m = meta.get(b.id); const pr = m && people.get(m.user_id);
    if (!m || !pr?.email || pr.email_opt_out || !hasDigest(planOf(pr))) { stats.skipped++; continue; }
    if (!o.only && m.last_digest_at && Date.now() - Date.parse(m.last_digest_at) < 6 * DAY) { stats.skipped++; continue; } // déjà envoyé cette semaine
    try {
      const x = await loadBusiness(admin, b);
      if (!x) { stats.skipped++; continue; }
      const locale = lang(pr.locale);
      await trReady(locale);
      const T = tx(locale);
      const tag = TAG[locale];
      const money = (n: number) => new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
      const int = (n: number) => Math.round(n).toLocaleString(tag);
      const unsub = unsubUrl(pr.email);
      const link = `${site}/mon-business?b=${b.id}`;
      const content = await contentThisWeek(admin, b.id);
      const contentLink = `${site}/mon-business/contenu?b=${b.id}&vue=semaine`;
      const last = x.tracked.lastWeek;
      const lastAt = Date.parse((last ?? b.created_at.slice(0, 10)) + "T12:00:00");
      const idle = Date.now() - lastAt;
      let mail; let kind: string;
      if (idle > REMINDER_AFTER_DAYS * DAY || (!last && Date.now() - Date.parse(b.created_at) > 3 * DAY)) {
        // Rappel amical, au plus toutes les 2 semaines, et plus du tout après 8 semaines sans rien.
        if (idle > STOP_REMINDERS_AFTER_DAYS * DAY) { stats.skipped++; continue; }
        if (!o.only && m.last_digest_at && Date.now() - Date.parse(m.last_digest_at) < 13 * DAY) { stats.skipped++; continue; }
        mail = reminderEmail({ T, l: locale, site, unsub, name: b.name, link, lastWeek: last ? new Date(last + "T12:00:00").toLocaleDateString(tag, { day: "numeric", month: "long" }) : null, content, contentLink });
        kind = "reminder";
      } else if (!last) { stats.skipped++; continue; } // business tout neuf, sans chiffres : on attend
      else {
        const k = x.tracked.kpi;
        mail = digestEmail({ T, l: locale, site, unsub, name: b.name, link, money, int, content, contentLink, ai: await aiDigest(businessFacts(b, x), locale),
          n: { clients: [k.clients.real, k.clients.plan], revenue: [k.revenue.weeks ? k.revenue.real : null, k.revenue.weeks ? k.revenue.plan : k.revenue.planMonth], cash: [k.cash.real, k.cash.plan] } });
        kind = "digest";
      }
      const email: Email = { to: o.to || pr.email, ...mail, unsubscribeUrl: unsub, tag: `business-${kind}` };
      if (o.dry) { previews.push({ ...email, kind }); continue; }
      if (await sendEmail(email)) {
        stats[kind as "digest" | "reminder"]++;
        if (!o.to) await admin.from("businesses").update({ last_digest_at: new Date().toISOString() }).eq("id", b.id);
      } else stats.failed++;
    } catch (e) {
      console.error("[mon-business] digest", b.id, e);
      stats.failed++;
    }
  }
  return { stats, previews };
}
