import { getLocale, dict } from "@/lib/i18n";
import LangSwitcher from "@/components/LangSwitcher";
import Quiz from "@/components/Quiz";
import { SITE, ldJson, breadcrumbLd, allIdeas, ideaFacts } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";
import { launchStatus } from "@/lib/launch";
import type { QuizIdea } from "@/lib/quiz";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Quelle idée de business est faite pour toi ? Le test en 60 secondes",
  description: "6 questions sur ton budget, ton temps et tes compétences : on compare ton profil à toutes les idées chiffrées d'IdeaForge et on te donne les 3 qui te correspondent.",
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
    };
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Quelle idée pour moi ?", url: `${SITE}/quiz` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">IF</span> IdeaForge</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">←</a>
      </div></header>

      <section className="hero" style={{ paddingBottom: 18 }}>
        <div className="wrap" style={{ maxWidth: 760 }}>
          <div className="stat">🎯 Le test · 60 secondes · gratuit</div>
          <h1>Quelle idée de business est faite pour toi ?</h1>
          <p>6 questions sur ton budget, ton temps et tes compétences. On compare ton profil aux {ideas.length} idées chiffrées du catalogue et on te donne les 3 qui te correspondent.</p>
        </div>
      </section>

      <section style={{ paddingTop: 6 }}>
        <div className="wrap">
          <Quiz ideas={ideas} price={launch.price} full={launch.full} total={ideas.length} />
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div className="brand"><span className="mk">IF</span> IdeaForge</div>
          <p style={{ marginTop: 12 }}>© 2026 IdeaForge · {t.foot_tag}</p>
        </div>
      </footer>
    </>
  );
}
