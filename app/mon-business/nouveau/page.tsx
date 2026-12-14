// « Je lance ce business » : formulaire pré-rempli avec les hypothèses du dossier de l'idée.
import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import { _, localeTag } from "@/lib/tr";
import { locIdea } from "@/lib/tr-content";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { findIdea, shortName } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf } from "@/lib/business/model";
import { maxBusinesses } from "@/lib/business/settings";
import BusinessForm from "@/components/BusinessForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Je lance ce business", robots: { index: false } };

export default async function NewBusinessPage({ searchParams }: { searchParams?: { idee?: string } }) {
  const id = searchParams?.idee ?? "";
  const { data: { user } } = await createClient().auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/mon-business/nouveau?idee=${id}`)}`);
  const it = id ? await findIdea(id) : undefined;
  if (!it) notFound();
  if (maxBusinesses(await getPlan()) <= 0) redirect(`/idea/${it.id}#debloquer`);

  const { dossier } = getDossier(it);
  const L = locIdea(it, _);
  const idea = { id: it.id, sector: it.sector, title: it.title, budget: it.budget, budget_min: it.budget_min, revenue: it.revenue, difficulty: it.difficulty };

  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
          <a className="btn" href={`/idea/${it.id}`}>{_("← Retour à la fiche")}</a>
        </div>
      </header>
      <main className="wrap" style={{ maxWidth: 680, paddingBlock: 32 }}>
        <span className="sector">{_("Mon business")}</span>
        <h1 style={{ fontSize: 30, margin: "8px 0 8px" }}>{_("Je lance ce business")}</h1>
        <p style={{ color: "var(--ink-2)", marginBottom: 20 }}>
          {_("On part des chiffres du dossier de « {t} ». Remplace-les par les tiens : ton plan est recalculé tout de suite, puis tu compareras chaque semaine le prévu et le réel.", { t: shortName(L.title) })}
        </p>
        <BusinessForm idea={idea} dossier={dossier} defaults={defaultsOf(dossier, it)} defaultName={shortName(L.title)} localeTag={localeTag()} />
      </main>
    </>
  );
}
