"use client";

import { useTx } from "@/components/I18n";
import { useEffect, useRef, useState } from "react";
import type { AdventDay } from "@/lib/advent";

const SS_SEEN = "if_advent_session";
const LS_OPEN = "if_advent_open";
const HIDDEN = /^\/(admin|login|auth|success|compte|offre)/;

/** Calendrier de l'Avent, sur toutes les pages : il s'ouvre tout seul tant que la case du jour n'a pas été ouverte
 *  (une fois par visite), et un bouton flottant permet de le rouvrir à tout moment. */
export default function AdventCalendar() {
  const _ = useTx();
  const [data, setData] = useState<{ days: AdventDay[]; today: number; member: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<AdventDay | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (HIDDEN.test(window.location.pathname)) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetch("/api/calendrier", { cache: "no-store" }).then((r) => r.json()).then((j) => {
      if (!alive || !j?.active) return;
      setData({ days: j.days, today: j.today, member: !!j.member });
      let done: number[] = [];
      try { done = JSON.parse(localStorage.getItem(LS_OPEN) || "[]"); } catch {}
      setOpened(done);
      const force = new URLSearchParams(window.location.search).has("avent");
      let seen = false;
      try { seen = sessionStorage.getItem(SS_SEEN) === String(j.today); } catch {}
      if (force || (!done.includes(j.today) && !seen)) {
        timer = setTimeout(() => { setOpen(true); try { sessionStorage.setItem(SS_SEEN, String(j.today)); } catch {} }, force ? 200 : 2000);
      }
    }).catch(() => {});
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { if (pick) setPick(null); else setOpen(false); } };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, pick]);

  if (!data) return null;
  const { days, today, member } = data;

  function choose(d: AdventDay) {
    if (!d.open) { setShake(d.day); setTimeout(() => setShake(null), 500); return; }
    setPick(d);
    if (!opened.includes(d.day)) {
      const next = [...opened, d.day];
      setOpened(next);
      try { localStorage.setItem(LS_OPEN, JSON.stringify(next)); } catch {}
    }
  }

  return (
    <>
      {!open && (
        <button type="button" className="xmas-fab" onClick={() => setOpen(true)} aria-label={_("Ouvrir le calendrier de l'Avent")}>
          <span aria-hidden="true">🎁</span> {_("Calendrier de l'Avent")}{!opened.includes(today) && <i className="xmas-dot" />}
        </button>
      )}
      {open && (
        <div className="xmas" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="xmas-box" role="dialog" aria-modal="true" aria-labelledby="xmas-h">
            <button ref={closeRef} type="button" className="xmas-close" onClick={() => setOpen(false)} aria-label={_("Fermer")}>×</button>
            {!pick ? (
              <>
                <div className="xmas-head">
                  <span className="xmas-eyebrow">{_("❄ Du 1er au 24 décembre")}</span>
                  <h2 id="xmas-h">{_("Le calendrier de l'Avent des idées de business")}</h2>
                  <p>{_("Chaque jour, une case s'ouvre avec une idée à lancer en 2027 et comment démarrer. Reviens demain pour la suivante.")}</p>
                </div>
                <div className="xmas-grid">
                  {days.map((d) => {
                    const isToday = d.day === today && d.open;
                    const done = opened.includes(d.day);
                    return (
                      <button key={d.day} type="button" onClick={() => choose(d)}
                        className={`xmas-door${d.open ? " is-open" : " is-locked"}${isToday ? " is-today" : ""}${done ? " is-done" : ""}${shake === d.day ? " is-shake" : ""}`}
                        aria-label={d.open ? _("Case {n} : {t}", { n: d.day, t: done ? d.title ?? "" : _("à ouvrir") }) : _("Case {n} : s'ouvre le {n} décembre", { n: d.day })}>
                        <span className="xmas-n">{d.day}</span>
                        {d.open ? (done ? <span className="xmas-t">{d.title}</span> : <span className="xmas-ic" aria-hidden="true">{isToday ? "🎁" : "✨"}</span>) : <span className="xmas-ic" aria-hidden="true">🔒</span>}
                        {isToday && !done && <span className="xmas-tag">{_("Aujourd'hui")}</span>}
                      </button>
                    );
                  })}
                </div>
                {shake !== null && <p className="xmas-hint">{_("Patience : la case")} {shake} {_("s'ouvre le")} {shake} {_("décembre 🎄")}</p>}
              </>
            ) : (
              <div className="xmas-card">
                <button type="button" className="xmas-back" onClick={() => setPick(null)}>{_("← Toutes les cases")}</button>
                <span className="xmas-eyebrow">{_("🎁 Case du")} {pick.day} {_("décembre ·")} {pick.sector}</span>
                <h2 id="xmas-h">{pick.title}</h2>
                <p className="xmas-pitch">{pick.pitch}</p>
                <div className="xmas-steps">
                  <b>{_("Comment la lancer")}</b>
                  <ol>{pick.steps?.map((s, i) => <li key={i}>{s}</li>)}</ol>
                </div>
                {member ? (
                  <a className="btn primary xmas-cta" href={`/idea/${pick.id}`}>{_("Voir la fiche complète →")}</a>
                ) : (
                  <>
                    <div className="xmas-lock" aria-hidden="true">
                      <div className="xmas-blur">
                        <span>{_("Budget de départ : ██ ███ €")}</span>
                        <span>{_("Revenus sur 24 mois : ██ ███ €/mois")}</span>
                        <span>{_("Concurrents : █████, ██████, ████")}</span>
                        <span>{_("Plan complet en 12 semaines + prompt IA")}</span>
                      </div>
                      <div className="xmas-lock-msg">{_("🔒 La suite est réservée aux membres")}</div>
                    </div>
                    <p className="xmas-more">{_("Budget détaillé, revenus sur 24 mois, concurrents, plan complet et prompt pour coder ton produit avec l'IA : tout est dans la fiche complète.")}</p>
                    <a className="btn primary xmas-cta" href="/#pricing" onClick={() => setOpen(false)}>{_("Je m'abonne pour tout débloquer →")}</a>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
