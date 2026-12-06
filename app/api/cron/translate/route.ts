import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { askClaude, extractJsonArray } from "@/lib/anthropic";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Toutes les 5 minutes : traduit en anglais et en espagnol les textes du site notés « à traduire »
// par lib/tr.ts. Lots de textes courts, ou un texte long à la fois.
const LANG = { en: "English (UK spelling not required, natural international English)", es: "Spanish (Spain)" } as const;
// Texte manifestement resté en français (le modèle l'a parfois renvoyé tel quel).
const FR_WORDS = /\b(le|la|les|des|du|une|et|pour|avec|dans|sur|ton|tes|tu|est|sont|aux|qui|que)\b/gi;
const stillFrench = (src: string, out: string) => out === src && (/[éèêàçùâîôûœ]/i.test(src) || (src.match(FR_WORDS) || []).length >= 2);
type Row = { hash: string; locale: "en" | "es"; src: string; tries: number };

const prompt = (locale: Row["locale"], list: string[]) => `You translate the French website IdeaForge (a catalogue of costed business ideas, for would-be entrepreneurs) into ${LANG[locale]}.
Rules:
- Translate every item of the JSON array below. Return ONLY a JSON array of strings, same length, same order.
- Keep exactly: placeholders like {n} or {p}, HTML tags and attributes, Markdown syntax, emojis, numbers, currency signs (€, k€, M$), URLs, code, and brand or product names (IdeaForge, Claude, ChatGPT, Stripe, Lovable, Bolt…).
- The French text uses the informal "tu": use a friendly, direct tone ("you" / "tú").
- Keep the same length and punctuation style. Short UI labels stay short. Do not add explanations.
- If an item is already in ${locale === "en" ? "English" : "Spanish"}, return it unchanged.
- French business terms: "micro-entreprise" → explain briefly only if needed; "SMIC" → "minimum wage"/"salario mínimo"; "TPE/PME" → "small businesses"/"pequeñas empresas".

${JSON.stringify(list)}`;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ ok: false, error: "ANTHROPIC_API_KEY absente" });
  const db = createAdminClient();
  const started = Date.now();
  let done = 0, failed = 0, cap = 60;
  const model = process.env.ANTHROPIC_TRANSLATE_MODEL || "claude-haiku-5-5";

  const run = async (loc: Row["locale"], batch: Row[], size: number) => {
    try {
      const out = extractJsonArray(await askClaude(prompt(loc, batch.map((r) => r.src)), Math.min(16000, 800 + Math.ceil(size * 0.9)), model));
      if (out.length !== batch.length) throw new Error(`taille ${out.length}/${batch.length}`);
      const now = new Date().toISOString();
      await Promise.all(batch.map((r, i) => {
        const t = typeof out[i] === "string" ? (out[i] as string).trim() : "";
        if (!t) return null;
        if (stillFrench(r.src, t)) { failed++; return db.from("translations").update({ tries: r.tries + 1 }).eq("hash", r.hash).eq("locale", loc); }
        done++;
        return db.from("translations").update({ text: t, translated_at: now }).eq("hash", r.hash).eq("locale", loc);
      }));
    } catch (e) {
      console.error("[translate]", e);
      failed += batch.length;
      cap = Math.max(1, Math.floor(batch.length / 4));
      await Promise.all(batch.map((r) => db.from("translations").update({ tries: r.tries + 1 }).eq("hash", r.hash).eq("locale", loc)));
    }
  };

  while (Date.now() - started < 200_000) {
    // Chaque langue a sa propre file : l'une n'attend jamais la fin de l'autre.
    const per = await Promise.all((["en", "es"] as const).map((l) => db.from("translations").select("hash, locale, src, tries").eq("locale", l).is("text", null).lt("tries", 3).order("created_at").limit(250)));
    const rows = per.flatMap((r) => (r.data ?? []) as Row[]);
    if (!rows.length) break;
    // Jusqu'à 6 lots en parallèle ; un lot = une langue, ~7 000 caractères max ou un seul long texte.
    const jobs: Promise<void>[] = [];
    const used = new Set<string>();
    for (const loc of ["en", "es"] as const) {
      for (let k = 0; k < 3; k++) {
        const batch: Row[] = [];
        let size = 0;
        for (const r of rows) {
          if (r.locale !== loc || used.has(r.hash + loc)) continue;
          if (batch.length && (size + r.src.length > 7000 || batch.length >= cap)) break;
          batch.push(r); size += r.src.length; used.add(r.hash + loc);
        }
        if (batch.length) jobs.push(run(loc, batch, size));
      }
    }
    if (!jobs.length) break;
    await Promise.all(jobs);
  }
  const { count } = await db.from("translations").select("hash", { count: "exact", head: true }).is("text", null).lt("tries", 3);
  return NextResponse.json({ ok: true, done, failed, left: count ?? null });
}
