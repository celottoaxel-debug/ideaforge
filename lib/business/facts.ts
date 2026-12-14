// Données réelles d'un business, résumées pour l'IA (priorités du tableau de bord et point hebdo).
// Uniquement des chiffres saisis par l'utilisateur ou calculés par engine.ts.
import type { BusinessRow, loadBusiness } from "./load";

type Loaded = NonNullable<Awaited<ReturnType<typeof loadBusiness>>>;

export const AI_LANG: Record<string, string> = { fr: "en français, en tutoyant", en: "in English, informal \"you\"", es: "en español, tuteando" };

export const AI_RULES = "Règles : n'invente AUCUN chiffre (utilise seulement ceux ci-dessus) ; aucune promesse de revenus ; phrases simples, sans jargon ni tiret cadratin.";

export function businessFacts(b: BusinessRow, x: Loaded) {
  const { it, dossier, h, tracked: t, metrics } = x;
  const k = t.kpi;
  const r = (v: number | null) => (v == null ? "pas encore saisi" : String(Math.round(v)));
  return [
    `Business : ${b.name}${b.market ? ` (marché : ${b.market})` : ""}. Idée de départ : ${it.title}.`,
    dossier.persona ? `Client idéal : ${dossier.persona}. Problème payé : ${dossier.pain}.` : "",
    `Hypothèses : prix moyen ${h.price} €, coûts fixes ${h.fixed} €/mois, budget ${h.budget} €, objectif ${h.target} clients à 12 mois, coût d'acquisition ${h.cac} €.`,
    `Mois en cours depuis le lancement : ${t.current + 1}. Semaines saisies : ${metrics.length}.`,
    `Clients actifs : réel ${r(k.clients.real)}, prévu ${Math.round(k.clients.plan)}.`,
    `Chiffre d'affaires du mois : réel ${r(k.revenue.real)} €, prévu sur la même période ${Math.round(k.revenue.plan)} €.`,
    `Trésorerie (départ = −budget) : réelle ${r(k.cash.real)} €, prévue ${Math.round(k.cash.plan)} €.`,
    `Premier mois rentable prévu : ${k.breakEven.plan ?? "après 24 mois"}.`,
    metrics.slice(-4).map((m) => `Semaine du ${m.week_start} : ${m.active_clients} clients actifs, ${m.new_clients} nouveaux, CA ${m.revenue} €, dépenses ${m.expenses} €${m.note ? `. Note : ${m.note}` : ""}`).join("\n"),
    (it.steps ?? []).length ? `Feuille de route de l'idée :\n${(it.steps ?? []).map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "",
    dossier.channels.length ? `Canaux d'acquisition conseillés : ${dossier.channels.map((c) => c[0]).join(", ")}.` : "",
  ].filter(Boolean).join("\n");
}
