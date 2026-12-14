// UN appel IA (modèle économique) pour écrire le sujet et l'angle de chaque créneau du calendrier.
// Le contenu part des données du business de l'utilisateur, pas d'un générateur générique.
import { askClaude, extractJsonArray } from "@/lib/anthropic";
import { BUSINESS_AI_MODEL } from "@/lib/business/settings";
import { businessFacts, AI_LANG } from "@/lib/business/facts";
import type { BusinessRow, loadBusiness } from "@/lib/business/load";
import type { Slot, Focus } from "./schedule";

type Loaded = NonNullable<Awaited<ReturnType<typeof loadBusiness>>>;

export const HOOK_TYPES = "chiffre choc, contre-intuitif, « personne ne le fait », toi face à ta cible, liste, erreur, démonstration, duel";

/** Ce que le dossier de l'idée dit du client, de l'offre et du marché (pour des contenus propres à CE business). */
export function dossierFacts(x: Loaded) {
  const d = x.dossier;
  return [
    d.example ? `Exemple concret d'utilisation : ${d.example}` : "",
    d.tiers.length ? `Offres : ${d.tiers.map((t) => `${t[0]} ${t[1]} €${d.unit ?? ""} (${t[2]})`).join(" ; ")}.` : "",
    d.comps.length ? `Concurrents : ${d.comps.map((c) => `${c[0]} (${c[1]}, point faible : ${c[3]})`).join(" ; ")}.` : "",
    d.facts.length ? `Chiffres du marché (sources du dossier) : ${d.facts.map((f) => `${f[0]} ${f[1]}`).join(" ; ")}.` : "",
  ].filter(Boolean).join("\n");
}

const GOAL_TXT: Record<string, string> = { visibilite: "visibilité (contenu partageable qui fait découvrir)", confiance: "confiance (preuve, coulisses, méthode)", vente: "vente (présenter l'offre, lever une objection)" };
const FOCUS_TXT: Record<Focus, string> = {
  visibilite: "Peu de nouveaux clients par rapport au plan : trop peu de monde découvre le business, on met l'accent sur le contenu partageable.",
  vente: "Le business est vu mais les clients sont sous le plan : on met l'accent sur les contenus qui vendent et lèvent les objections.",
  equilibre: "Pas d'écart marqué (ou pas encore de chiffres) : mix équilibré.",
};

export async function writeCalendar(b: BusinessRow, x: Loaded, slots: Slot[], focus: Focus, locale: string) {
  const list = slots.map((s, i) => `${i}. ${s.day} ${s.time} · ${s.network} · ${s.format} · but : ${GOAL_TXT[s.goal]}`).join("\n");
  const prompt = `Tu prépares le calendrier de contenu réseaux sociaux d'un entrepreneur débutant, à partir des données de SON business :\n${businessFacts(b, x)}\n${dossierFacts(x)}\n\n` +
    `Orientation du mois : ${FOCUS_TXT[focus]}\n\nCréneaux déjà fixés (date, heure, réseau, format, but) :\n${list}\n\n` +
    `Pour chaque créneau, écris ${AI_LANG[locale] ?? AI_LANG.fr} :\n- "title" : le sujet du contenu en une phrase (12 mots max), propre à ce business, sa cible et son offre ;\n- "angle" : l'idée de hook (types possibles : ${HOOK_TYPES}) en une phrase.\n` +
    `Varie les sujets et les types de hook, pas deux fois le même sujet. Les réels font 25 à 45 s. Les contenus « vente » renvoient vers le site au plus 1 fois sur 3.\n` +
    `Règles : chiffres UNIQUEMENT issus des données ci-dessus ; aucun faux témoignage ; aucune promesse de revenus ; phrases simples, sans tiret cadratin.\n` +
    `Réponds uniquement avec un tableau JSON : [{"i": 0, "title": "...", "angle": "..."}, ...] avec un objet par créneau.`;
  const raw = extractJsonArray(await askClaude(prompt, Math.min(6000, 300 + slots.length * 120), BUSINESS_AI_MODEL)) as { i?: unknown; title?: unknown; angle?: unknown }[];
  const byIdx = new Map(raw.map((o, k) => [Number.isInteger(o?.i) ? Number(o.i) : k, o]));
  return slots.map((s, i) => {
    const o = byIdx.get(i);
    return { ...s, title: String(o?.title ?? "").trim().slice(0, 200), angle: String(o?.angle ?? "").trim().slice(0, 500) || null };
  });
}
