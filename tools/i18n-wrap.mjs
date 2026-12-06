// Outil ponctuel : entoure les textes JSX français de _("…") pour la traduction automatique.
// Usage : node tools/i18n-wrap.mjs fichier.tsx [...]
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(import.meta.url);
const ts = require(process.env.TS_PATH || "typescript");

const ATTRS = new Set(["placeholder", "title", "alt", "aria-label", "label"]);
const SKIP_TAGS = new Set(["code", "pre", "script", "style", "kbd"]);
const LETTERS = /[A-Za-zÀ-ÿ]{2}/;
const ENT = { "&nbsp;": " ", "&apos;": "'", "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#39;": "'", "&rsquo;": "’", "&laquo;": "«", "&raquo;": "»", "&hellip;": "…", "&mdash;": "—", "&ndash;": "–" };
const decode = (s) => s.replace(/&[#\w]+;/g, (m) => ENT[m] ?? m);

function collapse(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  let out = "";
  lines.forEach((line, i) => {
    let l = line.replace(/\t/g, " ");
    if (i !== 0) l = l.replace(/^ +/, "");
    if (i !== lines.length - 1) l = l.replace(/ +$/, "");
    if (l) { if (out) out += " "; out += l; }
  });
  return out;
}
const isCap = (n) => !!n && /^[A-Z]/.test(n);
const lit = (s) => JSON.stringify(s);

for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const client = /^\s*["']use client["']/.test(src);
  const edits = [];
  const hookFns = new Set();
  const report = [];

  const tagName = (el) => {
    const o = ts.isJsxElement(el) ? el.openingElement : el;
    return o.tagName?.getText?.(sf) ?? "";
  };
  const inSkipTag = (node) => {
    for (let p = node.parent; p; p = p.parent) if (ts.isJsxElement(p) && SKIP_TAGS.has(tagName(p))) return true;
    return false;
  };
  const componentOf = (node) => {
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isFunctionDeclaration(p)) {
        if (isCap(p.name?.text) || (!p.name && p.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword))) return p;
      } else if (ts.isArrowFunction(p) || ts.isFunctionExpression(p)) {
        const v = p.parent;
        if (v && ts.isVariableDeclaration(v) && isCap(v.name.getText(sf))) return p;
        if (v && ts.isCallExpression(v)) { // memo(…) / forwardRef(…)
          const vv = v.parent;
          if (vv && ts.isVariableDeclaration(vv) && isCap(vv.name.getText(sf))) return p;
        }
      }
    }
    return null;
  };
  const need = (node) => {
    if (!client) return true;
    const fn = componentOf(node);
    if (!fn) { report.push(`pas de composant pour : ${node.getText(sf).slice(0, 60)}`); return false; }
    if (!fn.body || !ts.isBlock(fn.body)) { report.push(`corps sans bloc : ${node.getText(sf).slice(0, 60)}`); return false; }
    hookFns.add(fn);
    return true;
  };
  const chainToJsx = (node) => {
    let p = node.parent;
    while (p && (ts.isConditionalExpression(p) || ts.isParenthesizedExpression(p) || (ts.isBinaryExpression(p) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(p.operatorToken.kind)))) {
      if (ts.isConditionalExpression(p) && p.condition === node) return false;
      if (ts.isBinaryExpression(p) && p.left === node && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return false;
      node = p; p = p.parent;
    }
    return p && ts.isJsxExpression(p) && p.parent && (ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent));
  };

  const visit = (node) => {
    if (ts.isJsxText(node)) {
      const raw = node.getFullText(sf);
      const col = decode(collapse(raw));
      if (LETTERS.test(col) && !inSkipTag(node) && need(node)) {
        const lead = col.startsWith(" ") ? " " : "", trail = col.endsWith(" ") && col.trim() ? " " : "";
        // espaces insécables en bord : on les garde hors de la clé
        edits.push([node.getFullStart(), node.getEnd(), `${lead}{_(${lit(col.trim())})}${trail}`]);
      }
    } else if (ts.isJsxAttribute(node) && ATTRS.has(node.name.getText(sf)) && node.initializer && ts.isStringLiteral(node.initializer)) {
      const v = node.initializer.text;
      if (LETTERS.test(v) && need(node)) edits.push([node.initializer.getStart(sf), node.initializer.getEnd(), `{_(${lit(v)})}`]);
    } else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && LETTERS.test(node.text) && chainToJsx(node) && !inSkipTag(node)) {
      if (need(node)) edits.push([node.getStart(sf), node.getEnd(), `_(${lit(node.text)})`]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!edits.length) { if (report.length) console.log(`${file}\n  ` + report.join("\n  ")); continue; }

  for (const fn of hookFns) edits.push([fn.body.getStart(sf) + 1, fn.body.getStart(sf) + 1, "\n  const _ = useTx();"]);
  edits.sort((a, b) => b[0] - a[0]);
  let out = src;
  for (const [s, e, r] of edits) out = out.slice(0, s) + r + out.slice(e);
  const imp = client ? `import { useTx } from "@/components/I18n";` : `import { _ } from "@/lib/tr";`;
  if (!out.includes(imp)) {
    const m = out.match(/^(\s*["']use client["'];?\s*\n)/);
    out = m ? m[1] + imp + "\n" + out.slice(m[1].length) : imp + "\n" + out;
  }
  fs.writeFileSync(file, out);
  console.log(`${file} : ${edits.length - hookFns.size} textes${client ? `, ${hookFns.size} hook(s)` : ""}`);
  if (report.length) console.log("  " + report.join("\n  "));
}
