// « Mon business » : liste des business suivis (le tableau de bord complet arrive à l'étape 3).
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { _, localeTag } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { findIdea } from "@/lib/seo";
import { getDossier } from "@/lib/dossier";
import { defaultsOf, personalPlan, cleanHyp } from "@/lib/business/model";
import { maxBusinesses } from "@/lib/business/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon business", robots: { index: false } };

type Row = { id: string; name: string; market: string | null; launch_date: string | null; price: number | null; fixed_costs: number | null; budget: number | null; target_clients: number | null; assumptions: Record<string, unknown>; idea_id: string | null };

export default async function MonBusinessPage({ searchParams }: { searchParams?: { nouveau?: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/mon-business")}`);
  const max = maxBusinesses(await getPlan());
  const { data } = await supabase.from("businesses").select("id, name, market, launch_date, price, fixed_costs, budget, target_clients, assumptions, idea_id").neq("status", "archived").order("created_at");
  const rows = (data ?? []) as Row[];
  const tag = localeTag();
  const money = (n: number) => new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));

  const cards = await Promise.all(rows.map(async (b) => {
    const it = await findIdea(String(b.assumptions?.idea ?? b.idea_id ?? ""));
    if (!it) return { b, plan: null };
    const { dossier } = getDossier(it);
    const h = cleanHyp({ price: b.price, fixed: b.fixed_costs, budget: b.budget, target: b.target_clients, churn: b.assumptions?.churn, cac: b.assumptions?.cac, margin: b.assumptions?.margin }, defaultsOf(dossier, it));
    return { b, plan: personalPlan(dossier, it, h), ideaId: it.id };
  }));

  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
          <a className="btn" href="/compte">{_("Mon compte")}</a>
        </div>
      </header>
      <main className="wrap" style={{ maxWidth: 760, paddingBlock: 32 }}>
        <span className="sector">{_("Mon business")}</span>
        <h1 style={{ fontSize: 30, margin: "8px 0 8px" }}>{_("Mon business")}</h1>
        {searchParams?.nouveau && <p className="bf-preview" style={{ marginBottom: 16 }}>{_("🚀 C'est parti ! Ton business est créé. Bientôt ici : ton tableau de bord prévu vs réel et tes chiffres de la semaine.")}</p>}
        {max <= 0 && <p style={{ color: "var(--ink-2)" }}>{_("« Mon business » est réservé aux membres : choisis une idée, lance-la et suis chaque semaine le prévu et le réel.")} <a href="/offre">{_("Voir les offres")}</a></p>}
        {max > 0 && !cards.length && <p style={{ color: "var(--ink-2)" }}>{_("Tu ne suis encore aucun business. Ouvre une fiche idée et clique sur « Je lance ce business ».")} <a href="/#catalogue">{_("Voir le catalogue")}</a></p>}
        <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
          {cards.map(({ b, plan, ideaId }) => (
            <div key={b.id} className="bf-preview" style={{ background: "#fff", border: "1px solid var(--line)" }}>
              <b style={{ fontSize: 18 }}>{b.name}</b>
              <small>{[b.market, b.launch_date ? _("lancement le {d}", { d: new Date(b.launch_date).toLocaleDateString(tag) }) : null].filter(Boolean).join(" · ")}</small>
              {plan && (
                <div className="bf-kpis">
                  <div><span>{_("Clients visés à 12 mois")}</span><strong>{Math.round(plan.clients12).toLocaleString(tag)}</strong></div>
                  <div><span>{_("Revenu mensuel à 12 mois")}</span><strong>{money(plan.revenue12)}</strong></div>
                  <div><span>{_("Premier mois rentable")}</span><strong>{plan.breakEven ? _("Mois {n}", { n: plan.breakEven }) : _("Après 24 mois")}</strong></div>
                  <div><span>{_("Trésorerie au plus bas")}</span><strong>{money(plan.cashLow)}</strong></div>
                </div>
              )}
              {ideaId && <small><a href={`/idea/${ideaId}`}>{_("Voir la fiche de l'idée")}</a></small>}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
