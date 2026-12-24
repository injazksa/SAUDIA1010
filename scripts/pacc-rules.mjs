#!/usr/bin/env node
// scripts/pacc-rules.mjs — the office's education / experience rules for the professions that were ADDED from the
// Professional Accreditation platform list (records with `pacc_added`). The office's own files are never changed here;
// they are only reported (--report).
// Owner 2026-12-22:
//  • QVP (التحقق المهني): university degree + experience — 2 years, 1 year for مندوب مبيعات / مشرف مكتب / مشرف إنتاج;
//    chief executive / chairman / general manager keep their own file (investors).
//  • SVP (الفحص المهني), activated or not: no university degree.
//      – a title that starts with «عامل» (labour): school certificate, no experience;
//      – any other title: grade 10 passed at least + 1 year experience.
//  • Health specialties (SCFHS): not changed here.
// Usage: node scripts/pacc-rules.mjs [--check] [--report]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const PUB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'frontend', 'public');
const FILE = path.join(PUB, 'professions.json');
const CHECK = process.argv.includes('--check'), REPORT = process.argv.includes('--report');

const list = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const pacc = JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'pacc.json'), 'utf8'));
// a code listed twice (532101: health on the verification list, SVP outside Jordan on the exam list) takes the stronger route:
// health > engineering > verification > exam — the same order pacc-add and the classification page use
const RANK = { h: 4, e: 3, q: 2, s: 1 };
const TYPE = new Map();
for (const o of pacc.occ) if ((RANK[o[3]] || 0) > (RANK[TYPE.get(o[0])] || 0)) TYPE.set(o[0], o[3]);
const norm = (t) => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

const T = {
  uni: 'إحضار صورة عن الشهادة الجامعية المصدقة وصورة عن كشف العلامات (مختومة من وزارة الخارجية الأردنية).',
  // owner 2026-12-23: both are SVP routes — the original school certificate, Ministry of Education then Foreign Affairs (svp-school.mjs)
  school: 'إحضار أصل الشهادة المدرسية (مختومة من وزارة التربية والتعليم ثم وزارة الخارجية الأردنية).',
  grade10: 'إحضار أصل الشهادة المدرسية: الصف العاشر ناجح على الأقل (مختومة من وزارة التربية والتعليم ثم وزارة الخارجية الأردنية).',
  exp1: 'خبرة سنة واحدة بنفس مسمى التأشيرة (مختومة من مكتب العمل ووزارة الخارجية الأردنية).',
  exp2: 'خبرة لمدة سنتين بنفس مسمى التأشيرة (مختومة من مكتب العمل ووزارة الخارجية الأردنية).',
  contract: 'عقد عمل مصدق من الغرفة التجارية والخارجية السعودية.',
  // owner 2026-12-22 (template audit): engineering and health files follow the office's own files of the same type —
  // all 141 office files with the Jordan Engineers Association item and all 63 health files: the original degree, the contract +
  // acknowledgement letter and the usual medical-check wording; health: experience in the same title (no fixed years)
  uniOrig: 'إحضار الشهادة الجامعية (الأصل) وكشف العلامات الأصل (مختومة من وزارة الخارجية الأردنية).',
  expAny: 'خبرة بنفس مسمى التأشيرة (مختومة من مكتب العمل ووزارة الخارجية الأردنية).',
  contractUni: 'عقد عمل من الشركة السعودية + خطاب إطلاع مختومين من الغرفة التجارية والخارجية السعودية.',
  medical: 'عمل الفحص الطبي والبصمة لدى المراكز المعتمدة للسفارة السعودية (إحضار أصل جواز السفر وصورتين شخصيتين حديثتين بخلفية بيضاء للفحص الطبي والبصمة).',
};
const IS_MED = (t) => /^عمل الفحص الطبي والبصمة/.test(t);
const IS_EDU = (t) => /الشهادة الجامعية|الشهادة المدرسية|الثانوية العامة/.test(t);
const IS_EXP = (t) => /^خبرة/.test(t);
const IS_CONTRACT = (t) => /^عقد عمل/.test(t);
const SENIOR = /^(رئيس تنفيذي|رئيس مجلس (ال)?اداره|مدير عام)$/;
const ONE_YEAR = /^(مندوب مبيعات|مشرف مكتب|مشرف انتاج)$/;

function want(p) {
  const code = String(p.code), ty = TYPE.get(code), n = norm(p.name_ar);
  if (ty === 'h') return { edu: T.uniOrig, exp: T.expAny, kind: 'health' };
  if (ty === 'e') return SENIOR.test(n) ? null : { edu: T.uniOrig, exp: ONE_YEAR.test(n) ? T.exp1 : T.exp2, kind: 'eng' };
  if (ty === 'q') return SENIOR.test(n) ? null : { edu: T.uni, exp: ONE_YEAR.test(n) ? T.exp1 : T.exp2, kind: 'qvp' };
  if (ty === 's') return /^عامل(ه)?( |$)/.test(n) ? { edu: T.school, exp: '', kind: 'svp-labour' } : { edu: T.grade10, exp: T.exp1, kind: 'svp' };
  return null;
}
function apply(req, w) {
  let r = req.slice();
  const ei = r.findIndex(IS_EDU);
  if (ei >= 0) r[ei] = w.edu; else r.splice(Math.min(2, r.length), 0, w.edu);
  const xi = r.findIndex(IS_EXP);
  if (w.exp && xi >= 0) r[xi] = w.exp; // the experience item keeps its place
  r = r.filter((t, i) => !IS_EXP(t) || (w.exp && i === xi));
  if (w.exp && xi < 0) r.splice(r.findIndex(IS_EDU) + 1, 0, w.exp);
  // the Saudi company contract + acknowledgement letter belongs to university professions; SVP titles get the plain contract
  if (w.kind === 'eng' || w.kind === 'health') r = r.map((t) => (IS_CONTRACT(t) ? T.contractUni : IS_MED(t) ? T.medical : t));
  else if (w.kind !== 'qvp') r = r.map((t) => (IS_CONTRACT(t) ? T.contract : t));
  return r;
}
// what a file says, in meaning: degree level + years of experience (the office's own wording is kept)
const eduOf = (req) => { const t = req.find(IS_EDU) || ''; return /الجامعية/.test(t) ? 'uni' : /الصف العاشر/.test(t) ? 'grade10' : t ? 'school' : ''; };
const expOf = (req) => { const t = req.find(IS_EXP) || ''; return !t ? 0 : /سنتين/.test(t) ? 2 : /سنة واحدة/.test(t) ? 1 : -1; };
const meaning = (req) => eduOf(req) + '/' + expOf(req);

// the official English title from the platform list, only where the record has none (owner: «الاسم … بالعربي والإنجليزي»)
const EN = new Map(pacc.occ.filter((o) => o[2]).map((o) => [o[0], String(o[2]).trim().replace(/\s+/g, ' ')]));
// the platform's Arabic title as a second name when it differs from the ministry title the site uses (search finds both)
const AR = new Map(pacc.occ.map((o) => [o[0], String(o[1]).trim().replace(/\s+/g, ' ')]));
let named = 0;
for (const p of list) {
  if (p.no_official_code) continue;
  const c = String(p.code);
  if (!p.name_en && EN.has(c)) { p.name_en = EN.get(c); named++; }
  const off = AR.get(c);
  if (off && norm(off).replace(/ و /g, ' و') !== norm(p.name_ar).replace(/ و /g, ' و') && norm(off).replace(/\s/g, '') !== norm(p.name_ar).replace(/\s/g, '')) {
    const al = p.aliases || [];
    if (!al.some((x) => norm(x) === norm(off))) { p.aliases = [...al, off]; named++; }
  }
}
// owner 2026-12-22 (audit): English titles are shown only from a checked source. The value in name_en is kept as it is;
//   en_review = 'pacc_only'        → the only source is the platform list (7-digit codes, e.g. «Melissa» for مليس): show Arabic + code
//   en_review = 'differs_ministry' → differs from the HRSD dictionary (mostly cut short): show the ministry English (name_en_verified)
// the ministry English counts for a record when the dictionary row has the same code and the same Arabic title (after
// removing diacritics, hamza forms and spaces) or is linked to it as the same profession
const arN = (x) => String(x || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '');
const ARBY = new Map(list.map((p) => [String(p.code || ''), arN(p.name_ar)]));
const DICT = new Map(JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'occupation-dictionary.json'), 'utf8')).entries
  .filter((e) => e[4] && (((e[2] === 'same' || e[2] === 'close') && e[3] === e[0]) || ARBY.get(e[0]) === arN(e[1])))
  .map((e) => [e[0], String(e[4]).trim()]));
const lat = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
let reviewed = 0;
for (const p of list) {
  const c = String(p.code || ''), en = String(p.name_en || '').trim(), m = DICT.get(c);
  let rv = '', ok = '';
  if (en && m && lat(m) !== lat(en)) { rv = 'differs_ministry'; ok = m; }
  else if (en && !m && c.length === 7) rv = 'pacc_only';
  else if (!en && m) ok = m; // no English yet: the ministry's own English (the 27 ministry codes and others)
  if ((p.en_review || '') !== rv || (p.name_en_verified || '') !== ok) {
    if (rv) p.en_review = rv; else delete p.en_review;
    if (ok) p.name_en_verified = ok; else delete p.name_en_verified;
    reviewed++;
  }
}
// category of an added record whose official route is the professional exam (no degree) but whose category came from a
// degree profession by name (8151115 نحات took 265102 نحّات): the occupation group of its own code decides (8 → العمال),
// as pacc-add does for 6-digit codes. Codes 1xxxxxx / 2xxxxxx keep their category and are listed for the office.
const CAT = { 3: 'الفنيون', 4: 'الكتبة', 5: 'الحرفيون', 6: 'العمال', 7: 'الحرفيون', 8: 'العمال', 9: 'العمال' };
let recat = 0; const catReview = [];
for (const p of list) {
  const c = String(p.code || '');
  if (!p.pacc_added || TYPE.get(c) !== 's' || !['المدراء', 'الاختصاصيون'].includes(p.category)) continue;
  if (CAT[c[0]]) { p.category_from_template = p.category; p.category = CAT[c[0]]; recat++; } else catReview.push(`${c} ${p.name_ar} (${p.category})`);
}
let changed = recat; const mism = { qvp: [], svp: [], 'svp-labour': [], eng: [], health: [] };
for (const p of list) {
  const w = want(p); if (!w || p.no_official_code) continue;
  const req = p.requirements || [];
  const next = apply(req, w);
  if (p.pacc_added) { if (JSON.stringify(next) !== JSON.stringify(req)) { changed++; p.requirements = next; } }
  else if (meaning(next) !== meaning(req)) mism[w.kind].push(`${p.code} ${p.name_ar} — الملف: ${meaning(req)} · القاعدة: ${meaning(next)}`);
}
if (REPORT && catReview.length) console.log(`SVP codes with a degree category, for the office: ${catReview.join(' · ')}`);
if (REPORT) for (const [k, v] of Object.entries(mism)) console.log(`office files that differ from the rule (${k}): ${v.length}\n  ` + v.slice(0, 60).join('\n  '));
if (CHECK) {
  if (changed || named || reviewed) { console.error(`pacc-rules: ${changed + named + reviewed} added profession(s) do not follow the office rules — run node scripts/pacc-rules.mjs`); process.exit(1); }
  console.log('pacc-rules: added professions follow the office rules');
} else {
  if (changed || named || reviewed) fs.writeFileSync(FILE, JSON.stringify(list, null, 1) + '\n');
  console.log(`pacc-rules: ${changed} added profession(s) set to the office rules · ${named} official English / Arabic name(s) added · ${reviewed} English title flag(s) updated · office files that differ: qvp ${mism.qvp.length} · eng ${mism.eng.length} · health ${mism.health.length} · svp ${mism.svp.length} · labour ${mism['svp-labour'].length} (see --report)`);
}
