// Quiz « Quelle idée de business est faite pour toi ? »
// 6 questions en un clic, puis les 3 idées du catalogue qui collent le mieux au profil.
// Le calcul se fait côté navigateur sur une liste légère (QuizIdea) préparée côté serveur.

export type QuizIdea = {
  id: string;
  title: string;
  sector: string;
  pitch: string | null;
  budget: string;
  budgetMin: number;
  difficulty: number;
  revenue: string | null;
  delai: string | null;
  score: number;
  mrr12: string;
  online: boolean;
  tags: string[];
  /** Textes affichés (traduits), les autres champs servent au calcul. */
  view?: { title: string; sector: string; pitch: string | null; budget: string };
};

export type Answer = { q: string; v: string };

export const QUESTIONS: { id: string; q: string; sub?: string; options: { v: string; label: string; emoji: string }[] }[] = [
  {
    id: "budget",
    q: "Combien peux-tu investir pour démarrer ?",
    options: [
      { v: "1000", label: "Moins de 1 000 €", emoji: "🪙" },
      { v: "5000", label: "1 000 à 5 000 €", emoji: "💶" },
      { v: "15000", label: "5 000 à 15 000 €", emoji: "💰" },
      { v: "999999", label: "Plus de 15 000 €", emoji: "🏦" },
    ],
  },
  {
    id: "time",
    q: "Combien de temps peux-tu y consacrer ?",
    options: [
      { v: "evenings", label: "Le soir et le week-end", emoji: "🌙" },
      { v: "half", label: "Un mi-temps", emoji: "🕐" },
      { v: "full", label: "Je peux m'y mettre à fond", emoji: "🚀" },
    ],
  },
  {
    id: "skill",
    q: "Ce que tu fais le mieux ?",
    options: [
      { v: "people", label: "Parler aux gens, vendre, rendre service", emoji: "🤝" },
      { v: "create", label: "Créer du contenu, du design, une marque", emoji: "🎨" },
      { v: "tech", label: "La tech, l'IA, les outils", emoji: "🤖" },
      { v: "none", label: "Rien de spécial, je veux apprendre", emoji: "🌱" },
    ],
  },
  {
    id: "format",
    q: "Tu te vois plutôt…",
    options: [
      { v: "online", label: "100 % en ligne, depuis ton ordi", emoji: "💻" },
      { v: "local", label: "Sur le terrain, avec des clients près de chez toi", emoji: "📍" },
      { v: "any", label: "Peu importe", emoji: "🤷" },
    ],
  },
  {
    id: "goal",
    q: "Ton objectif ?",
    options: [
      { v: "side", label: "Un complément de revenu", emoji: "➕" },
      { v: "replace", label: "Remplacer mon salaire", emoji: "🔁" },
      { v: "big", label: "Construire une vraie boîte qui grandit", emoji: "📈" },
    ],
  },
  {
    id: "speed",
    q: "Tu veux tes premiers clients…",
    options: [
      { v: "fast", label: "Le plus vite possible", emoji: "⚡" },
      { v: "normal", label: "D'ici quelques mois, ça me va", emoji: "📅" },
      { v: "long", label: "Je vise le long terme", emoji: "🌳" },
    ],
  },
];

const has = (it: QuizIdea, ...k: string[]) => {
  const hay = [it.sector, ...(it.tags || [])].join(" ").toLowerCase();
  return k.some((x) => hay.includes(x));
};
const fastLaunch = (it: QuizIdea) => /jour|semaine|1[–-]2 mois|1 mois/i.test(it.delai || "");

/** Note d'adéquation d'une idée à un profil (plus haut = mieux). */
export function fit(it: QuizIdea, a: Record<string, string>): number {
  let s = it.score * 0.5;
  const max = Number(a.budget || 999999);
  const bm = it.budgetMin || 0;
  if (bm <= max) s += 30; else s -= bm > max * 3 ? 80 : 40;

  if (a.time === "evenings") s += it.difficulty <= 1 ? 18 : it.difficulty === 2 ? 6 : -18;
  if (a.time === "half") s += it.difficulty <= 2 ? 10 : -4;
  if (a.time === "full") s += it.difficulty >= 2 ? 8 : 0;

  if (a.skill === "people") s += has(it, "services", "local", "conciergerie", "coaching", "artisanat", "événementiel", "restauration", "bien-être") ? 24 : has(it, "b2b") ? 6 : -4;
  if (a.skill === "create") s += has(it, "marketing", "créateur", "contenu", "e-commerce", "design", "marque", "vidéo") ? 24 : -4;
  if (a.skill === "tech") s += has(it, "saas", "ia", "tech", "api", "no-code", "automatisation") ? 24 : -6;
  if (a.skill === "none") s += it.difficulty <= 1 ? 16 : it.difficulty === 2 ? 4 : -14;

  if (a.format === "online") s += it.online ? 18 : -22;
  if (a.format === "local") s += it.online ? -18 : 20;

  if (a.goal === "side") s += it.difficulty <= 2 && bm <= 5000 ? 12 : -4;
  if (a.goal === "replace") s += has(it, "récurrent", "abonnement", "b2b") ? 12 : 4;
  if (a.goal === "big") s += has(it, "scalable", "saas", "récurrent", "plateforme", "marketplace") ? 18 : -6;

  if (a.speed === "fast") s += fastLaunch(it) ? 14 : it.difficulty >= 3 ? -14 : 0;
  if (a.speed === "long") s += it.difficulty >= 2 ? 6 : 0;
  return s;
}

/** Les 3 meilleures idées pour le profil, en évitant 3 fois le même secteur. */
export function match(ideas: QuizIdea[], a: Record<string, string>): QuizIdea[] {
  const ranked = [...ideas].map((it) => ({ it, s: fit(it, a) })).sort((x, y) => y.s - x.s);
  const out: QuizIdea[] = [];
  const sectors: Record<string, number> = {};
  for (const { it } of ranked) {
    if ((sectors[it.sector] || 0) >= 2) continue;
    out.push(it);
    sectors[it.sector] = (sectors[it.sector] || 0) + 1;
    if (out.length === 3) break;
  }
  return out;
}

/** Pourcentage d'adéquation affiché (entre 72 et 98, lisible et cohérent avec l'ordre). */
export function matchPercent(rank: number, ideaScore: number): number {
  return Math.max(72, Math.min(98, Math.round(96 - rank * 5 + (ideaScore - 70) / 6)));
}
