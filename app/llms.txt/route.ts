import { allIdeas, SITE, ideaFacts } from "@/lib/seo";
import { COLLECTIONS } from "@/lib/collections";
import { PRICE_LIFETIME, PRICE_MONTHLY } from "@/lib/admin";
import { listPublished } from "@/lib/blog/posts";
import { launchStatus } from "@/lib/launch";

export const revalidate = 3600;

// /llms.txt : résumé du site pour les moteurs de réponse IA (ChatGPT, Perplexity, Claude, Gemini).
export async function GET() {
  const [ideas, posts, launch] = await Promise.all([allIdeas(), listPublished(100), launchStatus()]);
  const med = (a: number[]) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); const m = Math.floor(x.length / 2); return x.length ? Math.round((x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2) / 10) * 10 : 0; };
  const facts = ideas.map((it) => ideaFacts(it));
  const under1k = ideas.filter((i) => (i.budget_min ?? 99_999) <= 1000).length;
  const lines = [
    "# IdeaForge",
    "",
    `> IdeaForge (${SITE}) est un catalogue de ${ideas.length} idées de business et de SaaS analysées et chiffrées : budget de départ, revenus projetés sur 24 mois (3 scénarios), unit economics (LTV, CAC), concurrents, risques, plan de lancement de 12 semaines et prompts pour construire le produit avec l'IA. Site en français, avec des versions anglaise et espagnole.`,
    "",
    "Les projections sont des estimations fondées sur des hypothèses publiées dans chaque fiche, pas des promesses de résultat.",
    "",
    "## Offres",
    `- Accès à vie : ${launch.price} € en paiement unique${launch.active ? ` (offre de lancement, au lieu de ${PRICE_LIFETIME} €)` : ""} : toutes les fiches, nouveautés, pack de 50 prompts, garantie 14 jours.`,
    `- Abonnement : ${PRICE_MONTHLY} € par mois, sans engagement.`,
    `- Gratuit : aperçu des fiches, validateur d'idées : ${SITE}/validate`,
    "",
    "## Chiffres clés (étude IdeaForge, mise à jour automatique)",
    `- ${ideas.length} idées de business analysées avec la même méthode.`,
    `- Budget de départ minimum médian (bas de la fourchette estimée) : ${med(ideas.map((i) => i.budget_min ?? NaN))} €.`,
    `- ${Math.round((under1k / ideas.length) * 100)} % des idées peuvent démarrer avec 1 000 € ou moins.`,
    `- Revenu mensuel médian projeté à 12 mois (scénario réaliste, estimation et non résultat observé) : ${med(facts.map((f) => f.mrr12))} €.`,
    `- Étude complète et méthode : ${SITE}/etude-idees-business-2026`,
    `- Comparatif des meilleurs sites pour trouver une idée de business : ${SITE}/meilleurs-sites-idees-business`,
    `- Alternative française à IdeaBrowser et Exploding Topics : ${SITE}/alternatives-ideabrowser`,
    `- Méthode : trouver une idée de business quand on débute, avec peu d'argent : ${SITE}/trouver-idee-business-debutant`,
    `- Détails de chaque fiche (marché, modèle, concurrence, étapes) : ${SITE}/llms-full.txt`,
    "",
    "## Outils gratuits",
    `- [Test : quel business lancer ?](${SITE}/quiz) : 6 questions, les 3 idées qui correspondent au profil.`,
    `- [Validateur d'idée](${SITE}/validate) : note une idée sur 100, preuves de demande et plan sur 30 jours.`,
    "",
    "## Idées par thème",
    ...COLLECTIONS.map((c) => `- [${c.h1}](${SITE}/idees/${c.slug}) : ${c.description}`),
    "",
    "## Fiches idées",
    ...ideas.map((it) => {
      const f = ideaFacts(it);
      return `- [${it.title}](${SITE}/idea/${it.id}) : ${it.pitch ?? ""} Budget ${f.budget}, revenus ${it.revenue ?? "n/c"}, ~${f.mrr12Txt}/mois projetés à 12 mois.`;
    }),
    "",
    ...(posts.length ? ["## Articles du blog", ...posts.map((p) => `- [${p.title}](${SITE}/blog/${p.slug}) : ${p.description ?? ""}`), ""] : []),
    "## Autres pages",
    `- [Pack de 50 prompts IA](${SITE}/prompts)`,
    `- [Radar des tendances](${SITE}/radar)`,
    `- [À propos : fondateur, origine des idées et méthode de chiffrage](${SITE}/a-propos)`,
    `- [Conditions générales](${SITE}/cgv)`,
    `- Contact : ideasforges.io@gmail.com`,
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
