// Démo de « Mon business » pour les non-membres : la fiche exemple, ses hypothèses du dossier,
// et des chiffres hebdo D'EXEMPLE (affichés comme tels), pour montrer à quoi sert le tableau de bord.
import { IDEAS } from "@/lib/ideas";
import { SAMPLE_IDEA_ID } from "@/lib/sample";
import { findIdea } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf, personalPlan } from "./model";
import { track, mondayOf, type Metric } from "./track";

export async function demoBusiness() {
  const it = (await findIdea(SAMPLE_IDEA_ID)) ?? IDEAS[0];
  const { dossier } = getDossier(it);
  const h = defaultsOf(dossier, it);
  const plan = personalPlan(dossier, it, h);
  // Lancement il y a 3 mois, le 1er du mois.
  const now = new Date();
  const launch = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 3, 1)).toISOString().slice(0, 10);
  const metrics: Metric[] = [];
  const end = mondayOf(now);
  for (let d = new Date(launch + "T12:00:00"); d.toISOString().slice(0, 10) <= end; d.setDate(d.getDate() + 7)) {
    const mi = (d.getFullYear() - Number(launch.slice(0, 4))) * 12 + d.getMonth() - (Number(launch.slice(5, 7)) - 1);
    const ratio = 0.8 + 0.05 * Math.sin(metrics.length); // un peu sous le plan : c'est l'intérêt du tableau de bord
    metrics.push({
      week_start: mondayOf(d), active_clients: Math.round(plan.active[mi] * ratio), new_clients: Math.max(0, Math.round((plan.news[mi] / 4.3) * ratio)),
      revenue: Math.round((plan.mrr[mi] / 4.3) * ratio), expenses: Math.round((h.fixed + plan.news[mi] * h.cac) / 4.3), note: null,
    });
  }
  return { it, dossier, h, plan, metrics, launch, tracked: track(plan, metrics, launch) };
}
