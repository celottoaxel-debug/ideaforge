import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Idées de business par thème · IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Og() {
  return ogCard({ kicker: "Catalogue", title: "Idées de business par thème", sub: "IA, micro-SaaS, petit budget, local, revenus récurrents" });
}
