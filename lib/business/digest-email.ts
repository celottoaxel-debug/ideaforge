// E-mails du point hebdo « Mon business » : bilan (chiffres + conseils de l'IA) ou rappel amical.
// Pur : les textes passent par T (traduction du site), les chiffres viennent des saisies et d'engine.ts.
import { layout, button, esc, h1, p, eyebrow, list, done, type Lang, type Rendered } from "@/lib/email/templates";

type T = (s: string, vars?: Record<string, string | number>) => string;
export type DigestNumbers = { clients: [number | null, number]; revenue: [number | null, number]; cash: [number | null, number] };
export type DigestAi = { good: string; stuck: string; actions: string[] };

const row = (label: string, real: string, plan: string, up: boolean | null) =>
  `<tr><td style="padding:8px 0;border-bottom:1px solid #e9e8e3;font-size:14px;color:#44554f">${label}</td>
<td align="right" style="padding:8px 0;border-bottom:1px solid #e9e8e3;font-size:15px;font-weight:700;color:${up == null ? "#0c1512" : up ? "#0f7a4a" : "#c0392b"}">${real}</td>
<td align="right" style="padding:8px 0 8px 14px;border-bottom:1px solid #e9e8e3;font-size:13px;color:#808e88">${plan}</td></tr>`;

/** Ligne « Cette semaine : X contenus prévus » (si l'utilisateur a un plan de contenu). */
const contentLine = (T: T, count: number | null | undefined, link?: string) =>
  count == null || !link ? "" : p(`📅 <b>${esc(T("Cette semaine : {n} contenu(s) prévu(s)", { n: count }))}</b> · <a href="${link}" style="color:#0f7a4a">${esc(T("Voir mon plan de contenu"))}</a>`);

export function digestEmail(o: { T: T; l: Lang; site: string; unsub: string; name: string; link: string; n: DigestNumbers; ai: DigestAi; money: (n: number) => string; int: (n: number) => string; content?: number | null; contentLink?: string }): Rendered {
  const { T, n } = o;
  const cmp = (v: [number | null, number], f: (x: number) => string) => [v[0] == null ? "—" : f(v[0]), T("prévu {v}", { v: f(v[1]) }), v[0] == null ? null : v[0] >= v[1]] as const;
  const c = cmp(n.clients, o.int), r = cmp(n.revenue, o.money), t = cmp(n.cash, o.money);
  const table = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 22px;font-family:Arial,sans-serif">
${row(esc(T("Clients actifs")), c[0], c[1], c[2])}${row(esc(T("Chiffre d'affaires du mois")), r[0], r[1], r[2])}${row(esc(T("Trésorerie")), t[0], t[1], t[2])}</table>`;
  const body = eyebrow(esc(T("Ton point hebdo"))) + h1(esc(o.name)) + table +
    p(`<b>${esc(T("✅ Ce qui va"))}</b><br>${esc(o.ai.good)}`) +
    p(`<b>${esc(T("⚠️ Ce qui coince"))}</b><br>${esc(o.ai.stuck)}`) +
    p(`<b>${esc(T("🎯 Tes 3 actions de la semaine"))}</b>`) + list(o.ai.actions.map(esc)) + contentLine(T, o.content, o.contentLink) +
    button(esc(T("Ouvrir mon tableau de bord")), o.link) +
    p(`<span style="font-size:13px;color:#808e88">${esc(T("Les chiffres viennent de tes saisies et de ton plan. Les conseils sont écrits par l'IA : garde ton esprit critique."))}</span>`);
  return done(T("Ton point hebdo : {name}", { name: o.name }), layout({ body, preheader: T("Prévu vs réel et 3 actions pour cette semaine."), lang: o.l, site: o.site, unsub: o.unsub, marketing: true }));
}

export function reminderEmail(o: { T: T; l: Lang; site: string; unsub: string; name: string; link: string; lastWeek: string | null; content?: number | null; contentLink?: string }): Rendered {
  const { T } = o;
  const body = eyebrow(esc(T("Ton point hebdo"))) + h1(esc(T("Comment avance {name} ?", { name: o.name }))) +
    p(esc(o.lastWeek ? T("Tu n'as pas entré tes chiffres depuis la semaine du {d}. Sans eux, impossible de comparer ton prévu et ton réel.", { d: o.lastWeek }) : T("Tu n'as pas encore entré tes premiers chiffres. Sans eux, impossible de comparer ton prévu et ton réel."))) +
    p(esc(T("Ça prend moins de 30 secondes : clients actifs, nouveaux clients, chiffre d'affaires, dépenses. Même une semaine à zéro compte, c'est une info utile."))) + contentLine(T, o.content, o.contentLink) +
    button(esc(T("Ajouter mes chiffres")), o.link) +
    p(`<span style="font-size:13px;color:#808e88">${esc(T("Lundi prochain, tu recevras ton bilan avec 3 actions concrètes."))}</span>`);
  return done(T("30 secondes pour {name} ?", { name: o.name }), layout({ body, preheader: T("Ajoute tes chiffres de la semaine pour recevoir ton bilan."), lang: o.l, site: o.site, unsub: o.unsub, marketing: true }));
}
