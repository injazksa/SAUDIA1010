// Owner-approved 2026-12-19 («المساعد لازم يعرف أوراق كل مهنة، عربي وإنجليزي»): builds data/assistant-docs.json, the
// document list of every profession for three cases — Jordanian, Syrian, and another nationality with Jordanian
// residency — computed by the site's own engine (professions.js computeRequirements, run as-is), so the assistant
// shows exactly what the profession page and «مسار أوراقي» show. Each distinct Arabic item is stored once and the
// lists keep indexes, with the English wording from scripts/assistant-docs-en.json (written by hand, not machine
// translated). A new Arabic item with no English is reported, and the assistant then shows the Arabic item.
// Loaded by the assistant only when a visitor asks about a profession's documents.
// Usage: node scripts/assistant-docs.mjs [--check]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
const ROOT = new URL('../', import.meta.url).pathname;
const PUB = ROOT + 'frontend/public/';
const OUT = PUB + 'data/assistant-docs.json';
const check = process.argv.includes('--check');

const sel = { nationalityFilter: { value: 'الأردن' }, residencyFilter: { value: 'unknown' }, genderFilter: { value: 'male' }, maritalFilter: { value: 'unknown' }, otherNationality: { value: '' }, dualPassport: { checked: false } };
const noop = () => {}; const el = new Proxy(function () {}, { get: () => el, apply: () => el });
const ctx = { console: { log: noop, warn: noop, error: noop }, setTimeout: noop, clearTimeout: noop, URLSearchParams,
  document: { addEventListener: noop, getElementById: (id) => sel[id] || null, querySelector: () => null, querySelectorAll: () => [], readyState: 'loading', createElement: () => el, body: el },
  localStorage: { getItem: () => null, setItem: noop }, navigator: {}, location: { search: '', href: '' }, fetch: () => new Promise(() => {}) };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(PUB + 'professions.js', 'utf8'), ctx, { filename: 'professions.js' });
if (typeof ctx.computeRequirements !== 'function') { console.log('assistant-docs: computeRequirements not found'); process.exit(1); }

const EN = JSON.parse(readFileSync(ROOT + 'scripts/assistant-docs-en.json', 'utf8'));
const data = JSON.parse(readFileSync(PUB + 'professions.json', 'utf8'));
const list = Array.isArray(data) ? data : (data.professions || []);

// notes the assistant says itself (residency / Syrians / place of issue) are left out of the per-profession notes
const OWN = [/لا يُشترط على السوري إقامة/, /لا يمكن استكمال التقديم من الأردن/, /جهة القدوم في التأشيرة/];
const S = [], SE = [], idx = new Map(), missing = new Set();
function id(ar, en) {
  if (!idx.has(ar)) { idx.set(ar, S.length); S.push(ar); SE.push(en || ''); if (!en) missing.add(ar.slice(0, 80)); }
  return idx.get(ar);
}
function enNote(t) {
  if (EN.notes[t]) return EN.notes[t];
  for (const p of Object.keys(EN.prefix_notes || {})) if (t.startsWith(p)) return EN.prefix_notes[p];
  return '';
}
const CASES = [['الأردن', 'unknown', ''], ['سوريا', 'not-resident', ''], ['other', 'resident', 'بلدك']];
const D = {}; const F = {}; const FD = []; const FK = new Map();
for (const p of list) {
  const code = String(p.code || ''); if (!/^H?\d{6,7}$/.test(code) || D[code]) continue; // owner 2026-12-22: household professions (H…) too
  const row = [];
  for (const [nat, res, other] of CASES) {
    sel.nationalityFilter.value = nat; sel.residencyFilter.value = res; sel.otherNationality.value = other;
    let r; try { r = ctx.computeRequirements(p); } catch { r = { requirements: [] }; }
    const items = (r.requirements || []).map((t) => id(t.replace(/ للجنسية بلدك/g, ''), EN.items[t]));
    const notes = String(r.note || '').split(' • ').map((t) => t.trim()).filter((t) => t && !OWN.some((re) => re.test(t))).map((t) => id(t, enNote(t)));
    row.push(notes.length ? [items, notes] : [items]);
  }
  D[code] = row;
  // review 2026-12-22: a woman's list (single / married) from the same engine; kept only where it differs from the man's,
  // as [case][0 single | 1 married | 2 not said: every case in one item] = item indexes, so the assistant never writes a personal-status item itself
  const fem = [];
  let diff = false;
  for (const [nat, res, other] of CASES) {
    const pair = [];
    for (const m of ['single', 'married', 'unknown']) {
      sel.nationalityFilter.value = nat; sel.residencyFilter.value = res; sel.otherNationality.value = other; sel.genderFilter.value = 'female'; sel.maritalFilter.value = m;
      let r; try { r = ctx.computeRequirements(p); } catch { r = { requirements: [] }; }
      pair.push((r.requirements || []).map((t) => id(t.replace(/ للجنسية بلدك/g, ''), EN.items[t])));
    }
    fem.push(pair);
  }
  sel.genderFilter.value = 'male'; sel.maritalFilter.value = 'unknown';
  fem.forEach((pair, ci) => pair.forEach((l) => { if (l.join(',') !== row[ci][0].join(',')) diff = true; }));
  // stored as the difference from the man's list (added / removed item indexes); identical differences are kept once
  // edit script against the man's list, so the tool's own order is kept: [male position, 'd'] removes, [male position, id] inserts
  const ops = (male, fl) => { const o = []; let i = 0; for (const x of fl) { if (male[i] === x) { i++; continue; } const j = male.indexOf(x, i);
    if (j >= 0) { for (; i < j; i++) o.push([i, 'd']); i++; } else o.push([i, x]); } for (; i < male.length; i++) o.push([i, 'd']); return o; };
  if (diff) { const key = JSON.stringify(fem.map((pair, ci) => pair.map((l) => ops(row[ci][0], l))));
    if (!FK.has(key)) { FK.set(key, FD.length); FD.push(JSON.parse(key)); } F[code] = FK.get(key); }
}
const out = JSON.stringify({ v: 1, s: S, e: SE, d: D, f: F, fd: FD });
const old = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
if (missing.size) console.log(`assistant-docs: ${missing.size} item(s) without English wording (shown in Arabic):\n  ` + [...missing].join('\n  '));
if (check) {
  if (old !== out) { console.log('assistant-docs: data/assistant-docs.json is out of date — run node scripts/assistant-docs.mjs'); process.exit(1); }
  console.log('assistant-docs: up to date');
} else {
  if (old !== out) writeFileSync(OUT, out);
  console.log(`assistant-docs: ${Object.keys(D).length} professions · ${S.length} distinct items · ${(out.length / 1024).toFixed(0)} KB${old === out ? ' (unchanged)' : ''}`);
}
