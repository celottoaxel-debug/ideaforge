"use client";

import { useTx } from "@/components/I18n";
import { useState } from "react";
import { trackEvent } from "@/components/Tracker";

export default function CheckoutButton({
  plan,
  label,
  redirecting,
  unavailable,
  className = "btn primary",
}: {
  plan: "lifetime" | "monthly";
  label: string;
  redirecting: string;
  unavailable: string;
  className?: string;
}) {
  const _ = useTx();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function buy() {
    setLoading(true); setErr("");
    trackEvent("buy_click", { plan: plan });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) { window.location.href = "/login"; return; }
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setErr(unavailable);
    } catch {
      setErr(unavailable);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className={className} onClick={buy} disabled={loading} style={{ justifyContent: "center", width: "100%" }}>
        {loading ? redirecting : label}
      </button>
      <p className="buy-terms">{_("En payant, tu acceptes les")} <a href="/cgv" target="_blank">{_("CGV")}</a> {_("· garantie 14 jours satisfait ou remboursé.")}</p>
      {err && <p className="msg err">{err}</p>}
    </>
  );
}
