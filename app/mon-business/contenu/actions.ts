"use server";
// « Créer mon plan du mois » : le code place les créneaux, UN appel IA écrit les sujets. Aucune publication sur les réseaux.
import { redirect } from "next/navigation";
import { _ } from "@/lib/tr";
import { getLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { listBusinesses, loadBusiness } from "@/lib/business/load";
import { buildSlots, focusOf, NETWORKS, HOURS, type Network } from "@/lib/content/schedule";
import { writeCalendar } from "@/lib/content/generate";
import { contentUsage, logUsage, nextMonthStart } from "@/lib/content/usage";
import { writeDetail } from "@/lib/content/detail";

export type PlanState = { error?: string };

export async function createContentPlan(_prev: PlanState, fd: FormData): Promise<PlanState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi d'abord.") };
  const plan = await getPlan();
  const u = await contentUsage(supabase, plan);
  if (u.lim.plansPerMonth <= 0) return { error: _("« Mon plan de contenu » est réservé aux membres.") };
  if (u.plansLeft <= 0) {
    return { error: _("Tu as utilisé le plan de contenu de ce mois-ci. Le prochain est disponible le {d}.", { d: nextMonthStart().toLocaleDateString() }) };
  }
  if (u.callsLeft <= 0) {
    return { error: _("Tu as atteint la limite d'utilisation de l'IA ce mois-ci (garde-fou anti-abus). Elle se recharge le {d}.", { d: nextMonthStart().toLocaleDateString() }) };
  }

  const b = (await listBusinesses(supabase)).find((x) => x.id === String(fd.get("business") ?? ""));
  if (!b) return { error: _("Business introuvable.") };
  const networks = fd.getAll("networks").map(String).filter((n): n is Network => (NETWORKS as string[]).includes(n));
  if (!networks.length) return { error: _("Choisis au moins un réseau.") };
  const hours = Number(fd.get("hours"));
  if (!(HOURS as readonly number[]).includes(hours)) return { error: _("Choisis le temps que tu as par semaine.") };

  const x = await loadBusiness(supabase, b);
  if (!x) return { error: _("Idée introuvable.") };
  const t = x.tracked;
  const recent = x.metrics.slice(-4);
  const focus = focusOf({
    clientsReal: t.kpi.clients.real, clientsPlan: t.kpi.clients.plan,
    newPerWeekReal: recent.length ? recent.reduce((s, m) => s + Number(m.new_clients), 0) / recent.length : null,
    newPerWeekPlan: x.plan.news[t.current] / 4.33,
  });
  const locale = getLocale();
  const start = new Date().toISOString().slice(0, 10);
  const slots = buildSlots({ start, networks, hours, focus });

  let items;
  try {
    items = (await writeCalendar(b, x, slots, focus, locale)).filter((i) => i.title);
    if (items.length < slots.length * 0.8) throw new Error(`calendrier incomplet (${items.length}/${slots.length})`);
  } catch (e) {
    console.error("[contenu] plan", e);
    return { error: _("L'IA n'a pas pu préparer ton calendrier. Réessaie dans un instant.") };
  }
  await logUsage(user.id, "plan");

  const { data: row, error } = await supabase.from("content_plans")
    .insert({ business_id: b.id, user_id: user.id, start_date: start, networks, hours_per_week: hours, focus, locale })
    .select("id").single();
  if (error || !row) {
    console.error("[contenu] insert plan", error?.message);
    return { error: _("Impossible d'enregistrer ton plan pour le moment. Réessaie dans un instant.") };
  }
  const { error: e2 } = await supabase.from("content_items").insert(items.map((i) => ({
    plan_id: row.id, user_id: user.id, day: i.day, time: i.time, network: i.network, format: i.format, goal: i.goal, title: i.title, angle: i.angle,
  })));
  if (e2) {
    console.error("[contenu] insert items", e2.message);
    await supabase.from("content_plans").delete().eq("id", row.id);
    return { error: _("Impossible d'enregistrer ton plan pour le moment. Réessaie dans un instant.") };
  }
  redirect(`/mon-business/contenu?b=${b.id}`);
}

// ---------- Détail à la demande / régénérer / statut ----------
export type DetailResult = { detail?: import("@/lib/content/detail").Detail; error?: string; regensLeft?: number | null };

export async function detailItem(itemId: string, regen: boolean): Promise<DetailResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi d'abord.") };
  const { data: item } = await supabase.from("content_items").select("id, plan_id, day, time, network, format, goal, title, angle, detail").eq("id", itemId).maybeSingle();
  if (!item) return { error: _("Contenu introuvable.") };
  if (item.detail && !regen) return { detail: item.detail as DetailResult["detail"] };

  const plan = await getPlan();
  const u = await contentUsage(supabase, plan);
  if (u.callsLeft <= 0) return { error: _("Tu as atteint la limite d'utilisation de l'IA ce mois-ci. Elle se recharge le {d}.", { d: nextMonthStart().toLocaleDateString() }) };
  if (regen && u.regensLeft <= 0) return { error: _("Tu as utilisé tes {n} régénérations de ce mois-ci. Elles se rechargent le {d}.", { n: u.lim.regensPerMonth, d: nextMonthStart().toLocaleDateString() }) };

  const { data: cp } = await supabase.from("content_plans").select("business_id, locale").eq("id", item.plan_id).maybeSingle();
  const b = cp && (await listBusinesses(supabase)).find((y) => y.id === cp.business_id);
  const x = b && (await loadBusiness(supabase, b));
  if (!b || !x) return { error: _("Business introuvable.") };
  const { data: order } = await supabase.from("content_items").select("id").eq("plan_id", item.plan_id).order("day").order("time");
  const index = Math.max(0, (order ?? []).findIndex((o) => o.id === item.id));

  let detail;
  try {
    detail = await writeDetail(b, x, item, index, cp!.locale || getLocale());
  } catch (e) {
    console.error("[contenu] detail", e);
    return { error: _("L'IA n'a pas pu écrire ce contenu. Réessaie dans un instant.") };
  }
  await logUsage(user.id, regen ? "regen" : "detail", item.id);
  await supabase.from("content_items").update({ detail, detail_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", item.id);
  return { detail, regensLeft: Number.isFinite(u.lim.regensPerMonth) ? u.regensLeft - (regen ? 1 : 0) : null };
}

export async function setItemStatus(itemId: string, status: string): Promise<{ ok: boolean }> {
  if (!["a_faire", "tourne", "publie"].includes(status)) return { ok: false };
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("content_items").update({ status, updated_at: new Date().toISOString() }).eq("id", itemId);
  return { ok: !error };
}
