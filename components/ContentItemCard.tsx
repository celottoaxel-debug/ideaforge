"use client";
// Un contenu du calendrier : détail à la demande, copier script / légende, régénérer, marquer tourné / publié.
// Rien n'est publié à la place de l'utilisateur : il copie, tourne et publie lui-même.
import { useState, useTransition } from "react";
import { useTx } from "@/components/I18n";
import type { Detail } from "@/lib/content/detail";
import { detailItem, setItemStatus } from "@/app/mon-business/contenu/actions";

export type CardItem = { id: string; when: string; net: string; fmt: string; goal: string; goalLabel: string; title: string; angle: string | null; status: string; detail: Detail | null };

export default function ContentItemCard({ item, regenNote, demo = false }: { item: CardItem; regenNote: string; demo?: boolean }) {
  const _ = useTx();
  const [detail, setDetail] = useState<Detail | null>(item.detail);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(item.status);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const [note, setNote] = useState(regenNote);
  const [busy, start] = useTransition();

  const locked = () => setErr(_("Démo : débloque « Mon business » pour générer, régénérer et suivre tes propres contenus."));
  const load = (regen: boolean) => demo ? locked() : start(async () => {
    setErr("");
    const r = await detailItem(item.id, regen);
    if (r.error) setErr(r.error);
    if (r.detail) { setDetail(r.detail); setOpen(true); }
    if (r.regensLeft != null) setNote(_("Régénérations restantes ce mois-ci : {n}", { n: r.regensLeft }));
  });
  const mark = (s: string) => demo ? locked() : start(async () => { const next = status === s ? "a_faire" : s; if ((await setItemStatus(item.id, next)).ok) setStatus(next); });
  const copy = async (key: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(""), 1800); } catch { setErr(_("Copie impossible : sélectionne le texte à la main.")); } };

  const STATUS: Record<string, string> = { a_faire: _("À faire"), tourne: _("Tourné"), publie: _("Publié") };
  const scriptText = (d: Detail) => {
    const L: string[] = [];
    if (d.hooks?.length) d.hooks.forEach((h, i) => L.push(`${_("Hook {n}", { n: i + 1 })} : ${h}`));
    if (d.script?.length) { L.push(""); d.script.forEach((b) => L.push(`${b.t} | ${_("On voit")} : ${b.see} | ${_("On dit")} : ${b.say} | ${_("Texte écran")} : ${b.screen}`)); }
    if (d.slides?.length) d.slides.forEach((s, i) => L.push(`${_("Slide {n}", { n: i + 1 })} : ${s.title}${s.text ? `\n${s.text}` : ""}`));
    if (d.frames?.length) d.frames.forEach((f, i) => L.push(`${_("Écran {n}", { n: i + 1 })} : ${f.see} | ${_("Texte")} : ${f.text}${f.sticker ? ` | ${_("Sticker")} : ${f.sticker}` : ""}`));
    if (d.text) L.push(d.text);
    L.push("", `${_("CTA")} : ${d.cta}`);
    if (d.cover) L.push(`${_("Couverture")} : ${d.cover}`);
    return L.join("\n").trim();
  };
  const captionText = (d: Detail) => [d.caption ?? d.text ?? "", (d.hashtags ?? []).join(" ")].filter(Boolean).join("\n\n");

  return (
    <div className={`cp-item ${status !== "a_faire" ? "done" : ""}`}>
      <div className="cp-meta">
        <span>{item.when}</span>
        <span className="cp-tag">{item.net} · {item.fmt}</span>
        <span className={`cp-tag ${item.goal}`}>{item.goalLabel}</span>
        <span className={`cp-tag st-${status}`}>{STATUS[status]}</span>
      </div>
      <b>{item.title}</b>
      {item.angle && <span className="angle">💡 {item.angle}</span>}

      <div className="cp-actions">
        {!detail
          ? <button className="btn" type="button" disabled={busy} onClick={() => load(false)}>{busy ? _("L'IA écrit… (10 à 20 s)") : _("✍️ Voir le détail")}</button>
          : <button className="btn" type="button" onClick={() => setOpen(!open)}>{open ? _("Masquer le détail") : _("Voir le détail")}</button>}
        <button className={`btn ${status === "tourne" ? "on" : ""}`} type="button" disabled={busy} onClick={() => mark("tourne")}>{_("🎬 Tourné")}</button>
        <button className={`btn ${status === "publie" ? "on" : ""}`} type="button" disabled={busy} onClick={() => mark("publie")}>{_("✅ Publié")}</button>
      </div>
      {err && <small className="bf-err" role="alert">{err}{demo && <> <a href="/#pricing">{_("Voir les offres")}</a></>}</small>}

      {detail && open && (
        <div className="cp-detail">
          {detail.hooks?.length ? <div><span className="k">{_("2 hooks au choix")}</span><ol>{detail.hooks.map((h, i) => <li key={i}>{h}</li>)}</ol></div> : null}
          {detail.script?.length ? (
            <div className="dz-tablewrap"><table className="dz-table">
              <thead><tr><th>{_("Temps")}</th><th>{_("Ce qu'on voit")}</th><th>{_("Ce qu'on dit")}</th><th>{_("Texte écran")}</th></tr></thead>
              <tbody>{detail.script.map((b, i) => <tr key={i}><td className="mono">{b.t}</td><td>{b.see}</td><td>{b.say}</td><td><b>{b.screen}</b></td></tr>)}</tbody>
            </table></div>
          ) : null}
          {detail.slides?.length ? <ol className="cp-slides">{detail.slides.map((s, i) => <li key={i}><b>{s.title}</b>{s.text && <span>{s.text}</span>}</li>)}</ol> : null}
          {detail.frames?.length ? <ol className="cp-slides">{detail.frames.map((f, i) => <li key={i}><b>{f.text}</b><span>{f.see}{f.sticker ? ` · ${_("Sticker")} : ${f.sticker}` : ""}</span></li>)}</ol> : null}
          {detail.text ? <p style={{ whiteSpace: "pre-wrap" }}>{detail.text}</p> : null}
          <div><span className="k">{_("CTA")}</span><p>{detail.cta}</p></div>
          {detail.cover ? <div><span className="k">{_("Couverture")}</span><p><b>{detail.cover}</b></p></div> : null}
          {detail.caption ? <div><span className="k">{_("Légende")}</span><p style={{ whiteSpace: "pre-wrap" }}>{detail.caption}</p></div> : null}
          {detail.hashtags?.length ? <p className="mono" style={{ fontSize: 13, color: "var(--green-ink)" }}>{detail.hashtags.join(" ")}</p> : null}
          <div className="cp-actions">
            <button className="btn primary" type="button" onClick={() => copy("s", scriptText(detail))}>{copied === "s" ? _("✅ Copié") : detail.format === "post" ? _("📋 Copier le post") : _("📋 Copier le script")}</button>
            {(detail.caption || detail.hashtags?.length) ? <button className="btn" type="button" onClick={() => copy("c", captionText(detail))}>{copied === "c" ? _("✅ Copié") : _("📋 Copier la légende")}</button> : null}
            <button className="btn" type="button" disabled={busy} onClick={() => { if (confirm(_("Régénérer ce contenu ? L'ancienne version sera remplacée."))) load(true); }}>{busy ? _("L'IA écrit…") : _("🔄 Régénérer")}</button>
          </div>
          {note && <small style={{ color: "var(--ink-3)" }}>{note}</small>}
        </div>
      )}
    </div>
  );
}
