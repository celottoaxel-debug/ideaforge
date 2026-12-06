import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { getLocale, dict, type Locale } from "@/lib/i18n";
import LangSwitcher from "@/components/LangSwitcher";
import { SITE, ldJson, breadcrumbLd, webPageLd } from "@/lib/seo";
import SeoGuide from "@/components/SeoGuide";
import { LegalFooter } from "@/components/LegalPage";

export const dynamic = "force-dynamic";
const metadata: Metadata = { title: "Radar des niches et marchés qui montent", description: "Les niches de business et de SaaS qui montent : signaux de demande, nouvelles idées repérées par IA et tendances à surveiller.", alternates: { canonical: "/radar" } };

type L = Locale;
const SOURCES: { name: string; url: string; ic: string; desc: Record<L, string> }[] = [
  { name: "Product Hunt", url: "https://www.producthunt.com/", ic: "🚀", desc: { fr: "Les lancements de produits du jour.", en: "Today's product launches.", es: "Los lanzamientos del día." } },
  { name: "Y Combinator Launches", url: "https://www.ycombinator.com/launches", ic: "🟧", desc: { fr: "Les nouvelles startups YC en direct.", en: "New YC startups, live.", es: "Nuevas startups de YC, en directo." } },
  { name: "Hacker News — Show", url: "https://news.ycombinator.com/show", ic: "🧡", desc: { fr: "Ce que les devs lancent en ce moment.", en: "What devs are shipping right now.", es: "Lo que los devs lanzan ahora." } },
  { name: "Indie Hackers", url: "https://www.indiehackers.com/products", ic: "💡", desc: { fr: "Produits bootstrappés et leurs revenus.", en: "Bootstrapped products and their revenue.", es: "Productos bootstrapped y sus ingresos." } },
  { name: "Reddit r/SaaS", url: "https://www.reddit.com/r/SaaS/top/?t=week", ic: "💬", desc: { fr: "Les douleurs et débats SaaS de la semaine.", en: "This week's SaaS pains and debates.", es: "Dolores y debates SaaS de la semana." } },
  { name: "GitHub Trending", url: "https://github.com/trending", ic: "⭐", desc: { fr: "Les dépôts qui montent (signaux techniques).", en: "Rising repos (tech signals).", es: "Repos en alza (señales técnicas)." } },
  { name: "Google Trends", url: "https://trends.google.com/trends/trendingsearches/daily", ic: "📈", desc: { fr: "Les recherches en forte hausse.", en: "Fast-rising searches.", es: "Búsquedas en fuerte alza." } },
  { name: "Reddit r/startups", url: "https://www.reddit.com/r/startups/top/?t=week", ic: "🌱", desc: { fr: "Besoins et retours de fondateurs.", en: "Founder needs and feedback.", es: "Necesidades y feedback de fundadores." } },
];

export default function RadarPage() {
  const locale = getLocale();
  const t = dict(locale);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(webPageLd({
        name: "Radar des niches et marchés qui montent", path: "/radar", type: "CollectionPage",
        description: "Les sources à suivre pour repérer les niches de business et de SaaS en croissance : lancements, tendances de recherche, besoins de fondateurs.",
        extra: { mainEntity: { "@type": "ItemList", numberOfItems: SOURCES.length, itemListElement: SOURCES.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: s.url })) } },
      }))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Radar", url: `${SITE}/radar` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">← {t.idea_back.replace("← ", "")}</a>
      </div></header>

      <main className="wrap" style={{ paddingBlock: 40 }}>
        <div className="sec-head" style={{ margin: "0 0 28px" }}>
          <span className="eyebrow">{t.radar_nav}</span>
          <h1 style={{ fontSize: "clamp(28px,4.4vw,40px)" }}>{t.radar_h}</h1>
          <p style={{ color: "var(--ink-2)", marginTop: 12 }}>{t.radar_sub}</p>
        </div>

        <h2 className="coll-q" style={{ marginTop: 0 }}>{locale === "en" ? _("Where to spot the niches that are taking off?") : locale === "es" ? _("¿Dónde detectar los nichos que despegan?") : _("Où repérer les niches qui décollent ?")}</h2>
        <div className="niche-grid">
          {SOURCES.map((s) => (
            <a className="niche" key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">
              <div className="niche-top"><span className="niche-ic" style={{ background: "var(--surface-2)" }}>{s.ic}</span></div>
              <h3>{s.name} <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>↗</span></h3>
              <p>{s.desc[locale]}</p>
            </a>
          ))}
        </div>

        <div className="card" style={{ marginTop: 22, background: "var(--green-wash)", borderColor: "color-mix(in srgb, var(--green) 28%, var(--line))" }}>
          <p style={{ fontSize: 14.5, color: "var(--ink)" }}>🤖 {t.radar_auto}</p>
        </div>
      </main>
      <SeoGuide
        sections={[
          { h: "Comment repérer une niche qui monte avant tout le monde ?", p: ["Les bonnes idées de business apparaissent souvent au même endroit : là où un problème nouveau touche beaucoup de monde (une nouvelle loi, une nouvelle technologie, un nouveau comportement) et où les solutions existantes sont encore mauvaises.", "Le radar IdeaForge suit ces signaux en continu : recherches en hausse, lancements de produits, nouvelles obligations réglementaires. Chaque jour, l'IA repère de nouvelles idées et les ajoute au catalogue avec leurs chiffres."] },
          { h: "Les signaux qui annoncent une opportunité", list: ["Une nouvelle obligation légale qui touche des milliers d'entreprises (facturation électronique, bilan carbone, accessibilité)", "Une recherche Google qui augmente plusieurs mois de suite", "Des clients qui se plaignent des outils existants dans les avis et les forums", "Un modèle qui rapporte aux États-Unis et n'existe pas encore en France", "Une technologie qui fait chuter le coût d'un service, comme l'IA pour la rédaction ou la saisie"] },
          { h: "Du signal à l'idée chiffrée", p: ["Un signal ne suffit pas : il faut vérifier qu'il existe des clients prêts à payer et un moyen de les atteindre. C'est ce que font les fiches du catalogue, avec un budget de départ, des revenus projetés sur 24 mois et un plan de lancement pour chaque idée repérée."] },
        ]}
        faq={[
          { q: "Qu'est-ce qu'une niche de business ?", a: "C'est un marché précis, avec une cible bien définie et un besoin particulier, par exemple les cabinets dentaires qui doivent gérer leurs rappels de rendez-vous. Une niche est plus facile à conquérir qu'un marché large." },
          { q: "Comment trouver une niche rentable ?", a: "Cherche un problème coûteux pour une cible précise qui a un budget, vérifie que des concurrents gagnent déjà de l'argent, puis trouve un angle qu'ils traitent mal." },
          { q: "À quelle fréquence le radar est-il mis à jour ?", a: "De nouvelles idées sont repérées et ajoutées au catalogue chaque jour." },
        ]}
      />
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
