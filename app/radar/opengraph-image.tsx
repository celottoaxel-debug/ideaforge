import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Les niches et marchés qui montent · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Radar", title: "Les niches et marchés qui montent", sub: "Signaux de demande et nouvelles idées repérées par l'IA" });
}
