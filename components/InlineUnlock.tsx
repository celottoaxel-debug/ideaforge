"use client";

import { useTx } from "@/components/I18n";
import { useState } from "react";

const L = {
  fr: { ph: "toi@email.com", btn: "🎁 Débloquer gratuitement", busy: "Envoi…", ok: "📩 Regarde ta boîte mail : clique sur le lien, ton compte se crée et cette fiche s'ouvre, débloquée.", err: "Adresse invalide ou envoi impossible, réessaie.", alt: "ou continuer avec Google", note: "Gratuit, sans carte bancaire. 1 fiche complète offerte." },
  en: { ph: "you@email.com", btn: "🎁 Unlock for free", busy: "Sending…", ok: "📩 Check your inbox: click the link, your account is created and this sheet opens unlocked.", err: "Invalid address or sending failed, try again.", alt: "or continue with Google", note: "Free, no credit card. 1 full sheet included." },
  es: { ph: "tu@email.com", btn: "🎁 Desbloquear gratis", busy: "Enviando…", ok: "📩 Mira tu correo: haz clic en el enlace, tu cuenta se crea y esta ficha se abre desbloqueada.", err: "Dirección no válida o envío imposible, inténtalo de nuevo.", alt: "o continuar con Google", note: "Gratis, sin tarjeta. 1 ficha completa de regalo." },
};

/**
 * Déblocage de la fiche offerte sans quitter la page : l'e-mail suffit.
 * Le lien reçu crée le compte puis revient sur cette fiche avec ?unlock=1, qui la débloque.
 */
export default function InlineUnlock({ id, locale = "fr" }: { id: string; locale?: string }) {
  const _ = useTx();
  const t = L[locale as keyof typeof L] ?? L.fr;
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const next = `/idea/${id}?unlock=1`;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    document.cookie = `if_next=${encodeURIComponent(next)}; path=/; max-age=3600; samesite=lax`;
    try {
      const r = await fetch("/api/auth/login-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, locale, next }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { setState("ok"); return; }
      if (d.fallback) { window.location.href = `/login?next=${encodeURIComponent(next)}`; return; }
      setState("err");
    } catch { setState("err"); }
  }

  if (state === "ok") return <p className="iu-ok">{t.ok}</p>;
  return (
    <div className="iu">
      <style>{`.iu{display:grid;gap:8px;width:100%;max-width:440px;margin:6px auto 0}.iu form{display:flex;gap:8px;flex-wrap:wrap}.iu input{flex:1 1 200px;min-width:0;padding:13px 14px;border-radius:12px;border:1.5px solid var(--line-strong,#c3c8bf);font:inherit;font-size:16px;background:#fff}.iu input:focus{outline:none;border-color:var(--green)}.iu small{color:var(--ink-3);font-size:13px}.iu a{font-size:14px;color:var(--ink-2)}.iu-ok{background:var(--green-wash);color:var(--ink);padding:12px 14px;border-radius:12px;font-size:15px;max-width:440px;margin:6px auto 0}`}</style>
      <form onSubmit={send}>
        <label className="sr-only" htmlFor={`iu-${id}`}>{_("E-mail")}</label>
        <input id={`iu-${id}`} type="email" required autoComplete="email" placeholder={t.ph} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn primary" type="submit" disabled={state === "busy"}>{state === "busy" ? t.busy : t.btn}</button>
      </form>
      {state === "err" && <p className="msg err">{t.err}</p>}
      <small>{t.note} <a href={`/login?next=${encodeURIComponent(next)}`}>{t.alt}</a></small>
    </div>
  );
}
