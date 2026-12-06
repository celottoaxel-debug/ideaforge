import { ogCard, OG_SIZE } from "@/lib/og";
import { findCollection } from "@/lib/collections";

export const alt = "Idées de business chiffrées · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og({ params }: { params: { slug: string } }) {
  const c = findCollection(params.slug);
  return ogCard({ kicker: c?.label ?? "Idées de business", title: c?.h1 ?? "Idées de business chiffrées", sub: "Budget · revenus sur 24 mois · concurrents · plan de lancement" });
}
