// Merges wrong.txt (stronger distractors) and hard.txt (level 3) into frontend/public/data/svp/*.json. Safe to run again.
//   node scripts/svp-bank/merge.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), D = path.resolve(HERE, '../../frontend/public/data/svp');
const VER = '2026-12-24p', rd = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const ix = rd('index.json'), B = {}, bad = [];
ix.jobs.forEach((j) => { B[j.code] = rd(j.code + '.json'); });
for (const l of fs.readFileSync(path.join(HERE, 'wrong.txt'), 'utf8').split('\n').filter(Boolean)) {
  const [id, w] = l.split('|'), q = B[id.slice(0, 6)]?.q.find((x) => x[0] === id);
  if (!q) { bad.push('no question ' + id); continue; }
  if (q[5] === w || q[6] === w) continue;
  if (q[4] === w) { bad.push('same as answer ' + id); continue; }
  q[q[5].length <= q[6].length ? 5 : 6] = w;
}
const dup = B['741201'].q.find((x) => x[0] === '741201-20');
dup.splice(3, 5, 'تريد فحص جهد بطارية السيارة. على أي وضع تضبط الملتيميتر؟', 'جهد مستمر DC', 'جهد متردد AC', 'مقاومة (أوم)', 'بطارية السيارة تعطي جهدًا مستمرًا DC.');
let c = null;
for (const l of fs.readFileSync(path.join(HERE, 'hard.txt'), 'utf8').split('\n').filter(Boolean)) {
  if (l[0] === '#') { c = l.slice(1).trim(); B[c].q = B[c].q.filter((x) => !/-h\d+$/.test(x[0])); continue; }
  const p = l.split('|'); if (p.length !== 6) { bad.push('fields ' + p.length + ': ' + l); continue; }
  if (!B[c].skills[p[0]]) bad.push('skill ' + c + ' ' + p[0]);
  const n = B[c].q.filter((x) => /-h\d+$/.test(x[0])).length + 1;
  B[c].q.push([c + '-h' + String(n).padStart(2, '0'), p[0], 3, ...p.slice(1)]);
}
// whole banks for more professions: new-jobs.txt («@code|name|en|domain|skill:label,…» then «level|skill|question|right|wrong|wrong|why»)
const slugs = fs.readdirSync(path.resolve(D, '../../p')).filter((x) => x.endsWith('.html')); c = null;
for (const l of fs.readdirSync(HERE).filter((f) => /^new-jobs.*\.txt$/.test(f)).sort().flatMap((f) => fs.readFileSync(path.join(HERE, f), 'utf8').split('\n')).filter(Boolean)) {
  if (l[0] === '@') { const [code, name, en, domain, sk] = l.slice(1).split('|'); c = code;
    const pg = slugs.find((x) => x.endsWith('-' + code + '.html'));
    B[c] = { code, name, en, domain, ver: VER, skills: Object.fromEntries(sk.split(',').map((x) => x.split(':'))), q: [] };
    let j = ix.jobs.find((x) => x.code === code); if (!j) ix.jobs.push(j = { code }); Object.assign(j, { name, en, domain, count: 0, ver: VER, page: pg && pg.slice(0, -5) }); continue; }
  const p = l.split('|'); if (p.length !== 7) { bad.push('fields: ' + l); continue; }
  if (!B[c].skills[p[1]]) bad.push('skill ' + c + ' ' + p[1]);
  B[c].q.push([c + '-' + String(B[c].q.length + 1).padStart(2, '0'), p[1], +p[0], ...p.slice(2)]);
}
// more.txt: extra questions for professions that already have a bank («@code» then the same line format)
c = null;
for (const l of fs.readFileSync(path.join(HERE, 'more.txt'), 'utf8').split('\n').filter(Boolean)) {
  if (l[0] === '@') { c = l.slice(1); B[c].q = B[c].q.filter((x) => !/-m\d+$/.test(x[0])); continue; }
  const p = l.split('|'); if (p.length !== 7) { bad.push('fields: ' + l); continue; }
  if (!B[c].skills[p[1]]) bad.push('skill ' + c + ' ' + p[1]);
  const n = B[c].q.filter((x) => /-m\d+$/.test(x[0])).length + 1;
  B[c].q.push([c + '-m' + String(n).padStart(2, '0'), p[1], +p[0], ...p.slice(2)]);
}
const norm = (s) => s.replace(/[\u064B-\u0652]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), seen = {};
let L = 0, N = 0;
for (const [code, b] of Object.entries(B)) { let k = 0;
  for (const q of b.q) { const t = norm(q[3]); if (seen[t]) bad.push('repeated: ' + seen[t] + ' = ' + q[0]); seen[t] = q[0];
    if (new Set(q.slice(4, 7).map(norm)).size < 3 && !/[%.$=]/.test(q.slice(4, 7).join(''))) bad.push('options ' + q[0]);
    if (q[4].length > Math.max(q[5].length, q[6].length)) { k++; if (process.argv[2] === code) console.log(q[0], q.slice(4, 7).join(' | ')); } }
  L += k; N += b.q.length; const p = Math.round(k / b.q.length * 100); if (p > 50) bad.push(code + ' answer longest ' + p + '%');
  console.log(code, b.name, b.q.length, 'longest-is-right', p + '%'); }
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
for (const j of ix.jobs) { const b = B[j.code]; b.ver = j.ver = VER; j.count = b.q.length; fs.writeFileSync(path.join(D, j.code + '.json'), JSON.stringify(b)); }
ix.ver = VER; fs.writeFileSync(path.join(D, 'index.json'), JSON.stringify(ix)); console.log('questions', N, 'overall', Math.round(L / N * 100) + '%');
