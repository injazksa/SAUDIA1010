// Owner 2026-12-22 («ما بدي كل يومين أكتشف مشكلة بمهنة أو بالطباعة»): a guard that runs at every build.
// 1) Logic check of every profession's document list (2,500+ professions × Jordanian / Syrian / resident × man, single
//    woman, married woman), as computed by the site's own engine (data/assistant-docs.json): no two degree items, no two
//    experience items, no «SVP required» with «SVP not active», a medical exam, an authorization and the meningitis vaccine
//    in every list, no Syrian item in a Jordanian list, no Jordanian birth certificate for a non-Jordanian, no father's
//    consent for a married woman and no husband's papers for a single one…
// 2) Every profession page (/p/…-CODE.html) shows exactly the list the engine gives (what the assistant, «مسار أوراقي» and
//    the print give), so screen, print, tracker and assistant never disagree.
// Usage: node scripts/docs-consistency.mjs   (exits 1 on any problem; SEO_CHECK=warn does not skip it)
import { readFileSync, readdirSync } from 'node:fs';
const PUB = new URL('../frontend/public/', import.meta.url).pathname;
const D = JSON.parse(readFileSync(PUB + 'data/assistant-docs.json', 'utf8')); const S = D.s;
const ops = (male, o) => { const out = []; let k = 0; for (let i = 0; i <= male.length; i++) { while (k < o.length && o[k][0] === i && o[k][1] !== 'd') out.push(o[k++][1]); if (i === male.length) break; if (k < o.length && o[k][0] === i && o[k][1] === 'd') { k++; continue; } out.push(male[i]); } return out; };
const cls = (t) => { const c = new Set();
  if (/الشهادة الجامعية|البكالوريوس\)|آخر مؤهل جامعي/.test(t) && !/الماجستير|الدكتوراه|تُقدَّم المؤهلات/.test(t)) c.add('uni');
  if (/الثانوية العامة|الشهادة المدرسية/.test(t)) c.add('school');
  if (/^خبرة/.test(t)) c.add('exp'); if (/عمر المتعاقد/.test(t)) c.add('age'); if (/الفحص الطبي/.test(t)) c.add('med');
  if (/تفويض/.test(t)) c.add('auth'); if (t.includes('مطعوم السحايا')) c.add('vac');
  if (/سوري|سوريا/.test(t) && !/غير سوري/.test(t)) c.add('syr'); if (t.includes('بطاقة إقامة أردنية')) c.add('rescard');
  if (/^(إحضار )?شهادة (ال)?ميلاد/.test(t) && /سند|الخارجية الأردنية/.test(t)) c.add('jobirth');
  if (t.includes('التقديم على الفحص المهني (SVP)')) c.add('svpreq'); if (t.includes('غير مفعّل') && t.includes('SVP')) c.add('svpoff');
  if (t.includes('شهادة التحقق المهني (QVP)')) c.add('qvpreq'); if (t.includes('الاعتماد المهني غير مفعّل')) c.add('qvpoff');
  if (/عدم ممانعة من ولي الأمر|جواز سفر ولي الأمر/.test(t) && !t.includes('للمتزوجة')) c.add('father');
  if (/عدم ممانعة من الزوج|جواز سفر الزوج|عقد الزواج/.test(t) && !t.includes('للعزباء')) c.add('husband');
  if (t.includes('لا حكم عليه من سوريا')) c.add('synoconv'); return c; };
const C = S.map(cls); const issues = new Map(); let lists = 0;
const bad = (k, where) => { if (!issues.has(k)) issues.set(k, []); issues.get(k).push(where); };
function chk(code, col, lst, tag) {
  const n = {}; lst.forEach((i) => C[i].forEach((x) => { n[x] = (n[x] || 0) + 1; })); const w = code + '/' + tag; lists++;
  if (!lst.length) bad('empty list', w); if (new Set(lst).size !== lst.length) bad('duplicate item', w);
  if (n.svpreq && n.svpoff) bad('SVP required and SVP not active', w); if (n.qvpreq && n.qvpoff) bad('QVP required and not active', w);
  if (n.uni && n.school) bad('university and school certificate', w); if (n.uni > 1) bad('two university items', w);
  if (n.exp > 1) bad('two experience items', w); if (n.age > 1) bad('two age rules', w);
  if (n.med !== 1) bad('medical exam missing or repeated', w); if (!n.auth) bad('authorization missing', w); if (!n.vac) bad('meningitis vaccine missing', w);
  if (col === 0 && n.syr) bad('Syrian item in a Jordanian list', w); if (col === 0 && n.rescard) bad('residency card in a Jordanian list', w);
  if (col === 1 && !n.synoconv) bad('Syrian list without the Syrian no-conviction certificate', w);
  if (col === 2 && !n.rescard) bad('resident list without the residency card', w);
  if (col > 0 && n.jobirth) bad('Jordanian birth certificate for a non-Jordanian', w);
  if (tag.endsWith('married') && n.father) bad("married woman with the father's consent", w);
  if (tag.endsWith('single') && n.husband) bad("single woman with the husband's papers", w);
}
const NAT = ['jo', 'sy', 'xx'];
for (const [code, row] of Object.entries(D.d)) {
  const fi = D.f[code];
  for (let col = 0; col < 3; col++) { const male = row[col][0]; chk(code, col, male, NAT[col] + '-man');
    if (fi != null) [['single', 0], ['married', 1]].forEach(([m, mi]) => chk(code, col, ops(male, D.fd[fi][col][mi]), NAT[col] + '-' + m)); }
}
// 2) pages
const HOUSE = { 531101: 'H531101', 531102: 'H531102', 911101: 'H911101', 914105: 'H914105', 541403: 'H541403' };
const ent = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const norm = (t) => t.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, (e) => ent[e] || e).replace(/\s+/g, ' ').trim();
let pages = 0;
for (const f of readdirSync(PUB + 'p')) {
  const m = f.match(/-(\d{6,7})\.html$/); if (!m) continue; pages++;
  const code = HOUSE[m[1]] || m[1]; const row = D.d[code];
  if (!row) { bad('page without engine data', f); continue; }
  const s = readFileSync(PUB + 'p/' + f, 'utf8');
  const page = [...s.matchAll(/<li[^>]*><span[^>]*>\d+<\/span><span class="flex-1[^"]*">([\s\S]*?)<\/span>/g)].map((x) => norm(x[1]));
  const eng = row[0][0].map((i) => norm(S[i]));
  if (page.join('|') !== eng.join('|')) bad('page list differs from the engine (assistant / tracker / print)', f);
}
if (!issues.size) { console.log(`docs-consistency: ${Object.keys(D.d).length} professions · ${lists} lists · ${pages} pages — no problems`); process.exit(0); }
console.log('docs-consistency: problems found');
for (const [k, v] of issues) console.log(`  ✗ ${k}: ${v.length} — ${v.slice(0, 6).join(', ')}`);
process.exit(1);
