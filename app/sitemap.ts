import type { MetadataRoute } from "next";
import { allIdeas, SITE, PAGE_DATES, etudeUpdatedAt } from "@/lib/seo";
import { COLLECTIONS, collectionUpdatedAt } from "@/lib/collections";
import { listPublished } from "@/lib/blog/posts";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ideas, posts] = await Promise.all([allIdeas(), listPublished(1000)]);
  // Dates réelles (Google ignore un lastmod qui change à chaque visite) :
  // fiche = date d'ajout, pages de liste = dernière idée ou dernier article, pages fixes = dernière refonte.
  const REFONTE = new Date("2026-12-06");
  const ideaDate = (it: { created_at?: string | null }) => (it.created_at ? new Date(it.created_at) : new Date("2026-11-01"));
  const lastIdea = new Date(Math.max(...ideas.map((it) => +ideaDate(it as { created_at?: string })), +REFONTE));
  const lastPost = new Date(Math.max(...posts.map((p) => +new Date(p.updated_at)), +REFONTE));
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" | "yearly", lastModified: Date = REFONTE) =>
    ({ url: `${SITE}${path}`, lastModified, changeFrequency, priority });
  return [
    page("", 1, "daily", lastIdea),
    page("/idees", 0.9, "weekly", lastIdea),
    ...COLLECTIONS.map((c) => page(`/idees/${c.slug}`, 0.85, "weekly", collectionUpdatedAt(ideas.filter((it) => { try { return c.filter(it); } catch { return false; } }), c.textUpdated))),
    page("/etude-idees-business-2026", 0.85, "weekly", etudeUpdatedAt(ideas)),
    ...Object.entries(PAGE_DATES).map(([path, d]) => page(path, path === "/alternatives-ideabrowser" ? 0.8 : 0.85, "monthly", new Date(d.modified))),
    page("/blog", 0.8, "daily", lastPost),
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.75 })),
    page("/quiz", 0.8, "monthly"),
    page("/validate", 0.7, "monthly"),
    page("/aujourdhui", 0.8, "daily", lastIdea),
    page("/radar", 0.6, "weekly"),
    page("/prompts", 0.6, "monthly"),
    page("/parrainage", 0.5, "monthly"),
    ...ideas.map((it) => page(`/idea/${it.id}`, it.is_ai ? 0.6 : 0.7, "monthly", ideaDate(it as { created_at?: string }))),
    ...["/cgv", "/mentions-legales", "/confidentialite"].map((p) => page(p, 0.2, "yearly")),
  ];
}
