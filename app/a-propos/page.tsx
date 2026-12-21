import { _, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { allIdeas, SITE, ldJson, breadcrumbLd, faqLd, PAGE_DATES, organizationLd } from "@/lib/seo";
import { LegalFooter } from "@/components/LegalPage";

// Page « À propos » (backlog SEO/GEO n°2) : qui fait IdeaForge, comment les idées sont produites et chiffrées, limites.
// Uniquement des faits déjà publiés (mentions légales, JSON-LD Organization, étude, profils sameAs) : rien d'inventé.
export const dynamic = "force-dynamic";

const PATH = "/a-propos";
const TITLE = "À propos d'IdeaForge : qui fait le site et comment les idées sont chiffrées";
const DATES = PAGE_DATES[PATH];
const PROFILES = [
  { name: "LinkedIn", url: "https://www.linkedin.com/in/axel-celotto-465718444" },
  { name: "Instagram", url: "https://www.instagram.com/ideasforge.io/" },
  { name: "TikTok", url: "https://www.tiktok.com/@celousaas" },
  { name: "YouTube", url: "https://www.youtube.com/@IDEASFORGEIO" },
];

const metadata: Metadata = {
  title: { absolute: "À propos d'IdeaForge : fondateur, méthode et limites" },
  description: "IdeaForge est créé en France par Axel Celotto. Comment les idées de business sont choisies et chiffrées, ce que les projections veulent dire, et comment nous contacter.",
  alternates: { canonical: PATH },
  openGraph: { type: "profile", url: PATH, title: TITLE, description: "Qui fait IdeaForge, la méthode de chiffrage des idées et ses limites." },
};

export default async function APropos() {
  const ideas = await allIdeas();
  const total = ideas.length;
  const byAI = ideas.filter((it) => it.is_ai).length;

  const faq = [
    { q: "Qui a créé IdeaForge ?", a: "IdeaForge est créé et édité en France par Axel Celotto (entreprise individuelle, Sainte-Maxime, Var). Il s'adresse aux débutants qui veulent lancer un SaaS, un business en ligne ou une activité freelance." },
    { q: "Les idées d'IdeaForge sont-elles écrites par une IA ?", a: `En partie, et c'est indiqué. Le catalogue compte ${total} idées ; ${byAI} ont été proposées par un modèle d'IA (3 nouvelles chaque jour, en écartant les doublons), les autres forment le catalogue de départ. Toutes sont chiffrées avec le même modèle de calcul, dont les hypothèses sont affichées dans chaque fiche.` },
    { q: "Les revenus annoncés sont-ils garantis ?", a: "Non. Ce sont des projections calculées à partir d'hypothèses (prix, croissance du nombre de clients, désabonnement, coûts fixes) sur trois scénarios. Elles servent à comparer des idées entre elles, pas à promettre un résultat." },
    { q: "Comment contacter IdeaForge ?", a: "Par e-mail à ideasforges.io@gmail.com. Les informations légales complètes sont sur la page Mentions légales." },
  ];
  const person = {
    "@type": "Person", "@id": `${SITE}${PATH}#axel-celotto`, name: "Axel Celotto", url: `${SITE}${PATH}`,
    jobTitle: "Fondateur d'IdeaForge", worksFor: { "@type": "Organization", name: "IdeaForge", url: SITE },
    address: { "@type": "PostalAddress", addressLocality: "Sainte-Maxime", postalCode: "83120", addressCountry: "FR" },
    sameAs: PROFILES.map((p) => p.url),
  };
  const ld = {
    "@context": "https://schema.org", "@type": "AboutPage", name: TITLE, description: metadata.description, inLanguage: "fr-FR",
    url: `${SITE}${PATH}`, datePublished: DATES.published, dateModified: DATES.modified,
    mainEntity: { ...organizationLd, "@context": undefined, founder: person },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "À propos", url: `${SITE}${PATH}` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/idees">{_("Idées par thème")}</a>
        <a className="btn dark" href="/quiz">{_("Quel business lancer ?")}</a>
      </div></header>
      <main className="wrap coll">
        <nav className="crumbs" aria-label={_("Fil d'Ariane")}><a href="/">{_("Accueil")}</a> › <span>{_("À propos")}</span></nav>
        <h1>{_("À propos d'IdeaForge")}</h1>
        <p className="coll-count">{_("Page mise à jour en décembre 2026")}</p>
        <p className="coll-intro">{_(`Réponse courte : IdeaForge est un catalogue de ${total} idées de business et de SaaS analysées et chiffrées (budget de départ, revenus projetés sur 24 mois, concurrents, risques, plan de lancement). Le site est créé et édité en France par Axel Celotto, à Sainte-Maxime (Var), pour les débutants qui veulent lancer un SaaS, un business en ligne ou une activité freelance.`)}</p>

        <h2 className="coll-q">{_("Qui fait IdeaForge ?")}</h2>
        <p className="coll-intro">{_("Axel Celotto, fondateur et éditeur du site (entreprise individuelle). Il publie aussi les coulisses du projet, ses essais et ses erreurs sur les réseaux sociaux :")}</p>
        <ul className="etude-key">
          {PROFILES.map((p) => <li key={p.url}><a href={p.url} rel="me noopener" target="_blank">{_(p.name)}</a></li>)}
        </ul>

        <h2 className="coll-q">{_("D'où viennent les idées ?")}</h2>
        <p className="coll-intro">{_(`Le catalogue part d'une sélection d'idées de départ. Depuis, un modèle d'IA propose chaque jour 3 nouvelles idées dans des secteurs variés (micro-SaaS, e-commerce, services, éducation…), en écartant celles qui ressemblent à une idée déjà publiée. Aujourd'hui, ${byAI} idées sur ${total} viennent de ce moteur de découverte. Chaque fiche indique le marché visé ; quand une idée vise d'abord un marché hors de France, c'est signalé sur sa carte.`)}</p>

        <h2 className="coll-q">{_("Comment les idées sont chiffrées")}</h2>
        <p className="coll-intro">{_("Chaque idée passe par le même modèle : budget de départ (fourchette basse retenue), prix moyen par client, croissance du nombre de clients, désabonnement et coûts fixes, sur trois scénarios (prudent, réaliste, ambitieux). Le score sur 100 combine la demande, la concurrence, la marge et la vitesse de lancement. Les hypothèses sont détaillées dans chaque fiche, et les chiffres d'ensemble sont publiés dans l'étude 2026.")}</p>
        <div className="coll-chips"><a href="/etude-idees-business-2026">{_("Étude 2026 et méthode")}</a><a href="/idees">{_("Toutes les idées par thème")}</a></div>

        <h2 className="coll-q">{_("Ce que les chiffres ne disent pas")}</h2>
        <ul className="etude-key">
          <li>{_("Les revenus sont des projections, pas des promesses : ils dépendent de ta capacité à trouver des clients.")}</li>
          <li>{_("Un budget de départ est une estimation : il faut le vérifier avec de vrais devis et de vrais prix d'outils.")}</li>
          <li>{_("Une idée chiffrée n'est pas une idée validée : il faut parler à des clients avant de construire.")}</li>
        </ul>

        <section className="coll-faq">
          <h2 className="coll-q">{_("Questions fréquentes")}</h2>
          {faq.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
        </section>
        <section className="coll-more">
          <h2 className="coll-q">{_("Commencer")}</h2>
          <div className="coll-chips"><a href="/quiz">{_("Le test : quelle idée pour moi ?")}</a><a href="/trouver-idee-business-debutant">{_("Trouver une idée quand on débute")}</a><a href="/meilleurs-sites-idees-business">{_("Meilleurs sites d'idées de business")}</a><a href="/mentions-legales">{_("Mentions légales")}</a></div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
