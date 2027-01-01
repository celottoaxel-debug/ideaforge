import LangSwitcher from "@/components/LangSwitcher";
import { getLocale } from "@/lib/i18n";
import { _ } from "@/lib/tr";
import { COLLECTIONS } from "@/lib/collections";
import type { ReactNode } from "react";
import { isPlaceholder } from "@/lib/legal";
import { SITE, ldJson, breadcrumbLd, webPageLd } from "@/lib/seo";

const DOCS = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/cgv", label: "Conditions générales (CGU / CGV)" },
  { href: "/confidentialite", label: "Confidentialité & cookies" },
];

// Mise en page commune des pages légales (la version française fait foi).
export function LegalPage({ title, updated, current, children }: { title: string; updated: string; current: string; children: ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(webPageLd({ name: title, description: `${title} du site IdeaForge (ideaforges.io).`, path: current }))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Accueil", url: SITE }, { name: title, url: `${SITE}${current}` }]))} />
      <header className="nav"><div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn dark" href="/">←</a>
      </div></header>
      <main className="wrap legal">
        <nav className="legal-tabs" aria-label={_("Documents légaux")}>
          {DOCS.map((d) => (
            <a key={d.href} href={d.href} className={d.href === current ? "on" : ""} aria-current={d.href === current ? "page" : undefined}>{_(d.label)}</a>
          ))}
        </nav>
        <h1>{title}</h1>
        <p className="legal-date">{_("Dernière mise à jour :")} {updated}{_(". Version française faisant foi.")}</p>
        <div className="legal-body">{children}</div>
      </main>
      <LegalFooter />
    </>
  );
}

// Valeur de la configuration légale : surlignée si elle reste à compléter.
export function V({ children }: { children: string }) {
  return isPlaceholder(children) ? <mark className="legal-todo">{children}</mark> : <>{_(children)}</>;
}

export function LegalFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="brand"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</div>
        <nav className="foot-seo" aria-label={_("Idées de business par thème")}>
          {COLLECTIONS.map((c) => <a key={c.slug} href={`/idees/${c.slug}`}>{_(c.label)}</a>)}
          <a href="/etude-idees-business-2026">{_("Étude 2026")}</a><a href="/meilleurs-sites-idees-business">{_("Meilleurs sites d'idées")}</a><a href="/quiz">{_("Quel business lancer ?")}</a><a href="/validate">{_("Valider une idée")}</a><a href="/prompts">{_("Prompts IA")}</a>
        </nav>
        <p className="legal-links">
          <a href="/blog">{_("Blog")}</a> · <a href="/a-propos">{_("À propos")}</a> · <a href="/idees">{_("Idées par thème")}</a> · <a href="/mentions-legales">{_("Mentions légales")}</a> · <a href="/cgv">{_("CGV")}</a> · <a href="/confidentialite">{_("Confidentialité")}</a> · <a href="/compte">{_("Gérer / résilier mon abonnement")}</a>
        </p>
        <p style={{ marginTop: 8, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>{_("© 2026-2027 IdeaForge")} <LangSwitcher current={getLocale()} /></p>
      </div>
    </footer>
  );
}
