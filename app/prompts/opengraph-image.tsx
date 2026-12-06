import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "50 prompts IA pour lancer ton business · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Pack de prompts", title: "50 prompts IA pour lancer ton business", sub: "Idée, MVP, landing page, acquisition, vente" });
}
