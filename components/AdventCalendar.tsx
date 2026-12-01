"use client";

import { useEffect, useRef, useState } from "react";
import type { AdventDay } from "@/lib/advent";

const SS_SEEN = "if_advent_session";
const LS_OPEN = "if_advent_open";
const HIDDEN = /^\/(admin|login|auth|success|compte)/;

/** Calendrier de l'Avent, sur toutes les pages : il s'ouvre tout seul tant que la case du jour n'a pas été ouverte
 *  (une fois par visite), et un bouton flottant permet de le rouvrir à tout moment. */
export default function AdventCalendar() {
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
    fetch("/api/advent", { cache: "no-store" }).then((r) => r.json()).then((j) => {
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
        <button type="button" className="adv-fab" onClick={() => setOpen(true)} aria-label="Ouvrir le calendrier de l'Avent">
          <span aria-hidden="true">🎁</span> Calendrier de l&apos;Avent{!opened.includes(today) && <i className="adv-dot" />}
        </button>
      )}
      {open && (
        <div className="adv" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="adv-box" role="dialog" aria-modal="true" aria-labelledby="adv-h">
            <button ref={closeRef} type="button" className="adv-close" onClick={() => setOpen(false)} aria-label="Fermer">×</button>
            {!pick ? (
              <>
                <div className="adv-head">
                  <span className="adv-eyebrow">❄ Du 1er au 24 décembre</span>
                  <h2 id="adv-h">Le calendrier de l&apos;Avent des idées de business</h2>
                  <p>Chaque jour, une case s&apos;ouvre avec une idée à lancer en 2027 et comment démarrer. Reviens demain pour la suivante.</p>
                </div>
                <div className="adv-grid">
                  {days.map((d) => {
                    const isToday = d.day === today && d.open;
                    const done = opened.includes(d.day);
                    return (
                      <button key={d.day} type="button" onClick={() => choose(d)}
                        className={`adv-door${d.open ? " is-open" : " is-locked"}${isToday ? " is-today" : ""}${done ? " is-done" : ""}${shake === d.day ? " is-shake" : ""}`}
                        aria-label={d.open ? `Case ${d.day} : ${done ? d.title : "à ouvrir"}` : `Case ${d.day} : s'ouvre le ${d.day} décembre`}>
                        <span className="adv-n">{d.day}</span>
                        {d.open ? (done ? <span className="adv-t">{d.title}</span> : <span className="adv-ic" aria-hidden="true">{isToday ? "🎁" : "✨"}</span>) : <span className="adv-ic" aria-hidden="true">🔒</span>}
                        {isToday && !done && <span className="adv-tag">Aujourd&apos;hui</span>}
                      </button>
                    );
                  })}
                </div>
                {shake !== null && <p className="adv-hint">Patience : la case {shake} s&apos;ouvre le {shake} décembre 🎄</p>}
              </>
            ) : (
              <div className="adv-card">
                <button type="button" className="adv-back" onClick={() => setPick(null)}>← Toutes les cases</button>
                <span className="adv-eyebrow">🎁 Case du {pick.day} décembre · {pick.sector}</span>
                <h2 id="adv-h">{pick.title}</h2>
                <p className="adv-pitch">{pick.pitch}</p>
                <div className="adv-steps">
                  <b>Comment la lancer</b>
                  <ol>{pick.steps?.map((s, i) => <li key={i}>{s}</li>)}</ol>
                </div>
                {member ? (
                  <a className="btn primary adv-cta" href={`/idea/${pick.id}`}>Voir la fiche complète →</a>
                ) : (
                  <>
                    <div className="adv-lock" aria-hidden="true">
                      <div className="adv-blur">
                        <span>Budget de départ : ██ ███ €</span>
                        <span>Revenus sur 24 mois : ██ ███ €/mois</span>
                        <span>Concurrents : █████, ██████, ████</span>
                        <span>Plan complet en 12 semaines + prompt IA</span>
                      </div>
                      <div className="adv-lock-msg">🔒 La suite est réservée aux membres</div>
                    </div>
                    <p className="adv-more">Budget détaillé, revenus sur 24 mois, concurrents, plan complet et prompt pour coder ton produit avec l&apos;IA : tout est dans la fiche complète.</p>
                    <a className="btn primary adv-cta" href="/#pricing" onClick={() => setOpen(false)}>Je m&apos;abonne pour tout débloquer →</a>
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
