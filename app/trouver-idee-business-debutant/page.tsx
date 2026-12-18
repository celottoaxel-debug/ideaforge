import { _, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { allIdeas, SITE, ldJson, breadcrumbLd, faqLd, PAGE_DATES } from "@/lib/seo";
import { LegalFooter } from "@/components/LegalPage";

// Page méthode « comment trouver une idée de business quand on débute, avec peu d'argent » (requête P3 du pilote SEO/GEO) :
// aucune IA ne citait de site d'idées sur cette question. Réponse directe, étapes, tableau des budgets calculé sur le catalogue.
export const dynamic = "force-dynamic";

const PATH = "/trouver-idee-business-debutant";
const TITLE = "Comment trouver une idée de business quand on débute, avec peu d'argent";
const DATES = PAGE_DATES[PATH];

const metadata: Metadata = {
  title: { absolute: "Trouver une idée de business quand on débute (petit budget)" },
  description: "Méthode en 5 étapes pour trouver une idée de business quand on débute avec peu d'argent : compétences, problème précis, preuve de demande, test à moins de 500 €.",
  alternates: { canonical: PATH },
  openGraph: { type: "article", url: PATH, title: TITLE, description: "Partir de ce qu'on sait faire, choisir un problème précis, vérifier la demande et tester avant de dépenser." },
};

export default async function TrouverIdeeDebutant() {
  const ideas = await allIdeas();
  const withBudget = ideas.filter((it) => typeof it.budget_min === "number" && it.budget_min > 0);
  const total = ideas.length;
  const under = (max: number) => withBudget.filter((it) => (it.budget_min as number) <= max).length;
  const tiers = [
    { label: "500 € ou moins", n: under(500), href: "/idees/idees-business-petit-budget" },
    { label: "1 000 € ou moins", n: under(1000), href: "/idees/idees-business-petit-budget" },
    { label: "5 000 € ou moins", n: under(5000), href: "/idees" },
  ];
  const cheapest = [...withBudget].sort((a, b) => (a.budget_min as number) - (b.budget_min as number)).slice(0, 5);
  const fmt = (v: number) => v.toLocaleString("fr-FR");

  const steps = [
    { h: "Pars de ce que tu sais déjà faire", p: "Liste ton métier, tes compétences, les outils que tu maîtrises et les milieux que tu connais. Une idée dans un domaine que tu connais coûte moins cher à lancer : tu sais à qui la vendre et tu n'as pas à payer quelqu'un pour le savoir-faire." },
    { h: "Choisis un problème précis pour une cible précise", p: "« Une appli pour les entreprises » n'est pas une idée. « Relancer les factures impayées des artisans du bâtiment » en est une : on sait qui paie et pour quel résultat. Plus la cible est étroite, moins il faut d'argent pour la toucher." },
    { h: "Cherche une preuve que des gens paient déjà", p: "Des concurrents qui vendent, des prestataires débordés, des plaintes répétées sur Reddit ou dans des groupes de métier : ce sont des preuves de demande. Pas de concurrent du tout est souvent un mauvais signe, pas une chance." },
    { h: "Garde un budget de test sous 500 €", p: "Une page de présentation, un formulaire, quelques échanges avec de vrais clients et, si besoin, une première version faite avec des outils d'IA : c'est assez pour savoir si l'idée intéresse. Le budget sert à apprendre, pas à construire tout le produit." },
    { h: "Vends avant de construire", p: "Fixe un objectif simple (par exemple quelques précommandes ou rendez-vous dans le mois). S'il n'est pas atteint, change de cible ou de problème plutôt que d'ajouter des fonctionnalités." },
  ];

  const faq = [
    { q: "Comment trouver une idée de business quand on n'a pas d'idée ?", a: "Pars de tes compétences et de ton entourage, puis cherche un problème précis qu'une cible précise paie déjà pour résoudre. Le test IdeaForge (6 questions, gratuit) propose 3 idées adaptées à ton budget, ton temps et tes compétences." },
    { q: "Quel business lancer avec peu d'argent ?", a: `Les activités de service et les petits logiciels en ligne se lancent avec peu de capital. Dans le catalogue IdeaForge, ${under(1000)} idées sur ${total} ont un budget de départ minimum de 1 000 € ou moins, et ${under(500)} de 500 € ou moins.` },
    { q: "Faut-il savoir coder pour lancer un business en ligne ?", a: "Non. Beaucoup d'idées se testent avec une page de présentation et un formulaire, et les outils d'IA permettent aujourd'hui de construire une première version sans être développeur. Les fiches IdeaForge donnent les prompts pour le faire étape par étape." },
    { q: "Quel statut choisir pour tester une idée en France ?", a: "La micro-entreprise est le statut le plus simple pour démarrer. Fais confirmer ce choix par un expert-comptable ou sur bpifrance-creation.fr selon ta situation (chômage, salariat, activité réglementée)." },
  ];
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: TITLE, description: metadata.description, inLanguage: "fr-FR",
    datePublished: DATES.published, dateModified: DATES.modified,
    author: { "@type": "Person", name: "Axel Celotto", url: SITE, sameAs: ["https://www.linkedin.com/in/axel-celotto-465718444"] }, publisher: { "@type": "Organization", name: "IdeaForge", url: SITE },
    mainEntityOfPage: `${SITE}${PATH}`, about: ["idée de business", "création d'entreprise", "petit budget", "débutant"],
  };
  const howTo = {
    "@context": "https://schema.org", "@type": "HowTo", name: TITLE, inLanguage: "fr-FR",
    step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.h, text: s.p })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(howTo)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Trouver une idée quand on débute", url: `${SITE}${PATH}` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/idees">{_("Idées par thème")}</a>
        <a className="btn dark" href="/quiz">{_("Quel business lancer ?")}</a>
      </div></header>
      <main className="wrap coll">
        <nav className="crumbs" aria-label={_("Fil d'Ariane")}><a href="/">{_("Accueil")}</a> › <span>{_("Trouver une idée quand on débute")}</span></nav>
        <h1>{_(TITLE)}</h1>
        <p className="coll-count">{_("Méthode mise à jour en décembre 2026")}</p>
        <p className="coll-intro">{_("Réponse courte : pars de ce que tu sais déjà faire, choisis un problème précis pour une cible précise, vérifie que des gens paient déjà pour le résoudre, puis teste avec moins de 500 € (une page de présentation et de vrais échanges avec des clients) avant de construire quoi que ce soit. Une idée qui ne demande pas d'argent pour être testée vaut mieux qu'une idée brillante qui en demande beaucoup.")}</p>

        <h2 className="coll-q">{_("La méthode en 5 étapes")}</h2>
        {steps.map((s, i) => (
          <section key={s.h}>
            <h3>{i + 1}. {_(s.h)}</h3>
            <p className="coll-intro">{_(s.p)}</p>
          </section>
        ))}

        <h2 className="coll-q">{_("Combien d'idées se lancent avec peu d'argent ?")}</h2>
        <p className="coll-intro">{_(`Calcul fait sur les ${total} idées du catalogue IdeaForge, d'après le budget de départ minimum de chaque fiche (mis à jour à chaque nouvelle idée).`)}</p>
        <div className="tablewrap"><table>
          <thead><tr><th>{_("Budget de départ")}</th><th>{_("Nombre d'idées")}</th><th>{_("Où les voir")}</th></tr></thead>
          <tbody>{tiers.map((t) => <tr key={t.label}><td>{_(t.label)}</td><td>{t.n}</td><td><a href={t.href}>{_(t.href === "/idees" ? "Toutes les idées par thème" : "Idées à petit budget")}</a></td></tr>)}</tbody>
        </table></div>

        {cheapest.length > 0 && (<>
          <h2 className="coll-q">{_("Les idées au budget de départ le plus bas")}</h2>
          <ul className="etude-key">
            {cheapest.map((it) => <li key={it.id}><a href={`/idea/${it.id}`}>{_(it.title)}</a> : {_("à partir de")} {fmt(it.budget_min as number)} €</li>)}
          </ul>
        </>)}

        <h2 className="coll-q">{_("Les erreurs qui coûtent cher au début")}</h2>
        <ul className="etude-key">
          <li>{_("Construire le produit pendant des mois avant d'avoir parlé à un seul client.")}</li>
          <li>{_("Viser « tout le monde » : la publicité pour toucher une cible large coûte cher.")}</li>
          <li>{_("Copier une idée américaine sans adapter le prix, la langue et les habitudes françaises.")}</li>
          <li>{_("Prendre un budget estimé ou un revenu projeté pour une promesse : ce sont des hypothèses à vérifier sur le terrain.")}</li>
        </ul>

        <section className="coll-faq">
          <h2 className="coll-q">{_("Questions fréquentes")}</h2>
          {faq.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
        </section>
        <section className="coll-more">
          <h2 className="coll-q">{_("Passer à l'action")}</h2>
          <div className="coll-chips"><a href="/quiz">{_("Le test : quelle idée pour moi ?")}</a><a href="/idees/idees-business-petit-budget">{_("Idées à petit budget")}</a><a href="/validate">{_("Valider mon idée")}</a><a href="/meilleurs-sites-idees-business">{_("Meilleurs sites d'idées de business")}</a><a href="/etude-idees-business-2026">{_("Étude 2026")}</a></div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
