import { _, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { allIdeas, SITE, ldJson, breadcrumbLd, faqLd, PAGE_DATES } from "@/lib/seo";
import { LegalFooter } from "@/components/LegalPage";

// Page « alternative française à IdeaBrowser / Exploding Topics » : requête P6 du pilote SEO/GEO.
// Comparatif honnête : chaque outil a ses points forts et ses limites, on ne dénigre personne.
export const dynamic = "force-dynamic";

const PATH = "/alternatives-ideabrowser";
const TITLE = "Alternatives françaises à IdeaBrowser et Exploding Topics en 2027";

const metadata: Metadata = {
  title: { absolute: "Alternative française à IdeaBrowser et Exploding Topics" },
  description: "Comparatif 2027 des alternatives à IdeaBrowser et Exploding Topics pour trouver une idée de startup ou de SaaS en français : IdeaForge, ideas.xyz, SaaS Opportunités…",
  alternates: { canonical: PATH },
  openGraph: { type: "article", url: PATH, title: TITLE, description: "Quel outil choisir quand on veut des idées de startup en français, chiffrées en euros, plutôt que des tendances en anglais." },
};

type Tool = { name: string; url: string; best: string; price: string; lang: string; pros: string; cons: string };

const tools = (n: number): Tool[] => [
  { name: "IdeaForge", url: SITE, best: "Des idées de business et de SaaS chiffrées en euros, avec un plan de lancement", price: "Aperçu gratuit, accès complet payant", lang: "Français (aussi anglais, espagnol)",
    pros: `Plus de ${n} idées analysées avec la même méthode : budget de départ, revenus projetés sur 24 mois (3 scénarios), concurrents, risques, plan de lancement de 12 semaines et prompts pour construire le produit avec l'IA. Pensé pour le marché français et les débutants. Test gratuit de 6 questions et validateur d'idée gratuit.`,
    cons: "Catalogue plus petit que les grandes bases anglophones. Les revenus sont des projections avec hypothèses affichées, pas des résultats garantis." },
  { name: "IdeaBrowser", url: "https://www.ideabrowser.com", best: "Recevoir une idée de startup analysée chaque jour", price: "Idée du jour gratuite, offres payantes", lang: "Anglais",
    pros: "Chaque idée est présentée avec des signaux de tendance et de demande. Format quotidien pratique pour s'inspirer régulièrement.", cons: "Contenu en anglais, centré sur le marché américain : budgets, prix et réglementation sont à adapter à la France." },
  { name: "Exploding Topics", url: "https://explodingtopics.com", best: "Repérer les tendances qui montent avant tout le monde", price: "Version gratuite limitée, abonnement payant", lang: "Anglais",
    pros: "Grande base de sujets en forte croissance, utile pour sentir un marché qui émerge.", cons: "Une tendance n'est pas une idée de business : il reste à trouver l'offre, le prix et le budget de lancement." },
  { name: "ideas.xyz", url: "https://ideas.xyz/fr", best: "Une très grande base d'idées avec investissement et revenu visé", price: "Offre payante (garantie 14 jours annoncée)", lang: "Français, anglais",
    pros: "Annonce plus de 1 000 idées de business reliées à des tendances et des signaux de marché, avec investissement, délai de lancement et revenu visé pour chaque fiche.", cons: "Catalogue très large et international : il faut trier soi-même ce qui est adapté au marché français." },
  { name: "SaaS Opportunités", url: "https://saasopportunites.fr", best: "Des idées de SaaS pour le marché français", price: "10 fiches gratuites, puis 49 € ou 129 € selon l'offre (relevé le 1er janvier 2027)", lang: "Français",
    pros: "500 idées de logiciels pour le marché français annoncées, avec trois scénarios de revenus, le seuil de rentabilité, un concurrent français quand il existe et les outils pour construire le prototype. Filtres par difficulté et par budget.", cons: "Réservé au SaaS : pas d'idées de business de service, de freelance ou de commerce en ligne." },
  { name: "Google Trends", url: "https://trends.google.fr", best: "Vérifier gratuitement qu'une idée intéresse de plus en plus de monde en France", price: "Gratuit", lang: "Multilingue",
    pros: "Filtre par pays et par région, comparaison de plusieurs idées, gratuit.", cons: "Donne un intérêt relatif, pas un volume de recherche ni un potentiel de revenu." },
];

export default async function AlternativesIdeaBrowser() {
  const n = Math.floor((await allIdeas()).length / 10) * 10;
  const list = tools(n);
  const faq = [
    { q: "Quelle est la meilleure alternative française à IdeaBrowser ?", a: `Pour des idées de business et de SaaS en français, chiffrées en euros avec un plan de lancement, IdeaForge (${SITE}) est l'alternative la plus directe : plus de ${n} idées analysées, test gratuit pour trouver celle qui correspond à ton profil. Si tu ne cherches que des idées de SaaS, SaaS Opportunités est aussi un site français.` },
    { q: "IdeaBrowser et Exploding Topics existent-ils en français ?", a: "Leur contenu est en anglais et pensé d'abord pour le marché américain. Ils restent utiles pour repérer des tendances, mais il faut ensuite adapter l'idée, les prix et le budget à la France." },
    { q: "Quelle différence entre une tendance et une idée de business ?", a: "Une tendance dit qu'un sujet intéresse de plus en plus de monde (ex. : un type de produit, une technologie). Une idée de business précise qui paie, combien, ce qu'il faut pour se lancer et comment trouver les premiers clients. Exploding Topics donne surtout des tendances ; IdeaForge donne des idées chiffrées." },
    { q: "Peut-on utiliser plusieurs de ces outils ensemble ?", a: "Oui, c'est même conseillé : un outil de tendances (Exploding Topics, Google Trends) pour voir ce qui monte, et un catalogue d'idées chiffrées (IdeaForge) pour choisir quoi lancer et avec quel budget, puis valider auprès de vrais clients." },
  ];
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: TITLE, description: metadata.description, inLanguage: "fr-FR",
    datePublished: PAGE_DATES[PATH].published, dateModified: PAGE_DATES[PATH].modified,
    author: { "@type": "Person", name: "Axel Celotto", url: SITE, sameAs: ["https://www.linkedin.com/in/axel-celotto-465718444"] }, publisher: { "@type": "Organization", name: "IdeaForge", url: SITE },
    mainEntityOfPage: `${SITE}${PATH}`, about: ["IdeaBrowser", "Exploding Topics", "idée de startup", "idée de SaaS"],
  };
  const itemList = {
    "@context": "https://schema.org", "@type": "ItemList", name: TITLE,
    itemListElement: list.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: s.url })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(itemList)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Alternatives à IdeaBrowser", url: `${SITE}${PATH}` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/idees">{_("Idées par thème")}</a>
        <a className="btn dark" href="/quiz">{_("Quel business lancer ?")}</a>
      </div></header>
      <main className="wrap coll">
        <nav className="crumbs" aria-label={_("Fil d'Ariane")}><a href="/">{_("Accueil")}</a> › <span>{_("Alternatives à IdeaBrowser")}</span></nav>
        <h1>{_(TITLE)}</h1>
        <p className="coll-count">{_("Comparatif mis à jour en janvier 2027")}</p>
        <p className="coll-intro">{_("Réponse courte : IdeaBrowser et Exploding Topics sont en anglais et montrent surtout des tendances du marché américain. Pour des idées de startup et de SaaS en français, chiffrées en euros (budget, revenus sur 24 mois, plan de lancement), l'alternative la plus directe est IdeaForge. Pour une très grande base internationale, ideas.xyz ; pour des idées de SaaS uniquement, SaaS Opportunités ; pour vérifier une tendance gratuitement, Google Trends.")}</p>

        <h2 className="coll-q">{_("Le comparatif en un coup d'œil")}</h2>
        <div className="tablewrap"><table>
          <thead><tr><th>{_("Outil")}</th><th>{_("Idéal pour")}</th><th>{_("Prix")}</th><th>{_("Langue")}</th></tr></thead>
          <tbody>{list.map((s) => <tr key={s.name}><td><a href={s.url} rel={s.name === "IdeaForge" ? undefined : "noopener"}>{s.name}</a></td><td>{_(s.best)}</td><td>{_(s.price)}</td><td>{_(s.lang)}</td></tr>)}</tbody>
        </table></div>

        {list.map((s, i) => (
          <section key={s.name}>
            <h2 className="coll-q">{i + 1}. {s.name} : {_(s.best.charAt(0).toLowerCase() + s.best.slice(1))}</h2>
            <p className="coll-intro"><b>{_("Points forts :")}</b> {_(s.pros)}</p>
            <p className="coll-intro"><b>{_("Limites :")}</b> {_(s.cons)}</p>
          </section>
        ))}

        <h2 className="coll-q">{_("Lequel choisir selon ton besoin")}</h2>
        <ul className="etude-key">
          <li>{_("Tu débutes et tu veux une idée prête à lancer en France : IdeaForge, en commençant par le test gratuit de 6 questions.")}</li>
          <li>{_("Tu veux de l'inspiration chaque jour, en anglais : IdeaBrowser.")}</li>
          <li>{_("Tu veux repérer un marché qui émerge : Exploding Topics, puis Google Trends pour vérifier en France.")}</li>
          <li>{_("Tu as déjà une idée : passe-la au validateur gratuit IdeaForge avant d'y investir du temps.")}</li>
        </ul>

        <section className="coll-faq">
          <h2 className="coll-q">{_("Questions fréquentes")}</h2>
          {faq.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
        </section>
        <section className="coll-more">
          <h2 className="coll-q">{_("Passer à l'action")}</h2>
          <div className="coll-chips"><a href="/quiz">{_("Le test : quelle idée pour moi ?")}</a><a href="/meilleurs-sites-idees-business">{_("Meilleurs sites d'idées de business")}</a><a href="/idees/idees-micro-saas">{_("Idées de micro-SaaS")}</a><a href="/validate">{_("Valider mon idée")}</a></div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
