// Plan personnalisé d'un business : on reprend le dossier de l'idée (engine.ts) et on remplace
// ses hypothèses par celles de l'utilisateur. Fichier pur : utilisable côté serveur ET dans le navigateur.
import { type Dossier, type IdeaLike, arpu, budgetOf, scenarios, firstMonth } from "@/lib/dossier/engine";

/** Les chiffres que l'utilisateur ajuste. */
export type Hyp = {
  price: number;   // prix moyen d'une vente (€) : par mois (abonnement) ou par prestation (activité locale)
  fixed: number;   // coûts fixes mensuels (€)
  budget: number;  // budget de départ (€)
  target: number;  // clients actifs visés à 12 mois
  churn: number;   // % de clients perdus par mois
  cac: number;     // coût pour gagner un client (€)
  margin: number;  // marge brute (%)
};

/** Prix moyen d'une vente dans le dossier (mix des 3 offres). */
export function basePrice(d: Dossier) {
  return arpu(d) / (d.kind === "local" ? d.freq ?? 1 : 1);
}

/** Hypothèses du dossier, pour pré-remplir le formulaire. */
export function defaultsOf(d: Dossier, it: IdeaLike): Hyp {
  return {
    price: Math.round(basePrice(d) * 100) / 100,
    fixed: Math.round(d.fixed),
    budget: budgetOf(it),
    target: Math.round(d.target),
    churn: d.churn,
    cac: Math.round(d.cac),
    margin: d.margin,
  };
}

/** Le dossier avec les hypothèses de l'utilisateur (les 3 offres gardent leurs écarts de prix). */
export function personalDossier(d: Dossier, h: Hyp): Dossier {
  const base = basePrice(d);
  const k = base > 0 ? h.price / base : 1;
  return {
    ...d,
    tiers: d.tiers.map(([n, p, c]) => [n, Math.round(p * k * 100) / 100, c]),
    fixed: h.fixed, target: Math.max(1, h.target), churn: h.churn, cac: h.cac, margin: h.margin,
  };
}

/** Scénario réaliste recalculé avec engine.ts, et les chiffres clés qu'on en tire. */
export function personalPlan(d: Dossier, it: IdeaLike, h: Hyp) {
  const pd = personalDossier(d, h);
  const sc = scenarios(pd, it).find((s) => s.key === "realiste")!;
  // engine.ts part du budget de la fiche : on décale la trésorerie pour partir du budget de l'utilisateur.
  const shift = budgetOf(it) - h.budget;
  const cash = sc.cash.map((c) => c + shift);
  return {
    months: sc.active.length,
    active: sc.active, news: sc.news, mrr: sc.mrr, profit: sc.profit, cash,
    clients12: sc.active[11],
    revenue12: sc.mrr[11],
    breakEven: firstMonth(sc.profit, (p) => p >= 0),   // 1er mois rentable (null = pas sur 24 mois)
    cashLow: Math.min(...cash),                          // point le plus bas de la trésorerie
  };
}

/** Contrôle des valeurs reçues du formulaire (jamais de confiance au navigateur). */
export function cleanHyp(raw: Partial<Record<keyof Hyp, unknown>>, fallback: Hyp): Hyp {
  const num = (v: unknown, def: number, min: number, max: number) => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".").replace(/\s/g, ""));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  return {
    price: num(raw.price, fallback.price, 0, 1_000_000),
    fixed: num(raw.fixed, fallback.fixed, 0, 10_000_000),
    budget: num(raw.budget, fallback.budget, 0, 100_000_000),
    target: Math.round(num(raw.target, fallback.target, 1, 10_000_000)),
    churn: num(raw.churn, fallback.churn, 0, 100),
    cac: num(raw.cac, fallback.cac, 0, 1_000_000),
    margin: num(raw.margin, fallback.margin, 0, 100),
  };
}
