// Calendrier de 30 jours : le CODE place les créneaux (jours, heures, réseaux, formats, buts) selon la méthode,
// l'IA ne fait qu'écrire le sujet et l'angle de chaque créneau. Fichier pur.
//  - Horaires (heure locale) : 12–13 h et 18–21 h ; meilleurs jours mardi à jeudi.
//  - Mix des buts guidé par les chiffres : manque de clients → plus de vente ; manque de visibilité → plus de partageable.

export type Network = "instagram" | "tiktok" | "linkedin" | "facebook";
export type Format = "reel" | "carrousel" | "story" | "post";
export type Goal = "visibilite" | "confiance" | "vente";
export type Focus = "visibilite" | "vente" | "equilibre";
export type Slot = { day: string; time: string; network: Network; format: Format; goal: Goal };

export const NETWORKS: Network[] = ["instagram", "tiktok", "linkedin", "facebook"];
export const HOURS = [1, 3, 5] as const;
/** Nombre de contenus sur 30 jours selon le temps disponible par semaine. */
export const COUNT_BY_HOURS: Record<number, number> = { 1: 12, 3: 20, 5: 30 };

/** Part de chaque but selon l'orientation (visibilité / confiance / vente). */
const MIX: Record<Focus, [number, number, number]> = {
  visibilite: [0.5, 0.3, 0.2],
  equilibre: [0.4, 0.35, 0.25],
  vente: [0.3, 0.3, 0.4],
};

/** Formats possibles par réseau, du plus fréquent au moins fréquent. */
const FORMATS: Record<Network, Format[]> = {
  instagram: ["reel", "carrousel", "reel", "story", "carrousel"],
  tiktok: ["reel", "reel", "carrousel"],
  linkedin: ["post", "carrousel", "post"],
  facebook: ["post", "reel", "post"],
};

/** Orientation du mix à partir de l'écart prévu / réel (null = pas encore de chiffres). */
export function focusOf(o: { clientsReal: number | null; clientsPlan: number; newPerWeekReal: number | null; newPerWeekPlan: number }): Focus {
  if (o.clientsReal == null || o.newPerWeekReal == null) return "equilibre";
  if (o.newPerWeekPlan > 0 && o.newPerWeekReal < 0.5 * o.newPerWeekPlan) return "visibilite"; // trop peu de monde te découvre
  if (o.clientsReal < 0.9 * o.clientsPlan) return "vente";                                    // on te voit, mais pas assez de clients
  return "equilibre";
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const DAY_ORDER = [2, 3, 4, 1, 5, 6, 0]; // mardi, mercredi, jeudi, lundi, vendredi, samedi, dimanche
const TIMES = ["12:30", "18:30", "12:00", "19:30", "13:00", "20:00"];

export function buildSlots(o: { start: string; networks: Network[]; hours: number; focus: Focus }): Slot[] {
  const n = COUNT_BY_HOURS[o.hours] ?? 12;
  const nets = o.networks.length ? o.networks : (["instagram"] as Network[]);
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(o.start + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + i); return d; });

  // 1) Les jours : semaine par semaine, d'abord mardi à jeudi, puis les autres.
  const weeks: Date[][] = [];
  days.forEach((d, i) => { (weeks[Math.floor(i / 7)] ??= []).push(d); });
  const picked: { d: Date }[] = [];
  let left = n;
  weeks.forEach((w, wi) => {
    const share = Math.round((n * w.length) / 30);
    const want = wi === weeks.length - 1 ? left : Math.min(left, share);
    const order = [...w].sort((a, b) => DAY_ORDER.indexOf(a.getUTCDay()) - DAY_ORDER.indexOf(b.getUTCDay()));
    for (let k = 0; k < want; k++) picked.push({ d: order[k % order.length] });
    left -= want;
  });
  picked.sort((a, b) => a.d.getTime() - b.d.getTime());

  // 2) Les buts : quotas du mix, répartis en alternance (pas 3 contenus « vente » d'affilée).
  const goals: Goal[] = ["visibilite", "confiance", "vente"];
  const share = MIX[o.focus];
  const q = Object.fromEntries(goals.map((g, k) => [g, Math.floor(n * share[k])])) as Record<Goal, number>;
  // Le reste va d'abord au but dominant de l'orientation.
  const byShare = goals.map((g, k) => [g, share[k]] as const).sort((a, b) => b[1] - a[1]).map(([g]) => g);
  for (let r = n - goals.reduce((s2, g) => s2 + q[g], 0), k = 0; r > 0; r--, k++) q[byShare[k % 3]]++;
  const pool: Goal[] = [];
  const total = { ...q };
  const got: Record<Goal, number> = { visibilite: 0, confiance: 0, vente: 0 };
  for (let i = 0; i < n; i++) {
    // Le but le plus « en retard » sur sa part, en évitant de répéter le précédent.
    const late = (g: Goal) => (total[g] * (i + 1)) / n - got[g];
    const order = goals.filter((g) => got[g] < total[g]).sort((x, y) => late(y) - late(x));
    const take = order.find((g) => g !== pool[i - 1]) ?? order[0];
    pool.push(take); got[take]++;
  }

  // 3) Réseaux en rotation, formats selon le réseau ; LinkedIn plutôt à midi.
  const fmtIdx: Record<string, number> = {}, timeIdx: Record<string, number> = {};
  const out: Slot[] = [];
  picked.forEach((p, i) => {
    const network = nets[i % nets.length];
    const list = FORMATS[network];
    const format = list[(fmtIdx[network] = (fmtIdx[network] ?? -1) + 1) % list.length];
    // Heures alternées midi / soir pour chaque réseau ; LinkedIn plutôt à midi.
    let time = network === "linkedin" ? ["12:30", "12:00", "13:00"][(timeIdx[network] = (timeIdx[network] ?? -1) + 1) % 3] : TIMES[(timeIdx[network] = (timeIdx[network] ?? -1) + 1) % TIMES.length];
    const prev = out[out.length - 1];
    if (prev && prev.day === iso(p.d) && (prev.time < "15:00") === (time < "15:00")) time = time < "15:00" ? "18:30" : "12:30";
    out.push({ day: iso(p.d), time, network, format, goal: pool[i] });
  });
  return out;
}
