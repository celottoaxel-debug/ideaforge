// Nombre de contenus prévus cette semaine (lundi → dimanche) dans le dernier plan d'un business.
import type { SupabaseClient } from "@supabase/supabase-js";
import { mondayOf } from "@/lib/business/track";

export async function contentThisWeek(db: SupabaseClient, businessId: string) {
  const { data: cp } = await db.from("content_plans").select("id").eq("business_id", businessId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!cp) return null; // pas encore de plan
  const mon = mondayOf();
  const d = new Date(mon + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 6);
  const { count } = await db.from("content_items").select("id", { count: "exact", head: true }).eq("plan_id", cp.id).gte("day", mon).lte("day", d.toISOString().slice(0, 10));
  return count ?? 0;
}
