// « Mon business » : tableau de bord prévu vs réel d'un business suivi.
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { _, localeTag } from "@/lib/tr";
import { createClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plan";
import { limitsOf } from "@/lib/business/settings";
import { demoBusiness } from "@/lib/business/demo";
import { contentThisWeek } from "@/lib/content/week";
import { listBusinesses, loadBusiness } from "@/lib/business/load";
import { mondayOf } from "@/lib/business/track";
import { lineChart } from "@/lib/dossier/svg";
import { WeekForm, PrioButton, ArchiveButton } from "@/components/BusinessWeek";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon business", robots: { index: false } };

export default async function MonBusinessPage({ searchParams }: { searchParams?: { nouveau?: string; b?: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const plan = user ? await getPlan() : null;
  const lim = limitsOf(plan);
  const max = lim.businesses;
  const demo = max <= 0;
  const list = demo ? [] : await listBusinesses(supabase);
  const real = list.find((y) => y.id === searchParams?.b) ?? list[0];
  // Non-membres (et visiteurs) : démo avec des chiffres d'exemple, sans rien pouvoir créer.
  const d = demo ? await demoBusiness() : null;
  const b = real ?? (d ? { id: "demo", name: _("Exemple : {t}", { t: d.it.title.split(/\s[–—]\s/)[0] }), market: null, priorities: { items: [
    { t: _("Relancer les 10 prospects qui ont testé sans payer"), d: _("Exemple de priorité : l'IA part de l'écart entre ton prévu et ton réel pour choisir les actions de la semaine.") },
    { t: _("Publier 2 démonstrations courtes de ton produit"), d: _("Exemple : le canal conseillé par le dossier de l'idée, quand les nouveaux clients sont sous le plan.") },
    { t: _("Revoir ton prix d'entrée avec 3 clients"), d: _("Exemple : quand le chiffre d'affaires suit mais pas le nombre de clients.") },
  ] }, priorities_at: null } : null);
  const x = real ? await loadBusiness(supabase, real) : d;
  const weekCount = real ? await contentThisWeek(supabase, real.id) : null;

  const tag = localeTag();
  const money = (n: number) => new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
  const moneyK = (n: number) => Math.abs(n) >= 10_000 ? `${Math.round(n / 1000).toLocaleString(tag)} k€` : money(n);
  const int = (n: number) => Math.round(n).toLocaleString(tag);
  const date = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(tag, { day: "numeric", month: "short" });

  const delta = (real: number | null, prev: number, fmt: (n: number) => string) => {
    if (real == null) return null;
    const d = real - prev;
    const pct = prev > 0 ? ` (${d >= 0 ? "+" : ""}${Math.round((d / prev) * 100)} %)` : "";
    return { up: d >= 0, txt: `${d >= 0 ? "+" : "−"}${fmt(Math.abs(d))}${pct} ${_("vs prévu")}` };
  };

  const header = (
    <header className="nav">
      <div className="wrap nav-in">
        <a className="brand" href="/"><span className="mk">{_("IF")}</span> {_("IdeaForge")}</a>
        <a className="btn" href="/compte">{_("Mon compte")}</a>
      </div>
    </header>
  );

  if (!user && !demo) redirect(`/login?next=${encodeURIComponent("/mon-business")}`);
  if (!b || !x) {
    return (
      <>
        {header}
        <main className="wrap" style={{ maxWidth: 760, paddingBlock: 32 }}>
          <span className="sector">{_("Mon business")}</span>
          <h1 style={{ fontSize: 30, margin: "8px 0 8px" }}>{_("Mon business")}</h1>
          {<p style={{ color: "var(--ink-2)" }}>{_("Tu ne suis encore aucun business. Ouvre une fiche idée et clique sur « Je lance ce business ».")} <a href="/#catalogue">{_("Voir le catalogue")}</a></p>}
        </main>
      </>
    );
  }

  const { tracked: t, plan: p, launch, metrics } = x;
  const k = t.kpi;
  const cl = delta(k.clients.real, k.clients.plan, int);
  const rv = k.revenue.weeks ? delta(k.revenue.real, k.revenue.plan, money) : null;
  const ca = delta(k.cash.real, k.cash.plan, moneyK);
  const be = k.breakEven;
  const beDelta = be.real
    ? (be.plan ? { up: be.real <= be.plan, txt: be.real <= be.plan ? _("Atteint, prévu au mois {n}", { n: be.plan }) : _("Atteint avec {n} mois de retard", { n: be.real - be.plan }) } : { up: true, txt: _("Atteint") })
    : be.plan && be.monthNow > be.plan ? { up: false, txt: _("Prévu au mois {n} : en retard", { n: be.plan }) } : null;

  // Graphiques 12 mois : étiquettes = mois depuis le lancement.
  const labels = Array.from({ length: 12 }, (_x, i) => { const d = new Date(launch + "T12:00:00"); d.setMonth(d.getMonth() + i); return d.toLocaleDateString(tag, { month: "short" }); });
  const chart = (planV: number[], realV: number[], fmt: (n: number) => string) => lineChart({
    series: [
      { name: _("Prévu"), color: "var(--green)", values: planV, area: true },
      ...(realV.length ? [{ name: _("Réel"), color: "var(--forest)", values: realV }] : []),
    ],
    labels, fmt, height: 240,
    marker: t.current < 12 ? { index: t.current, label: _("Aujourd'hui") } : undefined,
  });

  const thisWeek = mondayOf();
  const weeks = [0, 1, 2, 3].map((n) => { const d = new Date(thisWeek + "T12:00:00"); d.setDate(d.getDate() - 7 * n); const v = d.toISOString().slice(0, 10); return { value: v, label: n === 0 ? _("Cette semaine (du {d})", { d: date(v) }) : _("Semaine du {d}", { d: date(v) }) }; });
  const prio = b.priorities?.items ?? [];
  const every = lim.prioritiesEveryHours;
  const offer = plan === "monthly" ? _("Abonnement mensuel") : plan === "lifetime" ? _("Accès à vie") : plan === "bonus" ? _("Mois membre offert") : "";

  return (
    <>
      {header}
      <main className="wrap" style={{ maxWidth: 820, paddingBlock: 28 }}>
        <span className="sector">{_("Mon business")}</span>
        {(list.length > 1 || list.length < max) && (
          <nav className="mb-tabs" aria-label={_("Mes business")}>
            {list.map((y) => <a key={y.id} className={y.id === b.id ? "on" : ""} href={`/mon-business?b=${y.id}`}>{y.name}</a>)}
            {list.length < max && <a href="/#catalogue">{_("+ Lancer un autre business")}</a>}
          </nav>
        )}
        <h1 style={{ fontSize: 28, margin: "6px 0 4px" }}>{b.name}</h1>
        <p style={{ color: "var(--ink-3)", fontSize: 14 }}>
          {[b.market, _("lancé le {d}", { d: new Date(launch + "T12:00:00").toLocaleDateString(tag) }), _("mois {n}", { n: t.current + 1 })].filter(Boolean).join(" · ")}
          {" · "}<a href={`/idea/${x.it.id}`}>{_("fiche de l'idée")}</a>
          {offer && <>{" · "}{_("{o} : {n} business suivi(s) sur {m}", { o: offer, n: list.length, m: max })}</>}
        </p>
        {demo && (
          <div className="launch-cta" style={{ margin: "14px 0" }}>
            <div>
              <b style={{ fontSize: 17 }}>{_("👀 Démo : chiffres d'exemple")}</b>
              <span>{_("Voici le tableau de bord que tu auras pour TON business : tes chiffres de la semaine, l'écart avec ton plan, 3 priorités par l'IA et un point hebdo par e-mail.")}</span>
            </div>
            <a className="btn" href="/#pricing">{_("Débloquer « Mon business » →")}</a>
          </div>
        )}
        {searchParams?.nouveau && <p className="bf-preview" style={{ margin: "14px 0" }}>{_("🚀 C'est parti ! Ton business est créé. Ajoute tes chiffres chaque semaine pour comparer le prévu et le réel.")}</p>}

        <div className="mb-kpis">
          <div className="mb-kpi"><span className="k">{_("Clients actifs")}</span><span className="v">{k.clients.real == null ? "—" : int(k.clients.real)}</span><span className="p">{_("Prévu : {v}", { v: int(k.clients.plan) })}</span>{cl && <span className={`d ${cl.up ? "up" : "down"}`}>{cl.txt}</span>}</div>
          <div className="mb-kpi"><span className="k">{_("Chiffre d'affaires du mois")}</span><span className="v">{k.revenue.weeks ? money(k.revenue.real ?? 0) : "—"}</span><span className="p">{k.revenue.weeks ? _("Prévu sur la même période : {v}", { v: money(k.revenue.plan) }) : _("Prévu sur le mois : {v}", { v: money(k.revenue.planMonth) })}</span>{rv && <span className={`d ${rv.up ? "up" : "down"}`}>{rv.txt}</span>}</div>
          <div className="mb-kpi"><span className="k">{_("Trésorerie")}</span><span className="v">{k.cash.real == null ? "—" : moneyK(k.cash.real)}</span><span className="p">{_("Prévu : {v}", { v: moneyK(k.cash.plan) })}</span>{ca && <span className={`d ${ca.up ? "up" : "down"}`}>{ca.txt}</span>}</div>
          <div className="mb-kpi"><span className="k">{_("Point mort")}</span><span className="v">{be.real ? _("Mois {n}", { n: be.real }) : _("Pas encore")}</span><span className="p">{be.plan ? _("Prévu : mois {n}", { n: be.plan }) : _("Prévu : après 24 mois")}</span>{beDelta && <span className={`d ${beDelta.up ? "up" : "down"}`}>{beDelta.txt}</span>}</div>
        </div>
        <p style={{ color: "var(--ink-3)", fontSize: 12.5, marginTop: -4 }}>{_("Trésorerie : on part de −{b} (ton budget de départ), puis + chiffre d'affaires − dépenses. 0 € = budget remboursé.", { b: money(x.h.budget) })}</p>

        <div style={{ margin: "18px 0" }}>
          {demo
            ? <a className="btn primary" href="/#pricing" style={{ justifyContent: "center", width: "100%" }}>{_("➕ Ajouter mes chiffres de la semaine (membres)")}</a>
            : <WeekForm business={b.id} weeks={weeks} lastActive={t.lastActive} />}
          {t.lastWeek && <p style={{ color: "var(--ink-3)", fontSize: 12.5, textAlign: "center", marginTop: 6 }}>{_("Dernière saisie : semaine du {d}", { d: date(t.lastWeek) })}</p>}
        </div>

        <section className="dsec">
          <h2>{_("Tes 3 priorités de la semaine")}</h2>
          {prio.length
            ? <ol className="mb-prio">{prio.map((q, i) => <li key={i}><b>{q.t}</b><span>{q.d}</span></li>)}</ol>
            : <p style={{ color: "var(--ink-2)", fontSize: 14 }}>{_("L'IA lit l'écart entre ton prévu et ton réel, et la feuille de route de ton idée, puis te donne 3 actions concrètes pour cette semaine.")}</p>}
          <div style={{ marginTop: 10, display: "grid", gap: 4, maxWidth: 360 }}>
            {!demo && <PrioButton business={b.id} label={prio.length ? _("🔄 Recalculer mes priorités") : _("✨ Calculer mes priorités")} />}
            {!demo && (() => {
              const next = b.priorities_at ? Date.parse(b.priorities_at) + every * 3600_000 : 0;
              const left = every >= 24 ? (next > Date.now() ? _("Prochain calcul possible le {d}", { d: new Date(next).toLocaleDateString(tag) }) : _("1 calcul disponible cette semaine")) : _("Recalculables à tout moment avec ton abonnement");
              return <small style={{ color: "var(--ink-3)" }}>{b.priorities_at ? `${_("Calculées le {d}", { d: new Date(b.priorities_at).toLocaleDateString(tag) })} · ` : ""}{left}</small>;
            })()}
          </div>
        </section>

        <div className="launch-cta" style={{ margin: "22px 0" }}>
          <div>
            <b style={{ fontSize: 17 }}>{_("📅 Mon plan de contenu")}</b>
            <span>{weekCount != null ? _("Cette semaine : {n} contenu(s) prévu(s).", { n: weekCount }) : _("30 jours de réels, carrousels et posts préparés à partir de ton business et de tes chiffres.")}</span>
          </div>
          <a className="btn" href={demo ? "/mon-business/contenu" : `/mon-business/contenu?b=${b.id}`}>{weekCount != null ? _("Voir mon plan de contenu →") : _("Créer mon plan du mois →")}</a>
        </div>

        <section className="dsec">
          <h2>{_("Prévu vs réel : clients actifs")}</h2>
          <div className="dz-chart" dangerouslySetInnerHTML={{ __html: chart(t.chart.planActive, t.chart.realActive, int) }} />
          <h2 style={{ marginTop: 18 }}>{_("Prévu vs réel : chiffre d'affaires par mois")}</h2>
          <div className="dz-chart" dangerouslySetInnerHTML={{ __html: chart(t.chart.planRevenue, t.chart.realRevenue, moneyK) }} />
          {!t.hasData && <p style={{ color: "var(--ink-3)", fontSize: 13 }}>{_("La courbe « Réel » apparaît dès ta première saisie.")}</p>}
          <p style={{ color: "var(--ink-3)", fontSize: 12.5 }}>{_("Le chiffre d'affaires réel du mois en cours s'ajoute à la courbe une fois le mois terminé.")}</p>
          <p style={{ color: "var(--ink-3)", fontSize: 12.5 }}>{_("Le prévu est ton plan recalculé avec tes hypothèses (scénario réaliste). Ce n'est pas une promesse de revenus.")}</p>
        </section>

        {metrics.length > 0 && (
          <section className="dsec">
            <h2>{_("Tes dernières semaines")}</h2>
            <div className="dz-tablewrap">
              <table className="dz-table" style={{ width: "100%", fontSize: 14 }}>
                <thead><tr><th>{_("Semaine")}</th><th>{_("Clients")}</th><th>{_("Nouveaux")}</th><th>{_("CA")}</th><th>{_("Dépenses")}</th></tr></thead>
                <tbody>{[...metrics].reverse().slice(0, 8).map((m) => (
                  <tr key={m.week_start}><td>{date(m.week_start)}</td><td>{int(m.active_clients)}</td><td>{int(m.new_clients)}</td><td>{money(Number(m.revenue))}</td><td>{money(Number(m.expenses))}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )}
        {!demo && <ArchiveButton business={b.id} />}
        <p style={{ color: "var(--ink-3)", fontSize: 12.5 }}>{_("Plan de départ : prix {p}, coûts fixes {f}/mois, objectif {c} clients à 12 mois.", { p: money(x.h.price), f: money(x.h.fixed), c: int(x.h.target) })} {_("Revenu mensuel prévu à 12 mois : {v}.", { v: money(p.revenue12) })}</p>
      </main>
    </>
  );
}
