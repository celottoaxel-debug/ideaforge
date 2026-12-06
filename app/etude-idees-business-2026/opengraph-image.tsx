import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Étude 2026 IdeaForge : combien coûte et rapporte une idée de business";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Étude 2026", title: "Combien coûte et rapporte une idée de business ?", sub: "Budget médian, revenus à 12 mois, délais et secteurs : les chiffres de tout le catalogue" });
}
