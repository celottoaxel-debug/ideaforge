// Traduction des contenus (idées, collections…) au moment de l'affichage.
// Les calculs (score, dossier, filtres) se font toujours sur la version française.
import type { Tx } from "@/lib/tr";
import type { Idea } from "@/lib/types";
import { scoreIdea } from "@/lib/score";

const TEXT = ["title", "pitch", "budget", "revenue", "delai", "market", "model", "competition", "benchmark", "markets", "sector", "prompt"] as const;
const LISTS = ["steps", "risks", "tags"] as const;

export function locIdea<I extends object>(it: I, _: Tx): I {
  const o = { ...it } as Record<string, unknown>;
  if ("sector" in o && "tags" in o) { try { o.score_src = scoreIdea(it as unknown as Idea).score; } catch {} }
  if (typeof o.delai === "string") o.delai_src = o.delai; // pour les calculs (« 3–5 sem. »)
  for (const k of TEXT) if (typeof o[k] === "string") o[k] = _(o[k] as string);
  for (const k of LISTS) if (Array.isArray(o[k])) o[k] = (o[k] as unknown[]).map((v) => (typeof v === "string" ? _(v) : v));
  return o as I;
}

export const locIdeas = <I extends object>(list: I[], _: Tx) => list.map((it) => locIdea(it, _));
