// « Idée du jour » et « tendances de la semaine » : le rendez-vous quotidien d'IdeaForge.
// Tout vient des vraies données du catalogue (idées découvertes chaque matin par le moteur, voir lib/discover.ts).
import { allIdeas } from "@/lib/seo";
import { IDEAS } from "@/lib/ideas";
import { parisToday } from "@/lib/advent";
import type { Idea } from "@/lib/types";

const DAY = 86_400_000;

/** Numéro du jour (heure de Paris) : change à minuit à Paris, identique pour tout le monde. */
export function dayNumber() {
  const t = parisToday();
  return Math.floor(Date.UTC(t.year, t.month - 1, t.day) / DAY);
}

/** Date du jour en toutes lettres, dans la langue du visiteur. */
export function todayLabel(locale: string) {
  const tag = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : "fr-FR";
  return new Date().toLocaleDateString(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}

export type DailyPick = { idea: Idea; fresh: boolean; others: Idea[] };

/**
 * L'idée du jour : la plus récente découverte par le moteur dans les dernières 36 h (fresh = true),
 * sinon une idée du catalogue qui tourne chaque jour. `others` = les autres idées repérées aujourd'hui.
 */
export async function dailyPick(list?: Idea[]): Promise<DailyPick> {
  const ideas = list ?? (await allIdeas());
  const since = Date.now() - 36 * 3_600_000;
  const recent = ideas
    .filter((i) => i.is_ai && i.created_at && +new Date(i.created_at) > since)
    .sort((a, b) => +new Date(b.created_at!) - +new Date(a.created_at!));
  if (recent.length) return { idea: recent[0], fresh: true, others: recent.slice(1, 4) };
  const pool = IDEAS.filter((i) => i.pitch && i.budget);
  const idea = pool[dayNumber() % pool.length] ?? IDEAS[0];
  return { idea, fresh: false, others: [] };
}

export type Trend = { sector: string; count: number; ideas: Idea[] };

/** Secteurs où le moteur a trouvé le plus d'idées ces 7 derniers jours (les « niches qui montent »). */
export async function weekTrends(list?: Idea[]): Promise<{ total: number; trends: Trend[]; latest: Idea[] }> {
  const ideas = list ?? (await allIdeas());
  const since = Date.now() - 7 * DAY;
  const week = ideas
    .filter((i) => i.is_ai && i.created_at && +new Date(i.created_at) > since)
    .sort((a, b) => +new Date(b.created_at!) - +new Date(a.created_at!));
  const by = new Map<string, Idea[]>();
  for (const i of week) by.set(i.sector, [...(by.get(i.sector) ?? []), i]);
  const trends = [...by.entries()]
    .map(([sector, l]) => ({ sector, count: l.length, ideas: l.slice(0, 3) }))
    .sort((a, b) => b.count - a.count);
  return { total: week.length, trends, latest: week.slice(0, 9) };
}
