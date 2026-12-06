import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { getLocale, dict } from "@/lib/i18n";
import LangSwitcher from "@/components/LangSwitcher";
import Quiz from "@/components/Quiz";
import SeoGuide from "@/components/SeoGuide";
import { LegalFooter } from "@/components/LegalPage";
import { SITE, ldJson, breadcrumbLd, allIdeas, ideaFacts } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";
import { launchStatus } from "@/lib/launch";
import type { QuizIdea } from "@/lib/quiz";

export const dynamic = "force-dynamic";
const metadata: Metadata = {
  title: { absolute: "Quel business lancer ? Le test gratuit en 60 s · IdeaForge" },
  description: "Quelle idée de business est faite pour toi ? 6 questions sur ton budget, ton temps et tes compétences, et les 3 idées chiffrées qui te correspondent.",
  alternates: { canonical: "/quiz" },
  openGraph: { title: "Quelle idée de business est faite pour toi ?", description: "Le test en 60 secondes : tes 3 idées de business chiffrées.", url: "/quiz" },
};

export default async function QuizPage() {
  const locale = getLocale();
  const t = dict(locale);
  const launch = await launchStatus();
  const all = await allIdeas();
  const ideas: QuizIdea[] = all.map((it) => {
    const f = ideaFacts(it);
    return {
      id: it.id, title: it.title, sector: it.sector, pitch: it.pitch, budget: f.budget, budgetMin: f.budgetNum || it.budget_min || 0,
      difficulty: it.difficulty || 2, revenue: it.revenue, delai: it.delai, score: scoreIdea(it).score, mrr12: f.mrr12Txt,
      online: f.kind === "saas", tags: it.tags || [],
      view: { title: _(it.title), sector: _(it.sector), pitch: it.pitch ? _(it.pitch) : null, budget: _(f.budget) },
    };
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Quelle idée pour moi ?", url: `${SITE}/quiz` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">←</a>
      </div></header>

      <section className="hero" style={{ paddingBottom: 18 }}>
        <div className="wrap" style={{ maxWidth: 760 }}>
          <div className="stat">{_("🎯 Le test · 60 secondes · gratuit")}</div>
          <h1>{_("Quelle idée de business est faite pour toi ?")}</h1>
          <p>{_("6 questions sur ton budget, ton temps et tes compétences. On compare ton profil aux")} {ideas.length} {_("idées chiffrées du catalogue et on te donne les 3 qui te correspondent.")}</p>
        </div>
      </section>

      <section style={{ paddingTop: 6 }}>
        <div className="wrap">
          <Quiz ideas={ideas} price={launch.price} full={launch.full} total={ideas.length} />
        </div>
      </section>

      <SeoGuide
        sections={[
          { h: "Quel business lancer ? Le test pour trouver ton idée", p: [`Il n'existe pas de « meilleure idée de business » pour tout le monde. La bonne idée dépend de ton budget, du temps que tu peux y consacrer, de ce que tu sais déjà faire et de ce qui te motive. Le test IdeaForge compare ces critères aux ${ideas.length} idées chiffrées du catalogue pour te proposer les 3 qui te correspondent le mieux.`, "En 6 questions, tu obtiens des idées concrètes avec leur budget de départ, leur score et leur potentiel de revenus, au lieu d'une liste générique."] },
          { h: "Comment le test choisit tes idées", list: ["Ton budget de départ : on écarte les idées trop chères pour toi", "Ton temps disponible : soir et week-end, mi-temps ou plein temps", "Tes points forts : vendre, créer du contenu, la tech ou rien de particulier", "Ton objectif de revenus et ta tolérance au risque", "Puis un classement selon la demande, la marge et la vitesse de lancement"] },
          { h: "Et après le test ?", p: ["Ta meilleure idée est débloquée gratuitement avec ton e-mail : budget détaillé, revenus projetés sur 24 mois, concurrents et plan de lancement. Tu peux ensuite la valider avec de vrais clients avant de construire quoi que ce soit."] },
        ]}
        faq={[
          { q: "Le test est-il gratuit ?", a: "Oui, le test est gratuit et prend environ 60 secondes. Ta meilleure idée est débloquée gratuitement avec ton e-mail." },
          { q: "Quel business lancer sans argent ?", a: "Les idées de services et les outils en ligne simples démarrent souvent avec moins de 1 000 €. Indique un petit budget dans le test et il ne te proposera que des idées accessibles." },
          { q: "Quel business lancer à côté de son travail ?", a: "Choisis « le soir et le week-end » dans le test : il privilégie les idées qui se lancent avec peu de temps, souvent des produits en ligne qui demandent peu de suivi client." },
          { q: "Les revenus annoncés sont-ils garantis ?", a: "Non. Ce sont des projections calculées avec des hypothèses détaillées dans chaque fiche, pour t'aider à comparer les idées, pas des promesses." },
        ]}
      />
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
