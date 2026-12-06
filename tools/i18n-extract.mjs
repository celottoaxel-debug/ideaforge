// Liste les textes _("…") des composants « client » dans lib/i18n-client.json,
// pour que le serveur leur prépare les traductions. Lancé avant chaque build (prebuild).
import fs from "fs";
import path from "path";
const out = new Set();
const walk = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (f.name !== "node_modules" && !f.name.startsWith(".")) walk(p); continue; }
    if (!/\.tsx?$/.test(f.name)) continue;
    const src = fs.readFileSync(p, "utf8");
    if (!/^\s*["']use client["']/.test(src)) continue;
    for (const m of src.matchAll(/(?<![\w$.])_\(\s*("(?:[^"\\]|\\.)*")/g)) out.add(JSON.parse(m[1]).trim());
  }
};
walk("app"); walk("components");
const list = [...out].filter((s) => /[A-Za-zÀ-ÿ]{2}/.test(s)).sort();
fs.writeFileSync("lib/i18n-client.json", JSON.stringify(list, null, 0) + "\n");
console.log(`i18n : ${list.length} textes client`);
