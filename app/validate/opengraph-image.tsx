import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Valide ton idée de business en 30 secondes · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Outil gratuit", title: "Valide ton idée de business en 30 secondes", sub: "Score sur 100, preuves de demande et plan sur 30 jours" });
}
