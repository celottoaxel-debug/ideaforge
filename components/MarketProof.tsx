import type { Proof } from "@/lib/proofs";

const L = {
  fr: {
    h: "La preuve que ce marché paie déjà",
    hR: "La preuve que ce problème existe",
    sub: "Des vraies personnes qui ont ce problème, et des vrais produits qui gagnent déjà de l'argent dessus.",
    subR: "Des vraies personnes qui décrivent ce problème, avec le lien vers leur message.",
    subE: "Des vrais produits qui gagnent déjà de l'argent dans ce créneau, avec des chiffres vérifiés.",
    reddit: "Ils décrivent le problème",
    earners: "Ils gagnent déjà de l'argent dans ce créneau",
    mrr: "/mois",
    d30: "sur 30 jours",
    verified: (p?: string) => `vérifié ${p ? `via ${p}` : "par le fournisseur de paiement"} · TrustMRR`,
    checked: (d: string) => `Relevé le ${d.split("-").reverse().join("/")}`,
    votes: "votes",
    comments: "commentaires",
    open: "Voir le fil",
  },
  en: {
    h: "Proof this market already pays",
    hR: "Proof this problem is real",
    sub: "Real people with this problem, and real products already making money from it.",
    subR: "Real people describing this problem, with a link to their post.",
    subE: "Real products already making money in this space, with verified numbers.",
    reddit: "They describe the problem",
    earners: "Already making money in this space",
    mrr: "/mo",
    d30: "last 30 days",
    verified: (p?: string) => `verified ${p ? `via ${p}` : "by the payment provider"} · TrustMRR`,
    checked: (d: string) => `Checked on ${d}`,
    votes: "upvotes",
    comments: "comments",
    open: "Open thread",
  },
  es: {
    h: "La prueba de que este mercado ya paga",
    hR: "La prueba de que este problema existe",
    sub: "Personas reales con este problema y productos reales que ya ganan dinero con él.",
    subR: "Personas reales que describen este problema, con el enlace a su mensaje.",
    subE: "Productos reales que ya ganan dinero en este nicho, con cifras verificadas.",
    reddit: "Describen el problema",
    earners: "Ya ganan dinero en este nicho",
    mrr: "/mes",
    d30: "en 30 días",
    verified: (p?: string) => `verificado ${p ? `vía ${p}` : "por el proveedor de pago"} · TrustMRR`,
    checked: (d: string) => `Consultado el ${d.split("-").reverse().join("/")}`,
    votes: "votos",
    comments: "comentarios",
    open: "Ver el hilo",
  },
};

const usd = (n: number, locale: string) => locale === "en" ? `$${new Intl.NumberFormat("en-US").format(Math.round(n))}` : `${new Intl.NumberFormat(locale === "es" ? "es-ES" : "fr-FR").format(Math.round(n))}\u00a0$`;

export default function MarketProof({ proof, locale }: { proof: Proof; locale: string }) {
  const t = L[(locale as keyof typeof L)] ?? L.fr;
  const last = [...proof.earners.map((e) => e.checked)].sort().pop();
  return (
    <section className="dsec mproof" aria-labelledby="mproof-h">
      <h2 id="mproof-h">{proof.earners.length ? t.h : t.hR}</h2>
      <p className="mproof-sub">{!proof.earners.length ? t.subR : !proof.reddit.length ? t.subE : t.sub}</p>

      {proof.reddit.length > 0 && (
        <div className="mproof-block">
          <span className="mproof-k">💬 {t.reddit}</span>
          {proof.reddit.map((r) => (
            <a className="mproof-quote" key={r.url} href={r.url} target="_blank" rel="noopener noreferrer nofollow">
              <span className="mproof-meta">
                <b>{r.sub}</b>
                {r.year ? ` · ${r.year}` : ""}
                {typeof r.score === "number" ? ` · ${r.score} ${t.votes}` : ""}
                {typeof r.comments === "number" ? ` · ${r.comments} ${t.comments}` : ""}
              </span>
              <span className="mproof-title">{r.title}</span>
              <q>{r.quote}</q>
              <span className="mproof-open">{t.open} ↗</span>
            </a>
          ))}
        </div>
      )}

      {proof.earners.length > 0 && (
        <div className="mproof-block">
          <span className="mproof-k">📈 {t.earners}</span>
          <div className="mproof-earners">
            {proof.earners.map((e) => (
              <a className="mproof-earner" key={e.slug} href={e.url} target="_blank" rel="noopener noreferrer nofollow">
                <span className="mproof-name">{e.name}</span>
                <span className="mproof-amt mono">
                  {usd(e.amount, locale)}
                  <small>{e.period === "mrr" ? t.mrr : ` ${t.d30}`}</small>
                </span>
                <span className="mproof-ver">✓ {t.verified(e.provider)}</span>
              </a>
            ))}
          </div>
          {last && <span className="mproof-date">{t.checked(last)}</span>}
        </div>
      )}
    </section>
  );
}
