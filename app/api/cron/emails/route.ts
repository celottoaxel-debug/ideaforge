import { NextResponse } from "next/server";
import { runNurture, runWeeklyDrop, runDailyIdea } from "@/lib/email/flows";
import { emailEnabled } from "@/lib/email/resend";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Tous les jours (voir vercel.json) : relances J+1 / J+3 / J+7 des inscrits gratuits.
// Le lundi en plus : drop hebdo aux abonnés de la newsletter. Les autres jours : l'idée du jour aux inscrits « daily ».
// Nécessite : CRON_SECRET, RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY.
// Test manuel : /api/cron/emails?drop=1 avec l'en-tête Authorization: Bearer <CRON_SECRET>.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  // Statistiques de visite : on ne garde que 13 mois (voir la politique de confidentialité).
  try { await createAdminClient().from("page_views").delete().lt("created_at", new Date(Date.now() - 395 * 86_400_000).toISOString()); } catch {}
  try { await createAdminClient().from("funnel_events").delete().lt("created_at", new Date(Date.now() - 395 * 86_400_000).toISOString()); } catch {}

  // Blog : tâche Vercel séparée (/api/cron/blog, 7 h UTC), voir vercel.json.
  // Instagram : publication automatique désactivée le 08/12/2026 (Meta verrouillait le compte). Publication à la main depuis /admin/instagram.

  if (!emailEnabled()) return NextResponse.json({ skipped: true, reason: "missing RESEND_API_KEY" });

  const url = new URL(request.url);
  const nurture = await runNurture();
  const isMonday = new Date().getUTCDay() === 1;
  const drop = isMonday || url.searchParams.get("drop") === "1" ? await runWeeklyDrop() : "pas lundi";

  // Idée du jour : inscrits « daily », du mardi au dimanche. Test manuel : ?daily=1.
  let daily: number | string = "erreur";
  try { daily = await runDailyIdea(url.searchParams.get("daily") === "1"); } catch (e) { console.error("[email] daily", e); }

  return NextResponse.json({ ok: true, nurture, drop, daily });
}
