// Gabarits d'e-mails IdeaForge, aux couleurs du site (vert #22a86a, forêt #003d30, police Geist/system).
// Aucun import : ce fichier reste « pur » (utilisable côté serveur et pour générer des aperçus).

export type Lang = "fr" | "en" | "es";
export type MailIdea = { id: string; title: string; pitch?: string | null; budget?: string | null; revenue?: string | null; sector?: string | null };
export type Rendered = { subject: string; html: string; text: string };

const C = {
  bg: "#f4f5f2", card: "#ffffff", ink: "#0c1512", ink2: "#44554f", ink3: "#808e88",
  line: "#e9e8e3", green: "#22a86a", greenDeep: "#0f7a4a", greenWash: "#e7f5ed", forest: "#003d30", amber: "#e09b13",
};
const FONT = `'Geist','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`;

export function lang(l?: string | null): Lang {
  return l === "en" || l === "es" ? l : "fr";
}

export function esc(s: unknown) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ---------- briques ----------
export function button(label: string, href: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px"><tr><td style="border-radius:12px;background:${C.green};background-image:linear-gradient(180deg,${C.green} 0%,${C.greenDeep} 100%)">
<a href="${href}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:12px">${label}</a></td></tr></table>`;
}

export const h1 = (s: string) => `<h1 style="margin:0 0 12px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${C.ink}">${s}</h1>`;
export const p = (s: string) => `<p style="margin:0 0 14px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.ink2}">${s}</p>`;
export const eyebrow = (s: string) => `<div style="margin:0 0 10px;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${C.green}">${s}</div>`;

export function list(items: string[]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 4px;width:100%">${items
    .map(
      (it, i) => `<tr><td valign="top" style="width:30px;padding:7px 0"><div style="width:22px;height:22px;border-radius:7px;background:${C.greenWash};color:${C.greenDeep};font-family:${FONT};font-size:12px;font-weight:700;line-height:22px;text-align:center">${i + 1}</div></td>
<td style="padding:7px 0;font-family:${FONT};font-size:15px;line-height:1.55;color:${C.ink2}">${it}</td></tr>`
    )
    .join("")}</table>`;
}

function checks(items: string[]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 4px">${items
    .map((it) => `<tr><td valign="top" style="width:26px;padding:5px 0;font-family:${FONT};font-size:15px;color:${C.green};font-weight:700">✓</td><td style="padding:5px 0;font-family:${FONT};font-size:15px;line-height:1.5;color:${C.ink2}">${it}</td></tr>`)
    .join("")}</table>`;
}

function ideaCards(ideas: MailIdea[], site: string, cta: string) {
  return ideas
    .map(
      (i) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 12px;border:1px solid ${C.line};border-radius:14px"><tr><td style="padding:18px 20px">
${i.sector ? `<div style="font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${C.ink3};margin-bottom:6px">${esc(i.sector)}</div>` : ""}
<div style="font-family:${FONT};font-size:17px;font-weight:700;color:${C.ink};margin-bottom:6px">${esc(i.title)}</div>
${i.pitch ? `<div style="font-family:${FONT};font-size:14px;line-height:1.55;color:${C.ink2};margin-bottom:10px">${esc(i.pitch)}</div>` : ""}
<div style="font-family:${FONT};font-size:13px;color:${C.ink3}">${i.budget ? `💶 ${esc(i.budget)}` : ""}${i.budget && i.revenue ? " &nbsp;·&nbsp; " : ""}${i.revenue ? `📈 ${esc(i.revenue)}` : ""}</div>
<a href="${site}/idea/${encodeURIComponent(i.id)}" style="display:inline-block;margin-top:12px;font-family:${FONT};font-size:14px;font-weight:600;color:${C.greenDeep};text-decoration:none">${cta} →</a>
</td></tr></table>`
    )
    .join("");
}

const FOOT: Record<Lang, { why: string; unsub: string; tx: string }> = {
  fr: { why: "Tu reçois cet e-mail parce que tu t'es inscrit sur IdeaForge.", unsub: "Se désabonner", tx: "E-mail lié à ton compte IdeaForge." },
  en: { why: "You're receiving this because you signed up to IdeaForge.", unsub: "Unsubscribe", tx: "Email about your IdeaForge account." },
  es: { why: "Recibes este correo porque te registraste en IdeaForge.", unsub: "Darse de baja", tx: "Correo sobre tu cuenta de IdeaForge." },
};

// Mise en page commune. unsub = lien de désinscription (e-mails marketing uniquement).
export function layout(o: { body: string; preheader?: string; lang?: Lang; site: string; unsub?: string; marketing?: boolean }) {
  const f = FOOT[o.lang ?? "fr"];
  const foot = o.marketing && o.unsub
    ? `${f.why} <a href="${o.unsub}" style="color:${C.ink3};text-decoration:underline">${f.unsub}</a>`
    : f.tx;
  return `<!DOCTYPE html><html lang="${o.lang ?? "fr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>IdeaForge</title></head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-font-smoothing:antialiased">
${o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(o.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>` : ""}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${C.bg}"><tr><td align="center" style="padding:36px 16px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px">
<tr><td style="padding:0 6px 18px"><a href="${o.site}" style="text-decoration:none"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="width:30px;height:30px;border-radius:9px;background:${C.forest};color:#ffffff;font-family:${FONT};font-size:12.5px;font-weight:800;text-align:center;line-height:30px">IF</td>
<td style="padding-left:10px;font-family:${FONT};font-size:17px;font-weight:700;color:${C.ink};letter-spacing:-0.01em">IdeaForge</td></tr></table></a></td></tr>
<tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:18px;padding:34px 32px;box-shadow:0 2px 4px rgba(12,21,18,.04),0 12px 28px -14px rgba(12,21,18,.18)">${o.body}</td></tr>
<tr><td style="padding:20px 8px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.ink3};text-align:center">${foot}<br><a href="${o.site}" style="color:${C.ink3};text-decoration:none">ideaforges.io</a></td></tr>
</table></td></tr></table></body></html>`;
}

// Version texte brut (meilleure délivrabilité).
function toText(html: string) {
  return html
    .replace(/<head>[\s\S]*?<\/head>/, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/, "")
    .replace(/<\/td>/g, " ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, "$2 ($1)")
    .replace(/<(br|\/p|\/h1|\/tr|\/div)[^>]*>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#[0-9]+;/g, "")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
}

export function done(subject: string, html: string): Rendered {
  return { subject, html, text: toText(html) };
}

// ---------- 1. Bienvenue ----------
const WELCOME = {
  fr: { s: "Bienvenue sur IdeaForge 👋", pre: "Ton compte est prêt. Voici par où commencer.", eb: "Bienvenue", h: "Ton compte est prêt", intro: "Content de t'avoir parmi nous ! IdeaForge t'aide à trouver, valider et lancer une idée de business qui tient la route. Pour bien démarrer :", steps: ["<b>Parcours le catalogue</b> : des idées triées par budget, revenu et difficulté.", "<b>Teste ta propre idée</b> avec le validateur : score, preuves de demande et plan sur 30 jours.", "<b>Garde un œil sur le Radar</b> : les nouvelles niches repérées en continu."], cta: "Explorer les idées", ps: "Une question ? Réponds simplement à cet e-mail, je lis tout." },
  en: { s: "Welcome to IdeaForge 👋", pre: "Your account is ready. Here's where to start.", eb: "Welcome", h: "Your account is ready", intro: "Glad to have you! IdeaForge helps you find, validate and launch a business idea that holds up. To get started:", steps: ["<b>Browse the catalog</b>: ideas sorted by budget, revenue and difficulty.", "<b>Test your own idea</b> with the validator: score, demand proof and a 30-day plan.", "<b>Keep an eye on the Radar</b>: new niches spotted around the clock."], cta: "Explore ideas", ps: "Questions? Just reply to this email, I read everything." },
  es: { s: "Bienvenido a IdeaForge 👋", pre: "Tu cuenta está lista. Por dónde empezar.", eb: "Bienvenido", h: "Tu cuenta está lista", intro: "¡Qué bien tenerte aquí! IdeaForge te ayuda a encontrar, validar y lanzar una idea de negocio sólida. Para empezar:", steps: ["<b>Explora el catálogo</b>: ideas ordenadas por presupuesto, ingresos y dificultad.", "<b>Prueba tu propia idea</b> con el validador: puntuación, pruebas de demanda y plan de 30 días.", "<b>Vigila el Radar</b>: nuevos nichos detectados sin parar."], cta: "Explorar ideas", ps: "¿Dudas? Responde a este correo, lo leo todo." },
};

export function welcomeEmail(l: Lang, site: string): Rendered {
  const t = WELCOME[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + list(t.steps) + button(t.cta, `${site}/#catalogue`) + p(`<span style="font-size:14px;color:${C.ink3}">${t.ps}</span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site }));
}

// ---------- 1 bis. Idée de SaaS rentable offerte à l'inscription ----------
export type SaasIdea = MailIdea & { benchmark?: string | null; model?: string | null; delai?: string | null; steps?: string[] };
const SAAS = {
  fr: { s: (t: string) => `💡 Ton idée de SaaS rentable : ${t}`, pre: "Une idée choisie pour toi, avec la preuve qu'elle rapporte déjà.", eb: "Ton idée offerte", h: "Une idée de SaaS qui rapporte déjà", intro: "Pour fêter ton inscription, voici une idée de SaaS tirée de notre catalogue. Elle a été choisie parce que des entreprises gagnent déjà de l'argent avec ce modèle.", proof: "La preuve", money: "Comment elle gagne de l'argent", start: "Pour te lancer", budget: "Budget", rev: "Revenu visé", time: "Délai", cta: "Voir la fiche complète", ps: "Cette idée ne te parle pas ? Le catalogue en contient d'autres, triées par budget et par difficulté." },
  en: { s: (t: string) => `💡 Your profitable SaaS idea: ${t}`, pre: "An idea picked for you, with proof it already makes money.", eb: "Your free idea", h: "A SaaS idea that already makes money", intro: "To celebrate your signup, here's a SaaS idea from our catalog. We picked it because companies already make money with this model.", proof: "The proof", money: "How it makes money", start: "To get started", budget: "Budget", rev: "Target revenue", time: "Timeline", cta: "See the full sheet", ps: "Not your thing? The catalog has more, sorted by budget and difficulty." },
  es: { s: (t: string) => `💡 Tu idea de SaaS rentable: ${t}`, pre: "Una idea elegida para ti, con la prueba de que ya genera dinero.", eb: "Tu idea de regalo", h: "Una idea de SaaS que ya genera dinero", intro: "Para celebrar tu registro, aquí tienes una idea de SaaS de nuestro catálogo. La elegimos porque ya hay empresas ganando dinero con este modelo.", proof: "La prueba", money: "Cómo gana dinero", start: "Para empezar", budget: "Presupuesto", rev: "Ingresos objetivo", time: "Plazo", cta: "Ver la ficha completa", ps: "¿No te convence? El catálogo tiene más, ordenadas por presupuesto y dificultad." },
};

const sub = (s: string) => `<div style="margin:22px 0 8px;font-family:${FONT};font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${C.ink}">${s}</div>`;

export function saasIdeaEmail(i: SaasIdea, l: Lang, site: string, unsub: string): Rendered {
  const t = SAAS[l];
  const stat = (k: string, v?: string | null) => (v ? `<td valign="top" style="padding:12px 14px;border-right:1px solid ${C.line}"><div style="font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${C.ink3}">${k}</div><div style="margin-top:4px;font-family:${FONT};font-size:14px;font-weight:700;color:${C.ink}">${esc(v)}</div></td>` : "");
  const card = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0 4px;border:1px solid ${C.line};border-radius:16px;overflow:hidden">
<tr><td style="padding:20px 22px;background:${C.greenWash}">
${i.sector ? `<div style="font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${C.greenDeep};margin-bottom:6px">${esc(i.sector)}</div>` : ""}
<div style="font-family:${FONT};font-size:21px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:${C.ink}">${esc(i.title)}</div>
${i.pitch ? `<div style="margin-top:8px;font-family:${FONT};font-size:15px;line-height:1.55;color:${C.ink2}">${esc(i.pitch)}</div>` : ""}
</td></tr>
<tr><td style="padding:0;border-top:1px solid ${C.line}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>${stat(t.budget, i.budget)}${stat(t.rev, i.revenue)}${stat(t.time, i.delai)}</tr></table></td></tr>
</table>`;
  const proof = i.benchmark ? sub(t.proof) + p(`📈 ${esc(i.benchmark)}`) : "";
  const money = i.model ? sub(t.money) + p(esc(i.model)) : "";
  const steps = i.steps?.length ? sub(t.start) + list(i.steps.slice(0, 3).map(esc)) : "";
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + card + proof + money + steps
    + button(t.cta, `${site}/idea/${encodeURIComponent(i.id)}`)
    + p(`<span style="font-size:14px;color:${C.ink3}">${t.ps} <a href="${site}/#catalogue" style="color:${C.greenDeep}">ideaforges.io</a></span>`);
  return done(t.s(i.title), layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 2. Séquence des inscrits gratuits : 5 e-mails sur 10 jours (J+1, J+3, J+5, J+7, J+10) ----------
// Valeur d'abord (J+1, J+3), puis l'offre (J+5), la garantie (J+7) et un dernier rappel honnête (J+10).
// Aucun compte à rebours ni chiffre inventé : prix et places restantes viennent de launchStatus().
export type NurtureCtx = {
  now: number; // prix actuel de l'accès à vie
  full: number; // prix normal
  monthly: number; // prix du mensuel
  remaining: number; // places restantes au tarif de lancement (réelles)
  launchActive: boolean;
  freeUsed: boolean; // fiche offerte déjà utilisée ?
  sample: string; // chemin de la fiche exemple ouverte à tous
  contact: string; // e-mail pour le remboursement
  count: number; // nombre de fiches du catalogue
};

type NT = { s: string; pre: string; eb: string; h: string; body: (c: NurtureCtx, site: string) => string; cta: (c: NurtureCtx) => string; link: (c: NurtureCtx) => string; ps?: (c: NurtureCtx, site: string) => string };

const a = (href: string, label: string) => `<a href="${href}" style="color:${C.greenDeep};font-weight:600">${label}</a>`;
const small = (s: string) => p(`<span style="font-size:14px;color:${C.ink3}">${s}</span>`);

const NURTURE: Record<Lang, NT[]> = {
  fr: [
    { s: "Comment savoir en 2 minutes si une idée vaut le coup", pre: "Les 4 chiffres à regarder sur chaque fiche.", eb: "Méthode", h: "4 chiffres pour juger une idée",
      body: (c, site) => p("Salut,") + p("Avant de te lancer, regarde ces 4 chiffres sur n'importe quelle fiche IdeaForge :")
        + list(["<b>Le ticket d'entrée</b> : ce que tu dépenses avant ton premier client. Si tu débutes, vise moins de 2 000 €.", "<b>Le délai</b> : le temps avant de pouvoir vendre. Moins de 6 semaines, c'est idéal pour tester vite.", "<b>Le potentiel</b> : une fourchette réaliste de revenus par mois, pas une promesse.", "<b>La preuve</b> : des concurrents qui gagnent déjà de l'argent, et de vraies personnes qui décrivent le problème."])
        + p("Si les 4 te conviennent, l'idée mérite une soirée de travail.") + p("Pour voir tout ça sur une vraie fiche complète, j'en ai ouvert une à tout le monde."),
      cta: () => "Voir la fiche exemple", link: (c) => c.sample,
      ps: (c) => (c.freeUsed ? "Axel" : "Axel<br><br>PS : ton compte te donne 1 fiche complète offerte. Choisis-la bien.") },
    { s: "3 erreurs qui tuent une idée avant même le lancement", pre: "Et comment les éviter avec une seule fiche.", eb: "À éviter", h: "3 erreurs qui tuent une idée",
      body: (c, site) => list(["<b>Construire avant de vérifier que des gens paient déjà pour ça.</b> La partie « La preuve » de chaque fiche sert à ça.", `<b>Choisir l'idée la plus « cool » plutôt que celle qui colle à ton budget et à ton temps.</b> Le ${a(`${site}/quiz`, "quiz de 60 secondes")} fait ce tri pour toi.`, "<b>Passer 6 mois sur le produit sans plan pour le vendre.</b> Chaque fiche complète a une feuille de route de 12 semaines."]),
      cta: (c) => (c.freeUsed ? "Voir le catalogue" : "Choisir ma fiche offerte"), link: () => "/#catalogue",
      ps: () => "Axel" },
    { s: "Ce que tu obtiens avec l'accès à vie (et ce que tu n'obtiens pas)", pre: "Le détail, sans promesse en l'air.", eb: "Accès à vie", h: "Ce que tu obtiens, honnêtement",
      body: (c) => p("L'accès à vie débloque :") + checks([`Les ${c.count} fiches complètes, plus chaque nouvelle idée, à vie`, "Pour chaque idée : revenus sur 24 mois, concurrents, risques et feuille de route de 12 semaines", "Le prompt « Lancer avec Claude » et le pack de 50 prompts"])
        + p("<b>Ce que ce n'est pas</b> : ni un coaching, ni une promesse de revenus. Ce sont des idées analysées et un plan pour démarrer. Le travail reste le tien.")
        + p(c.launchActive ? `<b>Prix</b> : ${c.now} € une seule fois, au lieu de ${c.full} €, tarif réservé aux 50 premiers acheteurs. Sans abonnement. Si tu préfères tester, la formule mensuelle existe à ${c.monthly} €/mois.` : `<b>Prix</b> : ${c.now} € une seule fois, sans abonnement. Si tu préfères tester, la formule mensuelle existe à ${c.monthly} €/mois.`),
      cta: (c) => `Débloquer tout pour ${c.now} €`, link: () => "/#pricing",
      ps: (c, site) => a(`${site}${c.sample}`, "Voir d'abord la fiche exemple") },
    { s: "Et si ça ne te sert à rien ?", pre: "La réponse tient en une ligne : tu es remboursé.", eb: "Garantie", h: "Et si ça ne te sert à rien ?",
      body: (c) => p("C'est la bonne question à se poser avant de payer. Ma réponse : tu es remboursé.")
        + p(`14 jours, sur simple e-mail à <b>${esc(c.contact)}</b>, même si tu as lu toutes les fiches. Ni formulaire, ni justification.`)
        + p("Les 3 questions qu'on me pose le plus :")
        + checks(["<b>Je débute ?</b> Les fiches sont écrites pour ça : budget, étapes semaine par semaine, prompt prêt à coller.", "<b>Et ChatGPT ?</b> Ici, chaque chiffre suit la même méthode et renvoie vers des sources que tu peux vérifier.", "<b>Abonnement caché ?</b> Non : l'accès à vie est un paiement unique, rien n'est prélevé ensuite."]),
      cta: () => "Essayer 14 jours sans risque", link: () => "/#pricing" },
    { s: "Dernier e-mail de cette série", pre: "Pas de compte à rebours, juste où on en est.", eb: "Dernier rappel", h: "Dernier e-mail de cette série",
      body: (c) => p("Je ne vais pas te relancer indéfiniment : c'est le dernier e-mail sur l'accès à vie.")
        + p(c.launchActive ? `Où on en est, sans exagérer : le tarif à ${c.now} € est réservé aux 50 premiers acheteurs. Il reste ${c.remaining} place${c.remaining > 1 ? "s" : ""}, puis le prix passe à ${c.full} €. Pas de compte à rebours inventé.` : `Où on en est, sans exagérer : l'accès à vie est à ${c.now} €, une seule fois. Pas de compte à rebours inventé.`)
        + p("Si ce n'est pas le moment, aucun souci : tu gardes ton compte gratuit."),
      cta: (c) => `Débloquer tout pour ${c.now} €`, link: () => "/#pricing",
      ps: () => "PS : une question ? Réponds à cet e-mail, je lis tout." },
  ],
  en: [
    { s: "How to tell in 2 minutes if an idea is worth it", pre: "The 4 numbers to check on every sheet.", eb: "Method", h: "4 numbers to judge an idea",
      body: () => p("Hi,") + p("Before you start, check these 4 numbers on any IdeaForge sheet:")
        + list(["<b>Starting cost</b>: what you spend before your first customer. If you're a beginner, aim for under €2,000.", "<b>Time to launch</b>: how long before you can sell. Under 6 weeks is ideal to test fast.", "<b>Potential</b>: a realistic monthly revenue range, not a promise.", "<b>Proof</b>: competitors already making money, and real people describing the problem."])
        + p("If all 4 work for you, the idea deserves an evening of work.") + p("To see all this on a real full sheet, I opened one up to everyone."),
      cta: () => "See the sample sheet", link: (c) => c.sample,
      ps: (c) => (c.freeUsed ? "Axel" : "Axel<br><br>PS: your account comes with 1 free full sheet. Choose it well.") },
    { s: "3 mistakes that kill an idea before launch", pre: "And how to avoid them with a single sheet.", eb: "Avoid this", h: "3 mistakes that kill an idea",
      body: (c, site) => list(["<b>Building before checking people already pay for it.</b> The « Proof » part of every sheet is there for that.", `<b>Picking the « coolest » idea instead of the one that fits your budget and time.</b> The ${a(`${site}/quiz`, "60-second quiz")} sorts that for you.`, "<b>Spending 6 months on the product with no plan to sell it.</b> Every full sheet has a 12-week roadmap."]),
      cta: (c) => (c.freeUsed ? "See the catalog" : "Choose my free sheet"), link: () => "/#catalogue", ps: () => "Axel" },
    { s: "What you get with lifetime access (and what you don't)", pre: "The details, no empty promises.", eb: "Lifetime access", h: "What you get, honestly",
      body: (c) => p("Lifetime access unlocks:") + checks([`All ${c.count} full sheets, plus every new idea, for life`, "For each idea: 24-month revenue, competitors, risks and a 12-week roadmap", "The « Launch with Claude » prompt and the pack of 50 prompts"])
        + p("<b>What it isn't</b>: not coaching, not a revenue promise. It's analysed ideas and a plan to get started. The work is still yours.")
        + p(c.launchActive ? `<b>Price</b>: €${c.now} once, instead of €${c.full}, a price reserved for the first 50 buyers. No subscription. Prefer to test first? The monthly plan is €${c.monthly}/month.` : `<b>Price</b>: €${c.now} once, no subscription. Prefer to test first? The monthly plan is €${c.monthly}/month.`),
      cta: (c) => `Unlock everything for €${c.now}`, link: () => "/#pricing", ps: (c, site) => a(`${site}${c.sample}`, "See the sample sheet first") },
    { s: "What if it's no use to you?", pre: "The answer fits in one line: you get a refund.", eb: "Guarantee", h: "What if it's no use to you?",
      body: (c) => p("That's the right question to ask before paying. My answer: you get your money back.")
        + p(`14 days, with a simple email to <b>${esc(c.contact)}</b>, even if you've read every sheet. No form, no justification.`)
        + p("The 3 questions I get asked most:")
        + checks(["<b>I'm a beginner?</b> The sheets are written for that: budget, week-by-week steps, ready-to-paste prompt.", "<b>What about ChatGPT?</b> Here, every number follows the same method and links to sources you can check.", "<b>Hidden subscription?</b> No: lifetime access is a one-time payment, nothing is charged afterwards."]),
      cta: () => "Try it risk-free for 14 days", link: () => "/#pricing" },
    { s: "Last email in this series", pre: "No countdown, just where things stand.", eb: "Last reminder", h: "Last email in this series",
      body: (c) => p("I won't keep chasing you: this is the last email about lifetime access.")
        + p(c.launchActive ? `Where things stand, no exaggeration: the €${c.now} price is reserved for the first 50 buyers. ${c.remaining} seat${c.remaining > 1 ? "s" : ""} left, then the price goes to €${c.full}. No made-up countdown.` : `Where things stand, no exaggeration: lifetime access is €${c.now}, once. No made-up countdown.`)
        + p("If now isn't the time, no problem: you keep your free account."),
      cta: (c) => `Unlock everything for €${c.now}`, link: () => "/#pricing", ps: () => "PS: a question? Reply to this email, I read everything." },
  ],
  es: [
    { s: "Cómo saber en 2 minutos si una idea vale la pena", pre: "Las 4 cifras que mirar en cada ficha.", eb: "Método", h: "4 cifras para juzgar una idea",
      body: () => p("Hola,") + p("Antes de lanzarte, mira estas 4 cifras en cualquier ficha de IdeaForge:")
        + list(["<b>La inversión inicial</b>: lo que gastas antes de tu primer cliente. Si empiezas, apunta a menos de 2.000 €.", "<b>El plazo</b>: el tiempo antes de poder vender. Menos de 6 semanas es ideal para probar rápido.", "<b>El potencial</b>: un rango realista de ingresos al mes, no una promesa.", "<b>La prueba</b>: competidores que ya ganan dinero y personas reales que describen el problema."])
        + p("Si las 4 te encajan, la idea merece una tarde de trabajo.") + p("Para verlo en una ficha completa real, abrí una para todo el mundo."),
      cta: () => "Ver la ficha de ejemplo", link: (c) => c.sample,
      ps: (c) => (c.freeUsed ? "Axel" : "Axel<br><br>PD: tu cuenta incluye 1 ficha completa gratis. Elígela bien.") },
    { s: "3 errores que matan una idea antes del lanzamiento", pre: "Y cómo evitarlos con una sola ficha.", eb: "A evitar", h: "3 errores que matan una idea",
      body: (c, site) => list(["<b>Construir antes de comprobar que la gente ya paga por ello.</b> La parte «La prueba» de cada ficha sirve para eso.", `<b>Elegir la idea más «chula» en lugar de la que encaja con tu presupuesto y tu tiempo.</b> El ${a(`${site}/quiz`, "test de 60 segundos")} hace ese filtro por ti.`, "<b>Pasar 6 meses en el producto sin plan para venderlo.</b> Cada ficha completa tiene una hoja de ruta de 12 semanas."]),
      cta: (c) => (c.freeUsed ? "Ver el catálogo" : "Elegir mi ficha gratis"), link: () => "/#catalogue", ps: () => "Axel" },
    { s: "Lo que obtienes con el acceso de por vida (y lo que no)", pre: "El detalle, sin promesas vacías.", eb: "Acceso de por vida", h: "Lo que obtienes, con honestidad",
      body: (c) => p("El acceso de por vida desbloquea:") + checks([`Las ${c.count} fichas completas, más cada idea nueva, de por vida`, "Para cada idea: ingresos a 24 meses, competidores, riesgos y hoja de ruta de 12 semanas", "El prompt «Lanzar con Claude» y el pack de 50 prompts"])
        + p("<b>Lo que no es</b>: ni un coaching, ni una promesa de ingresos. Son ideas analizadas y un plan para empezar. El trabajo sigue siendo tuyo.")
        + p(c.launchActive ? `<b>Precio</b>: ${c.now} € una sola vez, en lugar de ${c.full} €, precio reservado a los 50 primeros compradores. Sin suscripción. ¿Prefieres probar? La fórmula mensual cuesta ${c.monthly} €/mes.` : `<b>Precio</b>: ${c.now} € una sola vez, sin suscripción. ¿Prefieres probar? La fórmula mensual cuesta ${c.monthly} €/mes.`),
      cta: (c) => `Desbloquear todo por ${c.now} €`, link: () => "/#pricing", ps: (c, site) => a(`${site}${c.sample}`, "Ver primero la ficha de ejemplo") },
    { s: "¿Y si no te sirve de nada?", pre: "La respuesta cabe en una línea: te devolvemos el dinero.", eb: "Garantía", h: "¿Y si no te sirve de nada?",
      body: (c) => p("Es la pregunta correcta antes de pagar. Mi respuesta: te devuelvo el dinero.")
        + p(`14 días, con un simple correo a <b>${esc(c.contact)}</b>, aunque hayas leído todas las fichas. Sin formulario, sin justificación.`)
        + p("Las 3 preguntas que más me hacen:")
        + checks(["<b>¿Soy principiante?</b> Las fichas están escritas para eso: presupuesto, pasos semana a semana, prompt listo para pegar.", "<b>¿Y ChatGPT?</b> Aquí cada cifra sigue el mismo método y enlaza a fuentes que puedes comprobar.", "<b>¿Suscripción oculta?</b> No: el acceso de por vida es un pago único, no se cobra nada después."]),
      cta: () => "Probar 14 días sin riesgo", link: () => "/#pricing" },
    { s: "Último correo de esta serie", pre: "Sin cuenta atrás, solo cómo están las cosas.", eb: "Último aviso", h: "Último correo de esta serie",
      body: (c) => p("No voy a insistir sin fin: este es el último correo sobre el acceso de por vida.")
        + p(c.launchActive ? `Cómo están las cosas, sin exagerar: el precio de ${c.now} € está reservado a los 50 primeros compradores. Queda${c.remaining > 1 ? "n" : ""} ${c.remaining} plaza${c.remaining > 1 ? "s" : ""}, luego el precio pasa a ${c.full} €. Sin cuenta atrás inventada.` : `Cómo están las cosas, sin exagerar: el acceso de por vida cuesta ${c.now} €, una sola vez. Sin cuenta atrás inventada.`)
        + p("Si no es el momento, ningún problema: conservas tu cuenta gratuita."),
      cta: (c) => `Desbloquear todo por ${c.now} €`, link: () => "/#pricing", ps: () => "PD: ¿alguna duda? Responde a este correo, lo leo todo." },
  ],
};

// step = 1 (J+1) … 5 (J+10)
export function nurtureEmail(step: 1 | 2 | 3 | 4 | 5, l: Lang, site: string, unsub: string, c: NurtureCtx): Rendered {
  const t = NURTURE[l][step - 1];
  let body = eyebrow(t.eb) + h1(t.h) + t.body(c, site) + button(t.cta(c), `${site}${t.link(c)}`);
  if (t.ps) body += small(t.ps(c, site));
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 3. Paiement abandonné ----------
const ABANDON = {
  fr: { s: "Ton accès à vie t'attend", pre: "Tu as commencé ton paiement sans le terminer.", eb: "Paiement non finalisé", h: "Il ne manquait pas grand-chose", intro: "Tu as commencé à prendre l'accès à vie sur IdeaForge, mais le paiement n'est pas allé au bout. Tu peux le reprendre en un clic, au même tarif de lancement.", help: "Un souci avec ta carte ou une question avant de te lancer ? Réponds à cet e-mail, je t'aide.", cta: "Reprendre mon paiement" },
  en: { s: "Your lifetime access is waiting", pre: "You started your payment but didn't finish.", eb: "Payment not completed", h: "You were almost there", intro: "You started getting lifetime access to IdeaForge, but the payment didn't go through. You can pick it up in one click, at the same launch price.", help: "Card trouble or a question first? Reply to this email and I'll help.", cta: "Resume my payment" },
  es: { s: "Tu acceso de por vida te espera", pre: "Empezaste el pago pero no lo terminaste.", eb: "Pago no finalizado", h: "Te faltaba muy poco", intro: "Empezaste a obtener el acceso de por vida a IdeaForge, pero el pago no se completó. Puedes retomarlo en un clic, al mismo precio de lanzamiento.", help: "¿Problemas con la tarjeta o alguna duda? Responde a este correo y te ayudo.", cta: "Retomar mi pago" },
};

export function abandonedEmail(l: Lang, site: string, unsub: string): Rendered {
  const t = ABANDON[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + button(t.cta, `${site}/#pricing`) + p(`<span style="font-size:14px;color:${C.ink3}">${t.help}</span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 4. Drop hebdo (newsletter) ----------
const DROP = {
  fr: { s: (n: number) => `Le drop de la semaine : ${n} nouvelles idées`, pre: "Les idées repérées cette semaine, prêtes à être lancées.", eb: "Drop hebdo", h: "Les idées de la semaine", intro: "Voici les idées repérées cette semaine par IdeaForge. Chacune a son budget de départ et son potentiel de revenu.", card: "Lire la fiche", cta: "Voir tout le catalogue" },
  en: { s: (n: number) => `This week's drop: ${n} new ideas`, pre: "Ideas spotted this week, ready to launch.", eb: "Weekly drop", h: "This week's ideas", intro: "Here are the ideas IdeaForge spotted this week, each with its starting budget and revenue potential.", card: "Read the sheet", cta: "See the full catalog" },
  es: { s: (n: number) => `El drop de la semana: ${n} ideas nuevas`, pre: "Las ideas detectadas esta semana, listas para lanzar.", eb: "Drop semanal", h: "Las ideas de la semana", intro: "Estas son las ideas que IdeaForge detectó esta semana, cada una con su presupuesto inicial y potencial de ingresos.", card: "Leer la ficha", cta: "Ver todo el catálogo" },
};

export function dropEmail(l: Lang, site: string, unsub: string, ideas: MailIdea[]): Rendered {
  const t = DROP[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + ideaCards(ideas, site, t.card) + button(t.cta, `${site}/#catalogue`);
  return done(t.s(ideas.length), layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 4 bis. Idée du jour (inscrits « daily ») ----------
const DAILY = {
  fr: { s: (t: string) => `☀️ L'idée du jour : ${t}`, pre: "Une nouvelle idée chiffrée, repérée ce matin.", eb: "Idée du jour", h: "L'idée de ce matin", intro: "Repérée par le moteur IdeaForge, avec son budget de départ et son potentiel de revenu.", card: "Lire la fiche", cta: "Voir ce qui monte cette semaine", more: "Aussi repérées aujourd'hui" },
  en: { s: (t: string) => `☀️ Today's idea: ${t}`, pre: "A new costed idea, spotted this morning.", eb: "Idea of the day", h: "This morning's idea", intro: "Spotted by the IdeaForge engine, with its starting budget and revenue potential.", card: "Read the sheet", cta: "See what's rising this week", more: "Also spotted today" },
  es: { s: (t: string) => `☀️ La idea del día: ${t}`, pre: "Una nueva idea con cifras, detectada esta mañana.", eb: "Idea del día", h: "La idea de esta mañana", intro: "Detectada por el motor de IdeaForge, con su presupuesto inicial y su potencial de ingresos.", card: "Leer la ficha", cta: "Ver lo que sube esta semana", more: "También detectadas hoy" },
};

export function dailyEmail(l: Lang, site: string, unsub: string, idea: MailIdea, others: MailIdea[]): Rendered {
  const t = DAILY[l];
  let body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + ideaCards([idea], site, t.card);
  if (others.length) body += p(`<b>${t.more}</b>`) + ideaCards(others, site, t.card);
  body += button(t.cta, `${site}/aujourdhui`);
  return done(t.s(idea.title), layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 5. Alertes pour l'admin ----------
export function adminSignupEmail(email: string, site: string, provider?: string): Rendered {
  const body = eyebrow("Nouvelle inscription") + h1("🎉 Un nouvel inscrit") + p(`<b>${esc(email)}</b> vient de créer un compte${provider ? ` (via ${esc(provider)})` : ""}.`) + button("Ouvrir le panel admin", `${site}/admin`);
  return done(`Nouvel inscrit : ${email}`, layout({ body, lang: "fr", site }));
}

export function adminPaymentEmail(email: string, plan: string, amount: string, site: string): Rendered {
  const label = plan === "monthly" ? "abonnement mensuel" : "accès à vie";
  const body = eyebrow("Nouveau paiement") + h1(`💶 ${esc(amount)} encaissés`) + p(`<b>${esc(email)}</b> vient de prendre l'<b>${label}</b>.`) + button("Ouvrir le panel admin", `${site}/admin`);
  return done(`Paiement ${amount} : ${email} (${label})`, layout({ body, lang: "fr", site }));
}

// ---------- 6. Lien de connexion (gabarit à coller dans Supabase → Email Templates) ----------
// Supabase remplace {{ .ConfirmationURL }} lui-même. Trilingue dans un seul e-mail (Supabase n'a qu'un gabarit).
export function magicLinkTemplate(site: string): Rendered {
  const body =
    eyebrow("Connexion") +
    h1("Ton lien de connexion") +
    p("Clique sur le bouton pour te connecter à IdeaForge. Ce lien n'est valable qu'une fois et expire bientôt.") +
    button("Me connecter", "{{ .ConfirmationURL }}") +
    p(`<span style="font-size:13px;color:${C.ink3}">EN · Click the button to sign in. ES · Haz clic en el botón para iniciar sesión.<br>Si tu n'as rien demandé, ignore simplement cet e-mail.</span>`);
  return done("Ton lien de connexion IdeaForge", layout({ body, preheader: "Ton lien pour te connecter à IdeaForge.", lang: "fr", site }));
}

// Lien de connexion envoyé par le site lui-même (via Resend), dans la langue du visiteur.
const LOGIN = {
  fr: { s: "Ton lien de connexion IdeaForge 🔑", pre: "Un clic et tu es connecté à IdeaForge.", eb: "Connexion", h: "Ton lien de connexion", intro: "Clique sur le bouton pour te connecter à IdeaForge. Pas de mot de passe à retenir : ce lien suffit.", cta: "Me connecter à IdeaForge", note: "Ce lien ne marche qu'une fois et expire dans 1 heure. Si tu n'as rien demandé, ignore simplement cet e-mail : personne ne pourra se connecter sans lui.", alt: "Le bouton ne marche pas ? Copie ce lien dans ton navigateur :" },
  en: { s: "Your IdeaForge login link 🔑", pre: "One click and you're signed in to IdeaForge.", eb: "Sign in", h: "Your login link", intro: "Click the button to sign in to IdeaForge. No password to remember: this link is all you need.", cta: "Sign in to IdeaForge", note: "This link works once and expires in 1 hour. If you didn't ask for it, just ignore this email: nobody can sign in without it.", alt: "Button not working? Copy this link into your browser:" },
  es: { s: "Tu enlace de acceso a IdeaForge 🔑", pre: "Un clic y ya estás dentro de IdeaForge.", eb: "Acceso", h: "Tu enlace de acceso", intro: "Haz clic en el botón para entrar en IdeaForge. Sin contraseña que recordar: este enlace basta.", cta: "Entrar en IdeaForge", note: "Este enlace funciona una sola vez y caduca en 1 hora. Si no lo has pedido, ignora este correo: nadie podrá entrar sin él.", alt: "¿El botón no funciona? Copia este enlace en tu navegador:" },
};
export function loginLinkEmail(l: Lang, link: string, site: string): Rendered {
  const t = LOGIN[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + button(t.cta, esc(link)) +
    p(`<span style="font-size:13px;color:${C.ink3}">${t.note}</span>`) +
    p(`<span style="font-size:12px;color:${C.ink3}">${t.alt}<br><a href="${esc(link)}" style="color:${C.greenDeep};word-break:break-all">${esc(link)}</a></span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site }));
}

export function confirmSignupTemplate(site: string): Rendered {
  const body =
    eyebrow("Inscription") +
    h1("Confirme ton adresse e-mail") +
    p("Plus qu'un clic pour activer ton compte IdeaForge.") +
    button("Confirmer mon e-mail", "{{ .ConfirmationURL }}") +
    p(`<span style="font-size:13px;color:${C.ink3}">EN · Confirm your email to activate your account. ES · Confirma tu correo para activar tu cuenta.<br>Si tu n'as rien demandé, ignore simplement cet e-mail.</span>`);
  return done("Confirme ton inscription à IdeaForge", layout({ body, preheader: "Plus qu'un clic pour activer ton compte.", lang: "fr", site }));
}

// ---------- 7. Bienvenue membre (après achat) ----------
const MEMBER = {
  fr: { s: "C'est parti : ton accès membre est actif ✅", pre: "Tout le catalogue est débloqué. Voici comment en tirer le maximum.", eb: "Merci pour ta confiance", h: "Ton accès membre est actif", life: "l'accès à vie", month: "l'abonnement mensuel", intro: (p: string) => `Merci d'avoir pris ${p} ! Tout est débloqué : fiches complètes, dossiers chiffrés, prompts et génération d'idées. Pour avancer vite :`, steps: ["<b>Choisis 3 idées</b> dans le catalogue et compare leurs dossiers (point mort, LTV/CAC, budget).", "<b>Passe la meilleure au validateur</b> pour voir les preuves de demande en direct.", "<b>Copie le prompt « Lancer avec Claude »</b> de la fiche pour construire ton MVP.", "<b>Ouvre ton bonus</b> : le pack de 50 prompts sur ideaforges.io/prompts, de la validation au lancement."], cta: "Ouvrir le catalogue complet", ps: "Garantie 14 jours : si ça ne te convient pas, réponds simplement à cet e-mail et tu es remboursé." },
  en: { s: "You're in: your member access is live ✅", pre: "The whole catalog is unlocked. Here's how to make the most of it.", eb: "Thank you", h: "Your member access is live", life: "lifetime access", month: "the monthly plan", intro: (p: string) => `Thanks for getting ${p}! Everything is unlocked: full sheets, detailed financial files, prompts and idea generation. To move fast:`, steps: ["<b>Pick 3 ideas</b> and compare their files (break-even, LTV/CAC, budget).", "<b>Run the best one through the validator</b> to see live demand proof.", "<b>Copy the “Launch with Claude” prompt</b> to build your MVP.", "<b>Open your bonus</b>: the 50-prompt pack at ideaforges.io/prompts."], cta: "Open the full catalog", ps: "14-day guarantee: if it's not for you, just reply to this email and you'll be refunded." },
  es: { s: "Listo: tu acceso de miembro está activo ✅", pre: "Todo el catálogo está desbloqueado. Así le sacas el máximo partido.", eb: "Gracias por tu confianza", h: "Tu acceso de miembro está activo", life: "el acceso de por vida", month: "la suscripción mensual", intro: (p: string) => `¡Gracias por elegir ${p}! Todo está desbloqueado: fichas completas, dossiers con cifras, prompts y generación de ideas. Para avanzar rápido:`, steps: ["<b>Elige 3 ideas</b> y compara sus dossiers (punto de equilibrio, LTV/CAC, presupuesto).", "<b>Pasa la mejor por el validador</b> para ver pruebas de demanda en directo.", "<b>Copia el prompt «Lanzar con Claude»</b> para construir tu MVP.", "<b>Abre tu bonus</b>: el pack de 50 prompts en ideaforges.io/prompts."], cta: "Abrir el catálogo completo", ps: "Garantía de 14 días: si no te convence, responde a este correo y te reembolsamos." },
};

export function memberWelcomeEmail(plan: string, l: Lang, site: string): Rendered {
  const t = MEMBER[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro(plan === "monthly" ? t.month : t.life)) + list(t.steps) + button(t.cta, `${site}/#catalogue`) + p(`<span style="font-size:14px;color:${C.ink3}">${t.ps}</span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site }));
}

// ---------- 8. Abonnement mensuel résilié : proposer l'accès à vie ----------
const WINBACK = {
  fr: { s: "Ton abonnement est terminé (et une option plus simple)", pre: "Garde tout pour toujours, en un seul paiement.", eb: "Abonnement terminé", h: "Merci d'avoir été membre", intro: "Ton abonnement mensuel vient de se terminer, tu repasses en compte gratuit. Si tu veux garder les fiches complètes et les dossiers sans abonnement, l'accès à vie reste disponible : <b>129 € une seule fois</b>, soit moins de 4 mois d'abonnement, avec la garantie 14 jours.", cta: "Passer à l'accès à vie", ps: "Une remarque sur ce qui t'a manqué ? Réponds à cet e-mail, ça nous aide vraiment." },
  en: { s: "Your subscription has ended (and a simpler option)", pre: "Keep everything forever, with a single payment.", eb: "Subscription ended", h: "Thanks for being a member", intro: "Your monthly plan just ended and you're back on a free account. To keep full sheets and files without a subscription, lifetime access is still available: <b>€129 once</b>, less than 4 months of subscription, with the 14-day guarantee.", cta: "Get lifetime access", ps: "Anything we could do better? Just reply, it really helps." },
  es: { s: "Tu suscripción ha terminado (y una opción más sencilla)", pre: "Consérvalo todo para siempre, con un solo pago.", eb: "Suscripción terminada", h: "Gracias por haber sido miembro", intro: "Tu suscripción mensual acaba de terminar y vuelves a una cuenta gratuita. Para conservar las fichas y dossiers sin suscripción, el acceso de por vida sigue disponible: <b>129 € una sola vez</b>, menos de 4 meses de suscripción, con la garantía de 14 días.", cta: "Pasar al acceso de por vida", ps: "¿Algo que podamos mejorar? Responde a este correo, nos ayuda mucho." },
};

export function winbackEmail(l: Lang, site: string, unsub: string): Rendered {
  const t = WINBACK[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + button(t.cta, `${site}/#pricing`) + p(`<span style="font-size:14px;color:${C.ink3}">${t.ps}</span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 9. Parrainage : un filleul vient de payer ----------
const REFT = {
  fr: { s: (n: number) => `🎉 Un ami parrainé vient de rejoindre IdeaForge (${n} au total)`, pre: "Ton lien de parrainage fonctionne.", eb: "Parrainage", h: "Ton ami vient de rejoindre IdeaForge", intro: (n: number) => `Merci ! Une personne inscrite avec ton lien vient de prendre son accès. Tu as maintenant <b>${n} ami${n > 1 ? "s" : ""} parrainé${n > 1 ? "s" : ""}</b>.`, t1: "✨ <b>1 mois membre offert</b> : toutes les fiches complètes sont débloquées pour 30 jours.", t1i: "✨ Palier 1 atteint. Tu es déjà membre à vie, il est inclus dans ton accès.", t2: "🔥 <b>Accès à vie offert</b> : tout IdeaForge est à toi, pour toujours, sans rien payer.", t2i: "🔥 Palier 2 atteint. Tu es déjà membre à vie, il est inclus dans ton accès.", t3: "🚀 <b>Palier 3 atteint</b> : ton SaaS codé en priorité avec -30 % sur le devis. On te recontacte très vite par e-mail.", next: (k: number, name: string) => `Plus que <b>${k}</b> ami${k > 1 ? "s" : ""} pour débloquer : ${name}.`, cta: "Voir mon parrainage" },
  en: { s: (n: number) => `🎉 A friend you referred just joined IdeaForge (${n} total)`, pre: "Your referral link works.", eb: "Referral", h: "Your friend just joined IdeaForge", intro: (n: number) => `Thank you! Someone who signed up with your link just got their access. You now have <b>${n} referred friend${n > 1 ? "s" : ""}</b>.`, t1: "✨ <b>1 free month of membership</b>: every full sheet is unlocked for 30 days.", t1i: "✨ Tier 1 reached. You already have lifetime access, it's included.", t2: "🔥 <b>Free lifetime access</b>: all of IdeaForge is yours, forever.", t2i: "🔥 Tier 2 reached. You already have lifetime access, it's included.", t3: "🚀 <b>Tier 3 reached</b>: your SaaS built in priority with 30% off the quote. We'll email you very soon.", next: (k: number, name: string) => `Only <b>${k}</b> more friend${k > 1 ? "s" : ""} to unlock: ${name}.`, cta: "See my referrals" },
  es: { s: (n: number) => `🎉 Un amigo que invitaste se unió a IdeaForge (${n} en total)`, pre: "Tu enlace de referido funciona.", eb: "Referidos", h: "Tu amigo se unió a IdeaForge", intro: (n: number) => `¡Gracias! Alguien que se registró con tu enlace acaba de obtener su acceso. Ya tienes <b>${n} amigo${n > 1 ? "s" : ""} referido${n > 1 ? "s" : ""}</b>.`, t1: "✨ <b>1 mes de membresía gratis</b>: todas las fichas completas desbloqueadas durante 30 días.", t1i: "✨ Nivel 1 alcanzado. Ya tienes acceso de por vida, está incluido.", t2: "🔥 <b>Acceso de por vida gratis</b>: todo IdeaForge es tuyo, para siempre.", t2i: "🔥 Nivel 2 alcanzado. Ya tienes acceso de por vida, está incluido.", t3: "🚀 <b>Nivel 3 alcanzado</b>: tu SaaS programado en prioridad con -30 % en el presupuesto. Te escribimos muy pronto.", next: (k: number, name: string) => `Solo <b>${k}</b> amigo${k > 1 ? "s" : ""} más para desbloquear: ${name}.`, cta: "Ver mis referidos" },
};
const TIER_NAMES = { fr: ["1 mois membre offert", "l'accès à vie offert", "ton SaaS en priorité à -30 %"], en: ["a free month", "free lifetime access", "your SaaS in priority at -30%"], es: ["un mes gratis", "acceso de por vida gratis", "tu SaaS en prioridad con -30 %"] };

export function referralRewardEmail(l: Lang, site: string, paidCount: number, newTiers: { tier: number; status: string }[]): Rendered {
  const t = REFT[l];
  const lines = newTiers.map((n) => n.tier === 1 ? (n.status === "included" ? t.t1i : t.t1) : n.tier === 2 ? (n.status === "included" ? t.t2i : t.t2) : t.t3);
  const needs = [1, 3, 10];
  const nextIdx = needs.findIndex((x) => x > paidCount);
  const nextLine = nextIdx >= 0 ? p(t.next(needs[nextIdx] - paidCount, TIER_NAMES[l][nextIdx])) : "";
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro(paidCount)) + lines.map((x) => p(x)).join("") + nextLine + button(t.cta, `${site}/parrainage`);
  return done(t.s(paidCount), layout({ body, preheader: t.pre, lang: l, site }));
}

export function adminReferralEmail(referrer: string, referred: string, paidCount: number, newTiers: { tier: number; status: string }[], site: string): Rendered {
  const tiers = newTiers.length ? p(`Palier${newTiers.length > 1 ? "s" : ""} débloqué${newTiers.length > 1 ? "s" : ""} : <b>${newTiers.map((n) => `${n.tier}${n.status === "included" ? " (déjà inclus)" : n.status === "pending" ? " (à livrer par toi)" : ""}`).join(", ")}</b>.`) : "";
  const body = eyebrow("Parrainage") + h1("🤝 Un filleul vient de payer") + p(`<b>${esc(referred)}</b>, parrainé par <b>${esc(referrer)}</b>, vient de payer. ${esc(referrer)} a maintenant <b>${paidCount}</b> filleul${paidCount > 1 ? "s" : ""} payant${paidCount > 1 ? "s" : ""}.`) + tiers + button("Voir le parrainage", `${site}/admin/parrainage`);
  return done(`Parrainage : ${referred} (parrain ${referrer}, ${paidCount} au total)`, layout({ body, lang: "fr", site }));
}

// ---------- 10. Aimant à e-mails : le Top 10 des idées les mieux notées ----------
const TOP10 = {
  fr: { s: "🏆 Ton Top 10 des idées de business les mieux notées", pre: "Les 10 idées chiffrées avec le meilleur score IdeaForge.", eb: "Ton Top 10", h: "Les 10 idées les mieux notées", intro: "Comme promis, voici les 10 idées qui ont le meilleur score IdeaForge en ce moment : forte demande, peu de concurrence directe, bonne marge et lancement rapide. Chacune a sa fiche avec le budget de départ et les revenus projetés.", card: "Voir la fiche", cta: "Voir tout le catalogue", ps: "Astuce : crée ton compte gratuit, tu peux débloquer une fiche complète de ton choix, offerte." },
  en: { s: "🏆 Your Top 10 best-rated business ideas", pre: "The 10 costed ideas with the best IdeaForge score.", eb: "Your Top 10", h: "The 10 best-rated ideas", intro: "As promised, here are the 10 ideas with the best IdeaForge score right now: strong demand, little direct competition, good margins and a fast launch. Each one has its sheet with starting budget and projected revenue.", card: "Read the sheet", cta: "See the whole catalog", ps: "Tip: create your free account, you can unlock one full sheet of your choice for free." },
  es: { s: "🏆 Tu Top 10 de ideas de negocio mejor puntuadas", pre: "Las 10 ideas con mejor puntuación IdeaForge.", eb: "Tu Top 10", h: "Las 10 ideas mejor puntuadas", intro: "Como prometimos, aquí están las 10 ideas con mejor puntuación IdeaForge ahora mismo: demanda fuerte, poca competencia directa, buen margen y lanzamiento rápido. Cada una tiene su ficha con presupuesto inicial e ingresos proyectados.", card: "Ver la ficha", cta: "Ver todo el catálogo", ps: "Consejo: crea tu cuenta gratis, puedes desbloquear una ficha completa a tu elección." },
};
export function top10Email(l: Lang, site: string, unsub: string, ideas: MailIdea[]): Rendered {
  const t = TOP10[l];
  const body = eyebrow(t.eb) + h1(t.h) + p(t.intro) + ideaCards(ideas, site, t.card) + button(t.cta, `${site}/#catalogue`) + p(`<span style="font-size:14px">${t.ps} <a href="${site}/login" style="color:${C.green}">${site.replace(/^https?:\/\//, "")}/login</a></span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- 11. Alerte admin : carrousel Instagram du jour ----------
export function adminInstagramEmail(state: "published" | "draft", error: string | null, site: string): Rendered {
  const ok = state === "published";
  const body = eyebrow("Instagram") + h1(ok ? "📸 Carrousel publié" : "📝 Carrousel prêt, pas encore publié") +
    p(ok ? "Le carrousel du jour vient d'être publié sur ton compte Instagram." : `Le carrousel du jour est prêt dans ton panel. ${error ? `Raison : <b>${esc(error)}</b>.` : ""}`) +
    button("Voir dans le panel", `${site}/admin/instagram`);
  return done(ok ? "📸 Carrousel Instagram publié" : "📝 Carrousel Instagram prêt à publier", layout({ body, lang: "fr", site }));
}

export function adminReadyEmail(items: { label: string; detail?: string }[], site: string): Rendered {
  const body = eyebrow("Instagram") + h1(items.length > 1 ? `🎬 ${items.length} médias prêts à publier` : "🎬 Un média est prêt à publier") +
    p("Ils t'attendent dans ton panel, onglet <b>🛠️ À publier</b> : un clic sur « Publier » et c'est en ligne. Tu peux aussi les télécharger pour TikTok et YouTube Shorts.") +
    list(items.map((i) => `<b>${esc(i.label)}</b>${i.detail ? ` · ${esc(i.detail)}` : ""}`)) +
    button("Ouvrir le panel Instagram", `${site}/admin/instagram`);
  return done(items.length > 1 ? `🎬 ${items.length} médias prêts à publier sur Instagram` : `🎬 ${items[0].label} prêt à publier`, layout({ body, lang: "fr", site }));
}

// ---------- 12. Quiz « Quelle idée est faite pour toi ? » : les 3 idées du profil ----------
const QUIZ = {
  fr: { s: "🎯 Tes 3 idées de business (résultat du quiz)", pre: "Les 3 idées du catalogue qui collent le mieux à ton profil.", eb: "Ton résultat", h: "Les 3 idées faites pour toi", intro: "D'après tes réponses (budget, temps, compétences, objectif), voici les 3 idées du catalogue IdeaForge qui te correspondent le mieux. Chacune a sa fiche avec le budget de départ et les revenus projetés.", card: "Voir la fiche", unlock: "🎁 Débloquer ma fiche n°1 gratuitement", unlockSub: "Ce bouton crée ton compte gratuit et débloque la fiche complète de ta meilleure idée (marché, concurrents, plan de lancement, prompt IA). Le lien est valable une heure.", ps: "Tu veux les débloquer toutes ? L'accès à vie donne toutes les fiches, les prompts et les nouveautés, garanti 14 jours satisfait ou remboursé." },
  en: { s: "🎯 Your 3 business ideas (quiz result)", pre: "The 3 catalog ideas that best fit your profile.", eb: "Your result", h: "The 3 ideas made for you", intro: "Based on your answers (budget, time, skills, goal), here are the 3 IdeaForge ideas that fit you best. Each one has its sheet with starting budget and projected revenue.", card: "Read the sheet", unlock: "🎁 Unlock my #1 sheet for free", unlockSub: "This button creates your free account and unlocks the full sheet of your best idea. The link is valid for one hour.", ps: "Want them all? Lifetime access unlocks every sheet, the prompts and all new ideas, with a 14-day money-back guarantee." },
  es: { s: "🎯 Tus 3 ideas de negocio (resultado del test)", pre: "Las 3 ideas del catálogo que mejor encajan con tu perfil.", eb: "Tu resultado", h: "Las 3 ideas hechas para ti", intro: "Según tus respuestas (presupuesto, tiempo, habilidades, objetivo), estas son las 3 ideas de IdeaForge que mejor te encajan.", card: "Ver la ficha", unlock: "🎁 Desbloquear mi ficha n.º 1 gratis", unlockSub: "Este botón crea tu cuenta gratis y desbloquea la ficha completa de tu mejor idea. El enlace es válido una hora.", ps: "¿Las quieres todas? El acceso de por vida desbloquea todas las fichas, con garantía de 14 días." },
};
export function quizResultsEmail(l: Lang, site: string, unsub: string, ideas: MailIdea[], unlockLink: string | null): Rendered {
  const t = QUIZ[l];
  let body = eyebrow(t.eb) + h1(t.h) + p(t.intro);
  if (unlockLink) body += button(t.unlock, unlockLink) + p(`<span style="font-size:14px">${t.unlockSub}</span>`);
  body += ideaCards(ideas, site, t.card) + p(`<span style="font-size:14px">${t.ps} <a href="${site}/#pricing" style="color:${C.green}">${site.replace(/^https?:\/\//, "")}</a></span>`);
  return done(t.s, layout({ body, preheader: t.pre, lang: l, site, unsub, marketing: true }));
}

// ---------- Relance personnelle avec offre (envoyée depuis le panel admin) ----------
const OFFER = {
  fr: { s: (p: number) => `Ton accès à vie à ${p} €, rien que pour toi`, pre: (d: string) => `Offre personnelle valable jusqu'au ${d}.`, eb: "Offre personnelle", h: (p: number, f: number) => `L'accès à vie à <span style="color:${C.green}">${p} €</span> au lieu de ${f} €`, intro: "Tu t'es inscrit sur IdeaForge, mais tu n'as pas encore débloqué les fiches complètes. Pour t'aider à passer à l'action, je te fais une offre rien que pour toi :", items: ["Toutes les fiches complètes : budget, revenus sur 24 mois, concurrents, risques", "Le plan de lancement et le prompt « Lancer avec Claude » pour construire ton produit", "Les nouvelles idées chaque semaine, à vie", "Le pack de 50 prompts prêts à coller"], until: (d: string) => `⏳ Offre valable jusqu'au <b>${d}</b>, ensuite le prix normal revient.`, cta: (p: number) => `Débloquer tout pour ${p} €`, ps: "Paiement unique, pas d'abonnement. Satisfait ou remboursé pendant 14 jours. Une question ? Réponds simplement à cet e-mail." },
  en: { s: (p: number) => `Your lifetime access for €${p}, just for you`, pre: (d: string) => `Personal offer valid until ${d}.`, eb: "Personal offer", h: (p: number, f: number) => `Lifetime access for <span style="color:${C.green}">€${p}</span> instead of €${f}`, intro: "You signed up on IdeaForge but haven't unlocked the full sheets yet. To help you take action, here's an offer just for you:", items: ["Every full sheet: budget, 24-month revenue, competitors, risks", "The launch plan and the « Launch with Claude » prompt to build your product", "New ideas every week, for life", "The pack of 50 ready-to-paste prompts"], until: (d: string) => `⏳ Offer valid until <b>${d}</b>, then the normal price is back.`, cta: (p: number) => `Unlock everything for €${p}`, ps: "One-time payment, no subscription. 14-day money-back guarantee. A question? Just reply to this email." },
  es: { s: (p: number) => `Tu acceso de por vida a ${p} €, solo para ti`, pre: (d: string) => `Oferta personal válida hasta el ${d}.`, eb: "Oferta personal", h: (p: number, f: number) => `Acceso de por vida a <span style="color:${C.green}">${p} €</span> en lugar de ${f} €`, intro: "Te registraste en IdeaForge pero aún no desbloqueaste las fichas completas. Para ayudarte a pasar a la acción, te hago una oferta solo para ti:", items: ["Todas las fichas completas: presupuesto, ingresos a 24 meses, competidores, riesgos", "El plan de lanzamiento y el prompt «Lanzar con Claude» para construir tu producto", "Ideas nuevas cada semana, de por vida", "El pack de 50 prompts listos para pegar"], until: (d: string) => `⏳ Oferta válida hasta el <b>${d}</b>, luego vuelve el precio normal.`, cta: (p: number) => `Desbloquear todo por ${p} €`, ps: "Pago único, sin suscripción. Reembolso garantizado durante 14 días. ¿Alguna duda? Responde a este correo." },
};

export function offerEmail(l: Lang, site: string, unsub: string, o: { price: number; full: number; until: string; link: string }): Rendered {
  const t = OFFER[l];
  const body = eyebrow(t.eb) + h1(t.h(o.price, o.full)) + p(t.intro) + checks(t.items) + p(t.until(o.until)) + button(t.cta(o.price), o.link) + p(`<span style="font-size:14px;color:${C.ink3}">${t.ps}</span>`);
  return done(t.s(o.price), layout({ body, preheader: t.pre(o.until), lang: l, site, unsub, marketing: true }));
}
