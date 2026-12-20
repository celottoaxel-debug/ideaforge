"use client";

import { useTx } from "@/components/I18n";
import { useState } from "react";
import { subscribeDaily } from "@/app/actions";

/** Formulaire « Reçois l'idée du jour chaque matin ». */
export default function DailySignup({ source = "daily" }: { source?: string }) {
  const _ = useTx();
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  async function action(fd: FormData) {
    setState("busy");
    const r = await subscribeDaily(fd);
    setState(r.ok ? "ok" : "err");
  }
  if (state === "ok") return <p className="lm-ok">{_("✓ C'est noté : ta première idée arrive demain matin.")}</p>;
  return (
    <form className="lm-form" action={action}>
      <label className="sr-only" htmlFor={`daily-${source}`}>{_("E-mail")}</label>
      <input id={`daily-${source}`} name="email" type="email" required placeholder={_("ton@email.com")} autoComplete="email" />
      <button className="btn primary" type="submit" disabled={state === "busy"}>{state === "busy" ? _("Envoi…") : _("Recevoir chaque matin")}</button>
      {state === "err" && <p className="msg err" style={{ flexBasis: "100%" }}>{_("Adresse invalide ou erreur, réessaie.")}</p>}
    </form>
  );
}
