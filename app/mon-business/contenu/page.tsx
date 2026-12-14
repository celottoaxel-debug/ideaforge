// « Mon plan de contenu » : calendrier de 30 jours préparé à partir des données du business.
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { _, localeTag } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { listBusinesses } from "@/lib/business/load";
import { contentUsage, nextMonthStart } from "@/lib/content/usage";
import ContentPlanForm from "@/components/ContentPlanForm";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // l'appel IA du calendrier
export const metadata: Metadata = { title: "Mon plan de contenu", robots: { index: false } };

type Item = { id: string; day: string; time: string | null; network: string; format: string; goal: string; title: string; angle: string | null; status: string };
const NET: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", linkedin: "LinkedIn", facebook: "Facebook" };

export default async function ContentPage({ searchParams }: { searchParams?: { b?: string; nouveau?: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/mon-business/contenu")}`);
  const plan = await getPlan();
  const u = await contentUsage(supabase, plan);
  if (u.lim.plansPerMonth <= 0) redirect("/mon-business");
  const list = await listBusinesses(supabase);
  const b = list.find((y) => y.id === searchParams?.b) ?? list[0];
  if (!b) redirect("/mon-business");

  const { data: cp } = await supabase.from("content_plans").select("id, start_date, networks, hours_per_week, focus").eq("business_id", b.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: rows } = cp ? await supabase.from("content_items").select("id, day, time, network, format, goal, title, angle, status").eq("plan_id", cp.id).order("day").order("time") : { data: [] };
  const items = (rows ?? []) as Item[];
  const tag = localeTag();
  const dayTxt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(tag, { weekday: "short", day: "numeric", month: "short" });
  const FORMAT: Record<string, string> = { reel: _("Réel"), carrousel: _("Carrousel"), story: _("Story"), post: _("Post") };
  const GOAL: Record<string, string> = { visibilite: _("Visibilité"), confiance: _("Confiance"), vente: _("Vente") };
  const STATUS: Record<string, string> = { a_faire: _("À faire"), tourne: _("Tourné"), publie: _("Publié") };
  const FOCUS: Record<string, string> = {
    visibilite: _("Ce mois-ci, plus de contenus à partager : tu as moins de nouveaux clients que prévu, il faut que plus de monde te découvre."),
    vente: _("Ce mois-ci, plus de contenus qui vendent : on te voit, mais tes clients sont sous ton plan."),
    equilibre: _("Ce mois-ci, un mix équilibré entre visibilité, confiance et vente."),
  };
  const left = Number.isFinite(u.lim.plansPerMonth)
    ? _("Il te reste {n} plan(s) de 30 jours ce mois-ci (prochain le {d}).", { n: u.plansLeft, d: nextMonthStart().toLocaleDateString(tag) })
    : _("Plans illimités avec ton abonnement.");
  const showForm = !cp || searchParams?.nouveau === "1";

  // Regroupement par semaine (à partir du 1er jour du plan).
  const weeks: Item[][] = [];
  if (cp) items.forEach((it) => { const w = Math.floor((Date.parse(it.day) - Date.parse(cp.start_date)) / (7 * 86_400_000)); (weeks[w] ??= []).push(it); });

  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
          <a className="btn" href={`/mon-business?b=${b.id}`}>{_("← Mon business")}</a>
        </div>
      </header>
      <main className="wrap" style={{ maxWidth: 760, paddingBlock: 28 }}>
        <span className="sector">{_("Mon plan de contenu")} · {b.name}</span>
        <h1 style={{ fontSize: 28, margin: "6px 0 8px" }}>{_("Mon plan de contenu")}</h1>
        <p style={{ color: "var(--ink-2)", marginBottom: 16 }}>{_("Un calendrier de 30 jours préparé à partir de ton business : ta cible, ton offre et tes chiffres. Tu tournes, tu publies toi-même : rien n'est jamais publié à ta place.")}</p>

        {showForm && <ContentPlanForm business={b.id} left={left} />}

        {cp && (
          <>
            <div className="bf-preview" style={{ margin: "18px 0" }}>
              <b>{_("Plan du {d} : {n} contenus", { d: new Date(cp.start_date + "T12:00:00").toLocaleDateString(tag), n: items.length })}</b>
              <small>{(cp.networks as string[]).map((n) => NET[n] ?? n).join(", ")} · {_("{h} h par semaine", { h: cp.hours_per_week })}</small>
              {cp.focus && <small>{FOCUS[cp.focus]}</small>}
              {!showForm && <small><a href={`/mon-business/contenu?b=${b.id}&nouveau=1`}>{_("Créer un nouveau plan")}</a> · {left}</small>}
            </div>
            {weeks.map((w, i) => w && (
              <section key={i}>
                <div className="cp-week">{_("Semaine {n}", { n: i + 1 })}</div>
                <div className="cp-list">
                  {w.map((it) => (
                    <div key={it.id} className="cp-item">
                      <div className="cp-meta">
                        <span>{dayTxt(it.day)}{it.time ? ` · ${it.time.slice(0, 5)}` : ""}</span>
                        <span className="cp-tag">{NET[it.network]} · {FORMAT[it.format]}</span>
                        <span className={`cp-tag ${it.goal}`}>{GOAL[it.goal]}</span>
                        <span className="cp-tag">{STATUS[it.status]}</span>
                      </div>
                      <b>{it.title}</b>
                      {it.angle && <span className="angle">💡 {it.angle}</span>}
                    </div>
                  ))}
                </div>
              </section>
            ))}
            <p style={{ color: "var(--ink-3)", fontSize: 12.5, marginTop: 14 }}>{_("Horaires conseillés en heure locale : 12–13 h et 18–21 h, meilleurs jours du mardi au jeudi. Le script détaillé de chaque contenu arrive bientôt.")}</p>
          </>
        )}
      </main>
    </>
  );
}
