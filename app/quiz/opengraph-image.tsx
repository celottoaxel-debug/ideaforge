import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Quel business lancer ? Le test en 60 secondes · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Le test", title: "Quel business lancer ? Le test en 60 secondes", sub: "Tes 3 idées de business chiffrées, gratuitement" });
}
