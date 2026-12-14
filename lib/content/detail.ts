// Détail à la demande d'un contenu du calendrier : UN appel IA (modèle économique) par détail.
// Méthode Réels intégrée au prompt ; le code choisit le type de CTA et contrôle la forme (≤ 5 hashtags, couverture ≤ 5 mots…).
import { askClaude } from "@/lib/anthropic";
import { BUSINESS_AI_MODEL } from "@/lib/business/settings";
import { businessFacts, AI_LANG } from "@/lib/business/facts";
import type { BusinessRow, loadBusiness } from "@/lib/business/load";
import { dossierFacts, HOOK_TYPES } from "./generate";

type Loaded = NonNullable<Awaited<ReturnType<typeof loadBusiness>>>;
export type Beat = { t: string; see: string; say: string; screen: string };
export type Slide = { title: string; text: string };
export type Frame = { see: string; text: string; sticker: string };
export type Detail = {
  format: string; cta_type: string;
  hooks?: string[]; script?: Beat[]; cover?: string;     // réel
  slides?: Slide[];                                       // carrousel
  frames?: Frame[];                                       // story
  text?: string;                                          // post
  cta: string; caption?: string; hashtags?: string[];
};
export type ItemLike = { day: string; time: string | null; network: string; format: string; goal: string; title: string; angle: string | null };

/** Type de CTA selon le but ; le site seulement 1 contenu sur 3 au maximum. */
export function ctaType(goal: string, index: number) {
  if (goal === "vente") return index % 3 === 0 ? "site" : "commentaires";
  if (goal === "confiance") return index % 2 === 0 ? "enregistrements" : "abonnes";
  return index % 2 === 0 ? "partages" : "commentaires";
}
const CTA_TXT: Record<string, string> = {
  commentaires: "faire commenter : un mot-clé à écrire en commentaire, ou une question à choix",
  partages: "faire partager : « envoie ça à… » (une personne précise de la cible)",
  enregistrements: "faire enregistrer : « enregistre pour… » (une raison concrète d'y revenir)",
  abonnes: "faire s'abonner : une promesse claire de ce qu'on gagne à suivre, répétée",
  site: "envoyer vers le site (lien en bio), une seule action",
};

const SHAPE: Record<string, string> = {
  reel: `RÉEL de 25 à 45 s, structure obligatoire : Hook (0–3 s), Promesse (3–6 s), Corps (6–30 s, 3 points maximum, un changement visuel toutes les 2 à 3 s), Retournement (30–35 s), CTA (35–40 s, UNE seule action, dite ET écrite à l'écran).
JSON : {"hooks": ["hook 1", "hook 2"], "script": [{"t": "0–3 s", "see": "ce qu'on voit", "say": "ce qu'on dit", "screen": "texte à l'écran"}, ...], "cta": "...", "cover": "texte de couverture, 5 mots max", "caption": "...", "hashtags": ["#...", ...]}`,
  carrousel: `CARROUSEL de 6 à 8 slides : slide 1 = hook, les suivantes = un point chacune, la DERNIÈRE = le CTA.
JSON : {"slides": [{"title": "...", "text": "..."}, ...], "cta": "...", "caption": "...", "hashtags": ["#...", ...]}`,
  story: `STORY en 3 à 5 écrans, le dernier porte le CTA ; propose un sticker utile (sondage, quiz, question, lien) par écran si pertinent.
JSON : {"frames": [{"see": "ce qu'on voit", "text": "texte à l'écran", "sticker": "sticker ou vide"}, ...], "cta": "..."}`,
  post: `POST texte (LinkedIn ou Facebook) : 1re ligne = hook, paragraphes courts, 3 points maximum, puis le CTA.
JSON : {"text": "le post complet", "cta": "...", "hashtags": ["#...", ...]}`,
};

export async function writeDetail(b: BusinessRow, x: Loaded, it: ItemLike, index: number, locale: string): Promise<Detail> {
  const cta = ctaType(it.goal, index);
  const prompt = `Tu écris un contenu réseaux sociaux pour un entrepreneur débutant, à partir des données de SON business :\n${businessFacts(b, x)}\n${dossierFacts(x)}\n\n` +
    `Contenu : ${it.network}, ${it.format}, publié le ${it.day}${it.time ? ` à ${it.time.slice(0, 5)}` : ""}. But : ${it.goal}.\nSujet : ${it.title}\nAngle : ${it.angle ?? "libre"}\n` +
    `Types de hook possibles : ${HOOK_TYPES}.\nCTA : ${CTA_TXT[cta]}.\n` +
    `Légende (si demandée) : 1re ligne = le hook, puis 2 à 4 lignes de valeur, puis le CTA, avec les mots-clés de la niche de façon naturelle ; 5 hashtags MAXIMUM (2 larges + 3 précis), dans "hashtags" et pas dans la légende.\n\n${SHAPE[it.format] ?? SHAPE.post}\n\n` +
    `Écris ${AI_LANG[locale] ?? AI_LANG.fr}. Règles : chiffres UNIQUEMENT issus des données ci-dessus ; aucun faux témoignage ni faux client ; aucune promesse de revenus ; phrases simples, sans tiret cadratin.\nRéponds uniquement avec l'objet JSON.`;
  const out = (await askClaude(prompt, 1800, BUSINESS_AI_MODEL)).replace(/```(?:json)?/gi, "");
  const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)) as Record<string, unknown>;
  const s = (v: unknown, max = 600) => String(v ?? "").trim().slice(0, max);
  const arr = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
  const d: Detail = { format: it.format, cta_type: cta, cta: s(j.cta, 300) };
  if (it.format === "reel") {
    d.hooks = arr(j.hooks).map((h) => s(h, 200)).filter(Boolean).slice(0, 2);
    d.script = arr(j.script).map((r) => ({ t: s(r.t, 20), see: s(r.see, 300), say: s(r.say, 400), screen: s(r.screen, 120) })).slice(0, 12);
    d.cover = s(j.cover, 60).split(/\s+/).slice(0, 5).join(" ");
    if (d.hooks.length < 2 || d.script.length < 4) throw new Error("réel incomplet");
  } else if (it.format === "carrousel") {
    d.slides = arr(j.slides).map((r) => ({ title: s(r.title, 120), text: s(r.text, 400) })).slice(0, 8);
    if (d.slides.length < 6) throw new Error("carrousel incomplet");
  } else if (it.format === "story") {
    d.frames = arr(j.frames).map((r) => ({ see: s(r.see, 300), text: s(r.text, 200), sticker: s(r.sticker, 120) })).slice(0, 5);
    if (d.frames.length < 3) throw new Error("story incomplète");
  } else {
    d.text = s(j.text, 3000);
    if (!d.text) throw new Error("post vide");
  }
  if (it.format !== "story") {
    if (j.caption) d.caption = s(j.caption, 2200);
    d.hashtags = (Array.isArray(j.hashtags) ? j.hashtags : []).map((h) => "#" + String(h).replace(/^#+/, "").replace(/\s+/g, "")).filter((h) => h.length > 1).slice(0, 5);
    if (d.caption) d.caption = d.caption.replace(/(\s#[\p{L}\p{N}_]+)+\s*$/u, "").trim(); // hashtags laissés dans la légende : on les enlève
  }
  if (!d.cta) throw new Error("CTA manquant");
  return d;
}
