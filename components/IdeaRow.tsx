import { _ } from "@/lib/tr";
import type { Idea } from "@/lib/types";
import { ideaFacts } from "@/lib/seo";
import { scoreIdea } from "@/lib/score";

// Carte d'idée chiffrée, utilisée sur les pages thématiques et « idées similaires ».
export default function IdeaRow({ it, showSector = true }: { it: Idea; showSector?: boolean }) {
  const f = ideaFacts(it);
  return (
    <a className="irow" href={`/idea/${it.id}`}>
      <div className="irow-main">
        {showSector && <span className="sector">{_(it.sector)}</span>}
        <h3>{_(it.title)}</h3>
        {it.pitch && <p>{_(it.pitch)}</p>}
        {it.markets && !/\bFR\b/.test(it.markets) && <span className="irow-mkt">{_("Marché visé hors France : {m}", { m: it.markets })}</span>}
      </div>
      <div className="irow-stats">
        <span><b className="mono">{_(f.budget)}</b><i>{_("mise de départ")}</i></span>
        <span><b className="mono">{f.mrr12Txt}</b><i>{_("CA mensuel, an 1*")}</i></span>
        <span><b className="mono">{scoreIdea(it).score}/100</b><i>{_("score")}</i></span>
      </div>
    </a>
  );
}
