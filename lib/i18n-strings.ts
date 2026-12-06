// Textes affichés par les composants « client » : ceux écrits dans leur code (liste générée
// par tools/i18n-extract.mjs) + ceux qui viennent de données partagées (questions du quiz…).
import list from "@/lib/i18n-client.json";
import { QUESTIONS } from "@/lib/quiz";

let all: string[] | null = null;
export function clientStrings(): string[] {
  if (all) return all;
  const extra: string[] = [];
  for (const q of QUESTIONS) {
    extra.push(q.q);
    if (q.sub) extra.push(q.sub);
    for (const o of q.options) extra.push(o.label);
  }
  all = [...new Set([...(list as string[]), ...extra])];
  return all;
}
