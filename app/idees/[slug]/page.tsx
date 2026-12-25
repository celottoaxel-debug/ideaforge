import LangSwitcher from "@/components/LangSwitcher";
import { getLocale } from "@/lib/i18n";
import { _, tm } from "@/lib/tr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COLLECTIONS, findCollection, collectionUpdatedAt } from "@/lib/collections";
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
  // Réponse courte en tête de page (format repris par Google et les IA) : chiffres tirés des fiches, rien d'inventé.
  const top = ideas.slice(0, 3);
  const budgets = ideas.map((it) => ideaFacts(it).budgetNum).filter((n) => Number.isFinite(n) && n > 0);
  const euro = (n: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const updated = collectionUpdatedAt(ideas, c.textUpdated);
  // Sélection mise en avant : idées de la page qui passent le filtre « focus », du budget le plus bas au plus élevé.
  const focusIdeas = c.focus
    ? ideas.filter((it) => { try { return c.focus!.filter(it); } catch { return false; } })
        .map((it) => ({ it, b: ideaFacts(it).budgetNum }))
        .filter((x) => Number.isFinite(x.b) && x.b > 0)
        .sort((a, b) => a.b - b.b)
        .slice(0, 6)
    : [];
  const updatedIso = updated.toISOString().slice(0, 10);
  const updatedTxt = updated.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
  const pageLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: c.h1,
    description: c.description,
    url: `${SITE}/idees/${c.slug}`,
    inLanguage: "fr",
    dateModified: updatedIso,
    isPartOf: { "@type": "WebSite", name: "IdeaForge", url: SITE },
    publisher: { "@type": "Organization", name: "IdeaForge", url: SITE },
  };

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: c.h1,
    numberOfItems: ideas.length,
    itemListElement: ideas.slice(0, 50).map((it, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/idea/${it.id}`, name: it.title })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(pageLd)} />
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
        <p className="coll-count">{_("{n} fiches analysées et chiffrées", { n: ideas.length })} · <time dateTime={updatedIso}>{_("Mis à jour le {d}", { d: updatedTxt })}</time></p>
        {top.length > 0 && (
          <p className="coll-answer">
            <strong>{_("En bref :")}</strong>{" "}
            {_("IdeaForge a analysé et chiffré {n} idées sur ce thème. Celles qui ont le revenu projeté le plus élevé sont", { n: ideas.length })}{" "}
            {top.map((it, i) => (
              <span key={it.id}>{i > 0 ? (i === top.length - 1 ? ` ${_("et")} ` : ", ") : ""}<a href={`/idea/${it.id}`}>{_(it.title)}</a></span>
            ))}.
            {budgets.length > 0 && <> {_("Budget de départ estimé : de {min} à {max} selon l'idée.", { min: euro(Math.min(...budgets)), max: euro(Math.max(...budgets)) })}</>}
          </p>
        )}
        {c.intro.map((p, i) => <p key={i} className="coll-intro">{_(p)}</p>)}

        {c.table && ideas.length > 0 && (
          <section className="coll-table">
            <h2 className="coll-q">{_(c.table.title)}</h2>
            <p className="coll-intro">{_(c.table.text)}</p>
            <div className="tablewrap">
              <table className="atable">
                <thead><tr><th>{_("Idée")}</th><th>{_("Pour qui")}</th><th>{_("Revenu moyen par client et par mois")}</th><th>{_("Budget de départ")}</th><th>{_("Marché visé")}</th></tr></thead>
                <tbody>
                  {ideas.slice(0, 8).map((it) => {
                    const f = ideaFacts(it);
                    return (
                      <tr key={it.id}>
                        <td><a href={`/idea/${it.id}`}>{_(it.title)}</a></td>
                        <td>{f.persona ? _(f.persona) : "—"}</td>
                        <td>{f.arpu > 0 ? (f.seat ? _("{v} par {u}", { v: f.arpuTxt, u: _(f.seat[0]) }) : f.oneOff ? _("{v} (tarif : {u})", { v: f.arpuTxt, u: _(f.oneOff) }) : f.arpuTxt) : "—"}</td>
                        <td>{f.budget}</td>
                        <td>{it.markets ? _(it.markets) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {c.focus && focusIdeas.length > 0 && (
          <section className="coll-focus">
            <h2 className="coll-q">{_(c.focus.title)}</h2>
            <p className="coll-intro">{_(c.focus.text)}</p>
            <ul>
              {focusIdeas.map(({ it, b }) => (
                <li key={it.id}><a href={`/idea/${it.id}`}>{_(it.title)}</a> · {_("budget de départ estimé : {b}", { b: euro(b) })}</li>
              ))}
            </ul>
          </section>
        )}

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
