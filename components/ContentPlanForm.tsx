"use client";
// Formulaire « Créer mon plan du mois » : réseaux + temps par semaine.
import { useFormState, useFormStatus } from "react-dom";
import { useTx } from "@/components/I18n";
import { createContentPlan, type PlanState } from "@/app/mon-business/contenu/actions";

function Submit() {
  const _ = useTx();
  const { pending } = useFormStatus();
  return <button className="btn primary" type="submit" disabled={pending} style={{ justifyContent: "center", width: "100%" }}>{pending ? _("L'IA prépare ton calendrier… (20 à 40 s)") : _("📅 Créer mon plan du mois")}</button>;
}

export default function ContentPlanForm({ business, left }: { business: string; left: string }) {
  const _ = useTx();
  const [state, action] = useFormState<PlanState, FormData>(createContentPlan, {});
  const nets: [string, string][] = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"]];
  const hours: [string, string, string][] = [["1", _("1 h"), _("12 contenus")], ["3", _("3 h"), _("20 contenus")], ["5", _("5 h et +"), _("30 contenus")]];
  return (
    <form action={action} className="bf bw">
      <input type="hidden" name="business" value={business} />
      <fieldset className="cp-set">
        <legend>{_("Sur quels réseaux ?")}</legend>
        <div className="cp-chips">{nets.map(([v, l], i) => <label key={v} className="cp-chip"><input type="checkbox" name="networks" value={v} defaultChecked={i === 0} /> {l}</label>)}</div>
      </fieldset>
      <fieldset className="cp-set">
        <legend>{_("Combien de temps par semaine pour ton contenu ?")}</legend>
        <div className="cp-chips">{hours.map(([v, l, s]) => <label key={v} className="cp-chip"><input type="radio" name="hours" value={v} defaultChecked={v === "3"} required /> <b>{l}</b> <small>{s}</small></label>)}</div>
      </fieldset>
      <small style={{ color: "var(--ink-3)" }}>{_("L'IA part de ton dossier (client idéal, problème, offres, concurrents) et de tes chiffres : s'il te manque des clients, plus de contenus qui vendent ; s'il te manque de la visibilité, plus de contenus à partager. Rien n'est publié à ta place.")}</small>
      <small style={{ color: "var(--ink-3)" }}>{left}</small>
      {state.error && <p className="bf-err" role="alert">{state.error}</p>}
      <Submit />
    </form>
  );
}
