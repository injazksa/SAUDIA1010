// pacc-add.mjs — 2026-12-21 (owner): «ما بدي نوصل لمرحلة إنه يقول لي المهنة مش موجودة».
// Adds to professions.json every official 6-digit occupation of the Saudi Professional Accreditation platform (pacc.sa,
// data/pacc.json) that the site does not list yet, with its official Arabic and English name and code.
//
// The documents of a new profession are not invented: they are copied from the closest profession the office already
// lists — same accreditation type (QVP / QVP engineering / health / SVP active in Jordan / none) and the longest shared
// code prefix (the same occupation family) — then:
//   - items that belong only to that one donor profession are dropped (rarer than 5 records on the whole site), except
//     the rule items below;
//   - the accreditation items are set from pacc.sa: QVP → «شهادة التحقق المهني (QVP)»; engineering → QVP + مصادقة +
//     نقابة المهندسين + هيئة المهندسين; health → الهيئة السعودية للتخصصات الصحية + DataFlow; SVP active in Jordan →
//     the SVP item; otherwise none;
//   - degree: engineering and health = the original degree; QVP = a copy of the certified degree (the site's rules);
//   - the items are ordered like the office's own lists.
// Every added record carries needs_office_review (the site shows «راجع أوراقها مع المكتب») and pacc_added (date).
// 7-digit codes (2026-12-22, owner: «إذا في إشي ناقص… اكتبه»): pacc.sa lists them for Jordan too (SVP, mostly not activated yet;
// e.g. 9141055 سائق سيارة خاص - مساند is activated). They are added with their official name; their documents come from the
// site record with the same name, else the closest name (shared words) in the same occupation group — never from a code prefix,
// because the 7-digit codes follow another numbering.
// Idempotent: a code already on the site is never touched.  node scripts/pacc-add.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(ROOT, 'frontend', 'public');
const CHECK = process.argv.includes('--check');
const today = new Date().toISOString().slice(0, 10);

const pacc = JSON.parse(readFileSync(join(PUB, 'data', 'pacc.json'), 'utf8'));
const list = JSON.parse(readFileSync(join(PUB, 'professions.json'), 'utf8'));
const JOR = pacc.countries.findIndex((c) => c[0] === 'JOR');
const EXCLUDED = new Set(JSON.parse(readFileSync(join(ROOT, 'scripts', 'excluded-codes.json'), 'utf8')).codes); // owner 2026-12-22
const HOUSEHOLD = ['H911101', 'H531102', 'H531101', 'H914105', '541403', 'H541403'];

const rowsBy = new Map();
for (const o of pacc.occ) { if (!rowsBy.has(o[0])) rowsBy.set(o[0], []); rowsBy.get(o[0]).push(o); }
function kind(code) {
  const r = rowsBy.get(code) || [];
  const t = new Set(r.map((x) => x[3]));
  if (t.has('h')) return 'health';
  if (t.has('e')) return 'eng';
  if (t.has('q')) return 'qvp';
  if (r.some((x) => x[3] === 's' && (x[4] || []).includes(JOR))) return 'svp';
  return 'none';
}

// ── the office's own wordings (taken from professions.json, so they stay identical)
const all = list.flatMap((p) => p.requirements.map(String));
const freq = new Map(); for (const t of all) freq.set(t, (freq.get(t) || 0) + 1);
const find = (re) => [...freq.keys()].filter((t) => re.test(t)).sort((a, b) => freq.get(b) - freq.get(a))[0];
const W = {
  qvp: find(/^الحصول على شهادة التحقق المهني \(QVP\)\.$/),
  svp: find(/^التقديم على الفحص المهني \(SVP\)/),
  scfhs: find(/الهيئة السعودية للتخصصات الصحية/),
  dataflow: find(/DataFlow/),
  musadaqa: find(/^الحصول على شهادة من موقع مصادقة السعودي\.$/),
  jea: find(/نقابة المهندسين الأردنية/),
  sce: find(/^التسجيل في هيئة المهندسين السعودية\.$/),
  degOrig: find(/^إحضار الشهادة الجامعية \(الأصل\)/),
  degCopy: find(/^إحضار صورة عن الشهادة الجامعية المصدقة/),
  school: find(/^إحضار الشهادة المدرسية \(الأصل\)/),
};
for (const [k, v] of Object.entries(W)) if (!v) throw new Error('wording not found: ' + k);
const ACC = [W.qvp, W.svp, W.scfhs, W.dataflow, W.musadaqa, W.jea, W.sce];
const isDegree = (t) => /الشهادة الجامعية/.test(t);
const isSchool = (t) => /الشهادة المدرسية|الثانوية العامة/.test(t);

// average position of each wording in the office's lists → the order of a new list
const pos = new Map();
for (const p of list) p.requirements.forEach((t, i) => { const a = pos.get(t) || [0, 0]; a[0] += i / Math.max(1, p.requirements.length - 1); a[1] += 1; pos.set(t, a); });
const order = (t) => { const a = pos.get(t); return a ? a[0] / a[1] : 0.6; };

// donors: the office's ordinary records (no special cases)
const special = (p) => p.needs_office_review || p.isAiGenerated || p.no_official_code || HOUSEHOLD.includes(String(p.profession_code))
  || ['112001', '112002', '112004', '112009'].includes(String(p.profession_code)) || p.requirements.some((t) => /سجل تجاري|هيئة الاستثمار/.test(t));
const donors = list.filter((p) => !special(p)).map((p) => ({ p, code: String(p.profession_code), k: kind(String(p.profession_code)) }));
const prefix = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i += 1; return i; };
function donorFor(code, k) {
  // the same occupation family first (longest shared code prefix), the same accreditation type second;
  // codes 4–9 (clerks, service, crafts, operators, workers) only take a donor of the same first digit (6 and 8 → 9: the site has no ordinary farm or operator record)
  const first = (code[0] === '6' || code[0] === '8') ? '9' : code[0];
  const pool = /[4-9]/.test(code[0]) ? donors.filter((d) => d.code[0] === first) : donors;
  let best = null, bs = -1, bl = 0;
  for (const d of (pool.length ? pool : donors)) {
    const l = prefix(d.code, code), sc = l * 10 + (d.k === k ? 5 : 0);
    if (sc > bs) { bs = sc; best = d; bl = l; }
  }
  return { d: best, l: bl };
}
// 7-digit codes: donor by name. Same official name on the site → that record (the same occupation, all its items kept);
// otherwise the most shared words, inside the occupation group of the first digit (9/8 crafts and operators → site codes 7/8/9)
const STOP = new Set(['عامل', 'عام', 'في', 'و', 'من', 'على', 'ال', 'مساعد', 'مشرف', 'مراقب', 'فني', 'مشغل']);
const toks = (t) => norm(t).replace(/^ال/, '').split(' ').map((w) => w.replace(/^ال/, '')).filter((w) => w.length > 1);
const GROUP = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 7: '789', 8: '789', 9: '789' };
function donorByName(code, ar, k) {
  const same = donors.find((x) => norm(x.p.name_ar) === norm(ar));
  if (same) return { d: same, l: 6 };
  const g = GROUP[code[0]] || '789', q = toks(ar);
  let best = null, bs = -1;
  for (const x of donors) {
    if (!g.includes(x.code[0])) continue;
    const w = toks(x.p.name_ar);
    let sc = 0;
    for (const t of q) if (w.includes(t)) sc += STOP.has(t) ? 1 : 10;
    if (w[0] && q[0] === w[0]) sc += 3;
    if (x.k === k) sc += 2;
    if (sc > bs) { bs = sc; best = x; }
  }
  return { d: best, l: bs >= 20 ? 4 : 0 };
}
const CAT = { 1: 'المدراء', 2: 'الاختصاصيون', 3: 'الفنيون', 4: 'الكتبة', 5: 'الحرفيون', 6: 'العمال', 7: 'الحرفيون', 8: 'العمال', 9: 'العمال' };

const norm = (s) => String(s || '').replace(/[ً-ٰ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const siteCodes = new Set(list.map((p) => String(p.profession_code)));
const siteNames = new Map(list.map((p) => [norm(p.name_ar), String(p.profession_code)]));

const added = [], skipped = [];
for (const [code, rows] of rowsBy) {
  if ((code.length !== 6 && code.length !== 7) || siteCodes.has(code) || EXCLUDED.has(code)) continue;
  const ar = rows[0][1], en = rows.find((r) => r[2])?.[2] || '';
  if (code.length === 6 && siteNames.has(norm(ar))) { skipped.push(`${code} ${ar} (same name as ${siteNames.get(norm(ar))} on the site)`); continue; }
  const k = kind(code);
  const { d, l } = code.length === 7 ? donorByName(code, ar, k) : donorFor(code, k);
  let req = d.p.requirements.map(String).filter((t) => !ACC.includes(t));
  // drop what only the donor profession needs (unless it is the same occupation family: 4 shared digits)
  req = req.filter((t) => (freq.get(t) || 0) >= 5 || l >= 4 || isDegree(t) || isSchool(t));
  if (!/سائق|سياقة|قيادة/.test(ar)) req = req.filter((t) => !/رخصة السياقة/.test(t));
  // the practice licence of the Ministry of Public Works is for the building / metal / electrical trades only
  if (!/^7[124]/.test(code) || (code.length === 7 && l < 6)) req = req.filter((t) => !/وزارة الأشغال العامة|شهادة مزاولة مهنة\.$|مزاولة المهنة/.test(t));
  // a university degree is not asked of clerks, service, craft and labour professions unless pacc.sa asks QVP / health
  if (/[4-9]/.test(code[0]) && !['qvp', 'eng', 'health'].includes(k)) {
    req = req.filter((t) => !isDegree(t));
    if (!req.some(isSchool)) req.push(W.school);
  }
  // degree by type
  if (k === 'eng' || k === 'health') { req = req.filter((t) => !isDegree(t) && !isSchool(t)); req.push(W.degOrig); }
  else if (k === 'qvp') { if (!req.some(isDegree)) { req = req.filter((t) => !isSchool(t)); req.push(W.degCopy); } }
  // accreditation from pacc.sa
  if (k === 'qvp') req.push(W.qvp);
  if (k === 'eng') req.push(W.qvp, W.musadaqa, W.jea, W.sce);
  if (k === 'health') req.push(W.scfhs, W.dataflow);
  if (k === 'svp') req.push(W.svp);
  req = [...new Set(req)].sort((a, b) => order(a) - order(b));
  const rec = {
    code, name_ar: ar, profession_name_ar: ar, profession_code: code,
    category: code.length === 7 ? d.p.category : (CAT[code[0]] || d.p.category), gender: 'ذكر', requirements: req, name_en: en,
    needs_office_review: true, pacc_added: today, pacc_kind: k, pacc_template: String(d.p.profession_code),
  };
  added.push(rec);
}

console.log(`pacc-add: ${added.length} official profession(s) to add · ${skipped.length} skipped (a site profession has the same name)`);
const byK = {}; for (const r of added) byK[r.pacc_kind] = (byK[r.pacc_kind] || 0) + 1; console.log('  by type:', JSON.stringify(byK));
skipped.slice(0, 40).forEach((s) => console.log('  = ' + s));
if (CHECK) process.exit(added.length ? 1 : 0);
if (added.length) {
  list.push(...added);
  writeFileSync(join(PUB, 'professions.json'), JSON.stringify(list, null, 1) + '\n');
}
