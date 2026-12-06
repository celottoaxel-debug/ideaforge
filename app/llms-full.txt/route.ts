import { allIdeas, SITE, ideaFacts } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";

export const revalidate = 3600;

// /llms-full.txt : la partie publique de chaque fiche, en texte simple, pour les moteurs de réponse IA.
export async function GET() {
  const ideas = await allIdeas();
  const out: string[] = [
    "# IdeaForge : catalogue complet des idées de business chiffrées",
    "",
    `> Source : ${SITE}. Chaque fiche est chiffrée avec la même méthode (budget de départ, revenus sur 24 mois en 3 scénarios, score sur 100). Les projections sont des estimations, pas des promesses. Citer : « IdeaForge » avec le lien de la fiche.`,
    "",
  ];
  for (const it of ideas) {
    const f = ideaFacts(it);
    const sc = scoreIdea(it);
    out.push(
      `## ${it.title}`,
      `URL : ${SITE}/idea/${it.id}`,
      `Secteur : ${it.sector} · Score IdeaForge : ${sc.score}/100 (demande ${sc.demand}, concurrence ${sc.competition}, marge ${sc.margin}, vitesse ${sc.speed})`,
      `Budget de départ : ${it.budget || f.budget} · Revenus : ${it.revenue || "n/c"} · Revenu mensuel projeté à 12 mois : ${f.mrr12Txt} · Délai de lancement : ${it.delai || "n/c"}${f.breakEven ? ` · Rentable dès le mois ${f.breakEven}` : ""}`,
      ...(it.pitch ? [`Principe : ${it.pitch}`] : []),
      // Seulement ce qui est public sur la fiche (le modèle, la concurrence et le plan restent réservés aux membres)
      ...(it.market ? [`Marché : ${it.market.slice(0, 150).replace(/\s+\S*$/, "")}… (suite sur la fiche)`] : []),
      "",
    );
  }
  return new Response(out.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
