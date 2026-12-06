import type { Metadata } from "next";
import { _, pack, tm } from "@/lib/tr";
import { IDEAS } from "@/lib/ideas";
import { getLocale, dict } from "@/lib/i18n";
import LangSwitcher from "@/components/LangSwitcher";
import Validator from "@/components/Validator";
import SeoGuide from "@/components/SeoGuide";
import { LegalFooter } from "@/components/LegalPage";
import { SITE, ldJson, breadcrumbLd, webPageLd } from "@/lib/seo";

export const dynamic = "force-dynamic";
const metadata: Metadata = {
  title: "Valider son idée de business gratuitement",
  description: "Colle ton idée de business ou de SaaS : score sur 100, preuves de demande en direct, stack technique, prompt de création et plan sur 30 jours.",
  alternates: { canonical: "/validate" },
};

export default function ValidatePage() {
  const locale = getLocale();
  const t = dict(locale);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson({
        "@context": "https://schema.org", "@type": "WebApplication", name: "Validateur d'idées de business IdeaForge",
        url: `${SITE}/validate`, applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "fr-FR",
        description: "Outil gratuit qui note une idée de business sur 100, montre des preuves de demande réelles, propose une stack technique, un prompt de création et un plan sur 30 jours.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        publisher: { "@type": "Organization", name: "IdeaForge", url: SITE },
      })} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Valider une idée", url: `${SITE}/validate` }]))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(webPageLd({ name: "Valider son idée de business gratuitement", description: "Score, preuves de demande, stack et plan de 30 jours pour ton idée.", path: "/validate" }))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <a className="btn" href="/radar">{t.radar_nav}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">←</a>
      </div></header>

      <section className="hero" style={{ paddingBottom: 20 }}>
        <div className="wrap">
          <div className="stat">⚡ {t.val_nav}</div>
          <h1>{t.val_h}</h1>
          <p>{t.val_sub}</p>
        </div>
      </section>

      <section style={{ paddingTop: 10 }}>
        <div className="wrap" style={{ maxWidth: 760 }}>
          <Validator t={t} locale={locale} tm={pack(locale, IDEAS.flatMap((i) => [i.sector, i.title, i.pitch ?? "", i.benchmark ?? ""]).filter(Boolean))} />
        </div>
      </section>

      <SeoGuide
        sections={[
          { h: "Comment valider une idée de business avant de la lancer ?", p: ["Valider une idée, c'est vérifier qu'un vrai problème existe, que des gens paient déjà pour le régler et que tu peux atteindre ces clients à un coût raisonnable. Le validateur IdeaForge fait une première analyse en 30 secondes : il note ton idée sur 100, cherche des signes de demande réelle et propose un plan d'action sur 30 jours.", "Ce score ne remplace pas des conversations avec de vrais clients, mais il t'évite de passer des mois sur une idée sans demande, et il te dit par où commencer."] },
          { h: "Ce que le validateur analyse", list: ["La demande : des gens cherchent-ils déjà une solution à ce problème ?", "La concurrence : assez de concurrents pour prouver le marché, pas trop pour percer", "La marge : ce qu'il te reste sur chaque vente une fois les coûts payés", "La vitesse de lancement : le temps pour sortir une première version vendable", "La stack conseillée et un prompt pour construire ton produit avec l'IA"] },
          { h: "Les 5 étapes pour valider ton idée", ordered: true, list: ["Écris le problème en une phrase et décris ton client idéal précisément", "Note ton idée avec le validateur et lis les points faibles", "Trouve 3 concurrents et leurs prix : c'est la preuve que des clients paient", "Parle à 5 à 10 personnes de ta cible avant de construire quoi que ce soit", "Crée une page simple avec ton offre et un prix, puis compte les inscriptions"] },
        ]}
        faq={[
          { q: "Le validateur d'idée est-il gratuit ?", a: "Oui, l'analyse de base est gratuite et sans inscription. Les fiches complètes du catalogue (budget détaillé, revenus sur 24 mois, concurrents, plan) font partie de l'accès membre." },
          { q: "Que veut dire un score de 70 sur 100 ?", a: "C'est une idée solide sur le papier : la demande et la marge sont bonnes. Il reste à le confirmer avec de vrais clients. En dessous de 50, le validateur te dit quel critère faible corriger en priorité." },
          { q: "Mon idée est-elle protégée quand je la saisis ?", a: "Ton texte sert uniquement à générer l'analyse. Il n'est ni publié ni partagé avec d'autres utilisateurs." },
          { q: "Comment savoir si une idée de business est rentable ?", a: "Il faut estimer combien de clients tu peux obtenir, à quel prix, et ce que coûte chaque client à servir et à acquérir. Les fiches IdeaForge font ce calcul sur 24 mois avec trois scénarios." },
        ]}
      />
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
