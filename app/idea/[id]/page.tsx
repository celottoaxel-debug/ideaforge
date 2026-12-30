import { _ } from "@/lib/tr";
import { locIdea } from "@/lib/tr-content";
import { createClient } from "@/lib/supabase/server";
import { getPlan, isMember } from "@/lib/plan";
import { getLocale, dict } from "@/lib/i18n";
import { IDEAS } from "@/lib/ideas";
import type { Idea } from "@/lib/types";
import { buildPrompt } from "@/lib/prompt";
import { scoreIdea, buildStack } from "@/lib/score";
import { getDossier, renderDossier } from "@/lib/dossier";
import { findIdea, ideaFaq, ideaFacts, allIdeas, ldJson, breadcrumbLd, faqLd, SITE, fitTitle, shortName, clip, originalIdeaId } from "@/lib/seo";
import { collectionsOf } from "@/lib/collections";
import IdeaRow from "@/components/IdeaRow";
import CheckoutButton from "@/components/CheckoutButton";
import ProofPanel from "@/components/ProofPanel";
import MarketProof from "@/components/MarketProof";
import { proofOf } from "@/lib/proofs";
import PromptBox from "@/components/PromptBox";
import Checklist from "@/components/Checklist";
import RevenueCalc from "@/components/RevenueCalc";
import LangSwitcher from "@/components/LangSwitcher";
import FreeUnlock from "@/components/FreeUnlock";
import BuyReassure from "@/components/BuyReassure";
import { SAMPLE_IDEA_ID, SAMPLE_HREF } from "@/lib/sample";
import { logFunnel } from "@/lib/funnel";
import InlineUnlock from "@/components/InlineUnlock";
import { createAdminClient } from "@/lib/supabase/admin";
import { launchStatus, withLaunch } from "@/lib/launch";
import { LeadMagnet, ExitOffer } from "@/components/LeadMagnet";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const it = await findIdea(params.id);
  if (!it) return { title: _("Idée introuvable"), robots: { index: false } };
  const f = ideaFacts(it);
  const name = shortName(it.title);
  // ≤ 60 caractères avec « · IdeaForge », du plus complet au plus court
  // Le nom inventé (ex. « CIIPilot ») n'est pas recherché : on met en avant le concept, que les gens tapent dans Google.
  const concept = (it.title.split(/\s[–—]\s/)[1] || it.title).replace(/^l['’]/i, "").replace(/^./, (c) => c.toUpperCase());
  const short = concept.split(/,|\s(?:à partir|depuis|grâce|avec|via|en moins)\b/)[0].trim();
  const title = fitTitle(`${concept} : idée de business chiffrée`, `${short} : idée de business chiffrée`, `${short} : idée de business`, `Idée de business : ${short}`, short, `${name} : budget, revenus et plan`, name);
  const delai = it.delai ? it.delai.split(" pour")[0].replace(/\.+$/, "") : "";
  const lead = `Idée de business : ${short.charAt(0).toLowerCase() + short.slice(1)}. Budget ${f.budget}, ~${f.mrr12Txt}/mois à 12 mois${delai ? `, lancement en ${delai}` : ""}.`;
  const description = [`${lead} Concurrents et plan de lancement inclus.`, `${lead} Plan de lancement inclus.`, lead].find((d) => d.length <= 155) ?? clip(lead);
  return {
    title: { absolute: _(title) },
    description: _(description),
    alternates: { canonical: `/idea/${it.id}` },
    openGraph: { title, description, url: `/idea/${it.id}`, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function IdeaPage({ params, searchParams }: { params: { id: string }; searchParams?: { unlock?: string } }) {
  let it = IDEAS.find((x) => x.id === params.id) as Idea | undefined;
  if (!it) {
    // Idée découverte en continu (Supabase) : repli si absente de la base statique.
    try {
      const supabase = createClient();
      const { data } = await supabase.from("ideas").select("*").eq("id", params.id).maybeSingle();
      if (data) it = data as Idea;
    } catch {}
  }
  if (!it) notFound();
  // Idée générée en double : on renvoie (301) vers l'originale pour ne pas créer de contenu dupliqué.
  const original = await originalIdeaId(it);
  if (original) permanentRedirect(`/idea/${original}`);

  const locale = getLocale();
  const t = withLaunch(dict(locale), await launchStatus(), locale);
  const diff: Record<number, string> = { 1: t.diff1, 2: t.diff2, 3: t.diff3 };
  const plan = await getPlan();
  const paidMember = isMember(plan);
  // Fiche offerte à l'inscription : un compte gratuit débloque UNE fiche de son choix
  const { data: { user } } = await createClient().auth.getUser();
  let freeUnlockId: string | null = null;
  if (user && !paidMember) {
    try {
      const { data } = await createClient().from("profiles").select("free_unlock_id").eq("id", user.id).maybeSingle();
      freeUnlockId = (data?.free_unlock_id as string) ?? null;
    } catch {}
  }
  // Retour du lien e-mail (quiz ou déblocage sur la fiche) avec ?unlock=1 : on débloque tout de suite la fiche offerte.
  let justUnlocked = false;
  if (searchParams?.unlock === "1" && user && !paidMember && !freeUnlockId && it.id !== SAMPLE_IDEA_ID) {
    try {
      const { data } = await createAdminClient().from("profiles")
        .update({ free_unlock_id: it.id, free_unlock_at: new Date().toISOString() })
        .eq("id", user.id).is("free_unlock_id", null).select("id");
      if (data?.length) {
        freeUnlockId = it.id; justUnlocked = true;
        await logFunnel("free_unlock", { path: `/idea/${it.id}`, userId: user.id, email: user.email, ref: user.id, meta: { via: "lien e-mail" } });
      }
    } catch (e) { console.error("[unlock] auto", e); }
  }
  // Fiche exemple : ouverte à tous, pour voir ce que contient une fiche complète avant d'acheter.
  const isSample = it.id === SAMPLE_IDEA_ID;
  const member = paidMember || freeUnlockId === it.id || isSample;
  const launchNow = await launchStatus();
  const GIFT = {
    fr: { out: "🎁 Crée ton compte gratuit : 1 fiche complète offerte", outBtn: "Créer mon compte et débloquer cette fiche", can: "🎁 Ta fiche complète offerte t'attend", canSub: "Tu peux débloquer gratuitement une fiche de ton choix. Celle-ci ?", used: "Tu as déjà utilisé ta fiche offerte", or: "ou débloque toutes les fiches" },
    en: { out: "🎁 Create your free account: 1 full sheet included", outBtn: "Create my account and unlock this sheet", can: "🎁 Your free full sheet is waiting", canSub: "You can unlock one sheet of your choice for free. This one?", used: "You've already used your free sheet", or: "or unlock every sheet" },
    es: { out: "🎁 Crea tu cuenta gratis: 1 ficha completa de regalo", outBtn: "Crear mi cuenta y desbloquear esta ficha", can: "🎁 Tu ficha completa gratis te espera", canSub: "Puedes desbloquear gratis una ficha a tu elección. ¿Esta?", used: "Ya usaste tu ficha gratis", or: "o desbloquea todas las fichas" },
  }[locale as "fr" | "en" | "es"] ?? null;
  const proof = proofOf(it.id);
  const faq = ideaFaq(it);
  const L = locIdea(it!, _);
  const cols = collectionsOf(it);
  const similar = (await allIdeas()).filter((x) => x.id !== it!.id && x.sector === it!.sector).slice(0, 5);

  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
          <a className="btn" href="/">{t.idea_back}</a>
          <LangSwitcher current={locale} />
        </div>
      </header>

      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: it.title,
        description: it.pitch ?? undefined,
        url: `${SITE}/idea/${it.id}`,
        inLanguage: "fr",
        about: it.sector,
        keywords: (it.tags || []).join(", ") || undefined,
        author: { "@type": "Organization", name: "IdeaForge", url: SITE },
        publisher: { "@type": "Organization", name: "IdeaForge", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/icon.svg` } },
        isAccessibleForFree: false,
        hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".dz-locked" },
      })} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([
        { name: "Accueil", url: SITE },
        ...(cols[0] ? [{ name: cols[0].h1, url: `${SITE}/idees/${cols[0].slug}` }] : [{ name: "Catalogue", url: `${SITE}/#catalogue` }]),
        { name: it.title, url: `${SITE}/idea/${it.id}` },
      ]))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />

      <main className="wrap" style={{ maxWidth: 760, paddingBlock: 40 }}>
        <nav className="crumbs" aria-label={_("Fil d'Ariane")} style={{ marginBottom: 12 }}>
          <a href="/">{_("Accueil")}</a> › {cols[0] ? <a href={`/idees/${cols[0].slug}`}>{_(cols[0].h1)}</a> : <a href="/#catalogue">{_("Catalogue")}</a>} › <span>{L.title}</span>
        </nav>
        <span className="sector">{L.sector}{L.markets ? ` · ${L.markets}` : ""}</span>
        <h1 style={{ fontSize: 34, margin: "8px 0 10px" }}>{L.title}</h1>
        {L.pitch && <p style={{ fontSize: 18, color: "var(--ink-2)" }}>{L.pitch}</p>}
        {/* Transparence : idée proposée par le moteur de découverte (IA), comme annoncé sur /a-propos. */}
        {it.is_ai && (
          <p className="ai-origin" style={{ fontSize: 13, color: "var(--ink-2)", margin: "6px 0 0" }}>
            {_("✦ Idée proposée par le moteur de découverte IA d'IdeaForge, puis chiffrée avec le même modèle de calcul que les autres fiches.")} <a href="/a-propos">{_("D'où viennent les idées ?")}</a>
          </p>
        )}

        <div className="grid" style={{ gridTemplateColumns: "repeat(2,1fr)", margin: "22px 0" }}>
          <div className="card"><span className="stat"><span className="k">{t.m_ticket}</span><span className="v">{L.budget}</span></span></div>
          <div className="card"><span className="stat"><span className="k">{t.m_potential}</span><span className="v">{L.revenue}</span></span></div>
          <div className="card"><span className="stat"><span className="k">{t.m_delai}</span><span className="v">{L.delai}</span></span></div>
          <div className="card"><span className="stat"><span className="k">{t.m_diff}</span><span className="v">{it.difficulty ? diff[it.difficulty] : "—"}</span></span></div>
        </div>

        {/* Achat visible dès le haut de la fiche : sinon le seul bouton est 5 à 8 écrans plus bas. */}
        {!member && (
          <div className="topbuy">
            <div className="topbuy-txt">
              <b>{_("🔒 La fiche complète est réservée aux membres")}</b>
              <span>{_("Cette fiche et toutes les autres pour {p} € une fois, garantie 14 jours.", { p: launchNow.price })}</span>
              {GIFT && !freeUnlockId && <a href="#debloquer">{_("Ou débloque 1 fiche gratuitement ↓")}</a>}
            </div>
            <div className="topbuy-btn">
              <CheckoutButton plan="lifetime" label={_("Tout débloquer pour {p} € →", { p: launchNow.price })} redirecting={t.redirecting} unavailable={t.pay_unavailable} />
            </div>
          </div>
        )}

        {it.benchmark && (
          <div className="card" style={{ background: "var(--forest)", color: "#fff", marginBottom: 20 }}>
            <span className="k" style={{ color: "rgba(255,255,255,.75)" }}>{t.d_bench}</span>
            <div style={{ fontFamily: "var(--mono)", fontWeight: 600 }}>📈 {L.benchmark}</div>
          </div>
        )}

        {proof && <MarketProof proof={proof} locale={locale} />}

        {(() => {
          const sc = scoreIdea(it!);
          const bars = [
            { k: t.s_demand, v: sc.demand },
            { k: t.s_comp, v: sc.competition },
            { k: t.s_margin, v: sc.margin },
            { k: t.s_speed, v: sc.speed },
          ];
          return (
            <section className="dsec">
              <h2>{t.score_label}</h2>
              <div className="scorebox">
                <div className="score-big"><span className="mono">{sc.score}</span><small>/100</small></div>
                <div className="score-bars">
                  {bars.map((b) => (
                    <div className="score-row" key={b.k}>
                      <span className="score-lbl">{b.k}</span>
                      <div className="score-track"><i style={{ width: `${b.v}%` }} /></div>
                      <span className="score-num mono">{b.v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="stack-line"><span className="stack-k">{t.stack_label} :</span> <span className="mono">{buildStack(it!)}</span></div>
            </section>
          );
        })()}

        {(() => {
          const { dossier, generic } = getDossier(it!);
          return <div dangerouslySetInnerHTML={{ __html: renderDossier(it!, dossier, { member, generic, T: _ }) }} />;
        })()}

        {paidMember && (
          <div className="launch-cta">
            <div>
              <b style={{ fontSize: 18 }}>{_("🚀 Tu veux te lancer pour de vrai ?")}</b>
              <span>{_("Mets tes propres chiffres, puis compare chaque semaine le prévu et le réel.")}</span>
            </div>
            <a className="btn" href={`/mon-business/nouveau?idee=${encodeURIComponent(it.id)}`}>{_("Je lance ce business →")}</a>
          </div>
        )}

        <section className="dsec"><h2>{t.proof_h}</h2><p style={{ color: "var(--ink-2)", fontSize: 14, marginBottom: 10 }}>{t.proof_sub}</p><ProofPanel it={it!} t={t} /></section>

        <section className="dsec"><h2>{t.calc_h}</h2><RevenueCalc t={t} defaultPrice={29} /></section>

        <section className="dsec"><h2>{t.d_market}</h2><p>{member ? L.market : (L.market || "").slice(0, 150) + "…"}</p></section>

        {!paidMember && isSample && (
          <div className="welcome-up" style={{ margin: "18px 0 8px", padding: "18px 20px", borderRadius: 18, border: "2px solid var(--green)", background: "var(--green-wash)", display: "grid", gap: 10 }}>
            <b style={{ fontSize: 18 }}>{_("👀 Fiche exemple, ouverte à tous")}</b>
            <span style={{ color: "var(--ink-2)" }}>{_("Voici exactement ce que contient chaque fiche complète : modèle de revenus, concurrence, étapes de lancement et prompt « Lancer avec Claude ».")} {_("L'accès à vie débloque toutes les fiches, le pack de 50 prompts et chaque nouvelle idée")}{launchNow.active ? _(", pour {p} € au lieu de {f} €", { p: launchNow.price, f: launchNow.full }) : _(", pour {p} €", { p: launchNow.price })}{_(". Une seule fois, garanti 14 jours.")}</span>
            <div style={{ maxWidth: 340 }}>
              <CheckoutButton plan="lifetime" label={_("Tout débloquer pour {p} € →", { p: launchNow.price })} redirecting={t.redirecting} unavailable={t.pay_unavailable} />
            </div>
          </div>
        )}
        {!paidMember && !isSample && freeUnlockId === it.id && (
          <div className="welcome-up" style={{ margin: "18px 0 8px", padding: "18px 20px", borderRadius: 18, border: "2px solid var(--green)", background: "var(--green-wash)", display: "grid", gap: 10 }}>
            <b style={{ fontSize: 18 }}>{justUnlocked ? _("🎉 Ta fiche offerte est débloquée.") : _("🎁 Cette fiche est ta fiche offerte.")} {_("Tu veux les autres ?")}</b>
            <span style={{ color: "var(--ink-2)" }}>{_("L'accès à vie débloque toutes les fiches, le pack de 50 prompts et chaque nouvelle idée")}{launchNow.active ? _(", pour {p} € au lieu de {f} €", { p: launchNow.price, f: launchNow.full }) : _(", pour {p} €", { p: launchNow.price })}{_(". Une seule fois, garanti 14 jours.")}</span>
            <div style={{ maxWidth: 340 }}>
              <CheckoutButton plan="lifetime" label={_("Tout débloquer pour {p} € →", { p: launchNow.price })} redirecting={t.redirecting} unavailable={t.pay_unavailable} />
            </div>
          </div>
        )}
        {member ? (
          <>
            <section className="dsec"><h2>{t.d_model}</h2><p>{L.model}</p></section>
            <section className="dsec"><h2>{t.d_comp}</h2><p>{L.competition}</p></section>
            {it.steps?.length ? <section className="dsec"><h2>{t.checklist_h}</h2><Checklist id={it.id} steps={L.steps} t={t} /></section> : null}
            <section className="dsec"><h2>{t.kit_h}</h2><p style={{ color: "var(--ink-2)", fontSize: 14, marginBottom: 10 }}>{t.kit_sub}</p><PromptBox prompt={_(buildPrompt(it))} t={t} /></section>
          </>
        ) : (
          <div className="gate-lock" id="debloquer">
            <div style={{ fontSize: 26 }}>🔒</div>
            {proof && locale === "fr" && <p className="gate-proof">Tu as vu la preuve. Le plan pour te lancer est dans la fiche complète.</p>}
            <h2>{t.gate_title}</h2>
            <p style={{ color: "var(--ink-2)", maxWidth: "42ch", margin: "0 auto" }}>{t.gate_sub}</p>
            <a className="reassure-sample" href={SAMPLE_HREF}>{_("👀 Voir un exemple de fiche complète")}</a>
            {GIFT && (
              <div className="gift">
                {!user ? (
                  <>
                    <b>{GIFT.out}</b>
                    <InlineUnlock id={it.id} locale={locale} />
                  </>
                ) : !freeUnlockId ? (
                  <>
                    <b>{GIFT.can}</b>
                    <span>{GIFT.canSub}</span>
                    <FreeUnlock id={it.id} locale={locale} />
                  </>
                ) : (
                  <span>{GIFT.used}.</span>
                )}
                <span className="gift-or">{GIFT.or}</span>
              </div>
            )}
            <div style={{ maxWidth: 320, margin: "10px auto 0" }}>
              <CheckoutButton plan="lifetime" label={t.p_l_cta} redirecting={t.redirecting} unavailable={t.pay_unavailable} />
            </div>
            <BuyReassure compact sample={false} />
          </div>
        )}
        {!member && <div className="lm-narrow" style={{ margin: "30px 0" }}><LeadMagnet locale={locale} /></div>}
        {!member && <ExitOffer locale={locale} />}
        <section className="coll-faq">
          <h2>{_("Questions fréquentes sur")} {shortName(L.title)}</h2>
          {faq.map((f) => <details key={f.q}><summary>{_(f.q).replace(it!.title, L.title)}</summary><p>{_(f.a).replace(it!.title, L.title)}</p></details>)}
        </section>

        {similar.length > 0 && (
          <section style={{ marginTop: 30 }}>
            <h2 style={{ fontSize: 21, marginBottom: 6 }}>{_("Quelles idées similaires lancer ?")}</h2>
            <div className="irows" style={{ marginTop: 10 }}>{similar.map((x) => <IdeaRow key={x.id} it={x} />)}</div>
          </section>
        )}
        {cols.length > 0 && (
          <section className="coll-more">
            <h2>{_("Dans quels thèmes trouver cette idée ?")}</h2>
            <div className="coll-chips">{cols.map((c) => <a key={c.slug} href={`/idees/${c.slug}`}>{_(c.label)}</a>)}</div>
          </section>
        )}
      </main>
    </>
  );
}
