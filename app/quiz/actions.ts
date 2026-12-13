"use server";

import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { findIdea, SITE } from "@/lib/seo";
import { sendEmail, emailEnabled } from "@/lib/email/resend";
import { quizResultsEmail, lang } from "@/lib/email/templates";
import { unsubUrl } from "@/lib/email/unsubscribe";
import { logFunnel, emailKey } from "@/lib/funnel";

/**
 * Fin du quiz : enregistre l'e-mail (newsletter, source « quiz »), puis envoie les 3 idées
 * avec un lien de connexion qui crée le compte et débloque la fiche n°1 (fiche offerte).
 */
export async function quizResults(email: string, ids: string[], answers: Record<string, string>) {
  email = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, error: "email" };
  ids = (ids || []).map(String).slice(0, 3);
  // Essai en local uniquement : une adresse @example.test n'écrit rien en base et n'envoie rien.
  if (process.env.NODE_ENV !== "production" && email.endsWith("@example.test")) return { ok: true, mailed: true };
  const locale = cookies().get("locale")?.value ?? "fr";
  const admin = createAdminClient();

  // 1. Abonné newsletter (comme le Top 10), réactivé s'il s'était désinscrit
  const { error } = await admin.from("newsletter_subscribers").insert({ email, locale, source: "quiz" });
  if (error && error.code === "23505") await admin.from("newsletter_subscribers").update({ unsubscribed_at: null }).ilike("email", email);
  else if (error) console.error("[quiz] subscriber", error.message);
  await logFunnel("email", { path: "/quiz", email, ref: emailKey(email), meta: { via: "quiz" } });

  // 2. Trace du profil pour la suite (relances, analyse) : facultatif, ne bloque jamais
  try {
    await admin.from("app_settings").upsert({ key: `quiz:${email}`, value: JSON.stringify({ answers, ids, at: new Date().toISOString() }), updated_at: new Date().toISOString() });
  } catch {}

  // 3. Lien magique : crée le compte si besoin, puis ouvre la fiche n°1 avec ?unlock=1
  let link: string | null = null;
  try {
    let gen = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (gen.error) {
      const created = await admin.auth.admin.createUser({ email, email_confirm: true });
      if (!created.error || /already/i.test(created.error.message)) gen = await admin.auth.admin.generateLink({ type: "magiclink", email });
    }
    const hash = gen.data?.properties?.hashed_token;
    if (hash && ids[0]) link = `${SITE}/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=magiclink&next=${encodeURIComponent(`/idea/${ids[0]}?unlock=1`)}`;
  } catch (e) { console.error("[quiz] link", e); }

  // 4. E-mail des résultats
  if (emailEnabled()) {
    const ideas = (await Promise.all(ids.map((id) => findIdea(id)))).filter(Boolean).map((i) => ({ id: i!.id, title: i!.title, pitch: i!.pitch, budget: i!.budget, revenue: i!.revenue, sector: i!.sector }));
    try {
      await sendEmail({ to: email, ...quizResultsEmail(lang(locale), SITE, unsubUrl(email), ideas, link), tag: "quiz" });
    } catch (e) { console.error("[quiz] email", e); }
  }
  return { ok: true, mailed: emailEnabled() };
}
