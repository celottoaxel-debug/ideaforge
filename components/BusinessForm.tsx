"use client";
// Formulaire « Je lance ce business » : pré-rempli avec le dossier, plan recalculé en direct (engine.ts).
import { useMemo, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useTx } from "@/components/I18n";
import type { Dossier, IdeaLike } from "@/lib/dossier/engine";
import { type Hyp, personalPlan, cleanHyp } from "@/lib/business/model";
import { createBusiness, type FormState } from "@/app/mon-business/actions";

function Submit() {
  const _ = useTx();
  const { pending } = useFormStatus();
  return <button className="btn primary" type="submit" disabled={pending} style={{ width: "100%", justifyContent: "center" }}>{pending ? _("Enregistrement…") : _("Créer mon tableau de bord →")}</button>;
}

export default function BusinessForm({ idea, dossier, defaults, defaultName, localeTag }: {
  idea: IdeaLike; dossier: Dossier; defaults: Hyp; defaultName: string; localeTag: string;
}) {
  const _ = useTx();
  const [state, action] = useFormState<FormState, FormData>(createBusiness, {});
  const [v, setV] = useState<Record<keyof Hyp, string>>(() => Object.fromEntries(Object.entries(defaults).map(([k, x]) => [k, String(x)])) as Record<keyof Hyp, string>);
  const h = cleanHyp(v, defaults);
  const plan = useMemo(() => personalPlan(dossier, idea, h), [dossier, idea, h.price, h.fixed, h.budget, h.target, h.churn, h.cac, h.margin]); // eslint-disable-line react-hooks/exhaustive-deps
  const money = (n: number) => new Intl.NumberFormat(localeTag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
  const int = (n: number) => Math.round(n).toLocaleString(localeTag);
  const local = dossier.kind === "local";

  const num = (k: keyof Hyp, label: string, hint: string, step = "1") => (
    <label className="bf-field">
      <span>{label}</span>
      <input name={k} inputMode="decimal" type="number" min={0} step={step} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} required />
      <small>{hint}</small>
    </label>
  );

  return (
    <form action={action} className="bf">
      <input type="hidden" name="idea" value={idea.id} />
      <div className="bf-grid">
        <label className="bf-field bf-wide">
          <span>{_("Nom de ton business")}</span>
          <input name="name" defaultValue={defaultName} maxLength={120} required />
        </label>
        <label className="bf-field">
          <span>{_("Ta ville ou ton marché")}</span>
          <input name="market" maxLength={120} placeholder={_("Ex. Lyon, ou « freelances en France »")} />
        </label>
        <label className="bf-field">
          <span>{_("Date de lancement")}</span>
          <input name="launch_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        </label>
        {num("price", local ? _("Ton prix moyen par prestation (€)") : _("Ton prix moyen par mois (€)"), _("Dossier : {v}", { v: money(defaults.price) }))}
        {num("budget", _("Ton budget de départ (€)"), _("Dossier : {v}", { v: money(defaults.budget) }), "50")}
        {num("fixed", _("Tes coûts fixes par mois (€)"), _("Dossier : {v}", { v: money(defaults.fixed) }), "10")}
        {num("target", _("Clients actifs visés à 12 mois"), _("Dossier : {v}", { v: int(defaults.target) }))}
      </div>
      <details className="bf-more">
        <summary>{_("Hypothèses avancées (facultatif)")}</summary>
        <div className="bf-grid">
          {num("churn", _("Clients perdus par mois (%)"), _("Dossier : {v} %", { v: defaults.churn }), "0.5")}
          {num("cac", _("Coût pour gagner un client (€)"), _("Dossier : {v}", { v: money(defaults.cac) }))}
          {num("margin", _("Marge brute (%)"), _("Dossier : {v} %", { v: defaults.margin }))}
        </div>
      </details>

      <div className="bf-preview" aria-live="polite">
        <b>{_("Ton plan recalculé (scénario réaliste)")}</b>
        <div className="bf-kpis">
          <div><span>{_("Clients à 12 mois")}</span><strong>{int(plan.clients12)}</strong></div>
          <div><span>{_("Revenu mensuel à 12 mois")}</span><strong>{money(plan.revenue12)}</strong></div>
          <div><span>{_("Premier mois rentable")}</span><strong>{plan.breakEven ? _("Mois {n}", { n: plan.breakEven }) : _("Après 24 mois")}</strong></div>
          <div><span>{_("Trésorerie au plus bas")}</span><strong style={{ color: plan.cashLow < 0 ? "#c0392b" : "var(--green-ink)" }}>{money(plan.cashLow)}</strong></div>
        </div>
        {plan.cashLow < 0 && <small>{_("La trésorerie passe sous zéro : prévois {v} de plus, ou baisse tes coûts.", { v: money(-plan.cashLow) })}</small>}
        <small>{_("Calcul fait à partir de tes chiffres, ce ne sont pas des promesses de revenus.")}</small>
      </div>

      {state.error && <p className="bf-err" role="alert">{state.error}</p>}
      <Submit />
    </form>
  );
}
