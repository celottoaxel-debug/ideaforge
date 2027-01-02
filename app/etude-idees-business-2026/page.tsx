import { _, localeTag, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { allIdeas, ideaFacts, etudeUpdatedAt, SITE, ldJson, breadcrumbLd, faqLd } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";
import { LegalFooter } from "@/components/LegalPage";
import type { Idea } from "@/lib/types";

// Étude originale calculée sur tout le catalogue : des chiffres que Google, les IA et les journalistes peuvent citer.
export const dynamic = "force-dynamic";

const DESC = "Étude IdeaForge sur ses idées de business chiffrées : budget minimum médian, revenus projetés à 12 mois, délai de lancement, part de l'IA, secteurs.";

const metadata: Metadata = {
  title: { absolute: "Étude 2026 : combien coûte et rapporte une idée de business" },
  description: DESC,
  alternates: { canonical: "/etude-idees-business-2026" },
  openGraph: { type: "article", url: "/etude-idees-business-2026", title: "Étude 2026 : combien coûte et rapporte une idée de business", description: "Budget minimum médian, revenus projetés à 12 mois, délais et secteurs : les chiffres du catalogue IdeaForge, avec la méthode." },
};

const median = (a: number[]) => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return 0; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const eur = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Math.round(n / 10) * 10)} €`;
const weeks = (it: Idea) => { const m = (it.delai || "").toLowerCase().match(/(\d+(?:,\d+)?)\s*(?:[–-]\s*\d+(?:,\d+)?)?\s*(sem|mois|jour)/); if (!m) return 99; const v = parseFloat(m[1].replace(",", ".")); return m[2] === "mois" ? v * 4.3 : m[2] === "jour" ? v / 7 : v; };
const isAI = (i: Idea) => /\bIA\b|agent|GPT|intelligence artificielle/i.test([i.title, i.pitch, ...(i.tags || [])].join(" "));

export default async function Etude() {
  const ideas = await allIdeas();
  const n = ideas.length;
  const facts = ideas.map((it) => ({ it, f: ideaFacts(it), s: scoreIdea(it).score }));
  const budgets = ideas.map((i) => i.budget_min ?? NaN);
  const mrr = facts.map((x) => x.f.mrr12);
  const be = facts.map((x) => x.f.breakEven).filter((x): x is number => !!x);
  const ai = facts.filter((x) => isAI(x.it));
  const under1k = ideas.filter((i) => (i.budget_min ?? 99_999) <= 1000).length;
  const fast = ideas.filter((i) => weeks(i) <= 4).length;
  const sectors = Object.entries(facts.reduce<Record<string, typeof facts>>((m, x) => { (m[x.it.sector || "Autre"] ||= []).push(x); return m; }, {}))
    .map(([k, v]) => ({ k, n: v.length, budget: median(v.map((x) => x.it.budget_min ?? NaN)), mrr: median(v.map((x) => x.f.mrr12)), score: Math.round(median(v.map((x) => x.s))) }))
    .sort((a, b) => b.n - a.n).slice(0, 8);
  const top = [...facts].sort((a, b) => b.s - a.s).slice(0, 10);
  const updatedAt = etudeUpdatedAt(ideas);
  const updated = updatedAt.toLocaleDateString(localeTag(), { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

  const key = [
    `Le budget de départ minimum médian d'une idée de business du catalogue est de ${eur(median(budgets))} (bas de la fourchette estimée).`,
    `${pct(under1k, n)} % des idées peuvent démarrer avec 1 000 € ou moins.`,
    `Le revenu mensuel médian projeté après 12 mois (scénario réaliste) est de ${eur(median(mrr))} : une projection, pas un résultat observé.`,
    `${pct(ai.length, n)} % des idées reposent sur l'intelligence artificielle.`,
    `${pct(fast, n)} % des idées peuvent être lancées en 4 semaines ou moins.`,
    `${pct(be.filter((x) => x <= 12).length, n)} % des idées atteignent l'équilibre mensuel en 12 mois ou moins dans le scénario réaliste.`,
  ];
  const faq = [
    { q: "Combien faut-il pour lancer une idée de business en 2026 ?", a: `D'après l'étude IdeaForge sur ${n} idées chiffrées, le budget de départ minimum médian est de ${eur(median(budgets))} (bas de la fourchette estimée), et ${pct(under1k, n)} % des idées peuvent démarrer avec 1 000 € ou moins. Le budget réel peut être plus élevé : chaque fiche donne la fourchette complète.` },
    { q: "Combien rapporte une idée de business la première année ?", a: `Dans le scénario réaliste des dossiers IdeaForge, le revenu mensuel médian atteint ${eur(median(mrr))} au bout de 12 mois. C'est une projection calculée avec des hypothèses affichées, pas une moyenne observée sur des entreprises réelles ni une garantie.` },
    { q: "Les idées de business avec l'IA sont-elles plus rentables ?", a: `Les ${ai.length} idées basées sur l'IA ont un revenu mensuel médian projeté à 12 mois de ${eur(median(ai.map((x) => x.f.mrr12)))}, pour un budget de départ minimum médian de ${eur(median(ai.map((x) => x.it.budget_min ?? NaN)))}.` },
    { q: "Comment citer cette étude ?", a: `« Étude IdeaForge 2026 sur ${n} idées de business chiffrées », avec un lien vers ${SITE}/etude-idees-business-2026. Les chiffres sont recalculés automatiquement quand le catalogue évolue.` },
  ];
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: "Étude 2026 : combien coûte et rapporte une idée de business",
    description: DESC, inLanguage: "fr-FR", dateModified: updatedAt.toISOString(), datePublished: "2026-12-06",
    author: { "@type": "Organization", name: "IdeaForge", url: SITE }, publisher: { "@type": "Organization", name: "IdeaForge", url: SITE },
    mainEntityOfPage: `${SITE}/etude-idees-business-2026`, about: ["idée de business", "création d'entreprise", "micro-SaaS", "intelligence artificielle"],
  };
  const dataset = {
    "@context": "https://schema.org", "@type": "Dataset", name: "Catalogue IdeaForge d'idées de business chiffrées",
    description: `Budget de départ, revenus projetés sur 24 mois, délai de lancement et secteur de ${n} idées de business.`,
    url: `${SITE}/etude-idees-business-2026`, creator: { "@type": "Organization", name: "IdeaForge", url: SITE }, inLanguage: "fr-FR",
    variableMeasured: ["budget de départ", "revenu mensuel à 12 mois", "délai de lancement", "secteur", "score sur 100"], dateModified: updatedAt.toISOString(),
    isAccessibleForFree: true, license: "https://creativecommons.org/licenses/by/4.0/",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(dataset)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Étude 2026", url: `${SITE}/etude-idees-business-2026` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/idees">{_("Idées par thème")}</a>
        <a className="btn dark" href="/#pricing">{_("Tarifs")}</a>
      </div></header>
      <main className="wrap coll">
        <nav className="crumbs" aria-label={_("Fil d'Ariane")}><a href="/">{_("Accueil")}</a> › <span>{_("Étude 2026")}</span></nav>
        <h1>{_("Étude 2026 : combien coûte et rapporte une idée de business")}</h1>
        <p className="coll-count">{n} {_("idées analysées · mise à jour le")} {updated}</p>
        <p className="coll-intro">{_("IdeaForge analyse et chiffre chaque idée de business de son catalogue avec la même méthode : budget de départ, revenus projetés sur 24 mois, nombre de clients nécessaires, délai de lancement et concurrents. Cette étude rassemble ces données pour répondre à une question simple : combien faut-il pour se lancer, et combien peut-on espérer gagner ?")}</p>

        <h2 className="coll-q">{_("Les chiffres clés")}</h2>
        <ul className="etude-key">{key.map((k) => <li key={k}>{_(k)}</li>)}</ul>

        <h2 className="coll-q">{_("Par secteur")}</h2>
        <div className="tablewrap"><table>
          <thead><tr><th>{_("Secteur")}</th><th>{_("Idées")}</th><th>{_("Budget de départ minimum médian")}</th><th>{_("Revenu mensuel médian à 12 mois")}</th><th>{_("Score médian")}</th></tr></thead>
          <tbody>{sectors.map((s) => <tr key={s.k}><td>{_(s.k)}</td><td>{s.n}</td><td>{eur(s.budget)}</td><td>{eur(s.mrr)}</td><td>{s.score}/100</td></tr>)}</tbody>
        </table></div>

        <h2 className="coll-q">{_("Les 10 idées les mieux notées")}</h2>
        <div className="tablewrap"><table>
          <thead><tr><th>{_("Idée")}</th><th>{_("Secteur")}</th><th>{_("Budget")}</th><th>{_("Revenus")}</th><th>{_("Score")}</th></tr></thead>
          <tbody>{top.map((x) => <tr key={x.it.id}><td><a href={`/idea/${x.it.id}`}>{_(x.it.title)}</a></td><td>{_(x.it.sector)}</td><td>{_(x.it.budget || x.f.budget)}</td><td>{_(x.it.revenue || x.f.mrr12Txt)}</td><td>{x.s}/100</td></tr>)}</tbody>
        </table></div>

        <h2 className="coll-q">{_("Ce qu'il faut retenir")}</h2>
        <p className="coll-intro">{_("Le budget n'est plus la barrière principale : une grande partie des idées du catalogue peuvent démarrer avec 1 000 € ou moins, grâce aux outils d'IA et aux services en ligne qui remplacent une équipe technique. La différence se fait sur le choix de l'idée : une demande réelle, des concurrents qui prouvent que des clients paient déjà, et un prix qui couvre le coût d'acquisition.")}</p>
        <p className="coll-intro">{_("Trois repères pour choisir, tirés de notre façon d'analyser les idées et non d'une statistique : une cible précise (une profession, une obligation légale), un prix mensuel qui rend chaque client rentable rapidement, et un lancement possible en quelques semaines avec une première version simple.")}</p>

        <h2 className="coll-q">{_("Méthode")}</h2>
        <p className="coll-intro">{_("Chaque idée est chiffrée avec un modèle identique : budget de départ (fourchette basse retenue), prix moyen par client, croissance du nombre de clients, désabonnement et coûts fixes, sur trois scénarios (prudent, réaliste, ambitieux). Les chiffres de cette page utilisent le scénario réaliste à 12 mois. Le score sur 100 combine la demande, la concurrence, la marge et la vitesse de lancement. Ce sont des projections, pas des promesses : les hypothèses sont détaillées dans chaque fiche.")}</p>

        <section className="coll-faq">
          <h2 className="coll-q">{_("Questions fréquentes")}</h2>
          {faq.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
        </section>
        <section className="coll-more">
          <h2 className="coll-q">{_("Explorer les idées")}</h2>
          <div className="coll-chips"><a href="/idees">{_("Toutes les idées par thème")}</a><a href="/quiz">{_("Le test : quelle idée pour moi ?")}</a><a href="/validate">{_("Valider mon idée")}</a></div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
