// After merge.mjs: puts the owner's priority professions first and rewrites every list of practice professions from index.json.
//   node scripts/svp-bank/sync-lists.mjs <asset version, e.g. 20261224b>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const P = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/public'), V = process.argv[2];
const TOP = ['933301', '911203', '933402', '931301', '931201', '912902', '932101', '932102'];
const edit = (f, fn) => { const p = path.join(P, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a !== b) fs.writeFileSync(p, b); };
const must = (s, re, to) => { if (!re.test(s)) throw new Error('not found ' + re); return s.replace(re, () => to); };
const ix = JSON.parse(fs.readFileSync(path.join(P, 'data/svp/index.json'), 'utf8'));
const rank = (j) => { const i = TOP.indexOf(j.code); return i < 0 ? 99 : i; };
ix.jobs = ix.jobs.map((j, i) => [j, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([j]) => { if (rank(j) < 99) j.top = 1; else delete j.top; return j; });
fs.writeFileSync(path.join(P, 'data/svp/index.json'), JSON.stringify(ix));
const codes = 'var SVP_SIM = [' + ix.jobs.map((j) => `'${j.code}'`).join(', ') + '];';
const names = 'var SVPN = { ' + ix.jobs.map((j) => `'${j.code}': ['${j.name}', '${j.en.replace(/'/g, '’')}']`).join(', ') + ' };';
edit('js/sd-assistant.js', (s) => must(must(must(s, /var SVP_SIM = \[[^\]]*\];/, codes), /var SVPN = \{[^}]*\};/, names), /'\.json\?v=[^']+'\)\.then\(function \(r\) \{ if \(!r\.ok\) throw 0; return r\.json\(\); \}\)\.then\(function \(j\) \{ SVPB/, `'.json?v=${ix.ver}').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { SVPB`));
edit('js/sd-pacc-check.js', (s) => must(s, /var SVP_SIM = \[[^\]]*\];/, codes));
edit('js/sd-svp.js', (s) => must(s, /var VER = '[^']+'/, `var VER = '${ix.ver}'`));
edit('saudi-svp-exam-practice/index.html', (s) => must(s, /مهن متوفرة: <a [^\n]*<\/a><\/p>/, 'مهن متوفرة: ' + ix.jobs.map((j) => `<a href="/saudi-svp-exam-practice/?job=${j.code}">${j.name}</a>`).join(' · ') + '</p>'));
if (V) { let n = 0; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { walk(f); continue; } if (!/\.(html|js)$/.test(e.name)) continue;
  const a = fs.readFileSync(f, 'utf8'), b = a.replace(/((?:core|sda-launcher|sd-assistant|sd-svp|sd-pacc-check)\.js\?v=)[0-9]+[a-z]*/g, '$1' + V); if (a !== b) { fs.writeFileSync(f, b); n++; } } }; walk(P); console.log('version updated in', n, 'files'); }
console.log(ix.jobs.length, 'professions');
