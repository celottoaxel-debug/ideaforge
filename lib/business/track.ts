// Prévu vs réel : on range les chiffres de la semaine par mois depuis le lancement et on les compare
// au plan recalculé (personalPlan). Fichier pur. Aucun chiffre inventé : tout vient des saisies ou d'engine.ts.
import type { personalPlan } from "./model";

export type Metric = { week_start: string; active_clients: number; new_clients: number; revenue: number; expenses: number; note?: string | null };
type Plan = ReturnType<typeof personalPlan>;

const ym = (d: string) => { const [y, m] = d.slice(0, 10).split("-").map(Number); return y * 12 + (m - 1); };
/** Numéro du mois (0 = mois du lancement). */
export const monthIndex = (launch: string, d: string) => ym(d) - ym(launch);

/** Lundi de la semaine d'une date (AAAA-MM-JJ). */
export function mondayOf(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function track(plan: Plan, metrics: Metric[], launch: string, today = new Date().toISOString().slice(0, 10)) {
  const N = 12;
  const rows = [...metrics].sort((a, b) => a.week_start.localeCompare(b.week_start)).map((m) => ({
    ...m, active_clients: Number(m.active_clients), new_clients: Number(m.new_clients), revenue: Number(m.revenue), expenses: Number(m.expenses),
    mi: Math.max(0, monthIndex(launch, m.week_start)),
  }));
  const cur = Math.min(plan.months - 1, Math.max(0, monthIndex(launch, today)));
  const lastMonth = rows.length ? Math.min(plan.months - 1, rows[rows.length - 1].mi) : -1;

  // Réel par mois (null = pas de saisie ce mois-là).
  const months = Array.from({ length: plan.months }, (_, i) => {
    const w = rows.filter((r) => r.mi === i);
    if (!w.length) return null;
    return { weeks: w.length, active: w[w.length - 1].active_clients, revenue: w.reduce((s, r) => s + r.revenue, 0), expenses: w.reduce((s, r) => s + r.expenses, 0) };
  });
  // Trésorerie réelle, même convention que le plan : on part de −budget, + (chiffre d'affaires − dépenses).
  const startCash = plan.cash[0] - plan.profit[0];
  let acc = startCash;
  const realCash = months.map((m) => (acc += m ? m.revenue - m.expenses : 0));

  // Séries du graphique (12 mois) : le réel s'arrête au dernier mois saisi.
  const upTo = Math.min(N, lastMonth + 1);
  let lastActive = 0;
  const realActive: number[] = [], realRevenue: number[] = [];
  for (let i = 0; i < upTo; i++) {
    if (months[i]) lastActive = months[i]!.active;
    realActive.push(lastActive);
    // Le mois en cours n'est pas terminé : son chiffre d'affaires partiel ferait croire à une chute.
    if (i < cur) realRevenue.push(months[i]?.revenue ?? 0);
  }

  // Chiffres clés
  const last = rows[rows.length - 1];
  const lm = last ? Math.min(plan.months - 1, last.mi) : cur;
  const curM = months[cur];
  const daysInMonth = (() => { const [y, m] = today.split("-").map(Number); return new Date(y, m, 0).getDate(); })();
  const planRevenueSoFar = plan.mrr[cur] * Math.min(1, ((curM?.weeks ?? 0) * 7) / daysInMonth);
  // Un mois ne compte que s'il est terminé et presque entièrement saisi (3 semaines ou plus).
  const realBreakEven = months.findIndex((m, i) => i < cur && m && m.weeks >= 3 && m.revenue - m.expenses >= 0);

  return {
    hasData: rows.length > 0,
    lastWeek: last?.week_start ?? null,
    lastActive: last?.active_clients ?? 0,
    current: cur,
    kpi: {
      clients: { real: last ? last.active_clients : null, plan: plan.active[lm] },
      revenue: { real: curM ? curM.revenue : null, plan: planRevenueSoFar, planMonth: plan.mrr[cur], weeks: curM?.weeks ?? 0 },
      cash: { real: rows.length ? realCash[lm] : null, plan: plan.cash[lm] },
      breakEven: { plan: plan.breakEven, real: realBreakEven >= 0 ? realBreakEven + 1 : null, monthNow: cur + 1 },
    },
    chart: {
      planActive: plan.active.slice(0, N), planRevenue: plan.mrr.slice(0, N),
      realActive, realRevenue,
    },
  };
}
export type Tracked = ReturnType<typeof track>;
