import LangSwitcher from "@/components/LangSwitcher";
import { getLocale } from "@/lib/i18n";
import { _, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COLLECTIONS, findCollection } from "@/lib/collections";
import { allIdeas, SITE, ldJson, breadcrumbLd, faqLd, ideaFacts } from "@/lib/seo";
import IdeaRow from "@/components/IdeaRow";
import { LegalFooter } from "@/components/LegalPage";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = findCollection(params.slug);
  if (!c) return {};
  return tm<Metadata>({
    title: c.title,
    description: c.description,
    alternates: { canonical: `/idees/${c.slug}` },
    openGraph: { title: c.title, description: c.description, url: `/idees/${c.slug}`, type: "website" },
  });
}

export default async function CollectionPage({ params }: { params: { slug: string } }) {
  const c = findCollection(params.slug);
  if (!c) notFound();
  const ideas = (await allIdeas())
    .filter((it) => { try { return c.filter(it); } catch { return false; } })
    .sort((a, b) => ideaFacts(b).mrr12 - ideaFacts(a).mrr12);
  const others = COLLECTIONS.filter((x) => x.slug !== c.slug);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: c.h1,
    numberOfItems: ideas.length,
    itemListElement: ideas.slice(0, 50).map((it, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/idea/${it.id}`, name: it.title })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(itemList)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([
        { name: "Accueil", url: SITE }, { name: "Idées par thème", url: `${SITE}/idees` }, { name: c.h1, url: `${SITE}/idees/${c.slug}` },
      ]))} />
      {c.faq.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(c.faq))} />}

      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/idees">{_("Idées par thème")}</a>
        <LangSwitcher current={getLocale()} />
        <a className="btn dark" href="/#pricing">{_("Tarifs")}</a>
      </div></header>

      <main className="wrap coll">
        <nav className="crumbs" aria-label={_("Fil d'Ariane")}><a href="/">{_("Accueil")}</a> › <a href="/idees">{_("Idées par thème")}</a> › <span>{_(c.h1)}</span></nav>
        <h1>{_(c.h1)}</h1>
        <p className="coll-count">{_("{n} fiches analysées et chiffrées", { n: ideas.length })}</p>
        {c.intro.map((p, i) => <p key={i} className="coll-intro">{_(p)}</p>)}

        <h2 className="coll-q">{_(c.question)}</h2>
        <p className="coll-intro">{_("Les {n} pistes ci-dessous sont classées du revenu projeté le plus élevé au plus faible. Ouvre une fiche pour voir le budget détaillé, les concurrents et le plan de lancement.", { n: ideas.length })}</p>
        <div className="irows">{ideas.map((it) => <IdeaRow key={it.id} it={it} showSector={false} />)}</div>
        <p className="coll-note">{_("* Revenu mensuel projeté à la fin de la première année, dans le scénario réaliste du dossier de chaque idée : une estimation, pas une promesse.")}</p>

        {c.faq.length > 0 && (
          <section className="coll-faq">
            <h2>{_("Questions fréquentes :")} {_(c.label).toLowerCase()}</h2>
            {c.faq.map((f) => <details key={f.q}><summary>{_(f.q)}</summary><p>{_(f.a)}</p></details>)}
          </section>
        )}

        <section className="coll-more">
          <h2>{_("Quels autres thèmes explorer ?")}</h2>
          <div className="coll-chips">{others.map((o) => <a key={o.slug} href={`/idees/${o.slug}`}>{_(o.label)}</a>)}</div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
