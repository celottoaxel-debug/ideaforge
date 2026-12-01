// Calendrier de l'Avent IdeaForge : une idée de business par jour du 1er au 24 décembre.
// Les 24 idées sont tirées une fois (les meilleures, secteurs variés) puis figées pour tout le mois.
// Seules les cases déjà ouvertes (jour passé ou du jour) sont envoyées au navigateur : pas de triche possible.
import type { Idea } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreIdea } from "@/lib/score";
import { clip } from "@/lib/seo";

export type AdventDay = { day: number; open: boolean; id?: string; title?: string; sector?: string; pitch?: string; steps?: string[] };

/** Date du jour à Paris. */
export function parisToday() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { year: g("year"), month: g("month"), day: g("day") };
}

async function pickIds(year: number): Promise<string[]> {
  const admin = createAdminClient();
  const key = `advent_${year}`;
  const { data: saved } = await admin.from("app_settings").select("value").eq("key", key).maybeSingle();
  try { const ids = JSON.parse((saved?.value as string) || "[]"); if (Array.isArray(ids) && ids.length === 24) return ids; } catch {}
  const { data } = await admin.from("ideas").select("*").eq("locale", "fr").limit(1000);
  const ideas = ((data ?? []) as Idea[]).filter((i) => i.pitch && (i.steps?.length ?? 0) >= 2).sort((a, b) => scoreIdea(b).score - scoreIdea(a).score);
  // Tour par tour sur les secteurs, pour varier les idées d'un jour à l'autre
  const bySector = new Map<string, Idea[]>();
  for (const i of ideas) bySector.set(i.sector || "Autre", [...(bySector.get(i.sector || "Autre") ?? []), i]);
  const queues = [...bySector.values()];
  const ids: string[] = [];
  while (ids.length < 24 && queues.some((q) => q.length)) for (const q of queues) { const i = q.shift(); if (i && ids.length < 24) ids.push(i.id); }
  if (ids.length === 24) await admin.from("app_settings").upsert({ key, value: JSON.stringify(ids), updated_at: new Date().toISOString() }, { onConflict: "key" });
  return ids;
}

/** Les 24 cases ; `null` hors du mois de décembre. */
export async function adventDays(): Promise<{ today: number; days: AdventDay[] } | null> {
  const { year, month, day } = parisToday();
  if (month !== 12) return null;
  const ids = await pickIds(year);
  if (ids.length < 24) return null;
  const today = Math.min(day, 24);
  const openIds = ids.slice(0, today);
  const { data } = await createAdminClient().from("ideas").select("id, title, sector, pitch, steps").in("id", openIds);
  const byId = new Map(((data ?? []) as Idea[]).map((i) => [i.id, i]));
  const days = ids.map((id, n): AdventDay => {
    const d = n + 1;
    const it = d <= today ? byId.get(id) : undefined;
    if (!it) return { day: d, open: false };
    return { day: d, open: true, id: it.id, title: it.title, sector: it.sector, pitch: clip(it.pitch || "", 170), steps: (it.steps || []).slice(0, 2).map((s) => clip(s, 120)) };
  });
  return { today, days };
}
