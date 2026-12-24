// pacc-apply.mjs — 2026-12-20 (owner): when the Saudi Professional Accreditation platform (pacc.sa) activates the
// professional exam (SVP) for a profession in Jordan, the site adds the SVP document by itself: in professions.json
// (search, «مسار أوراقي», the print, the assistant) and in the static page p/<slug>.html (the list, its numbers, the FAQ).
//
// Input: scripts/pacc-state.json, written by scripts/pacc-sync.mjs (the live PACC lists). If pacc.sa cannot be reached,
// the committed state is used, so a build never fails because of PACC.
//
// Rules:
//  - added only when PACC says SVP is active for Jordan, the profession is not a QVP profession, has an official code,
//    is not a domestic-worker profession, and its documents do not already carry QVP / SVP / SCFHS;
//  - never removed automatically: a profession whose SVP was deactivated is only reported (the owner decides),
//    because asking for one document more is safer than leaving one out;
//  - every addition is kept in scripts/pacc-applied.json (code, name, date), so the report can show what changed.
//
// node scripts/pacc-apply.mjs          apply
// node scripts/pacc-apply.mjs --check  exit 1 if something is still to apply
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(ROOT, 'frontend/public');
const CHECK = process.argv.includes('--check');
const STATE = join(ROOT, 'scripts/pacc-state.json');
const APPLIED = join(ROOT, 'scripts/pacc-applied.json');

const SVP_TEXT = 'التقديم على الفحص المهني (SVP) واجتيازه، ويشمل الامتحان النظري عند انطباقه.';
const HOUSEHOLD = ['H911101', 'H531102', 'H531101', 'H914105', '541403', 'H541403'];
const HAS_VERIFICATION = /SVP|QVP|الفحص المهني|التحقق المهني|الاعتماد المهني|التخصصات الصحية/;
const NO_NEED_NOTE = /لا تتطلب اعتماد/;

if (!existsSync(STATE)) { console.log('pacc-apply: no scripts/pacc-state.json yet (run npm run pacc) — nothing to do'); process.exit(0); }
const state = JSON.parse(readFileSync(STATE, 'utf8'));
const codes = state.codes || {};
const applied = existsSync(APPLIED) ? JSON.parse(readFileSync(APPLIED, 'utf8')) : [];
const jsonPath = join(PUB, 'professions.json');
const site = JSON.parse(readFileSync(jsonPath, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

// where the SVP line goes: after the work contract / practice certificate (as in the 17 SVP professions), else before
// the authorization, else at the end
function svpIndex(list) {
  let at = -1;
  list.forEach((t, i) => { if (/^عقد عمل مصدق|^أصل شهادة مزاولة المهنة/.test(t)) at = i + 1; });
  if (at < 0) { const a = list.findIndex((t) => /^عمل تفويض/.test(t)); at = a >= 0 ? a : list.length; }
  return at;
}

const arCount = (n) => `${n} ${n >= 3 && n <= 10 ? 'أوراق' : 'ورقة'}`;

function patchPage(p) {
  const file = join(PUB, 'p', `${p.slug}.html`);
  if (!existsSync(file)) return 'no page';
  let s = readFileSync(file, 'utf8');
  if (s.includes(SVP_TEXT)) return 'page already has SVP';
  const name = p.profession_name_ar || p.name_ar;

  // 1) the list: clone the item after which SVP goes, put the SVP text in it, then renumber
  const items = [...s.matchAll(/<li class="(?:sd-doc|bg-white border[^"]*)">[\s\S]*?<\/li>/g)];
  if (!items.length) return 'list not found';
  let after = -1;
  items.forEach((m, i) => { if (/عقد عمل مصدق|أصل شهادة مزاولة المهنة/.test(m[0])) after = i; });
  let insertAt; let model;
  if (after >= 0) { model = items[after]; insertAt = model.index + model[0].length; }
  else {
    const a = items.findIndex((m) => /عمل تفويض/.test(m[0]));
    model = items[a >= 0 ? a : items.length - 1];
    insertAt = a >= 0 ? model.index : model.index + model[0].length;
  }
  const li = model[0]
    .replace(/<div class="sd-doc-meta"[\s\S]*?<\/div>(?=<\/li>)/, '')
    .replace(/(<span class="(?:flex-1[^"]*)">)[\s\S]*?(<\/span>)/, `$1${SVP_TEXT}$2`);
  s = s.slice(0, insertAt) + li + s.slice(insertAt);
  // renumber inside the list that holds the items
  const listStart = s.lastIndexOf('<ul', items[0].index);
  const listEnd = s.indexOf('</ul>', insertAt);
  let n = 0;
  const list = s.slice(listStart, listEnd).replace(/(<span class="(?:sd-doc-num|flex-shrink-0 w-8 h-8[^"]*)">)\d+(<\/span>)/g, (_, a, b) => `${a}${++n}${b}`);
  s = s.slice(0, listStart) + list + s.slice(listEnd);
  s = s.replace(/(<small>عدد المستندات في القائمة<\/small><b class="sd-num">)\d+(<\/b>)/, `$1${n}$2`);

  // 2) the «لا تتطلب اعتماداً مهنياً» notes
  s = s.replace(/<!-- sd-prof-note -->[\s\S]*?<!-- \/sd-prof-note -->/g, (m) => (NO_NEED_NOTE.test(m) ? '' : m));
  s = s.replace(/<p class="text-sm text-blue-900 mb-2">(?:(?!<\/p>)[\s\S])*?لا تتطلب اعتماد[\s\S]*?<\/p>/g, '');

  // 3) the FAQ (JSON-LD and the visible answers)
  const oldQ = `هل يحتاج ${name} إلى تحقق أو فحص مهني؟`;
  const oldA = `لا يظهر في قائمة أوراق مهنة ${name} حاليًا التحقق المهني (QVP) ولا الفحص المهني (SVP). قد يتغير ذلك حسب تحديثات الأنظمة السعودية، ويؤكده المكتب.`;
  const newQ = `هل يحتاج ${name} إلى الفحص المهني (SVP)؟`;
  const newA = `نعم. يظهر في قائمة أوراق مهنة ${name} التقديم على الفحص المهني (SVP) واجتيازه، ويشمل الامتحان النظري عند انطباقه، وهو الإجراء الخاص بالمهن التي مؤهلها الثانوية العامة أو أقل. فعّلته منصة الاعتماد المهني لهذه المهنة للمقيمين في الأردن.`;
  s = s.split(oldQ).join(newQ).split(oldA).join(newA);
  s = s.replace(/(تشمل أوراق مهنة [^"<]*? للأردني \()(\d+) (?:أوراق|ورقة)(\): [^"<]*?)، عقد العمل،/g,
    (_, a, k, b) => `${a}${arCount(Number(k) + 1)}${b}، عقد العمل، الفحص المهني (SVP)،`);

  if (!CHECK) writeFileSync(file, s);
  return 'page updated';
}

const added = []; const pending = []; const flagged = [];
for (const p of site) {
  const c = String(p.code);
  const st = codes[c];
  if (!st) continue;
  const reqs = p.requirements || [];
  const hasSvp = reqs.some((t) => /SVP|الفحص المهني/.test(t));
  if (!st.svpJO && !st.svpSY && hasSvp && applied.some((a) => a.code === c)) flagged.push(`${c} ${p.profession_name_ar}`);
  if (!st.svpJO || st.qvp || p.no_official_code || HOUSEHOLD.includes(c)) continue;
  if (reqs.some((t) => HAS_VERIFICATION.test(t))) {
    // the data already has it: make sure the static page has it too (a page left behind by an earlier run)
    if (hasSvp && applied.some((a) => a.code === c)) { const r = patchPage(p); if (r === 'page updated') added.push(`${c} ${p.profession_name_ar} (page)`); }
    continue;
  }
  pending.push(`${c} ${p.profession_name_ar}`);
  if (CHECK) continue;
  reqs.splice(svpIndex(reqs), 0, SVP_TEXT);
  p.requirements = reqs;
  if (p.note && NO_NEED_NOTE.test(p.note)) delete p.note;
  delete p.pacc_inactive_jo;
  const r = patchPage(p);
  added.push(`${c} ${p.profession_name_ar} (${r})`);
  if (!applied.some((a) => a.code === c)) applied.push({ code: c, name: p.profession_name_ar, svp_active_jo_since: today });
}

if (CHECK) {
  console.log(`pacc-apply --check: ${pending.length} profession(s) to update`);
  pending.forEach((x) => console.log('  + ' + x));
  flagged.forEach((x) => console.log('  ? SVP no longer active (owner decides): ' + x));
  process.exit(pending.length ? 1 : 0);
}
if (added.length) {
  writeFileSync(jsonPath, JSON.stringify(site, null, 1));
  writeFileSync(APPLIED, JSON.stringify(applied, null, 1) + '\n');
}
console.log(`pacc-apply: SVP added to ${added.length} profession(s) (PACC state ${state.checked})`);
added.forEach((x) => console.log('  + ' + x));
flagged.forEach((x) => console.log('  ? SVP no longer active in PACC — kept, the owner decides: ' + x));
