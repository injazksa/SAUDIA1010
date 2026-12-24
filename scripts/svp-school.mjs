// svp-school.mjs — owner 2026-12-23: every profession that carries the professional exam (SVP) asks for the ORIGINAL school
// certificate (grade 10 / school certificate / secondary), stamped by the Jordanian Ministry of Education and then the
// Jordanian Ministry of Foreign Affairs. Runs on every build after pacc-apply / pacc-rules, so a profession whose SVP is
// activated later by pacc.sa gets the same wording by itself — in professions.json (search, «مسار أوراقي», the print,
// the assistant) and in its static page p/<slug>.html (the list and every other mention on the page).
// Other nationalities keep their own route (professions.js removes the Jordanian stamps for them).
//   node scripts/svp-school.mjs          apply
//   node scripts/svp-school.mjs --check  exit 1 if something is still to change
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'frontend', 'public');
const CHECK = process.argv.includes('--check');
const SVP = 'التقديم على الفحص المهني (SVP)';
const STAMP = '(مختومة من وزارة التربية والتعليم ثم وزارة الخارجية الأردنية)';
const IS_SCHOOL = (t) => /الشهادة المدرسية|شهادة مدرسية|شهادة الثانوية|الثانوية العامة|شهادة الصف العاشر/.test(t) && !/الجامعية|جامعية/.test(t);
export function svpSchool(t) {
  if (!IS_SCHOOL(t) || t.includes('وزارة التربية والتعليم')) return t;
  let s = t.replace(/\s*\(مختومة من وزارة الخارجية الأردنية\)/g, '').replace(/\s*\(\s*الأصل\s*\)/g, '').replace(/[.\s]+$/, '');
  s = s.replace(/^إحضار\s+(أصل\s+)?الشهادة المدرسية/, 'إحضار أصل الشهادة المدرسية').replace(/^إحضار\s+(أصل\s+)?شهادة الثانوية العامة/, 'إحضار أصل شهادة الثانوية العامة');
  if (!/^إحضار أصل/.test(s)) s = 'إحضار أصل ' + s.replace(/^إحضار\s+/, '');
  return `${s} ${STAMP}.`;
}
const file = path.join(PUB, 'professions.json');
const raw = fs.readFileSync(file, 'utf8'); const data = JSON.parse(raw);
const list = Array.isArray(data) ? data : data.professions;
const pairs = new Map(); let changed = 0;
for (const p of list) {
  const req = p.requirements || []; if (!req.some((t) => String(t).includes(SVP))) continue;
  const out = req.map((t) => svpSchool(String(t)));
  if (out.some((t, i) => t !== req[i])) {
    changed++; out.forEach((t, i) => { if (t !== req[i]) { const c = String(p.profession_code || p.code); if (!pairs.has(c)) pairs.set(c, []); pairs.get(c).push([req[i], t]); } });
    if (!CHECK) p.requirements = out;
  }
}
// pages: every profession page whose list carries SVP — its school item (and the same sentence anywhere else on the page)
let pages = 0;
const pdir = path.join(PUB, 'p');
for (const f of fs.readdirSync(pdir)) {
  const m = f.match(/-(\d{6,7})\.html$/); if (!m) continue;
  const fp = path.join(pdir, f); let s = fs.readFileSync(fp, 'utf8');
  if (!s.includes(SVP)) continue;
  let o = s;
  const items = [...o.matchAll(/<span class="flex-1[^"]*">([^<]*)<\/span>/g)].map((x) => x[1]).filter(IS_SCHOOL);
  for (const t of new Set(items)) { const n = svpSchool(t); if (n !== t) o = o.split(t).join(n); }
  for (const [a, b] of pairs.get(m[1]) || []) o = o.split(a).join(b);
  if (o !== s) { pages++; if (!CHECK) fs.writeFileSync(fp, o); }
}
if (CHECK) { if (changed || pages) { console.error(`svp-school: ${changed} profession(s) and ${pages} page(s) still to change — run node scripts/svp-school.mjs`); process.exit(1); } console.log('svp-school: SVP professions ask for the original school certificate'); process.exit(0); }
if (changed) fs.writeFileSync(file, Array.isArray(data) || raw.trimStart().startsWith('[') ? JSON.stringify(data, null, raw.includes('\n  ') ? 2 : undefined) + (raw.endsWith('\n') ? '\n' : '') : JSON.stringify(data, null, raw.includes('\n  ') ? 2 : undefined) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`svp-school: ${changed} profession(s) and ${pages} page(s) updated`);
