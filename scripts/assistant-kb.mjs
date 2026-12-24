// Owner-approved 2026-12-19 («المساعد»): the knowledge file of the on-site assistant, built from the site itself so the
// assistant never says anything the pages do not say. Nothing is typed twice:
//   · every FAQ answer, with its page, from each page's FAQ structured data (kept equal to the visible text)
//   · every profession: title, code, its static page, and its fee category (the same SD_calcCategory the site uses)
//   · the fee table from js/prices.js
// Written to frontend/public/data/assistant-kb.json; the browser loads it only when a visitor opens the assistant.
// Usage: node scripts/assistant-kb.mjs [--check]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(REPO, 'frontend', 'public');
const OUT = path.join(PUB, 'data', 'assistant-kb.json');
const CHECK = process.argv.includes('--check');

// ── the site's own logic (category + prices), run as-is
const noop = () => {}; const el = new Proxy(function () {}, { get: () => el, apply: () => el });
const ctx = { console: { log: noop, warn: noop, error: noop }, setTimeout: noop, clearTimeout: noop, URLSearchParams,
  document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], readyState: 'loading', createElement: () => el, body: el },
  localStorage: { getItem: () => null, setItem: noop }, navigator: {}, location: { search: '', href: '' }, fetch: () => new Promise(() => {}) };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(PUB, 'professions.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(PUB, 'js', 'prices.js'), 'utf8'), ctx);
const P = ctx.SD_PRICES;

// ── pages: FAQ + title
const dec = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(d, e.name);
  if (e.isDirectory()) return ['p', 'node_modules', 'vendor', 'images', 'tests', 'admin'].includes(e.name) ? [] : walk(f);
  return e.name.endsWith('.html') ? [f] : [];
});
const faqs = []; const seen = new Set(); const pages = [];
for (const f of walk(PUB).sort()) {
  const html = fs.readFileSync(f, 'utf8');
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue;
  const rel = path.relative(PUB, f).split(path.sep).join('/');
  const url = '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const title = dec(((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*\|.*$/, '').trim());
  const en = rel.startsWith('en/');
  if (title) pages.push([url, title, en ? 1 : 0]);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    const nodes = (j['@graph'] || [j]).filter((n) => n && n['@type'] === 'FAQPage');
    for (const n of nodes) for (const q of n.mainEntity || []) {
      const name = String(q.name || '').trim(); const a = String((q.acceptedAnswer || {}).text || '').replace(/<[^>]+>/g, '').trim();
      if (!name || !a) continue;
      const key = name.replace(/\s+/g, ' ');
      if (seen.has(key)) continue; seen.add(key);
      faqs.push([name, a, url, en ? 1 : 0]);
    }
  }
}

// ── professions
const data = JSON.parse(fs.readFileSync(path.join(PUB, 'professions.json'), 'utf8'));
const list = Array.isArray(data) ? data : data.professions;
// official HRSD English titles (data/en-occupations.json) first, so the assistant understands questions in English
const ENOCC = new Map((JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'en-occupations.json'), 'utf8')).occupations || []).map((o) => [String(o.c), String(o.n || '')]));
const pfiles = new Set(fs.readdirSync(path.join(PUB, 'p')));
const profs = []; const rev = []; const conf = [];
for (const p of list) {
  const name = String(p.profession_name_ar || p.name_ar || '').trim(); const code = String(p.code || '').trim();
  if (!name || !/^(?:\d{6,7}|H\d{6})$/.test(code)) continue;
  const file = name.replace(/\s+/g, '-') + '-' + code + '.html';
  let cat = ''; try { cat = ctx.SD_calcCategory(p); } catch {}
  const row = [name, code, pfiles.has(file) ? file.slice(0, -5) : '', cat, (ENOCC.get(code) || String(p.name_en_verified || (p.en_review ? '' : (p.name_en || p.profession_name_en || '')))).trim().replace(/\bManger\b/g, 'Manager')];
  // 2026-12-21: the office's other names for the same profession («عامل مستودع» = عامل مخزن 933402)
  const al = (p.aliases || []).map((a) => String(a).trim()).filter((a) => a && a !== name);
  if (al.length) row.push(al);
  profs.push(row);
  // review 2026-12-22: codes the office still has to confirm (needs_office_review) — the assistant says so and never presents them as settled
  if (p.needs_office_review) rev.push(code);
  // a template whose category differs from the record's own (نحات 8151115): an open conflict, never presented as settled
  if (p.category_from_template && p.category_from_template !== p.category) conf.push(code);
}

const prices = { work: Object.fromEntries(Object.entries(P.workVisa).map(([k, v]) => [k, [v.min, v.max, v.label]])),
  qvp: P.qvp, svp: P.labourExam, eng: P.engineerCertificates, medical: P.medicalExam, wafid: P.appointmentBooking, vaccine: P.meningitisVaccine, other: P.otherVisas };

// owner 2026-12-22: the classification counts, from the platform's own list for Jordan (the same numbers as the
// classification page): [QVP, SVP active in Jordan, SVP not yet active, health (SCFHS), total codes, list date]
const PACC = JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'pacc.json'), 'utf8'));
const JOR = PACC.countries.findIndex((c) => (Array.isArray(c) ? c[0] : c.code || c) === 'JOR');
// one code per profession: a code the list repeats (e.g. 532101, health and SVP) counts once, health first, as on the page
const byCode = new Map(); for (const o of PACC.occ) if (!byCode.has(o[0]) || o[3] === 'h') byCode.set(o[0], o);
const cls = [0, 0, 0, 0, byCode.size, PACC.updated || ''];
for (const o of byCode.values()) {
  if (o[3] === 'q' || o[3] === 'e') cls[0]++;
  else if (o[3] === 'h') cls[3]++;
  else if (o[3] === 's') (Array.isArray(o[4]) && o[4].includes(JOR) ? cls[1]++ : cls[2]++);
}
const kb = { v: 1, prices, pages, faqs, profs, cls, rev, conf };

// ── every page's text, section by section (owner 2026-12-19: «يكون عنده إلمام كامل بالمنصة» — blogs, privacy,
// terms, disclaimer, all service pages, Arabic and English), loaded by the assistant only when no fixed answer fits.
const PAGES_OUT = path.join(PUB, 'data', 'assistant-pages.json');
const strip = (h) => dec(h.replace(/<(script|style|svg|noscript|template|form|button|select)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|div|td|th|dd|dt|tr)>/gi, ' ¶ ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/( ¶ ?)+/g, ' ¶ ').trim();
const ptitles = []; const secs = []; const cover = {}; const skipped = [];
for (const f of walk(PUB).sort()) {
  const rel = path.relative(PUB, f).split(path.sep).join('/');
  if (/^(404|offline|blog-post|google-site-verification[^/]*)\.html$/.test(rel)) { skipped.push([rel, 'صفحة نظام (خطأ / بلا اتصال / قالب / تحقق جوجل)']); continue; }
  let html = fs.readFileSync(f, 'utf8');
  const url = '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const title = dec(((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*\|.*$/, '').trim()) || url;
  html = html.replace(/<(header|footer|nav|aside)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<div[^>]+id="sd-(header|footer)[^"]*"[\s\S]*?<\/div>/gi, ' ');
  const body = (html.match(/<main\b[\s\S]*<\/main>/i) || html.match(/<body\b[\s\S]*<\/body>/i) || [''])[0];
  const pi = ptitles.length; ptitles.push([url, title, rel.startsWith('en/') ? 1 : 0]);
  // review 2026-12-22: each section keeps the anchor a link can open — the heading's own id, else the nearest id above it
  // inside the same block (section / div / article / details), so the assistant opens the right place, not the page top
  const heads = [...body.matchAll(/<h[1-3]\b([^>]*)>/gi)];
  const anchorAt = (k) => {
    const own = (heads[k - 1][1].match(/\bid="([^"]+)"/) || [])[1]; if (own) return own;
    const before = body.slice(Math.max(0, heads[k - 1].index - 1500), heads[k - 1].index);
    const ids = [...before.matchAll(/<(?:section|div|article|details|aside)\b[^>]*\bid="([A-Za-z][\w-]*)"/g)];
    return ids.length ? ids[ids.length - 1][1] : '';
  };
  const parts = body.split(/<h[1-3]\b[^>]*>/i);
  for (let i = 1; i < parts.length; i++) {
    const end = parts[i].search(/<\/h[1-3]>/i); if (end < 0) continue;
    const head = strip(parts[i].slice(0, end)).replace(/ ¶ /g, ' ').trim();
    let text = strip(parts[i].slice(end)).replace(/^¶ |¶$/g, '').trim();
    if (!head || text.replace(/¶/g, '').length < 40) continue;
    text = text.replace(/¶(\s*¶)+/g, '¶').split('¶').map((t) => t.trim()).filter((t) => t.length > 1).join(' ¶ ');
    const anc = anchorAt(i);
    for (let k = 0; k < text.length && k < 2400; k += 900) secs.push([pi, head.slice(0, 140), text.slice(k, k + 900), anc]);
    cover[pi] = cover[pi] || { s: 0, a: 0 }; cover[pi].s++; if (anc) cover[pi].a++;
  }
}
const pagesJson = JSON.stringify({ v: 1, p: ptitles, s: secs });
const json = JSON.stringify(kb);
const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
const oldP = fs.existsSync(PAGES_OUT) ? fs.readFileSync(PAGES_OUT, 'utf8') : '';
if (CHECK && oldP !== pagesJson) { console.log('assistant-kb: OUT OF DATE: data/assistant-pages.json (run npm run build)'); process.exit(1); }
if (!CHECK && oldP !== pagesJson) fs.writeFileSync(PAGES_OUT, pagesJson);
// coverage log (docs/, outside the published folder): what the assistant took from each page, and what it left out and why
if (!CHECK) {
  const fq = {}; faqs.forEach((q) => { fq[q[2]] = (fq[q[2]] || 0) + 1; });
  const rows = ptitles.map(([u, t, en], i) => `| ${u} | ${en ? 'EN' : 'AR'} | ${t.replace(/\|/g, '/')} | ${(cover[i] || {}).s || 0} | ${(cover[i] || {}).a || 0} | ${fq[u] || 0} |`);
  const md = `# سجل تغطية مساعد Saudia Visa\n\nيُولَّد تلقائيًا مع كل بناء (scripts/assistant-kb.mjs). لا يُنشر.\n\n` +
    `- الصفحات المفهرسة: ${ptitles.length} · المقاطع: ${secs.length} · مقاطع بمرساة: ${secs.filter((x) => x[3]).length} · أسئلة شائعة: ${faqs.length} · مهن: ${profs.length}\n` +
    `- مستبعد عمدًا: صفحات المهن المفردة /p/ (المساعد يأخذها من بيانات المهن نفسها وأداة الأوراق، لا من نص الصفحة)، ومجلدات vendor/images/tests/admin، ` +
    `والأسئلة الشائعة لصفحات noindex، وملفات البيانات الخام والنسخ الاحتياطية والتقارير والأسرار (غير موجودة في مجلد النشر أصلًا).\n\n` +
    `## صفحات نظام مستبعدة\n${skipped.map((x) => `- ${x[0]} — ${x[1]}`).join('\n')}\n\n` +
    `## كل صفحة\n| الرابط | اللغة | العنوان | مقاطع | بمرساة | أسئلة شائعة |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
  fs.writeFileSync(path.join(REPO, 'docs', 'assistant-coverage-AR.md'), md);
}
console.log(`assistant-pages: ${ptitles.length} pages · ${secs.length} sections · ${(pagesJson.length / 1024).toFixed(0)} KB`);
if (CHECK) {
  if (old !== json) { console.log('assistant-kb: OUT OF DATE: data/assistant-kb.json (run npm run build)'); process.exit(1); }
  console.log(`assistant-kb: up to date (${faqs.length} answers · ${profs.length} professions)`);
} else {
  if (old !== json) fs.writeFileSync(OUT, json);
  console.log(`assistant-kb: ${faqs.length} answers · ${profs.length} professions · ${pages.length} pages · ${(json.length / 1024).toFixed(0)} KB`);
}
