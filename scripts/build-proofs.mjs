// Fusionne des relevés de preuves (JSON { id: { earners, reddit } }) dans data/proofs.json.
// Usage : node scripts/build-proofs.mjs relevé1.json relevé2.json ...
// Garde-fous : URL TrustMRR / Reddit uniquement, montant > 0, citation non vide et ≤ 280 caractères.
import fs from "node:fs";

const OUT = new URL("../data/proofs.json", import.meta.url);
const cur = JSON.parse(fs.readFileSync(OUT, "utf8"));
let ok = 0, dropped = 0;

for (const f of process.argv.slice(2)) {
  const src = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const [id, p] of Object.entries(src)) {
    const earners = (p.earners || []).filter((e) => {
      const good = /^https:\/\/trustmrr\.com\/startup\/[\w.-]+$/.test(e.url) && Number(e.amount) > 0 && e.name && (e.period === "mrr" || e.period === "30d");
      if (!good) dropped++;
      return good;
    }).map((e) => ({ name: e.name, slug: e.slug, url: e.url, amount: Math.round(Number(e.amount)), period: e.period, provider: e.provider || undefined, checked: e.checked }));
    const reddit = (p.reddit || []).filter((r) => {
      const good = /^https:\/\/(www\.|old\.)?reddit\.com\/r\/[\w]+\/comments\//.test(r.url) && r.title && r.quote && r.quote.length <= 280 && r.verified !== false;
      if (!good) dropped++;
      return good;
    }).map((r) => ({ sub: r.sub, title: r.title, quote: r.quote, url: r.url.replace("old.reddit.com", "www.reddit.com"), score: r.score, comments: r.comments, year: r.year }));
    if (earners.length || reddit.length) { cur[id] = { earners, reddit }; ok++; }
  }
}
fs.writeFileSync(OUT, JSON.stringify(cur, null, 1) + "\n");
console.log(`${ok} fiches avec preuves ajoutées/mises à jour, ${dropped} preuves écartées, ${Object.keys(cur).length} fiches au total.`);
