"use client";

import { useTx } from "@/components/I18n";
import { useEffect, useMemo, useState } from "react";
import { QUESTIONS, match, matchPercent, type QuizIdea } from "@/lib/quiz";
import { quizResults } from "@/app/quiz/actions";
import { trackEvent } from "@/components/Tracker";
import CheckoutButton from "@/components/CheckoutButton";

type Phase = "q" | "analyzing" | "email" | "results";

/** Quiz « Quelle idée de business est faite pour toi ? » : 6 questions, e-mail, puis 3 idées personnalisées. */
export default function Quiz({ ideas, price, full, total }: { ideas: QuizIdea[]; price: number; full: number; total: number }) {
  const _ = useTx();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>("q");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mailed, setMailed] = useState(false);
  const [unlockAsked, setUnlockAsked] = useState(false);
  const [scan, setScan] = useState(0);

  const picks = useMemo(() => (phase === "email" || phase === "results" ? match(ideas, answers) : []), [phase, ideas, answers]);
  const q = QUESTIONS[step];

  function choose(v: string) {
    if (step === 0 && !Object.keys(answers).length) trackEvent("quiz_start");
    const next = { ...answers, [q.id]: v };
    setAnswers(next);
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else { setPhase("analyzing"); trackEvent("quiz_done"); }
  }

  // « On analyse les idées… » : 2 s de calcul visible, le temps de créer l'attente du résultat
  useEffect(() => {
    if (phase !== "analyzing") return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 2000);
      setScan(p);
      if (p >= 1) { clearInterval(id); setPhase("email"); }
    }, 40);
    return () => clearInterval(id);
  }, [phase]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await quizResults(email, picks.map((p) => p.id), answers).catch(() => ({ ok: false, mailed: false }));
    setBusy(false);
    if (!r.ok) { setErr(_("Adresse e-mail invalide, vérifie-la.")); return; }
    setMailed(!!(r as { mailed?: boolean }).mailed);
    try { localStorage.setItem("if_top10", "1"); } catch {}
    setPhase("results");
    setTimeout(() => document.querySelector(".qz")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  const scanned = Math.round(scan * total);
  const top = picks[0];

  return (
    <div className="qz">
      <style>{CSS}</style>

      {phase === "q" && (
        <div className="qz-card" key={step}>
          <div className="qz-prog"><i style={{ width: `${(step / QUESTIONS.length) * 100}%` }} /></div>
          <div className="qz-step">{_("Question {a} / {b}", { a: step + 1, b: QUESTIONS.length })}</div>
          <h2 className="qz-q">{_(q.q)}</h2>
          <div className="qz-opts">
            {q.options.map((o) => (
              <button key={o.v} type="button" className={`qz-opt${answers[q.id] === o.v ? " on" : ""}`} onClick={() => choose(o.v)}>
                <span className="qz-emo" aria-hidden="true">{o.emoji}</span>
                <span>{_(o.label)}</span>
              </button>
            ))}
          </div>
          {step > 0 && <button type="button" className="qz-back" onClick={() => setStep(step - 1)}>{_("← Question précédente")}</button>}
        </div>
      )}

      {phase === "analyzing" && (
        <div className="qz-card qz-center">
          <div className="qz-spin" aria-hidden="true">{_("IF")}</div>
          <h2 className="qz-q">{_("On analyse {n} idées pour toi…", { n: total })}</h2>
          <div className="qz-prog big"><i style={{ width: `${scan * 100}%` }} /></div>
          <p className="qz-mono">{_("{a} / {b} idées comparées à ton profil", { a: scanned, b: total })}</p>
        </div>
      )}

      {phase === "email" && (
        <div className="qz-card qz-center">
          <div className="qz-ok">{_("✓ Résultat prêt")}</div>
          <h2 className="qz-q">{_("Tes 3 idées sont prêtes.")}</h2>
          <p className="qz-sub">{_("Où est-ce qu'on te les envoie ? Tu les vois aussi ici tout de suite.")}</p>
          <div className="qz-blur" aria-hidden="true">
            {picks.map((p, i) => (
              <div key={p.id} className="qz-mini"><b>{matchPercent(i, p.score)} %</b><span>{p.view?.title ?? p.title}</span></div>
            ))}
          </div>
          <form className="qz-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="qz-email">{_("E-mail")}</label>
            <input id="qz-email" type="email" required autoComplete="email" placeholder={_("toi@email.com")} value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn primary lg" type="submit" disabled={busy}>{busy ? _("Un instant…") : _("Voir mes 3 idées →")}</button>
          </form>
          {err && <p className="msg err">{err}</p>}
          <p className="qz-legal">{_("Gratuit. Tu reçois aussi une idée par semaine, désinscription en 1 clic.")}</p>
        </div>
      )}

      {phase === "results" && (
        <>
          <div className="qz-head">
            <span className="eyebrow">{_("Ton résultat")}</span>
            <h1 className="qz-h">{_("Les 3 idées faites pour toi")}</h1>
            <p className="qz-sub">{_("D'après ton budget, ton temps, tes compétences et ton objectif. Un potentiel, jamais une promesse.")}</p>
          </div>

          <div className="qz-results">
            {picks.map((p, i) => (
              <article key={p.id} className={`qz-res${i === 0 ? " top" : ""}`}>
                <div className="qz-res-top">
                  <span className="qz-rank">{i === 0 ? _("🥇 Ton meilleur match") : `#${i + 1}`}</span>
                  <span className="qz-pct">{matchPercent(i, p.score)} {_("% pour toi")}</span>
                </div>
                <div className="qz-sec">{p.view?.sector ?? p.sector}</div>
                <h3>{p.view?.title ?? p.title}</h3>
                {p.pitch && <p className="qz-pitch">{p.view?.pitch ?? p.pitch}</p>}
                <div className="qz-stats">
                  <div><span>{_("Budget")}</span><b>{p.view?.budget ?? p.budget}</b></div>
                  <div><span>{_("Score")}</span><b>{p.score}/100</b></div>
                  <div><span>{_("Potentiel à 12 mois")}</span><b className="g">{p.mrr12}{_("/mois")}</b></div>
                </div>
                {i === 0 ? (
                  !unlockAsked ? (
                    <button type="button" className="btn primary lg qz-wide" onClick={() => setUnlockAsked(true)}>{_("🎁 Débloquer cette fiche gratuitement")}</button>
                  ) : (
                    <div className="qz-mail">
                      {mailed ? (
                        <p><b>{_("📩 C'est dans ta boîte mail.")}</b> {_("Ouvre l'e-mail « Tes 3 idées de business » et clique sur « Débloquer ma fiche n°1 » : ton compte se crée et la fiche complète s'ouvre, débloquée.")}</p>
                      ) : (
                        <p><b>{_("Crée ton compte gratuit")}</b> {_("pour débloquer cette fiche complète.")}</p>
                      )}
                      <a className="btn qz-wide" href={`/login?next=${encodeURIComponent(`/idea/${p.id}?unlock=1`)}`}>{_("Continuer avec Google ou un lien e-mail")}</a>
                    </div>
                  )
                ) : (
                  <a className="btn qz-wide" href={`/idea/${p.id}`}>{_("Voir l'aperçu de la fiche →")}</a>
                )}
              </article>
            ))}
          </div>

          <div className="qz-offer">
            <div>
              <span className="eyebrow">{_("Accès à vie")}</span>
              <h2>{_("Débloque tes 3 idées, et les {n} autres", { n: Math.max(0, total - 3) })}</h2>
              <ul>
                <li>{_("✓ Les fiches complètes : marché, concurrents, budget, revenus sur 24 mois, risques")}</li>
                <li>{_("✓ Le plan de lancement étape par étape et le prompt « Lancer avec Claude »")}</li>
                <li>{_("✓ Le pack de 50 prompts et toutes les nouvelles idées, à vie")}</li>
              </ul>
            </div>
            <div className="qz-buy">
              <div className="qz-price">{price < full && <s>{full} €</s>} <b>{price} €</b> <span>{_("une seule fois")}</span></div>
              <CheckoutButton plan="lifetime" label={_("Débloquer tout pour {p} € →", { p: price })} redirecting={_("Redirection vers le paiement…")} unavailable={_("Paiement momentanément indisponible, réessaie dans un instant.")} />
              <p className="qz-guar">{_("🛡️ Garantie 14 jours : si ça ne te sert pas, tu es remboursé sur simple e-mail.")}</p>
            </div>
          </div>
          {top && <p className="qz-mono qz-center" style={{ marginTop: 18 }}><a href="/quiz" onClick={() => { try { localStorage.removeItem("if_quiz"); } catch {} }}>{_("Refaire le test")}</a></p>}
        </>
      )}
    </div>
  );
}

const CSS = `
.qz { max-width: 760px; margin: 0 auto; }
.qz-card { background: var(--surface, #fff); border: 1px solid var(--line); border-radius: 22px; padding: clamp(22px, 5vw, 40px); box-shadow: var(--shadow); animation: qzIn .35s cubic-bezier(.16,1,.3,1); }
@keyframes qzIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.qz-center { text-align: center; }
.qz-prog { height: 6px; border-radius: 99px; background: var(--surface-2, #e9ebe5); overflow: hidden; margin-bottom: 18px; }
.qz-prog.big { height: 10px; margin: 22px auto 12px; max-width: 420px; }
.qz-prog i { display: block; height: 100%; background: var(--green); border-radius: 99px; transition: width .3s ease; }
.qz-step, .qz-mono { font-family: var(--mono); font-size: 13px; color: var(--ink-3); letter-spacing: .04em; }
.qz-q { font-size: clamp(24px, 4.4vw, 34px); letter-spacing: -.03em; line-height: 1.12; margin: 8px 0 22px; }
.qz-h { font-size: clamp(30px, 5.5vw, 46px); letter-spacing: -.035em; line-height: 1.05; margin: 6px 0 10px; }
.qz-sub { color: var(--ink-2); margin: -10px 0 20px; }
.qz-head .qz-sub { margin: 0 0 22px; }
.qz-opts { display: grid; gap: 12px; }
.qz-opt { display: flex; align-items: center; gap: 14px; text-align: left; width: 100%; padding: 18px 20px; border-radius: 16px; border: 1.5px solid var(--line); background: var(--bg, #f2f3ef); color: var(--ink); font: inherit; font-size: 17px; font-weight: 600; cursor: pointer; transition: border-color .15s, transform .15s, background .15s; }
.qz-opt:hover { border-color: var(--green); background: var(--green-wash); transform: translateY(-1px); }
.qz-opt.on { border-color: var(--green); background: var(--green-wash); }
.qz-emo { font-size: 24px; width: 32px; text-align: center; }
.qz-back { margin-top: 16px; background: none; border: 0; color: var(--ink-3); font: inherit; font-size: 14px; cursor: pointer; }
.qz-spin { width: 64px; height: 64px; margin: 6px auto 4px; border-radius: 18px; background: var(--forest); color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 24px; animation: qzPulse 1s ease-in-out infinite; }
@keyframes qzPulse { 50% { transform: scale(1.08); box-shadow: 0 0 0 10px rgba(34,168,106,.12); } }
.qz-ok { display: inline-block; font-family: var(--mono); font-size: 13px; color: var(--green-ink); background: var(--green-wash); padding: 6px 12px; border-radius: 99px; }
.qz-blur { display: grid; gap: 8px; margin: 6px auto 20px; max-width: 460px; filter: blur(5px); user-select: none; }
.qz-mini { display: flex; gap: 12px; align-items: center; padding: 12px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg, #f2f3ef); }
.qz-mini b { color: var(--green-ink); }
.qz-form { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; max-width: 520px; margin: 0 auto; }
.qz-form input { flex: 1 1 240px; min-width: 0; padding: 14px 16px; border-radius: 12px; border: 1.5px solid var(--line-strong, #c3c8bf); font: inherit; font-size: 16px; background: #fff; }
.qz-form input:focus { outline: none; border-color: var(--green); }
.qz-legal { font-size: 13px; color: var(--ink-3); margin-top: 12px; }
.qz-results { display: grid; gap: 16px; }
.qz-res { background: #fff; border: 1px solid var(--line); border-radius: 20px; padding: 22px; box-shadow: var(--shadow); animation: qzIn .4s cubic-bezier(.16,1,.3,1) both; }
.qz-res:nth-child(2) { animation-delay: .08s; } .qz-res:nth-child(3) { animation-delay: .16s; }
.qz-res.top { border: 2px solid var(--green); box-shadow: 0 0 0 1px rgba(34,168,106,.35), 0 18px 44px -22px rgba(0,61,48,.45); }
.qz-res-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }
.qz-rank { font-weight: 700; font-size: 14px; }
.qz-pct { font-family: var(--mono); font-size: 13px; color: var(--green-ink); background: var(--green-wash); padding: 4px 10px; border-radius: 99px; }
.qz-sec { font-family: var(--mono); font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: var(--ink-3); }
.qz-res h3 { font-size: 22px; letter-spacing: -.02em; margin: 4px 0 6px; }
.qz-pitch { color: var(--ink-2); font-size: 15px; margin: 0 0 14px; }
.qz-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
.qz-stats div { background: var(--bg, #f2f3ef); border-radius: 12px; padding: 10px 12px; }
.qz-stats span { display: block; font-size: 12px; color: var(--ink-3); }
.qz-stats b { font-size: 15px; } .qz-stats b.g { color: var(--green-ink); }
.qz-wide { width: 100%; justify-content: center; }
.qz-mail { display: grid; gap: 10px; }
.qz-mail p { margin: 0; font-size: 15px; color: var(--ink-2); background: var(--green-wash); padding: 12px 14px; border-radius: 12px; }
.qz-offer { margin-top: 26px; display: grid; grid-template-columns: 1.3fr 1fr; gap: 22px; align-items: center; background: #fff; border: 1px solid var(--line); border-radius: 22px; padding: 26px; box-shadow: var(--shadow); }
.qz-offer h2 { font-size: 24px; letter-spacing: -.025em; margin: 6px 0 12px; }
.qz-offer ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; color: var(--ink-2); font-size: 15px; }
.qz-price { font-size: 15px; color: var(--ink-3); margin-bottom: 10px; }
.qz-price b { font-size: 40px; color: var(--ink); letter-spacing: -.03em; }
.qz-guar { font-size: 13px; color: var(--ink-2); margin-top: 8px; }
@media (max-width: 680px) { .qz-offer { grid-template-columns: 1fr; } .qz-stats { grid-template-columns: 1fr 1fr; } .qz-stats div:last-child { grid-column: 1 / -1; } }
`;
