// Traduction automatique du site (FR -> EN / ES), côté serveur uniquement.
//
// Principe : chaque texte français affiché passe par _("texte"). Si une traduction existe
// dans la table `translations`, on l'affiche ; sinon on affiche le français et on note le
// texte comme « à traduire ». La tâche planifiée /api/cron/translate traduit ces textes avec
// l'IA, petit à petit. Les traductions sont gardées en mémoire quelques minutes.
import { createHash } from "crypto";
import { getLocale, type Locale } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";

export type Vars = Record<string, string | number>;
export type Tx = (s: string | null | undefined, vars?: Vars) => string;

type Cache = { at: number; map: Map<string, string>; known: Set<string>; loading?: Promise<void> };
const TTL = 5 * 60_000;
const caches: Partial<Record<Locale, Cache>> = {};
const pending = new Map<string, { hash: string; locale: Locale; src: string }>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

export const hashOf = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 24);
const HAS_LETTERS = /[A-Za-zÀ-ÿ]{2}/;

async function load(locale: Locale) {
  const map = new Map<string, string>();
  const known = new Set<string>();
  const db = createAdminClient();
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await db.from("translations").select("hash, text").eq("locale", locale).range(from, from + 999);
    if (error || !data) break;
    for (const r of data as { hash: string; text: string | null }[]) {
      known.add(r.hash);
      if (r.text) map.set(r.hash, r.text);
    }
    if (data.length < 1000) break;
  }
  caches[locale] = { at: Date.now(), map, known };
}

/** À attendre une fois par requête (le layout racine le fait) : charge les traductions en mémoire. */
export async function trReady(locale: Locale = getLocale()) {
  if (locale === "fr") return;
  let c = caches[locale];
  if (c && Date.now() - c.at < TTL) return;
  if (!c) c = caches[locale] = { at: 0, map: new Map(), known: new Set() };
  if (!c.loading) {
    c.loading = load(locale).catch(() => {}).finally(() => { const cur = caches[locale]; if (cur) cur.loading = undefined; });
  }
  if (c.map.size) return; // on sert l'ancienne version pendant le rechargement
  await c.loading;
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
  if (locale === "fr" || !HAS_LETTERS.test(s)) return fill(s, vars);
  const core = s.trim();
  if (!core) return s;
  const lead = s.slice(0, s.indexOf(core[0]));
  const trail = s.slice(s.lastIndexOf(core[core.length - 1]) + 1);
  const h = hashOf(core);
  const got = caches[locale]?.map.get(h);
  if (got == null) remember(locale, core, h);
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
