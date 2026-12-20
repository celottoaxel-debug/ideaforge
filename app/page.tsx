import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { locIdea, locIdeas } from "@/lib/tr-content";
import { createClient } from "@/lib/supabase/server";
import { getPlan, isMember } from "@/lib/plan";
import { isAdminEmail } from "@/lib/admin";
import { getLocale, dict } from "@/lib/i18n";
import { IDEAS } from "@/lib/ideas";
import CatalogGrid from "@/components/CatalogGrid";
import CheckoutButton from "@/components/CheckoutButton";
import BuyReassure from "@/components/BuyReassure";
import { SAMPLE_HREF } from "@/lib/sample";
import QuoteForm from "@/components/QuoteForm";
import LangSwitcher from "@/components/LangSwitcher";
import MobileMenuCloser from "@/components/MobileMenuCloser";
import { COLLECTIONS } from "@/lib/collections";
import { SITE, ldJson, organizationLd, faqLd, dedupeIdeas, ideaCount } from "@/lib/seo";
import { PRICE_LIFETIME, PRICE_MONTHLY } from "@/lib/admin";
import LightHero from "@/components/LightHero";
import ForgeHold from "@/components/ForgeHold";
import { homeCopy } from "@/lib/home-copy";
import { LeadMagnet, ExitOffer } from "@/components/LeadMagnet";
import { launchStatus, withLaunch } from "@/lib/launch";
import { parisToday } from "@/lib/advent";
import { dailyPick, todayLabel } from "@/lib/daily";
import { ideaFacts } from "@/lib/seo";
import DailySignup from "@/components/DailySignup";

const homeFaq = (lifetime: number, count: number) => [
  { q: "Qu'est-ce qu'IdeaForge ?", a: `IdeaForge est un catalogue de plus de ${count} idées de business et de logiciels analysées et chiffrées : marché, budget de départ, revenus projetés sur 24 mois, concurrents, risques, plan de lancement et prompts pour construire le produit avec l'IA. Créé en France par Axel Celotto, il s'adresse aux débutants qui veulent lancer un SaaS, un business en ligne ou une activité freelance.` },
  { q: "D'où viennent les chiffres des dossiers ?", a: "Les projections sont calculées à partir d'hypothèses expliquées dans chaque fiche (prix, coût d'acquisition, fidélité des clients, marge). Les références de marché citent des déclarations publiques. Ce sont des estimations pour comparer les idées, pas des promesses de résultat." },
  { q: "Quelle différence entre l'abonnement et l'accès à vie ?", a: `L'abonnement à ${PRICE_MONTHLY} € par mois donne accès aux fiches complètes et aux nouvelles idées tant qu'il est actif, résiliable à tout moment. L'accès à vie à ${lifetime} € est un paiement unique qui débloque tout, nouveautés comprises, plus le pack de 50 prompts.` },
  { q: "Puis-je utiliser les idées pour créer mon entreprise ?", a: "Oui, c'est l'objectif : tu peux librement t'inspirer des idées et utiliser les prompts pour lancer ta propre activité. Seule la revente ou la republication des fiches est interdite." },
  { q: "Y a-t-il une garantie ?", a: "Oui : satisfait ou remboursé pendant 14 jours, sur simple e-mail, même si tu as déjà utilisé le service." },
  { q: "Comment savoir si mon idée est bonne ?", a: "Le validateur gratuit donne un score, des liens vers des preuves de demande réelles, une stack technique et un plan de 30 jours. Les membres obtiennent aussi une analyse approfondie par IA." },
];


// Les problèmes récurrents des créateurs de SaaS, et l'outil IdeaForge qui répond à chacun.
const PROBLEMS = [
  { pb: "Je ne sais pas quoi construire.", tool: "L'idée du jour.", sol: "Chaque matin, une nouvelle idée repérée et chiffrée : budget, revenus, concurrents.", hook: "Une idée validée chaque matin", href: "/aujourdhui" },
  { pb: "J'ai peur de coder des mois pour rien.", tool: "Le validateur gratuit.", sol: "Un score, des preuves de demande réelle et un plan de 30 jours avant d'écrire une ligne de code.", hook: "Valide avant de coder", href: "/validate" },
  { pb: "Le marché bouge trop vite pour suivre.", tool: "Ce qui monte cette semaine.", sol: "Les secteurs où le moteur trouve le plus d'idées en ce moment, mis à jour tous les jours.", hook: "Ce qui monte cette semaine", href: "/aujourdhui" },
  { pb: "J'ai mon idée, je ne sais pas par où commencer.", tool: "La fiche complète.", sol: "Feuille de route de 12 semaines, risques à surveiller et le prompt « Lancer avec Claude » pour construire le produit.", hook: "De l'idée au MVP", href: SAMPLE_HREF },
  { pb: "Je ne sais pas comment trouver mes premiers clients.", tool: "Le plan de contenu.", sol: "Quoi publier, où et quand, pour faire connaître ton produit semaine après semaine.", hook: "Tes premiers clients", href: "/mon-business" },
  { pb: "Je lâche au bout de 3 semaines.", tool: "Mon business.", sol: "Prévu contre réel, un point chaque semaine par e-mail et 3 priorités IA pour avancer.", hook: "Ne lance plus seul", href: "/mon-business" },
];

export const dynamic = "force-dynamic";
const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const locale = getLocale();
  const launch = await launchStatus();
  const t = withLaunch(dict(locale), launch, locale);

  const NICHES = [
    { ic: "📊", c: "#4B7BF5", h: t.n1_h, p: t.n1_p, ceil: t.n1_c, ex: "Plausible · Fathom" },
    { ic: "✍️", c: "#22a86a", h: t.n2_h, p: t.n2_p, ceil: t.n2_c, ex: "Kit · Hypefury" },
    { ic: "⭐", c: "#e09b13", h: t.n3_h, p: t.n3_p, ceil: t.n3_c, ex: "Senja · Testimonial.to" },
    { ic: "💶", c: "#003d30", h: t.n4_h, p: t.n4_p, ceil: t.n4_c, ex: "Pennylane · Factorial" },
    { ic: "🔎", c: "#0D96F6", h: t.n5_h, p: t.n5_p, ceil: t.n5_c, ex: "Linkody · Rewardful" },
    { ic: "🤖", c: "#7C3AED", h: t.n6_h, p: t.n6_p, ceil: t.n6_c, ex: "Photo AI · Pikzels" },
  ];

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Catalogue : base statique (toujours dispo, gratuite) + idées découvertes en continu (Supabase, is_ai=true).
  // Si Supabase est indisponible, on retombe simplement sur la base statique.
  let extra: typeof IDEAS = [];
  try {
    const { data } = await supabase.from("ideas").select("*").eq("is_ai", true).order("created_at", { ascending: false }).limit(60);
    if (data) extra = dedupeIdeas((data as typeof IDEAS).filter((d) => !IDEAS.some((s) => s.id === d.id)));
  } catch {}
  const ideas = [...extra, ...IDEAS];
  const plan = await getPlan();
  const today = await dailyPick(ideas);
  // Abonnement mis en avant dès que son prix Stripe est configuré (STRIPE_MONTHLY_PRICE_ID dans Vercel).
  const subFirst = !!process.env.STRIPE_MONTHLY_PRICE_ID;
  const todayF = ideaFacts(today.idea);
  const member = isMember(plan);
  const advent = parisToday().month === 12; // en décembre, le calendrier de l'Avent remplace le popup de sortie
  const paid = plan === "lifetime" || plan === "monthly"; // le mois offert (parrainage) peut encore acheter
  // La page n'affiche que les 60 idées récentes + la base : les compteurs, eux, donnent le catalogue complet (comme le titre).
  const total = Math.max(await ideaCount(), ideas.length);
  const c = homeCopy(locale, total);
  // Arrondi à la dizaine : un chiffre juste pour Google et les IA, sans changer le texte (et sa traduction) à chaque nouvelle idée.
  const countRounded = Math.floor(total / 10) * 10;
  const HOME_FAQ = homeFaq(launch.price, countRounded);

  let favSet = new Set<string>();
  if (user) {
    const { data: favs } = await supabase.from("favorites").select("idea_id").eq("user_id", user.id);
    favSet = new Set((favs ?? []).map((f) => f.idea_id as string));
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(organizationLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson({ "@context": "https://schema.org", "@type": "WebSite", name: "IdeaForge", url: SITE, inLanguage: ["fr", "en", "es"] })} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson({
        "@context": "https://schema.org",
        "@type": "Product",
        name: "IdeaForge : catalogue d'idées de business chiffrées",
        description: `Plus de ${countRounded} idées de business analysées : budget, revenus sur 24 mois, concurrents, risques, plan de lancement et 50 prompts IA.`,
        brand: { "@type": "Brand", name: "IdeaForge" },
        url: SITE,
        offers: [
          { "@type": "Offer", name: "Accès à vie", price: String(launch.price), priceCurrency: "EUR", availability: "https://schema.org/InStock", url: `${SITE}/#pricing` },
          { "@type": "Offer", name: "Abonnement mensuel", price: String(PRICE_MONTHLY), priceCurrency: "EUR", availability: "https://schema.org/InStock", url: `${SITE}/#pricing` },
        ],
      })} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(HOME_FAQ))} />
      {(() => {
        const primary = (
          <>
            <a className="btn" href="/aujourdhui">{_("☀️ Idée du jour")}</a>
            <a className="btn" href="/quiz">{_("🎯 Quelle idée pour moi ?")}</a>
            <a className="btn" href="/validate">{t.val_nav}</a>
            <a className="btn" href="#catalogue">{t.nav_catalogue}</a>
            <a className="btn" href="/idees">{_("Thèmes")}</a>
            <a className="btn" href="/blog">{_("Blog")}</a>
            <a className="btn" href="#pricing">{t.nav_pricing}</a>
          </>
        );
        const secondary = (
          <>
            <a className="btn" href="/radar">{t.radar_nav}</a>
            <a className="btn" href="#devis">{t.nav_devis}</a>
            <a className="btn" href="/prompts">{_("🎁 50 prompts")}</a>
            <a className="btn" href="/parrainage">{_("🤝 Parrainage")}</a>
            {isAdminEmail(user?.email) && <a className="btn" href="/admin">{_("Admin")}</a>}
            {user && <a className="btn" href="/compte">{_("Mon compte")}</a>}
          </>
        );
        const links = <>{primary}{secondary}</>;
        const account = user ? <a className="btn dark" href="/auth/signout">{t.nav_logout}</a> : <a className="btn dark" href="/login">{t.nav_login}</a>;
        return (
          <header className="nav">
            <div className="wrap nav-in">
              <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
              {/* Ordinateur : liens en ligne */}
              <div className="nav-desk">
                {primary}
                <details className="nav-more">
                  <summary className="btn">{_("Plus ▾")}</summary>
                  <div className="nav-mob-panel">{secondary}</div>
                </details>
                <LangSwitcher current={locale} />
                {member && <span className="pill" style={{ background: "var(--green-wash)", color: "var(--green-ink)", fontWeight: 600 }}>{t.nav_member}</span>}
                {account}
              </div>
              {/* Mobile : menu repliable */}
              <MobileMenuCloser />
              <details className="nav-mob">
                <summary aria-label={_("Menu")}>{member && <span className="nav-mob-star">★</span>}<span className="burger" aria-hidden>☰</span></summary>
                <div className="nav-mob-panel">
                  {member && <span className="pill" style={{ background: "var(--green-wash)", color: "var(--green-ink)", fontWeight: 600, alignSelf: "flex-start" }}>{t.nav_member}</span>}
                  {links}
                  <LangSwitcher current={locale} />
                  {account}
                </div>
              </details>
            </div>
          </header>
        );
      })()}

      <LightHero
        locale={locale} count={total} title={c.bands[0].h} text={c.staticP} idea={locIdea(extra[0] ?? ideas[0], _)}
        primary={member ? { href: "#catalogue", label: c.ctaIdeas } : { href: "/quiz", label: _("🎯 Trouve ton idée en 60 s") }}
        secondary={member ? undefined : { href: "#pricing", label: subFirst ? _("S'abonner · {m} €/mois", { m: PRICE_MONTHLY }) : `${c.ctaLife} · ${launch.price} €` }}
      />

      {/* dégradé partagé par les lignes de circuit */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs><linearGradient id="trace-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#2fc07d" stopOpacity="0" /><stop offset=".25" stopColor="#2fc07d" /><stop offset=".75" stopColor="#e7ac3c" /><stop offset="1" stopColor="#e7ac3c" stopOpacity="0" /></linearGradient></defs>
      </svg>

      <section id="aujourdhui" style={{ paddingTop: "clamp(40px, 6vw, 72px)", paddingBottom: 0 }}>
        <div className="wrap">
          <div className="sec-head" data-reveal style={{ marginBottom: 18 }}>
            <span className="eyebrow">☀️ {todayLabel(locale)}</span>
            <h2>{_("Chaque matin, une nouvelle idée chiffrée")}</h2>
            <p>{_("Le moteur IdeaForge repère de nouvelles idées tous les jours. Celle d'aujourd'hui :")}</p>
          </div>
          <div className="today-home" data-reveal>
            <a className="today-hero" href={`/idea/${today.idea.id}`}>
              <span className="sector">{_(today.idea.sector)}</span>
              <h3>{_(today.idea.title)}</h3>
              {today.idea.pitch && <p>{_(today.idea.pitch)}</p>}
              <div className="today-stats">
                <span><b className="mono">{_(todayF.budget)}</b><i>{_("mise de départ")}</i></span>
                <span><b className="mono">{todayF.mrr12Txt}</b><i>{_("CA mensuel, an 1*")}</i></span>
              </div>
              <span className="today-open">{_("Lire la fiche →")}</span>
            </a>
            <div className="lm-side">
              {member ? (
                <>
                  <h3>{_("Les tendances de la semaine")}</h3>
                  <p>{_("Les secteurs où le moteur trouve le plus d'idées en ce moment, et toutes les idées repérées aujourd'hui.")}</p>
                  <a className="btn primary" href="/aujourdhui" style={{ justifyContent: "center" }}>{_("Voir ce qui monte →")}</a>
                </>
              ) : (
                <>
                  <h3>{_("Reçois-la chaque matin")}</h3>
                  <p>{_("Une idée chiffrée par e-mail chaque jour à 9 h. Gratuit, désinscription en 1 clic.")}</p>
                  <DailySignup source="home" />
                  <a href="/aujourdhui" style={{ fontSize: 13.5, color: "var(--green-ink)", fontWeight: 600, marginTop: 4 }}>{_("Voir ce qui monte cette semaine →")}</a>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="suite" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
        <div className="wrap">
          <div className="proofband" data-reveal="stagger">
            {c.proof.map((p) => (
              <div key={p.l}><span className="v">{p.v}{p.s && <small>{p.s}</small>}</span><span className="l">{p.l}</span></div>
            ))}
          </div>
        </div>
      </section>

      <Trace d="M0 45 H300 L340 20 H560 L600 45 H780 L820 70 H1140" nodes={[[340, 20], [600, 45], [820, 70]]} />

      <section id="problemes">
        <div className="wrap">
          <div className="sec-head" data-reveal><span className="eyebrow">{_("Problème → solution")}</span><h2>{_("Les 6 galères de tous ceux qui veulent lancer un SaaS")}</h2><p>{_("Elles reviennent tous les jours, pas une seule fois. Voici ce qu'IdeaForge fait pour chacune.")}</p></div>
          <div className="ps-grid" data-reveal="stagger">
            {PROBLEMS.map((x, i) => (
              <a className="ps" key={i} href={x.href}>
                <span className="ps-n mono">0{i + 1}</span>
                <q>{_(x.pb)}</q>
                <div className="ps-sol"><b>{_(x.tool)}</b> {_(x.sol)}</div>
                <span className="ps-hook">{_(x.hook)} →</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {(
        <section id="pricing" className="tint">
          <div className="wrap">
            {subFirst
              ? <div className="sec-head" data-reveal><span className="eyebrow">{_("Abonnement")}</span><h2>{_("Une nouvelle idée complète chaque matin")}</h2><p>{_("Chaque idée du jour en entier dès sa sortie, tout le catalogue, et le suivi de ton business. Résiliable en 1 clic.")}</p></div>
              : <div className="sec-head" data-reveal><span className="eyebrow">{c.ctaLife}</span><h2>{_("Un paiement, tout débloqué, pour toujours")}</h2><p>{t.price_sub}</p></div>}
            <div className="plans" data-reveal="stagger">
              <div className={subFirst ? "plan feat" : "plan"}>
                {subFirst && <span className="badge">{_("Recommandé")}</span>}
                <span className="pname">{subFirst ? _("Abonnement mensuel") : t.p_monthly}</span>
                <div className="price"><span className="amt">{PRICE_MONTHLY}€</span><span className="per">{t.per_month}</span></div>
                <ul>{subFirst ? <li>{_("☀️ L'idée du jour en entier, chaque matin, dès sa sortie")}</li> : <li>{t.p_m_f1}</li>}<li>{t.p_m_f2}</li><li>{t.p_m_f3}</li><li>{_("📈 Mon business : jusqu'à 5 business suivis, prévu vs réel, point hebdo par e-mail et priorités IA à tout moment")}</li></ul>
                {paid
                  ? <span className="btn" style={{ justifyContent: "center", width: "100%" }}>{t.nav_member}</span>
                  : <CheckoutButton plan="monthly" label={subFirst ? _("S'abonner pour {m} €/mois", { m: PRICE_MONTHLY }) : t.p_m_cta} redirecting={t.redirecting} unavailable={t.pay_unavailable} className={subFirst ? "btn primary" : "btn"} />}
              </div>
              <div className={subFirst ? "plan" : "plan feat"}>
                {!subFirst && <span className="badge">{_("Le plus avantageux")}</span>}
                <span className="pname">{t.p_life}</span>
                <div className="price"><span className="amt">{launch.price}€</span>{launch.active && <span className="was">{launch.full}€</span>}</div>
                {launch.active && <div className="launch-seats"><span>{_("🔥 Offre de lancement")}</span><b className="mono">{launch.remaining} / {50} {_("places restantes")}</b><i style={{ width: `${(launch.remaining / 50) * 100}%` }} /></div>}
                <ul>
                  <li>{_("Les {n} fiches complètes débloquées, pour toujours", { n: total })}</li>
                  <li>{_("Pour chaque idée : revenus sur 24 mois, concurrents, risques et feuille de route de 12 semaines")}</li>
                  <li>{_("Le prompt « Lancer avec Claude » pour construire ton produit avec l'IA")}</li>
                  <li>{t.p_l_f3}</li>
                  <li>{_("Les nouvelles idées de chaque semaine, incluses à vie")}</li>
                  <li>{_("📈 Mon business : 1 business suivi, prévu vs réel, point hebdo par e-mail et 3 priorités IA chaque semaine")}</li>
                  <li className="bonus">{t.p_l_b1}</li><li className="bonus">{t.p_l_b2}</li>
                </ul>
                <div className="compare">{t.compare}</div>
                {paid
                  ? <span className="btn primary" style={{ justifyContent: "center", width: "100%" }}>{t.nav_member}</span>
                  : <CheckoutButton plan="lifetime" label={t.p_l_cta} redirecting={t.redirecting} unavailable={t.pay_unavailable} className={subFirst ? "btn" : "btn primary"} />}
              </div>
            </div>
            <p className="plans-vs">{_("Mensuel : {m} €/mois, résiliable en 1 clic depuis ton compte. À vie : {p} € une seule fois, sans abonnement caché.", { m: PRICE_MONTHLY, p: launch.price })} <a href={SAMPLE_HREF}>{_("👀 Voir un exemple de fiche complète")}</a> · <a href="/mon-business">{_("📈 Voir la démo de « Mon business » (gratuite)")}</a></p>
            <BuyReassure sample={false} />
            <div className="places">
              <div className="places-note" style={{ marginTop: 0, textAlign: "center" }}>{t.places_note}</div>
            </div>
          </div>
        </section>
      )}

      <section id="how" className="tint">
        <div className="wrap">
          <div className="sec-head" data-reveal><span className="eyebrow">{c.howEye}</span><h2>{c.howH}</h2><p>{c.howP}</p></div>
          <Trace d="M190 45 H570 M570 45 H950" nodes={[[190, 45], [570, 45], [950, 45]]} />
          <div className="how3" data-reveal="stagger">
            {c.how.map((h, i) => (
              <div className="step" key={i}><span className="n mono">0{i + 1}</span><h3>{h.h}</h3><p>{h.p}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="forger" className="forge-sec">
        <div className="wrap">
          <div className="sec-head" data-reveal><span className="eyebrow">{c.forgeEye}</span><h2>{c.forgeH}</h2><p>{c.forgeP}</p></div>
          <div data-reveal>
            <ForgeHold
              ideas={locIdeas(ideas.filter((x) => x.budget && x.revenue).slice(0, 60).map((x) => ({ id: x.id, title: x.title, sector: x.sector, pitch: x.pitch, budget: x.budget, revenue: x.revenue, delai: x.delai })), _)}
              labels={c.forgeL}
            />
          </div>
        </div>
      </section>

      <Trace d="M0 20 H420 L460 45 H680 L720 70 H1140" nodes={[[460, 45], [720, 70]]} />

      {!member && (
        <section id="top10" style={{ paddingBlock: "clamp(30px, 5vw, 60px)" }}>
          <div className="wrap"><LeadMagnet locale={locale} /></div>
        </section>
      )}

      <section id="catalogue">
        <div className="wrap">
          <div className="sec-head" data-reveal>
            <span className="eyebrow">{_("IdeaForge")}</span>
            <h2>{t.cat_h2}</h2>
            <p>{member ? t.cat_sub_member : t.cat_sub_free}</p>
          </div>
          <CatalogGrid ideas={locIdeas(ideas, _)} favIds={[...favSet]} t={t} />
        </div>
      </section>

      <section id="niches" className="tint">
        <div className="wrap">
          <div className="sec-head" data-reveal><span className="eyebrow">{t.niche_eye}</span><h2>{t.niche_h2}</h2><p>{t.niche_sub}</p></div>
          <div className="niche-grid" data-reveal="stagger">
            {NICHES.map((n, i) => (
              <article className="niche" key={i}>
                <div className="niche-top"><span className="niche-ic" style={{ background: n.c }}>{n.ic}</span></div>
                <h3>{n.h}</h3>
                <p>{n.p}</p>
                <div className="niche-foot"><span className="niche-ceil mono">{n.ceil}</span><span className="niche-ex">{n.ex}</span></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="devis" className="tint">
        <div className="wrap">
          <div className="sec-head" data-reveal><h2>{t.devis_h2}</h2><p>{t.devis_sub}</p></div>
          <QuoteForm t={t} />
        </div>
      </section>

      <section>
        <div className="wrap coll" style={{ padding: 0, maxWidth: 1140 }}>
          <h2 style={{ fontSize: 26, marginBottom: 12 }}>{c.themesH}</h2>
          <div className="coll-chips">{COLLECTIONS.map((c) => <a key={c.slug} href={`/idees/${c.slug}`}>{_(c.label)}</a>)}</div>
        </div>
      </section>

      <section>
        <div className="wrap coll-faq" style={{ maxWidth: 860, marginTop: 0 }}>
          <h2 style={{ fontSize: 26 }}>{c.faqH}</h2>
          {HOME_FAQ.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
        </div>
      </section>

      {!member && (
        <section style={{ paddingBottom: 30 }}>
          <div className="wrap">
            <div className="final" data-reveal>
              <span className="orbit" aria-hidden="true" />
              <span className="eyebrow">{_("IdeaForge")}</span>
              <h2>{c.finalH}</h2>
              <p>{subFirst ? _("Une nouvelle idée chiffrée chaque matin, toutes les fiches complètes et le suivi de ton business. Résiliable en 1 clic.") : c.finalP}</p>
              <div className="fh-cta">
                <a className="btn amber lg" href="#pricing">{subFirst ? _("S'abonner · {m} €/mois", { m: PRICE_MONTHLY }) : <>{c.ctaLife} · {launch.price} €</>}</a>
                <a className="btn ghost lg" href="#catalogue">{c.ctaIdeas}</a>
              </div>
            </div>
          </div>
        </section>
      )}

      {!advent && !member && <ExitOffer locale={locale} />}

      <footer>
        <div className="wrap">
          <div className="brand"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</div>
          <p style={{ marginTop: 12 }}>{_("© 2026 IdeaForge ·")} {t.foot_tag}</p>
          <p className="legal-links"><a href="/blog">{_("Blog")}</a> · <a href="/idees">{_("Idées par thème")}</a> · <a href="/mentions-legales">{_("Mentions légales")}</a> · <a href="/cgv">{_("CGV")}</a> · <a href="/confidentialite">{_("Confidentialité")}</a> · <a href="/compte">{_("Gérer / résilier mon abonnement")}</a></p>
        </div>
      </footer>
    </>
  );
}

/** Ligne de circuit décorative qui se dessine pendant le scroll. */
function Trace({ d, nodes }: { d: string; nodes: [number, number][] }) {
  return (
    <svg className="trace" viewBox="0 0 1140 90" aria-hidden="true">
      <path d={d} />
      {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" />)}
    </svg>
  );
}

// Titre et description avec le nombre réel d'idées (arrondi à la dizaine), comme la FAQ : les IA citent le titre
// de l'accueil (« 100+ idées » alors que la page en affichait 135, relevé sur Perplexity le 17/12/2026).
export const generateMetadata = async () => {
  const n = Math.floor((await ideaCount()) / 10) * 10;
  const desc = `Plus de ${n} idées de business et de SaaS chiffrées : budget, revenus sur 2 ans, concurrents, risques et plan de lancement. Valide ton idée avec l'IA.`;
  return tm({
    ...metadata,
    title: { absolute: `IdeaForge : plus de ${n} idées de business chiffrées` },
    description: desc,
    openGraph: { type: "website", siteName: "IdeaForge", locale: "fr_FR", url: "/", title: "IdeaForge : idées de business chiffrées", description: `Plus de ${n} idées de business analysées : budget, revenus sur 2 ans, concurrents, plan de lancement.` },
    twitter: { card: "summary_large_image", title: "IdeaForge : idées de business chiffrées", description: `Plus de ${n} idées de business analysées et chiffrées.` },
  } as Metadata);
};
