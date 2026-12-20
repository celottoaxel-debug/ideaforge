import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { getLocale, dict } from "@/lib/i18n";
import { allIdeas, SITE, ldJson, breadcrumbLd, ideaFacts } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";
import { dailyPick, weekTrends, todayLabel } from "@/lib/daily";
import { getPlan, isMember } from "@/lib/plan";
import { PRICE_MONTHLY } from "@/lib/admin";
import LangSwitcher from "@/components/LangSwitcher";
import IdeaRow from "@/components/IdeaRow";
import DailySignup from "@/components/DailySignup";
import { LegalFooter } from "@/components/LegalPage";

export const dynamic = "force-dynamic";
const metadata: Metadata = {
  title: "L'idée de business du jour",
  description: "Chaque matin, une nouvelle idée de business ou de SaaS chiffrée : budget, revenus, concurrents. Plus les niches qui montent cette semaine.",
  alternates: { canonical: "/aujourdhui" },
};

export default async function TodayPage() {
  const locale = getLocale();
  const t = dict(locale);
  const ideas = await allIdeas();
  const [{ idea, fresh, others }, week] = await Promise.all([dailyPick(ideas), weekTrends(ideas)]);
  const member = isMember(await getPlan());
  const f = ideaFacts(idea);
  const score = scoreIdea(idea).score;
  const maxCount = Math.max(1, ...week.trends.map((x) => x.count));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Idée du jour", url: `${SITE}/aujourdhui` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">← {t.idea_back.replace("← ", "")}</a>
      </div></header>

      <main className="wrap today" style={{ paddingBlock: 40 }}>
        <div className="sec-head" style={{ margin: "0 0 24px" }}>
          <span className="eyebrow">☀️ {todayLabel(locale)}</span>
          <h1 style={{ fontSize: "clamp(28px,4.4vw,42px)" }}>{_("L'idée du jour")}</h1>
          <p style={{ color: "var(--ink-2)", marginTop: 12 }}>
            {fresh
              ? _("Repérée ce matin par le moteur IdeaForge, avec ses chiffres. Une nouvelle arrive demain.")
              : _("Le moteur n'a rien publié depuis hier : voici une idée du catalogue, choisie pour aujourd'hui.")}
          </p>
        </div>

        <a className="today-hero" href={`/idea/${idea.id}`}>
          <span className="sector">{_(idea.sector)}</span>
          <h2>{_(idea.title)}</h2>
          {idea.pitch && <p>{_(idea.pitch)}</p>}
          <div className="today-stats">
            <span><b className="mono">{_(f.budget)}</b><i>{_("mise de départ")}</i></span>
            <span><b className="mono">{f.mrr12Txt}</b><i>{_("CA mensuel, an 1*")}</i></span>
            <span><b className="mono">{score}/100</b><i>{_("score")}</i></span>
            {idea.delai && <span><b className="mono">{_(idea.delai)}</b><i>{_("pour lancer")}</i></span>}
          </div>
          <span className="today-open">{_("Lire la fiche complète →")}</span>
        </a>

        {others.length > 0 && (
          <>
            <h2 className="coll-q">{_("Aussi repérées aujourd'hui")}</h2>
            <div className="irows">{others.map((it) => <IdeaRow key={it.id} it={it} />)}</div>
          </>
        )}

        {!member && (
          <div className="lm-narrow" style={{ marginTop: 30 }}>
            <div className="lm">
              <span className="lm-medal" aria-hidden="true">📬</span>
              <div className="lm-txt">
                <span className="eyebrow">{_("Gratuit")}</span>
                <h2>{_("Reçois l'idée du jour chaque matin")}</h2>
                <p>{_("Une idée chiffrée dans ta boîte mail à 9 h, du mardi au dimanche, et le drop de la semaine le lundi. Désinscription en 1 clic.")}</p>
              </div>
              <div className="lm-side"><DailySignup source="today" /></div>
            </div>
          </div>
        )}

        <h2 className="coll-q">{_("Ce qui monte cette semaine")}</h2>
        {week.total > 0 ? (
          <>
            <p style={{ color: "var(--ink-2)", marginTop: 0 }}>{_("{n} nouvelles idées repérées ces 7 derniers jours. Les secteurs où le moteur en trouve le plus :", { n: week.total })}</p>
            <div className="trend-list">
              {week.trends.map((tr) => (
                <div className="trend" key={tr.sector}>
                  <div className="trend-top">
                    <b>{_(tr.sector)}</b>
                    <span className="mono">{tr.count > 1 ? _("{n} idées", { n: tr.count }) : _("1 idée")}</span>
                  </div>
                  <div className="trend-bar"><i style={{ width: `${(tr.count / maxCount) * 100}%` }} /></div>
                  <ul>{tr.ideas.map((it) => <li key={it.id}><a href={`/idea/${it.id}`}>{_(it.title)}</a></li>)}</ul>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p style={{ color: "var(--ink-2)" }}>{_("Pas encore de nouvelles idées cette semaine. Reviens demain matin.")}</p>
        )}

        <div className="card today-cta">
          <div>
            <h3>{member ? _("Tu as accès à toutes les fiches complètes") : _("Débloque toutes les fiches, chaque jour")}</h3>
            <p>{member
              ? _("Budget détaillé, revenus sur 24 mois, concurrents, plan de 12 semaines et prompt pour construire le produit avec l'IA.")
              : _("L'abonnement à {m} €/mois donne accès à chaque nouvelle idée en entier dès sa sortie, plus tout le catalogue. Résiliable en 1 clic.", { m: PRICE_MONTHLY })}</p>
          </div>
          <a className="btn primary" href={member ? `/idea/${idea.id}` : "/#pricing"}>{member ? _("Ouvrir la fiche du jour") : _("Voir l'abonnement")}</a>
        </div>

        <p style={{ fontSize: 13, color: "var(--ink-3)", marginTop: 18 }}>{_("* Estimation à 12 mois, calculée avec les hypothèses détaillées dans chaque fiche. Pas une promesse de résultat.")} · <a href="/radar" style={{ textDecoration: "underline" }}>{_("Les sources à surveiller")}</a></p>
      </main>
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
