"use client";

import { useEffect, useMemo, useState } from "react";

type Lead = { id: string; email: string; created_at: string; nurture_step: number | null; offered?: string };
const DAY = 86_400_000;
const fmt = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

async function call(body: object) {
  const r = await fetch("/api/admin/offer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || "Erreur");
  return j;
}

/** Relancer les inscrits gratuits avec une offre personnelle limitée dans le temps. */
export default function AdminRelance({ full, launchPrice }: { full: number; launchPrice: number }) {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [price, setPrice] = useState(Math.min(79, full - 1));
  const [hours, setHours] = useState(72);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    call({ action: "leads" }).then((j) => {
      const list: Lead[] = j.leads || [];
      setLeads(list);
      // Pré-coché : inscrits depuis au moins 1 jour, sans offre reçue ces 14 derniers jours
      setSel(new Set(list.filter((l) => Date.now() - +new Date(l.created_at) >= DAY && (!l.offered || Date.now() - +new Date(l.offered) > 14 * DAY)).map((l) => l.email)));
    }).catch((e) => setMsg({ ok: false, t: e.message }));
  }, []);

  const pct = Math.round((1 - price / full) * 100);
  const warn = useMemo(() => (price >= launchPrice ? `Attention : le prix actuel est déjà ${launchPrice} €, ton offre doit être plus basse pour donner envie.` : ""), [price, launchPrice]);

  async function run(action: "preview" | "test" | "send") {
    setMsg(null);
    if (action === "send" && !window.confirm(`Envoyer l'offre à ${price} € (valable ${hours} h) à ${sel.size} inscrit${sel.size > 1 ? "s" : ""} ?`)) return;
    setBusy(action);
    try {
      const j = await call({ action, price, hours, emails: [...sel] });
      if (action === "preview") setPreview(j.html);
      if (action === "test") setMsg({ ok: true, t: "✅ E-mail de test envoyé sur ta boîte. Le lien marche vraiment : tu peux l'essayer." });
      if (action === "send") { setMsg({ ok: true, t: `✅ Offre envoyée à ${j.sent} inscrit${j.sent > 1 ? "s" : ""}.` }); const r = await call({ action: "leads" }); setLeads(r.leads); setSel(new Set()); }
    } catch (e) { setMsg({ ok: false, t: e instanceof Error ? e.message : "Erreur" }); }
    setBusy("");
  }

  const toggle = (e: string) => setSel((s) => { const n = new Set(s); if (n.has(e)) n.delete(e); else n.add(e); return n; });

  return (
    <section className="relance">
      <h2 style={{ fontSize: 20, margin: "34px 0 6px" }}>📣 Relancer les inscrits</h2>
      <p style={{ color: "var(--ink-2)", margin: "0 0 14px" }}>Envoie aux inscrits qui n&apos;ont pas encore payé une offre personnelle : l&apos;accès à vie à prix réduit, pendant un temps limité. Le lien de l&apos;e-mail ne marche que pour eux.</p>

      <div className="relance-box">
        <label>Prix de l&apos;accès à vie
          <span className="relance-in"><input type="number" min={19} max={full - 1} value={price} onChange={(e) => setPrice(Number(e.target.value))} /> €</span>
          <small>au lieu de {full} € (−{pct} %)</small>
        </label>
        <label>Valable pendant
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            <option value={24}>24 heures</option><option value={48}>48 heures</option><option value={72}>3 jours</option><option value={168}>7 jours</option>
          </select>
          <small>un compte à rebours s&apos;affiche</small>
        </label>
      </div>
      {warn && <p className="msg err">{warn}</p>}

      <div className="relance-list">
        {leads === null ? <p>Chargement…</p> : leads.length === 0 ? <p>Aucun inscrit gratuit à relancer pour l&apos;instant.</p> : leads.map((l) => (
          <label key={l.id} className="relance-row">
            <input type="checkbox" checked={sel.has(l.email)} onChange={() => toggle(l.email)} />
            <span className="relance-mail">{l.email}</span>
            <span className="relance-meta">inscrit le {fmt(l.created_at)}{l.offered ? ` · offre déjà envoyée le ${fmt(l.offered)}` : ""}</span>
          </label>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button type="button" className="btn" disabled={!!busy} onClick={() => run("preview")}>{busy === "preview" ? "…" : "👀 Voir l'e-mail"}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => run("test")}>{busy === "test" ? "Envoi…" : "✉️ M'envoyer un test"}</button>
        <button type="button" className="btn primary" disabled={!!busy || sel.size === 0 || !!warn} onClick={() => run("send")}>{busy === "send" ? "Envoi…" : `📣 Envoyer à ${sel.size} inscrit${sel.size > 1 ? "s" : ""}`}</button>
      </div>
      {msg && <p className={`msg ${msg.ok ? "ok" : "err"}`} style={{ marginTop: 10 }}>{msg.t}</p>}
      {preview && (
        <div className="relance-preview">
          <button type="button" className="btn" onClick={() => setPreview(null)}>Fermer l&apos;aperçu</button>
          <iframe title="Aperçu de l'e-mail" srcDoc={preview} sandbox="" />
        </div>
      )}
    </section>
  );
}
