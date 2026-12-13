"use client";

import { useTx } from "@/components/I18n";
import { useState } from "react";
import { trackEvent } from "@/components/Tracker";

export default function BuyLifetime({ label }: { label?: string }) {
  const _ = useTx();
  label = label ?? _("Obtenir l'accès à vie →");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function buy() {
    setLoading(true); setErr("");
    trackEvent("buy_click", { plan: "lifetime" });
    try {
      const res = await fetch("/api/checkout", { method: "POST" });
      if (res.status === 401) { window.location.href = "/login"; return; }
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setErr(_("Paiement indisponible. Réessaie."));
    } catch {
      setErr(_("Erreur réseau. Réessaie."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className="btn primary" onClick={buy} disabled={loading} style={{ justifyContent: "center", width: "100%" }}>
        {loading ? _("Redirection…") : label}
      </button>
      {err && <p className="msg err">{err}</p>}
    </>
  );
}
