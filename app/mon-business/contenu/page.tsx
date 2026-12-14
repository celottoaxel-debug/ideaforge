// « Mon plan de contenu » : calendrier de 30 jours préparé à partir des données du business.
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { _, localeTag } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { listBusinesses } from "@/lib/business/load";
import { contentUsage, nextMonthStart } from "@/lib/content/usage";
import ContentPlanForm from "@/components/ContentPlanForm";
import ContentItemCard from "@/components/ContentItemCard";
import type { Detail } from "@/lib/content/detail";
import { mondayOf } from "@/lib/business/track";
import { demoWeek } from "@/lib/content/demo";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // l'appel IA du calendrier
export const metadata: Metadata = { title: "Mon plan de contenu", robots: { index: false } };

type Item = { id: string; day: string; time: string | null; network: string; format: string; goal: string; title: string; angle: string | null; status: string; detail: Detail | null };
const NET: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", linkedin: "LinkedIn", facebook: "Facebook" };

const NET0 = NET;
// Gratuit (et visiteurs) : exemple fixe de 7 jours, clairement présenté comme tel.
function Demo() {
  const tag = localeTag();
  const FORMAT: Record<string, string> = { reel: _("Réel"), carrousel: _("Carrousel"), story: _("Story"), post: _("Post") };
  const GOAL: Record<string, string> = { visibilite: _("Visibilité"), confiance: _("Confiance"), vente: _("Vente") };
  const items = demoWeek(_);
  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
          <a className="btn" href="/mon-business">{_("← Mon business")}</a>
        </div>
      </header>
      <main className="wrap" style={{ maxWidth: 760, paddingBlock: 28 }}>
        <span className="sector">{_("Mon plan de contenu")}</span>
        <h1 style={{ fontSize: 28, margin: "6px 0 8px" }}>{_("Mon plan de contenu")}</h1>
        <div className="launch-cta" style={{ margin: "14px 0" }}>
          <div>
            <b style={{ fontSize: 17 }}>{_("👀 Démo : exemple de 7 jours")}</b>
            <span>{_("Voici une semaine d'exemple pour la fiche « Chatbot FAQ pour petits sites ». Les membres reçoivent 30 jours préparés à partir de LEUR business et de leurs chiffres, avec le script de chaque contenu.")}</span>
          </div>
          <a className="btn" href="/#pricing">{_("Débloquer mon plan de contenu →")}</a>
        </div>
        <div className="cp-week">{_("Exemple : cette semaine, {n} contenus", { n: items.length })}</div>
        <div className="cp-list">
          {items.map((it) => (
            <ContentItemCard key={it.id} demo regenNote="" item={{
              id: it.id, when: `${new Date(it.day + "T12:00:00").toLocaleDateString(tag, { weekday: "short", day: "numeric", month: "short" })} · ${it.time}`,
              net: NET0[it.network], fmt: FORMAT[it.format], goal: it.goal, goalLabel: GOAL[it.goal], title: it.title, angle: it.angle, status: it.status, detail: it.detail,
            }} />
          ))}
        </div>
        <p style={{ color: "var(--ink-3)", fontSize: 12.5, marginTop: 14 }}>{_("Ouvre le détail du premier réel pour voir un script complet. Rien n'est jamais publié à ta place.")}</p>
      </main>
    </>
  );
}

export default async function ContentPage({ searchParams }: { searchParams?: { b?: string; nouveau?: string; vue?: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const plan = user ? await getPlan() : null;
  const u = await contentUsage(supabase, plan);
  if (u.lim.plansPerMonth <= 0) return <Demo />;
  const list = await listBusinesses(supabase);
  const b = list.find((y) => y.id === searchParams?.b) ?? list[0];
  if (!b) redirect("/mon-business");

  const { data: cp } = await supabase.from("content_plans").select("id, start_date, networks, hours_per_week, focus").eq("business_id", b.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: rows } = cp ? await supabase.from("content_items").select("id, day, time, network, format, goal, title, angle, status, detail").eq("plan_id", cp.id).order("day").order("time") : { data: [] };
  const items = (rows ?? []) as Item[];
  const tag = localeTag();
  const dayTxt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(tag, { weekday: "short", day: "numeric", month: "short" });
  const FORMAT: Record<string, string> = { reel: _("Réel"), carrousel: _("Carrousel"), story: _("Story"), post: _("Post") };
  const GOAL: Record<string, string> = { visibilite: _("Visibilité"), confiance: _("Confiance"), vente: _("Vente") };
  const FOCUS: Record<string, string> = {
    visibilite: _("Ce mois-ci, plus de contenus à partager : tu as moins de nouveaux clients que prévu, il faut que plus de monde te découvre."),
    vente: _("Ce mois-ci, plus de contenus qui vendent : on te voit, mais tes clients sont sous ton plan."),
    equilibre: _("Ce mois-ci, un mix équilibré entre visibilité, confiance et vente."),
  };
  const left = Number.isFinite(u.lim.plansPerMonth)
    ? _("Il te reste {n} plan(s) de 30 jours ce mois-ci (prochain le {d}).", { n: u.plansLeft, d: nextMonthStart().toLocaleDateString(tag) })
    : _("Plans illimités avec ton abonnement.");
  const regenNote = Number.isFinite(u.lim.regensPerMonth) ? _("Régénérations restantes ce mois-ci : {n}", { n: u.regensLeft }) : "";
  const showForm = !cp || searchParams?.nouveau === "1";
  const reset = nextMonthStart().toLocaleDateString(tag, { day: "numeric", month: "long" });
  const quota = Number.isFinite(u.lim.plansPerMonth)
    ? [
        _("Plans de 30 jours : {u} / {m}", { u: Math.min(u.used.plan, u.lim.plansPerMonth), m: u.lim.plansPerMonth }),
        _("Régénérations : {u} / {m}", { u: Math.min(u.used.regen, u.lim.regensPerMonth), m: u.lim.regensPerMonth }),
        _("Appels IA : {u} / {m}", { u: Math.min(u.used.all, u.lim.aiCallsPerMonth), m: u.lim.aiCallsPerMonth }),
      ]
    : [_("Plans et régénérations illimités"), _("Garde-fou : {n} appels IA restants ce mois-ci", { n: u.callsLeft })];

  const vue = searchParams?.vue === "mois" || searchParams?.vue === "liste" ? searchParams.vue : "semaine";
  const href = (v: string) => `/mon-business/contenu?b=${b.id}&vue=${v}`;
  const card = (it: Item) => (
    <div key={it.id} id={`c-${it.id}`} style={{ scrollMarginTop: 80 }}>
      <ContentItemCard regenNote={regenNote} item={{
        id: it.id, when: `${dayTxt(it.day)}${it.time ? ` · ${it.time.slice(0, 5)}` : ""}`, net: NET[it.network] ?? it.network, fmt: FORMAT[it.format] ?? it.format,
        goal: it.goal, goalLabel: GOAL[it.goal] ?? it.goal, title: it.title, angle: it.angle, status: it.status, detail: it.detail,
      }} />
    </div>
  );

  // « Cette semaine » : du lundi au dimanche de la semaine en cours.
  const today = new Date().toISOString().slice(0, 10);
  const mon = mondayOf();
  const sun = (() => { const d = new Date(mon + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 6); return d.toISOString().slice(0, 10); })();
  const thisWeek = items.filter((it) => it.day >= mon && it.day <= sun);
  const todo = thisWeek.filter((it) => it.status !== "publie").length;

  // Calendrier : un mois par mois couvert par le plan, semaines du lundi au dimanche.
  const byDay = new Map<string, Item[]>();
  items.forEach((it) => byDay.set(it.day, [...(byDay.get(it.day) ?? []), it]));
  const months = [...new Set(items.map((it) => it.day.slice(0, 7)))];
  const SHORT: Record<string, string> = { instagram: "IG", tiktok: "TT", linkedin: "IN", facebook: "FB" };
  const weekdays = Array.from({ length: 7 }, (_x, i) => new Date(Date.UTC(2024, 0, 1 + i, 12)).toLocaleDateString(tag, { weekday: "short" }));
  const monthGrid = (ym: string) => {
    const [y, m] = ym.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1, 12));
    const lead = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
    const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_x, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
    while (cells.length % 7) cells.push(null);
    return cells;
  };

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

        <div className="cp-quota" aria-label={_("Ce qu'il te reste ce mois-ci")}>
          <b>{_("Ce mois-ci")}</b>
          {quota.map((q) => <span key={q}>{q}</span>)}
          <small>{_("Remise à zéro le {d}", { d: reset })}</small>
        </div>

        {showForm && <ContentPlanForm business={b.id} left={left} />}

        {cp && (
          <>
            <div className="bf-preview" style={{ margin: "18px 0" }}>
              <b>{_("Plan du {d} : {n} contenus", { d: new Date(cp.start_date + "T12:00:00").toLocaleDateString(tag), n: items.length })}</b>
              <small>{(cp.networks as string[]).map((n) => NET[n] ?? n).join(", ")} · {_("{h} h par semaine", { h: cp.hours_per_week })}</small>
              {cp.focus && <small>{FOCUS[cp.focus]}</small>}
              {!showForm && <small><a href={`/mon-business/contenu?b=${b.id}&nouveau=1`}>{_("Créer un nouveau plan")}</a> · {left}</small>}
            </div>
            <nav className="mb-tabs" aria-label={_("Affichage")}>
              <a className={vue === "semaine" ? "on" : ""} href={href("semaine")}>{_("Cette semaine")}</a>
              <a className={vue === "mois" ? "on" : ""} href={href("mois")}>{_("Calendrier")}</a>
              <a className={vue === "liste" ? "on" : ""} href={href("liste")}>{_("Tout le plan")}</a>
            </nav>

            {vue === "semaine" && (
              <section>
                <div className="cp-week">{_("Cette semaine : {n} contenu(s) prévu(s), {t} pas encore publié(s)", { n: thisWeek.length, t: todo })}</div>
                {thisWeek.length
                  ? <div className="cp-list">{thisWeek.map(card)}</div>
                  : <p style={{ color: "var(--ink-2)", fontSize: 14 }}>{items.length && items[items.length - 1].day < mon ? _("Ton plan est terminé : crée ton plan du mois suivant.") : _("Rien de prévu cette semaine dans ce plan.")} <a href={href("liste")}>{_("Voir tout le plan")}</a></p>}
              </section>
            )}

            {vue === "mois" && months.map((ym) => (
              <section key={ym} style={{ marginBottom: 18 }}>
                <div className="cp-week">{new Date(ym + "-15T12:00:00").toLocaleDateString(tag, { month: "long", year: "numeric" })}</div>
                <div className="cal">
                  {weekdays.map((w) => <div key={w} className="cal-h">{w}</div>)}
                  {monthGrid(ym).map((d, i) => {
                    if (!d) return <div key={i} className="cal-c empty" />;
                    const list = byDay.get(d) ?? [];
                    const inner = (
                      <>
                        <span className="cal-n">{Number(d.slice(8))}</span>
                        {list.slice(0, 3).map((it) => <span key={it.id} className={`cal-i ${it.goal} st-${it.status}`} title={`${NET[it.network]} · ${FORMAT[it.format]} · ${it.title}`}>{SHORT[it.network]}<em> {FORMAT[it.format]}</em></span>)}
                        {list.length > 3 && <span className="cal-more">+{list.length - 3}</span>}
                      </>
                    );
                    return list.length
                      ? <a key={i} className={`cal-c ${d === today ? "today" : ""}`} href={`${href("liste")}#c-${list[0].id}`}>{inner}</a>
                      : <div key={i} className={`cal-c ${d === today ? "today" : ""}`}>{inner}</div>;
                  })}
                </div>
              </section>
            ))}
            {vue === "mois" && (
              <p className="cal-legend"><span className="cal-i visibilite">{GOAL.visibilite}</span> <span className="cal-i confiance">{GOAL.confiance}</span> <span className="cal-i vente">{GOAL.vente}</span> · {_("IG Instagram, TT TikTok, IN LinkedIn, FB Facebook. Touche un jour pour voir ses contenus.")}</p>
            )}

            {vue === "liste" && weeks.map((w, i) => w && (
              <section key={i}>
                <div className="cp-week">{_("Semaine {n}", { n: i + 1 })}</div>
                <div className="cp-list">{w.map(card)}</div>
              </section>
            ))}
            <p style={{ color: "var(--ink-3)", fontSize: 12.5, marginTop: 14 }}>{_("Horaires conseillés en heure locale : 12–13 h et 18–21 h, meilleurs jours du mardi au jeudi.")}</p>
          </>
        )}
      </main>
    </>
  );
}
