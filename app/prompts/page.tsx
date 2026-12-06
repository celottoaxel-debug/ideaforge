import type { Metadata } from "next";
import { _, tm } from "@/lib/tr";
import { getPlan, isMember } from "@/lib/plan";
import { PROMPTS_PACK, PACK_COUNT } from "@/lib/prompts-pack";
import CopyPrompt from "@/components/CopyPrompt";
import LangSwitcher from "@/components/LangSwitcher";
import SeoGuide from "@/components/SeoGuide";
import CheckoutButton from "@/components/CheckoutButton";
import { LegalFooter } from "@/components/LegalPage";
import { getLocale, dict } from "@/lib/i18n";
import { SITE, ldJson, breadcrumbLd, webPageLd } from "@/lib/seo";
import { launchStatus, withLaunch } from "@/lib/launch";

export const dynamic = "force-dynamic";
const metadata: Metadata = {
  title: "50 prompts IA pour lancer ton business",
  description: "50 prompts prêts à coller dans ChatGPT ou Claude, de l'idée au lancement : validation, MVP avec l'IA, landing page, acquisition, vente et pilotage.",
  alternates: { canonical: "/prompts" },
};

export default async function PromptsPage() {
  const member = isMember(await getPlan());
  const launch = await launchStatus();
  const locale = getLocale();
  const t = withLaunch(dict(locale), launch, locale);
  const sample = PROMPTS_PACK[0].prompts[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(webPageLd({
        name: `Le pack de ${PACK_COUNT} prompts IA pour lancer son business`, path: "/prompts", type: "WebPage",
        description: "Prompts prêts à coller dans ChatGPT ou Claude, de l'idée au lancement : validation, MVP avec l'IA, landing page, acquisition, vente et pilotage.",
        extra: { mainEntity: { "@type": "ItemList", name: "Sections du pack de prompts", numberOfItems: PROMPTS_PACK.length, itemListElement: PROMPTS_PACK.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: `${s.title} (${s.prompts.length} prompts)` })) } },
      }))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: "Pack de prompts", url: `${SITE}/prompts` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/#catalogue">{t.nav_catalogue}</a>
        <LangSwitcher current={locale} />
        <a className="btn dark" href="/">←</a>
      </div></header>

      <main className="wrap pack">
        <span className="sector">{_("🎁 Bonus de l’accès à vie")}</span>
        <h1>{_("Le pack de {n} prompts", { n: PACK_COUNT })}</h1>
        <p className="pack-lede">{_("De l’idée au lancement, des prompts prêts à coller dans Claude, ChatGPT, Lovable ou Bolt. Remplace simplement les passages entre [crochets] par tes informations.")}</p>

        <nav className="pack-toc">
          {PROMPTS_PACK.map((s) => (
            <a key={s.id} href={member ? `#${s.id}` : "#acces"}>{s.emoji} {_(s.title)} <span className="mono">{s.prompts.length}</span></a>
          ))}
        </nav>

        {member ? (
          PROMPTS_PACK.map((s) => (
            <section key={s.id} id={s.id} className="pack-sec">
              <h2>{s.emoji} {_(s.title)}</h2>
              <p className="pack-intro">{_(s.intro)}</p>
              {s.prompts.map((p, i) => (
                <article key={p.id} className="pack-card">
                  <div className="pack-card-h">
                    <span className="mono pack-n">{p.id.replace("p", "#")}</span>
                    <div><h3>{_(p.title)}</h3><span className="pack-when">{_("Quand :")} {_(p.when)}</span></div>
                  </div>
                  <pre className="prompt-pre">{_(p.prompt)}</pre>
                  <CopyPrompt text={_(p.prompt)} />
                </article>
              ))}
            </section>
          ))
        ) : (
          <>
            <section className="pack-sec">
              <h2>{_("Exemple :")} {_(sample.title)}</h2>
              <article className="pack-card">
                <pre className="prompt-pre">{_(sample.prompt)}</pre>
                <CopyPrompt text={_(sample.prompt)} />
              </article>
            </section>
            <div id="acces" className="gate-lock" style={{ marginTop: 26 }}>
              <div style={{ fontSize: 26 }}>🔒</div>
              <h3>{_("Les {n} autres prompts sont inclus dans l’accès à vie", { n: PACK_COUNT - 1 })}</h3>
              <p style={{ color: "var(--ink-2)", maxWidth: "46ch", margin: "0 auto" }}>{_("Avec toutes les fiches, les dossiers chiffrés et la génération d’idées par IA, pour {p} € une seule fois.", { p: launch.price })}</p>
              <div style={{ maxWidth: 320, margin: "10px auto 0" }}>
                <CheckoutButton plan="lifetime" label={t.p_l_cta} redirecting={t.redirecting} unavailable={t.pay_unavailable} />
              </div>
            </div>
          </>
        )}
      </main>
      <SeoGuide
        sections={[
          { h: "Des prompts IA pour chaque étape de ton lancement", p: ["Un bon prompt fait la différence entre une réponse vague de ChatGPT ou de Claude et un résultat directement utilisable. Le pack IdeaForge rassemble 50 prompts testés, rangés par étape : trouver une idée, valider la demande, construire un MVP avec l'IA, écrire une landing page, attirer des clients, vendre et piloter ton activité.", "Chaque prompt contient des zones à remplir (ton métier, ta cible, ton budget) pour que l'IA te réponde avec ton contexte, pas avec des généralités."] },
          { h: "Comment bien utiliser un prompt", ordered: true, list: ["Copie le prompt et remplace les zones entre crochets par tes informations", "Colle-le dans ChatGPT, Claude ou Gemini", "Demande des précisions ou une deuxième version si la réponse est trop générale", "Garde les meilleures réponses : elles deviennent ton plan d'action"] },
          { h: "Ce que contient le pack", list: ["Trouver et valider une idée de business", "Construire un MVP avec l'IA, sans savoir coder", "Écrire une landing page qui convertit", "Acquisition : contenu, SEO, réseaux sociaux et prospection", "Vente, rétention et pilotage avec les bons indicateurs"] },
        ]}
        faq={[
          { q: "Ces prompts marchent-ils avec ChatGPT et Claude ?", a: "Oui, ils sont écrits pour fonctionner avec les principaux assistants d'IA : ChatGPT, Claude, Gemini ou Mistral." },
          { q: "Faut-il savoir coder pour utiliser les prompts de création de MVP ?", a: "Non. Ils sont pensés pour des fondateurs non techniques et s'utilisent avec des outils comme Lovable, Bolt ou Claude, qui génèrent le code à partir de tes instructions." },
          { q: "Le pack de prompts est-il gratuit ?", a: "Un exemple est accessible gratuitement sur cette page. Le pack complet est inclus dans l'accès membre IdeaForge, avec toutes les fiches idées." },
        ]}
      />
      <LegalFooter />
    </>
  );
}

export const generateMetadata = () => tm(metadata);
