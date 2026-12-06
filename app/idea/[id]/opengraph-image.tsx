import { ogCard, OG_SIZE } from "@/lib/og";
import { findIdea, ideaFacts } from "@/lib/seo";

export const alt = "Fiche idée de business IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Og({ params }: { params: { id: string } }) {
  const it = await findIdea(params.id).catch(() => null);
  if (!it) return ogCard({ kicker: "Idée de business", title: "Idée de business chiffrée" });
  const f = ideaFacts(it);
  return ogCard({ kicker: it.sector || "Idée de business", title: it.title, stats: [["Budget", it.budget || f.budget], ["Revenus", it.revenue || f.mrr12Txt], ["Délai", (it.delai || "·").split(" pour")[0]]] });
}
