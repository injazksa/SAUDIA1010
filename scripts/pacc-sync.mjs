// Compare the site's professions with the official lists of the Saudi Professional Accreditation platform (pacc.sa).
// QVP list: https://api.pacc.sa/qvp/api/v1/external/occupations
// SVP list: https://svp-international-api.pacc.sa/api/v1/web_service/international_occupations (activeIn = countries)
// Run: node scripts/pacc-sync.mjs        → prints a report and saves scripts/pacc-state.json
// Reads only; it changes no profession. A change it reports is reviewed by the owner before any edit.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STATE = join(ROOT, 'scripts', 'pacc-state.json');
const COUNTRY = 'JOR'; // the office's applicants reside in Jordan (Syrians: SYR is checked too)

async function all(base) {
  const out = [];
  for (let page = 1; ; page += 1) {
    const r = await fetch(`${base}?page=${page}&limit=100`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (page > 60) throw new Error(`${base} → too many pages`);
    if (!r.ok) throw new Error(`${base} → HTTP ${r.status}`);
    const d = await r.json();
    out.push(...d.data);
    if (!d.data.length || out.length >= d.count) return out;
  }
}

const qvp = await all('https://api.pacc.sa/qvp/api/v1/external/occupations');
const svp = await all('https://svp-international-api.pacc.sa/api/v1/web_service/international_occupations');
const Q = new Map(qvp.map((x) => [String(x.key), x]));
const S = new Map(svp.map((x) => [String(x.key), x]));
// a short or broken answer from pacc.sa must not replace the committed state (the build then keeps it)
if (qvp.length < 1000 || svp.length < 1000) throw new Error(`pacc.sa answered with too few occupations (QVP ${qvp.length}, SVP ${svp.length})`);
const site = JSON.parse(readFileSync(join(ROOT, 'frontend/public/professions.json'), 'utf8'));

const has = (p, re) => (p.requirements || []).some((r) => re.test(r));
const now = {};
const report = { qvpMismatch: [], svpNowActive: [], svpNoLongerActive: [] };
for (const p of site) {
  const c = String(p.code);
  const s = S.get(c);
  const state = {
    qvp: Q.has(c),
    svpJO: Boolean(s && s.activeIn?.includes(COUNTRY)),
    svpSY: Boolean(s && s.activeIn?.includes('SYR')),
  };
  now[c] = state;
  const siteQ = has(p, /QVP|التحقق المهني/);
  const siteS = has(p, /SVP|الفحص المهني/);
  if (state.qvp && !siteQ && !Q.get(c).isHealthSector) report.qvpMismatch.push(`${c} ${p.profession_name_ar}: PACC = QVP, site has no QVP`);
  if (state.svpJO && !siteS && !state.qvp && !p.no_official_code) report.svpNowActive.push(`${c} ${p.profession_name_ar}: SVP active for Jordan, site has no SVP`);
  if (!state.svpJO && !state.svpSY && siteS) report.svpNoLongerActive.push(`${c} ${p.profession_name_ar}: SVP not active for Jordan/Syria, site still asks for it`);
}

const prev = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')).codes || {} : {};
const changed = Object.entries(now)
  .filter(([c, v]) => prev[c] && JSON.stringify(prev[c]) !== JSON.stringify(v))
  .map(([c, v]) => `${c}: ${JSON.stringify(prev[c])} → ${JSON.stringify(v)}`);

writeFileSync(STATE, JSON.stringify({ checked: new Date().toISOString().slice(0, 10), qvp: qvp.length, svp: svp.length, codes: now }, null, 1) + '\n');
console.log(`pacc-sync: QVP ${qvp.length} · SVP ${svp.length} · site ${site.length}`);
console.log(`changed since last check: ${changed.length}`);
changed.forEach((x) => console.log('  ~ ' + x));
for (const [k, v] of Object.entries(report)) {
  console.log(`${k}: ${v.length}`);
  v.forEach((x) => console.log('  ! ' + x));
}

// ── Snapshot for the in-site checker (/saudi-professional-accreditation-check/): data/pacc.json
// Same rules as pacc.sa: QVP = active in every country; health-sector QVP → Saudi Commission for Health Specialties;
// SVP = active only in the countries of activeIn. Checked 2026-12-20 against the owner's export of pacc.sa for Jordan: 2565 occupations, 0 differences.
const countries = await (await fetch('https://api.pacc.sa/qvp/api/v1/candidate/countries', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })).json();
if (!Array.isArray(countries) || countries.length < 100) throw new Error('pacc.sa countries list is incomplete');
const FIRST = ['JOR', 'SYR', 'EGY', 'IRQ', 'YEM', 'LBN', 'PSE', 'SDN', 'IND', 'PAK', 'BGD', 'PHL'];
const cList = countries
  .filter((c) => c.iso3code && c.countryNameArabic)
  .map((c) => [c.iso3code, c.countryNameArabic.trim(), c.countryNameEnglish.trim()])
  .sort((a, b) => {
    const ia = FIRST.indexOf(a[0]); const ib = FIRST.indexOf(b[0]);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a[1].localeCompare(b[1], 'ar');
  });
const cIdx = new Map(cList.map((c, i) => [c[0], i]));
const occ = [];
for (const x of qvp) occ.push([String(x.key), x.name.arabic.trim(), x.name.english.trim(), x.isHealthSector ? 'h' : x.isEngineeringSector ? 'e' : 'q']);
for (const x of svp) {
  if (String(x.key).length < 6) continue; // keys 1–27 are PACC's internal numbers, not occupation codes (6- and 7-digit codes are both searchable on pacc.sa)
  occ.push([String(x.key), x.name.arabic.trim(), x.name.english.trim(), 's', (x.activeIn || []).map((k) => cIdx.get(k)).filter((i) => i !== undefined).sort((a, b) => a - b)]);
}
const pages = {}; const alias = {};
for (const p of site) {
  const c = String(p.code);
  if (!p.slug || p.no_official_code || !/^\d{6}$/.test(c)) continue;
  pages[c] = p.slug;
  const inPacc = Q.has(c) || S.has(c);
  if (!inPacc || (Q.get(c)?.name.arabic.trim() ?? S.get(c)?.name.arabic.trim()) !== p.profession_name_ar.trim()) alias[c] = p.profession_name_ar.trim();
}
const EXCLUDED = new Set(JSON.parse(readFileSync(join(ROOT, 'scripts/excluded-codes.json'), 'utf8')).codes); // owner 2026-12-22: not listed on the site
for (let i = occ.length - 1; i >= 0; i--) if (EXCLUDED.has(occ[i][0])) occ.splice(i, 1);
for (const c of EXCLUDED) { delete pages[c]; delete alias[c]; }
const snap = { updated: new Date().toISOString().slice(0, 10), source: 'https://pacc.sa/', countries: cList, occ, pages, alias };
writeFileSync(join(ROOT, 'frontend/public/data/pacc.json'), JSON.stringify(snap) + '\n');
console.log(`data/pacc.json: ${occ.length} occupations · ${cList.length} countries · ${Object.keys(pages).length} site pages`);
