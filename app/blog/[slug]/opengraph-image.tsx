import { ogCard, OG_SIZE } from "@/lib/og";
import { getPostBySlug } from "@/lib/blog/posts";

export const alt = "Article du blog IdeaForge";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Og({ params }: { params: { slug: string } }) {
  const p = await getPostBySlug(params.slug).catch(() => null);
  return ogCard({ kicker: "Blog", title: p?.title ?? "Le blog IdeaForge", sub: "Trouver, valider et lancer une idée de business" });
}
