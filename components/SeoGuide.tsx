import { ldJson, faqLd } from "@/lib/seo";

// Texte explicatif + FAQ sous un outil : donne à Google et aux IA de quoi comprendre et citer la page.
export default function SeoGuide({ sections, faq }: { sections: { h: string; p?: string[]; list?: string[]; ordered?: boolean }[]; faq: { q: string; a: string }[] }) {
  return (
    <section className="seo-guide coll">
      {faq.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faq))} />}
      {sections.map((s) => (
        <div key={s.h}>
          <h2>{s.h}</h2>
          {s.p?.map((t) => <p key={t}>{t}</p>)}
          {s.list && (s.ordered ? <ol>{s.list.map((t) => <li key={t}>{t}</li>)}</ol> : <ul>{s.list.map((t) => <li key={t}>{t}</li>)}</ul>)}
        </div>
      ))}
      {faq.length > 0 && (
        <div className="coll-faq">
          <h2>Questions fréquentes</h2>
          {faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      )}
    </section>
  );
}
