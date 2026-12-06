// Traduction automatique du site (FR -> EN / ES), côté serveur uniquement.
//
// Principe : chaque texte français affiché passe par _("texte"). Si une traduction existe
// dans la table `translations`, on l'affiche ; sinon on affiche le français et on note le
// texte comme « à traduire ». La tâche planifiée /api/cron/translate traduit ces textes avec
// l'IA, petit à petit. Les traductions sont gardées en mémoire quelques minutes.
import { createHash } from "crypto";
import { getLocale, type Locale } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";

export type Vars = Record<string, string | number>;
export type Tx = (s: string | null | undefined, vars?: Vars) => string;

type Cache = { at: number; map: Map<string, string>; known: Set<string>; loading?: Promise<void>; started?: number };
const FRESH = 60_000; // on relit les traductions au plus toutes les minutes
const caches: Partial<Record<Locale, Cache>> = {};
const pending = new Map<string, { hash: string; locale: Locale; src: string }>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

export const hashOf = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 24);
const HAS_LETTERS = /[A-Za-zÀ-ÿ]{2}/;

type DbRow = { hash: string; text: string | null };

/** Toutes les traductions d'une langue (hash → texte, "" si pas encore traduit). */
async function fetchAll(locale: Locale): Promise<Record<string, string>> {
  const db = createAdminClient();
  const base = () => db.from("translations").select("hash, text", { count: "exact" }).eq("locale", locale).order("hash");
  const first = await base().range(0, 999);
  if (first.error || !first.data) throw first.error ?? new Error("translations");
  const pages = [first.data as DbRow[]];
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil((first.count ?? 0) / 1000) - 1) }, (_, k) => base().range((k + 1) * 1000, (k + 1) * 1000 + 999)));
  for (const r of rest) { if (r.error || !r.data) throw r.error ?? new Error("translations"); pages.push(r.data as DbRow[]); }
  const out: Record<string, string> = {};
  for (const page of pages) for (const r of page) out[r.hash] = r.text ?? "";
  return out;
}

// Copie partagée entre toutes les instances du serveur (cache de données Vercel), rafraîchie toutes les 2 min :
// une instance qui démarre n'a pas à tout relire dans la base.
const sharedAll = unstable_cache(fetchAll, ["translations-all-v1"], { revalidate: 120 });

async function load(locale: Locale, c: Cache) {
  let all: Record<string, string>;
  try { all = await sharedAll(locale); } catch { all = await fetchAll(locale); }
  const map = new Map<string, string>();
  const known = new Set<string>(c.known);
  for (const [h, t] of Object.entries(all)) { known.add(h); if (t) map.set(h, t); }
  c.map = map; c.known = known; c.at = Date.now();
}

/** À attendre une fois par requête (le layout racine le fait) : met les traductions à jour en mémoire. */
export async function trReady(locale: Locale = getLocale()) {
  if (locale === "fr") return;
  const c: Cache = (caches[locale] ??= { at: 0, map: new Map<string, string>(), known: new Set<string>() });
  if (Date.now() - c.at < FRESH) return;
  // Un chargement resté en suspens (fonction gelée après une réponse) est relancé au bout de 30 s.
  if (!c.loading || Date.now() - (c.started ?? 0) > 30_000) {
    c.started = Date.now();
    const p: Promise<void> = load(locale, c).catch((e) => console.error("[tr] load", e)).finally(() => { if (c.loading === p) c.loading = undefined; });
    c.loading = p;
  }
  // Au premier chargement on attend (6 s max) ; ensuite 0,8 s max, sinon on sert la version en mémoire.
  await Promise.race([c.loading, new Promise((r) => setTimeout(r, c.map.size ? 800 : 6000))]);
}

function remember(locale: Locale, src: string, hash: string) {
  const c = caches[locale];
  if (c?.known.has(hash) || src.length > 40_000) return;
  c?.known.add(hash);
  pending.set(hash + locale, { hash, locale, src });
  if (!flushTimer) flushTimer = setTimeout(flush, 300);
}

async function flush() {
  flushTimer = null;
  const rows = [...pending.values()];
  pending.clear();
  if (!rows.length) return;
  try {
    const db = createAdminClient();
    for (let i = 0; i < rows.length; i += 200) {
      await db.from("translations").upsert(rows.slice(i, i + 200), { onConflict: "hash,locale", ignoreDuplicates: true });
    }
  } catch {}
}

function fill(s: string, vars?: Vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Traduit un texte français dans une langue donnée (repli : le français). */
export function translate(locale: Locale, s: string | null | undefined, vars?: Vars): string {
  if (s == null) return "";
  if (locale === "fr") return fill(s, vars);
  if (!HAS_LETTERS.test(s)) return fill(locale === "en" ? s.replace(/ à /g, " to ") : s.replace(/ à /g, " a "), vars);
  const core = s.trim();
  if (!core) return s;
  const lead = s.slice(0, s.indexOf(core[0]));
  const trail = s.slice(s.lastIndexOf(core[core.length - 1]) + 1);
  const h = hashOf(core);
  let got = caches[locale]?.map.get(h);
  if (got == null) remember(locale, core, h);
  else if (got.includes("/mois")) got = got.replace(/\/mois\b/g, locale === "en" ? "/month" : "/mes");
  return lead + fill(got ?? core, vars) + trail;
}

/** Fonction de traduction pour la langue de la requête en cours. */
export function tx(locale: Locale = getLocale()): Tx {
  return (s, vars) => translate(locale, s, vars);
}

/** Raccourci pour les composants serveur : _("Texte") dans la langue du visiteur. */
export const _: Tx = (s, vars) => translate(getLocale(), s, vars);

/** Traductions d'une liste de textes (pour les composants « client »). */
export function pack(locale: Locale, list: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (locale === "fr") return out;
  for (const s of list) {
    const t = translate(locale, s);
    if (t !== s) out[s] = t;
  }
  return out;
}

const LOCALE_TAG: Record<Locale, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };
export const localeTag = (l: Locale = getLocale()) => LOCALE_TAG[l];

/** Métadonnées (onglet du navigateur, partage) dans la langue du visiteur. Google, sans cookie, garde le français. */
export async function tm<M extends object>(meta: M): Promise<M> {
  const locale = getLocale();
  if (locale === "fr") return meta;
  await trReady(locale);
  const t = (v: unknown): unknown => {
    if (typeof v === "string") return translate(locale, v);
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof URL)) {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = ["title", "description", "default", "absolute", "openGraph", "twitter"].includes(k) ? t(x) : x;
      return o;
    }
    return v;
  };
  return t(meta) as M;
}
