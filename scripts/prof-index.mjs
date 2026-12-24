// 2026-12-21 owner («الشركات والمشاركة»): a small index of every office profession for the companies tool
// (corporate.html#batch) and the share links. One source: professions.json + the static /p/ pages that exist.
// Row: [code, Arabic title, English title, page file without .html ('' = no static page), [other names]]
// The browser loads it only when a visitor starts using the tool (not on page open).
// Usage: node scripts/prof-index.mjs [--check]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(REPO, 'frontend', 'public');
const OUT = path.join(PUB, 'data', 'prof-index.json');
const CHECK = process.argv.includes('--check');

const list = JSON.parse(fs.readFileSync(path.join(PUB, 'professions.json'), 'utf8'));
const pfiles = new Set(fs.readdirSync(path.join(PUB, 'p')).filter((f) => f.endsWith('.html')));
const rows = []; const seen = new Set();
for (const p of list) {
  const code = String(p.code || '').trim();
  const ar = String(p.profession_name_ar || p.name_ar || '').trim();
  if (!ar || !/^(?:\d{6,7}|H\d{6})$/.test(code)) continue;
  const key = code + '|' + ar; if (seen.has(key)) continue; seen.add(key);
  const file = ar.replace(/\s+/g, '-') + '-' + code + '.html';
  // owner 2026-12-22: an English title from an unchecked source is not shown (Arabic + code instead); see pacc-rules.mjs
  const en = String(p.name_en_verified || (p.en_review ? '' : (p.name_en || p.profession_name_en || ''))).trim().replace(/\bManger\b/g, 'Manager');
  const al = [...new Set((p.aliases || []).map((a) => String(a).trim()).filter((a) => a && a !== ar))];
  rows.push([code, ar, en, pfiles.has(file) ? file.slice(0, -5) : '', al]);
}
const json = JSON.stringify({ v: 1, n: rows.length, rows });
if (CHECK) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== json) { console.error('prof-index: data/prof-index.json is out of date — run node scripts/prof-index.mjs'); process.exit(1); }
  console.log(`prof-index: up to date (${rows.length} professions)`);
} else {
  fs.writeFileSync(OUT, json);
  console.log(`prof-index: ${rows.length} professions · ${rows.filter((r) => r[3]).length} with a page · ${(json.length / 1024).toFixed(0)} KB`);
}
