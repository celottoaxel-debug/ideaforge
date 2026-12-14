"use client";
// « Ajouter mes chiffres de la semaine » : 4 nombres, moins de 30 secondes, pensé pour le mobile.
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useTx } from "@/components/I18n";
import { saveWeek, refreshPriorities, archiveBusiness, type WeekState, type PrioState } from "@/app/mon-business/actions";

function Btn({ label, busy, className = "btn primary" }: { label: string; busy: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending} style={{ justifyContent: "center" }}>{pending ? busy : label}</button>;
}

export function WeekForm({ business, weeks, lastActive }: { business: string; weeks: { value: string; label: string }[]; lastActive: number }) {
  const _ = useTx();
  const [open, setOpen] = useState(false);
  const [state, action] = useFormState<WeekState, FormData>(saveWeek, {});
  useEffect(() => { if (state.ok) setOpen(false); }, [state]);
  if (!open) return (
    <div style={{ display: "grid", gap: 6 }}>
      <button className="btn primary" type="button" onClick={() => setOpen(true)} style={{ justifyContent: "center", width: "100%" }}>{_("➕ Ajouter mes chiffres de la semaine")}</button>
      {state.ok && <small style={{ color: "var(--green-ink)", textAlign: "center" }}>{_("✅ Chiffres enregistrés, ton tableau de bord est à jour.")}</small>}
    </div>
  );
  return (
    <form action={action} className="bf bw">
      <input type="hidden" name="business" value={business} />
      <label className="bf-field"><span>{_("Semaine")}</span>
        <select name="week" defaultValue={weeks[0]?.value}>{weeks.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}</select>
      </label>
      <div className="bf-grid bw-grid">
        <label className="bf-field"><span>{_("Clients actifs")}</span><input name="active" type="number" inputMode="numeric" min={0} defaultValue={lastActive || ""} required autoFocus /></label>
        <label className="bf-field"><span>{_("Nouveaux clients")}</span><input name="news" type="number" inputMode="numeric" min={0} placeholder="0" /></label>
        <label className="bf-field"><span>{_("Chiffre d'affaires (€)")}</span><input name="revenue" type="number" inputMode="decimal" min={0} step="0.01" placeholder="0" /></label>
        <label className="bf-field"><span>{_("Dépenses (€)")}</span><input name="expenses" type="number" inputMode="decimal" min={0} step="0.01" placeholder="0" /><small>{_("Hors budget de départ")}</small></label>
      </div>
      <label className="bf-field"><span>{_("Note (facultatif)")}</span><input name="note" maxLength={1000} placeholder={_("Ce qui a marché, ce qui a coincé…")} /></label>
      {state.error && <p className="bf-err" role="alert">{state.error}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <Btn label={_("Enregistrer")} busy={_("Enregistrement…")} />
        <button className="btn" type="button" onClick={() => setOpen(false)}>{_("Annuler")}</button>
      </div>
    </form>
  );
}

export function PrioButton({ business, label }: { business: string; label: string }) {
  const _ = useTx();
  const [state, action] = useFormState<PrioState, FormData>(refreshPriorities, {});
  return (
    <form action={action} style={{ display: "grid", gap: 6 }}>
      <input type="hidden" name="business" value={business} />
      <Btn label={label} busy={_("L'IA réfléchit…")} className="btn" />
      {state.error && <small className="bf-err" role="alert">{state.error}</small>}
    </form>
  );
}

export function ArchiveButton({ business }: { business: string }) {
  const _ = useTx();
  return (
    <form action={archiveBusiness} onSubmit={(e) => { if (!confirm(_("Archiver ce business ? Il disparaît du tableau de bord et des e-mails, et libère une place de ton offre. Tes chiffres restent enregistrés."))) e.preventDefault(); }} style={{ margin: "18px 0 6px" }}>
      <input type="hidden" name="business" value={business} />
      <button type="submit" className="btn" style={{ fontSize: 13 }}>{_("Archiver ce business")}</button>
    </form>
  );
}
