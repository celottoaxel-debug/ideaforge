// Charge un business de l'utilisateur connecté (RLS) avec son idée, son plan recalculé et le prévu vs réel.
import type { SupabaseClient } from "@supabase/supabase-js";
import { findIdea } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf, personalPlan, cleanHyp } from "./model";
import { track, type Metric } from "./track";

export type BusinessRow = {
  id: string; name: string; market: string | null; launch_date: string | null; created_at: string;
  price: number | null; fixed_costs: number | null; budget: number | null; target_clients: number | null;
  assumptions: Record<string, unknown>; idea_id: string | null;
  priorities: { items: { t: string; d: string }[] } | null; priorities_at: string | null;
};
const COLS = "id, name, market, launch_date, created_at, price, fixed_costs, budget, target_clients, assumptions, idea_id, priorities, priorities_at";

export async function listBusinesses(db: SupabaseClient) {
  const { data } = await db.from("businesses").select(COLS).neq("status", "archived").order("created_at");
  return (data ?? []) as BusinessRow[];
}

export async function loadBusiness(db: SupabaseClient, b: BusinessRow) {
  const it = await findIdea(String(b.assumptions?.idea ?? b.idea_id ?? ""));
  if (!it) return null;
  const { dossier } = getDossier(it);
  const h = cleanHyp({ price: b.price, fixed: b.fixed_costs, budget: b.budget, target: b.target_clients, churn: b.assumptions?.churn, cac: b.assumptions?.cac, margin: b.assumptions?.margin }, defaultsOf(dossier, it));
  const plan = personalPlan(dossier, it, h);
  const { data } = await db.from("business_metrics").select("week_start, active_clients, new_clients, revenue, expenses, note").eq("business_id", b.id).order("week_start");
  const metrics = (data ?? []) as Metric[];
  const launch = b.launch_date ?? b.created_at.slice(0, 10);
  return { it, dossier, h, plan, metrics, launch, tracked: track(plan, metrics, launch) };
}
