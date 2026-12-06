"use client";

import { useTx } from "@/components/I18n";
import { useEffect, useState } from "react";

/** Compte à rebours de l'offre personnelle (jours, heures, minutes, secondes). */
export default function OfferCountdown({ exp }: { exp: number }) {
  const _ = useTx();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, exp - (now ?? exp - 1));
  const d = Math.floor(left / 86_400_000), h = Math.floor(left / 3_600_000) % 24, m = Math.floor(left / 60_000) % 60, s = Math.floor(left / 1000) % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="offer-timer" aria-live="off">
      <span>{_("Expire dans")}</span>
      <b>{now === null ? "…" : left <= 0 ? _("terminée") : `${d > 0 ? `${d} j ` : ""}${pad(h)} h ${pad(m)} min ${pad(s)} s`}</b>
    </div>
  );
}
