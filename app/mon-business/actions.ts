"use server";
// Création d'un business depuis le formulaire « Je lance ce business ».
import { redirect } from "next/navigation";
import { _ } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan } from "@/lib/plan";
import { findIdea, shortName } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf, cleanHyp } from "@/lib/business/model";
import { maxBusinesses } from "@/lib/business/settings";

export type FormState = { error?: string };

export async function createBusiness(_prev: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: _("Connecte-toi pour lancer ton business.") };

  const plan = await getPlan();
  const max = maxBusinesses(plan);
  if (max <= 0) return { error: _("« Mon business » est réservé aux membres.") };
  const { count } = await supabase.from("businesses").select("id", { count: "exact", head: true }).neq("status", "archived");
  if ((count ?? 0) >= max) {
    return { error: max === 1
      ? _("Ton offre permet de suivre 1 business à la fois. Archive l'actuel ou passe à l'abonnement mensuel pour en suivre jusqu'à 5.")
      : _("Tu suis déjà {n} business, le maximum de ton offre.", { n: max }) };
  }

  const ideaId = String(fd.get("idea") ?? "");
  const it = await findIdea(ideaId);
  if (!it) return { error: _("Idée introuvable.") };
  const { dossier } = getDossier(it);
  const h = cleanHyp({
    price: fd.get("price"), fixed: fd.get("fixed"), budget: fd.get("budget"), target: fd.get("target"),
    churn: fd.get("churn"), cac: fd.get("cac"), margin: fd.get("margin"),
  }, defaultsOf(dossier, it));

  const name = String(fd.get("name") ?? "").trim().slice(0, 120) || shortName(it.title);
  const market = String(fd.get("market") ?? "").trim().slice(0, 120) || null;
  const date = String(fd.get("launch_date") ?? "");
  const launch_date = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : null;

  // Les 13 idées « vitrine » du code ne sont pas dans la table ideas : on garde alors leur identifiant dans les hypothèses.
  let inDb = false;
  try {
    const { data } = await createAdminClient().from("ideas").select("id").eq("id", it.id).maybeSingle();
    inDb = !!data;
  } catch {}

  const { error } = await supabase.from("businesses").insert({
    user_id: user.id,
    idea_id: inDb ? it.id : null,
    name, market, launch_date,
    price: h.price, fixed_costs: h.fixed, budget: h.budget, target_clients: h.target,
    assumptions: { idea: it.id, churn: h.churn, cac: h.cac, margin: h.margin },
  });
  if (error) {
    console.error("[mon-business] insert", error.message);
    return { error: _("Impossible d'enregistrer ton business pour le moment. Réessaie dans un instant.") };
  }
  redirect("/mon-business?nouveau=1");
}
