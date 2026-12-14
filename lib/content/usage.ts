// Compteur d'appels IA du plan de contenu (mois calendaire). Lecture : client de l'utilisateur (RLS) ;
// écriture : uniquement le serveur (clé admin), l'utilisateur ne peut pas effacer son compteur.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentLimitsOf } from "@/lib/business/settings";

export const monthStart = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
export const nextMonthStart = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));

export async function contentUsage(db: SupabaseClient, plan: string | null) {
  const { data } = await db.from("content_ai_usage").select("kind").gte("created_at", monthStart());
  const rows = (data ?? []) as { kind: string }[];
  const used = { plan: rows.filter((r) => r.kind === "plan").length, regen: rows.filter((r) => r.kind === "regen").length, all: rows.length };
  const lim = contentLimitsOf(plan);
  return {
    used, lim,
    plansLeft: Math.max(0, lim.plansPerMonth - used.plan),
    regensLeft: Math.max(0, lim.regensPerMonth - used.regen),
    callsLeft: Math.max(0, lim.aiCallsPerMonth - used.all),
  };
}

export async function logUsage(userId: string, kind: "plan" | "detail" | "regen", itemId?: string) {
  const { error } = await createAdminClient().from("content_ai_usage").insert({ user_id: userId, kind, item_id: itemId ?? null });
  if (error) console.error("[contenu] usage", error.message);
}
