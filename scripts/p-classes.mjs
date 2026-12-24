#!/usr/bin/env node
// scripts/p-classes.mjs — builds /saudi-professions-classification/ (تصنيف المهن) from professions.json.
// Owner 2026-12-22: one page that sorts every profession by what it needs — university degree or school
// certificate, professional verification (QVP), professional exam (SVP), Saudi Commission for Health
// Specialties, practice licence, Jordan Engineers Association, no experience — so a client or a company can
// find a suitable profession. Data comes only from the requirements the site already shows (Jordanian file);
// the page is rebuilt by `npm run build` and verified by `npm run check` (--check), so it never drifts.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'public');
const OUT_DIR = join(ROOT, 'saudi-professions-classification');
const OUT = join(OUT_DIR, 'index.html');
const TPL = join(ROOT, 'saudi-professional-accreditation-check', 'index.html');
const URL = 'https://saudia-visa.com/saudi-professions-classification/';
const check = process.argv.includes('--check');

const L = JSON.parse(readFileSync(join(ROOT, 'professions.json'), 'utf8'));
// official status for Jordan from the Professional Accreditation platform (data/pacc.json, refreshed by pacc-sync at every build)
const PACC = JSON.parse(readFileSync(join(ROOT, 'data', 'pacc.json'), 'utf8'));
const JOR = PACC.countries.findIndex((c) => c[0] === 'JOR');
const OFF = new Map();
for (const o of PACC.occ) {
  const k = o[3] === 'h' ? 'scfhs' : (o[3] === 'q' || o[3] === 'e') ? 'qvp' : o[3] === 's' ? ((o[4] || []).includes(JOR) ? 'svp' : 'svpno') : '';
  if (k && !OFF.has(o[0])) OFF.set(o[0], k);
}
const pages = new Set(readdirSync(join(ROOT, 'p')));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- classify (only from the items the site prints for the Jordanian applicant) ----
const T = {
  uni: { ar: 'شهادة جامعية', long: 'مهن تحتاج شهادة جامعية', en: 'University degree' },
  school: { ar: 'بدون شهادة جامعية', long: 'مهن بدون شهادة جامعية (شهادة مدرسية أو ثانوية)', en: 'No university degree' },
  noexp: { ar: 'بدون خبرة', long: 'مهن لا يُطلب فيها شهادة خبرة', en: 'No experience letter' },
  qvp: { ar: 'تحقق مهني QVP', long: 'مهن تحتاج التحقق المهني (QVP)', en: 'Professional verification' },
  svp: { ar: 'فحص مهني SVP مفعّل', long: 'مهن مفعّل لها الفحص المهني (SVP) في الأردن', en: 'SVP active' },
  svpno: { ar: 'SVP غير مفعّل بعد', long: 'مهن ضمن الفحص المهني لكنه لم يُفعّل بعد في الأردن', en: 'SVP not active yet' },
  scfhs: { ar: 'هيئة التخصصات الصحية', long: 'مهن صحية عن طريق الهيئة السعودية للتخصصات الصحية', en: 'Health specialties' },
  prac: { ar: 'مزاولة مهنة', long: 'مهن تحتاج شهادة مزاولة مهنة', en: 'Practice licence' },
  eng: { ar: 'نقابة المهندسين', long: 'مهن تحتاج عضوية ومزاولة نقابة المهندسين', en: 'Engineers Association' },
};
const ORDER = ['school', 'uni', 'noexp', 'qvp', 'svp', 'svpno', 'scfhs', 'prac', 'eng'];
const rows = [];
const count = Object.fromEntries(ORDER.map((k) => [k, 0]));
for (const p of L) {
  const code = String(p.code || ''); if (!/^\d{6,7}$/.test(code)) continue;
  const R = (p.requirements || []).join(' ');
  const t = [];
  if (/الشهادة الجامعية/.test(R)) t.push('uni');
  else if (/الشهادة المدرسية|الثانوية العامة/.test(R)) t.push('school');
  if (!/خبرة/.test(R) && (t.includes('uni') || t.includes('school'))) t.push('noexp');
  // QVP / SVP / health: the platform's official status when the code is listed there, else the office's items
  const off = OFF.get(code);
  // only the platform's own list for Jordan (a code that is not on it gets no QVP / SVP / health tag here)
  if (off) t.push(off);
  if (/مزاولة المهنة|مزاولة مهنة/.test(R) && !/نقابة المهندسين/.test(R)) t.push('prac');
  if (/نقابة المهندسين/.test(R)) t.push('eng');
  t.forEach((k) => count[k]++);
  const slug = p.slug || `${String(p.name_ar).trim().replace(/\s+/g, '-')}-${code}`;
  rows.push({ code, name: String(p.name_ar).trim().replace(/\s+/g, ' '), href: pages.has(slug + '.html') ? `/p/${slug}.html` : `/professions.html?search=${code}`, t });
}
rows.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
const N = rows.length;

// ---- page pieces from the template (header, menu, footer stay identical to the site) ----
const tpl = readFileSync(TPL, 'utf8').replace(/href="#start"/g, 'href="/#contact"'); // 2026-12-24: this page has no «start» section, so its contact buttons go to the office's contact section
// head assets (fonts, design-system CSS, PWA tags): everything after the template's last JSON-LD block
const headAssets = tpl.slice(tpl.lastIndexOf('</script>', tpl.indexOf('</head>')) + 9, tpl.indexOf('</head>')).trim();
const bodyStart = tpl.slice(tpl.indexOf('<body'), tpl.indexOf('<main'));
let tail = tpl.slice(tpl.indexOf('</main>'));
tail = tail.replace(/\n?<script src="\/js\/sd-pacc-check\.js[^"]*" defer><\/script>/, '');
const ICON = {
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
};

const FAQ = [
  ['ما هي مهن تأشيرة العمل للسعودية التي لا تحتاج شهادة جامعية؟', `حسب ملفات مكتبنا للمتقدم الأردني، يوجد ${count.school} مهنة تكفي فيها الشهادة المدرسية أو الثانوية العامة، مثل كثير من المهن الحرفية والعمالية والخدمية. اختر «بدون شهادة جامعية» في الجدول أعلاه لعرضها كلها، ثم افتح المهنة لترى أوراقها كاملة.`],
  ['هل يوجد مهن لا تحتاج شهادة خبرة؟', `نعم، ${count.noexp} مهنة لا يظهر في أوراقها بند شهادة خبرة. لكن انتبه: إذا كانت المهنة تحتاج التحقق المهني (QVP) فقد تُطلب خبرة سنتين بنفس المسمى، وإذا كانت تحتاج الفحص المهني (SVP) فيجب اجتياز الامتحان.`],
  ['ما الفرق بين التحقق المهني QVP والفحص المهني SVP؟', 'التحقق المهني (QVP) تحقق من المؤهل والخبرة عبر منصة الاعتماد المهني، ويخص غالبًا المهن الجامعية والفنية. الفحص المهني (SVP) امتحان عملي أو نظري للمهن الحرفية والمهارية في مركز معتمد. بعض المهن لا تحتاج أيًّا منهما.'],
  ['ما المهن التي تتبع الهيئة السعودية للتخصصات الصحية؟', `المهن الصحية مثل الأطباء والممرضين والفنيين الصحيين (${count.scfhs} مهنة في ملفاتنا) تمر عبر الهيئة السعودية للتخصصات الصحية ومنصة ممارس بلس بدل الاعتماد المهني.`],
  ['ما المهن التي تحتاج شهادة مزاولة مهنة؟', `${count.prac} مهنة، مثل الميكانيكي والحلاق ومصفف الشعر والطاهي ورئيس الطهاة، تحتاج أصل شهادة مزاولة المهنة مع صورة عنها، مختومة من وزارة الأشغال العامة والإسكان ثم وزارة الخارجية الأردنية. أما المهن الهندسية فتحتاج عضوية ومزاولة من نقابة المهندسين الأردنية.`],
  ['هل يختلف التصنيف للسوريين أو للجنسيات الأخرى؟', 'هذا التصنيف حسب ملف المتقدم الأردني. السوري يحتاج حاليًا شهادة بكالوريوس كحد أدنى (والماجستير والدكتوراه مقبولة) مع خبرة بعد التخرج، فلا تناسبه مهن الشهادة المدرسية. الجنسيات الأخرى قد تختلف أوراقها حسب بلد الإقامة؛ اختر جنسيتك في صفحة المهن لترى أوراقك.'],
  ['هل التحقق المهني والفحص المهني ثابتان لكل مهنة؟', `لا. في قائمة منصة الاعتماد المهني للأردن ${count.svp} مهنة مفعّل لها الفحص المهني (SVP) حاليًا، و${count.svpno} مهنة ضمن الفحص المهني لكنه لم يُفعّل بعد، فلا يُطلب الامتحان لها الآن. المنصة قد تفعّل أي مهنة في أي وقت؛ نحدّث قائمتنا من المنصة تلقائيًا، وتقدر تتأكد بنفسك من pacc.sa، ونراجع مهنتك معك قبل التقديم.`],
  ['هل أختار أسهل مهنة في الأوراق؟', 'لا. المهنة في التأشيرة يجب أن تطابق نشاط الشركة في السعودية وطبيعة عمل الموظف الفعلي. مهنة بدون شهادة أو بدون خبرة لا تناسب إذا كانت خارج مجال الشركة، فنراجع المسمى معكم قبل إصدار التأشيرة.'],
  ['كيف أختار مهنة مناسبة لموظف عند شركة سعودية؟', 'ابدأ من مؤهل الموظف: جامعي أو مدرسي، ثم خبرته بعد التخرج، ثم هل المهنة تحتاج تحقق أو فحص مهني. إذا كنتم شركة، تواصلوا معنا ونساعدكم في اختيار المسمى الأنسب قبل إصدار التأشيرة.'],
];

const head = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>تصنيف مهن تأشيرة العمل للسعودية: بدون شهادة، QVP وSVP | السعودية فيزا</title>
<meta name="description" content="${N} مهنة لتأشيرة العمل للسعودية مصنفة: بدون شهادة جامعية، بدون خبرة، التحقق المهني QVP، الفحص المهني SVP، الهيئة الصحية ومزاولة المهنة.">
<!-- generated by scripts/p-classes.mjs from professions.json — edit the script, not this file -->
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<link rel="canonical" href="${URL}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_JO">
<meta property="og:site_name" content="Saudia Visa">
<meta property="og:title" content="تصنيف مهن تأشيرة العمل للسعودية">
<meta property="og:description" content="اعرف أي المهن لا تحتاج شهادة جامعية أو خبرة، وأيها تحتاج التحقق المهني أو الفحص المهني أو الهيئة الصحية.">
<meta property="og:url" content="${URL}">
<meta property="og:image" content="https://saudia-visa.com/images/og/og-classification.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://saudia-visa.com/images/og/og-classification.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/logo-192.png">
<style>
.pk-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (min-width:760px){.pk-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
.pk-card span,.pk-tags em{font-family:var(--sd-kufi);font-weight:600}
.pk-card{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:start;font:inherit;background:#fff;border:1px solid #E7EBF1;border-radius:14px;padding:12px 14px;cursor:pointer;color:#1B2A41;transition:border-color .15s,box-shadow .15s}
.pk-card:hover{border-color:#C9D3E0}
.pk-card[aria-pressed=true]{border-color:#C9A35E;box-shadow:0 0 0 2px rgba(201,163,94,.28);background:#F6F8FB}
.pk-card b{font-size:22px;font-weight:800;color:#1B2A41;line-height:1.2}
.pk-card span{font-size:13px;font-weight:700}
.pk-card small{font-size:11.5px;color:#5B6B85}
.pk-card small,.pk-list i{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
@media (max-width:640px){.pk-cards{gap:8px}.pk-card{flex-direction:row;align-items:center;gap:8px;padding:9px 11px;border-radius:12px}.pk-card b{font-size:17px;min-width:2.6em}.pk-card span{font-size:12.5px;line-height:1.35}.pk-card small{display:none}}
.pk-fit{display:grid;gap:4px;padding:12px 16px;border-radius:14px;background:#F4F6F9;border:1px solid #E7EBF1;border-inline-start:4px solid #C9A35E}
.pk-fit b{font-family:var(--sd-kufi);font-size:14.5px;color:#1B2A41}
.pk-fit p{margin:0;font-size:14px;line-height:1.8;color:#34496E}
.pk-tool{background:#fff;border:1px solid #E7EBF1;border-radius:18px;padding:16px;box-shadow:0 10px 30px rgba(27,42,65,.06)}
.pk-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
.pk-q{position:relative;flex:1 1 240px}
.pk-q svg{position:absolute;inset-inline-start:12px;top:50%;width:18px;height:18px;transform:translateY(-50%);color:#5B6B85}
.pk-q input{width:100%;height:46px;border:1px solid #CBD3DF;border-radius:12px;padding-inline:40px 12px;font:inherit;font-size:16px;color:#1B2A41;background:#fff}
body.sd .pk-q input:focus-visible{outline:none;border-color:#C9A35E;box-shadow:0 0 0 3px rgba(201,163,94,.25)}
.pk-count{font-size:13px;color:#5B6B85}
.pk-count b{color:#1B2A41}
.pk-clear{font:inherit;font-size:13px;border:1px solid #E7EBF1;background:#fff;color:#34496E;border-radius:999px;padding:4px 12px;cursor:pointer}
.pk-list{list-style:none;margin:0;padding:0;display:grid;gap:0}
.pk-list li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:10px 4px;border-bottom:1px solid #E7EBF1;content-visibility:auto;contain-intrinsic-size:auto 44px}
.pk-list li[hidden]{display:none}
.pk-list a,.pk-list .pk-n{font-weight:700;color:#1B2A41;text-decoration:none}
.pk-list a:hover{color:#8A5A0A;text-decoration:underline}
.pk-list i{font-style:normal;font-size:12.5px;color:#5B6B85;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.pk-tags{display:flex;flex-wrap:wrap;gap:4px;margin-inline-start:auto}
.pk-tags em{font-style:normal;font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;border:1px solid #E7EBF1;background:#F4F6F9;color:#34496E;white-space:nowrap}
.pk-tags .t-uni::after{content:"شهادة جامعية"}.pk-tags .t-school::after{content:"بدون شهادة جامعية"}.pk-tags .t-noexp::after{content:"بدون خبرة"}.pk-tags .t-qvp::after{content:"تحقق مهني QVP"}.pk-tags .t-svp::after{content:"فحص مهني SVP مفعّل"}.pk-tags .t-svpno::after{content:"SVP غير مفعّل بعد"}.pk-tags .t-scfhs::after{content:"هيئة التخصصات الصحية"}.pk-tags .t-prac::after{content:"مزاولة مهنة"}.pk-tags .t-eng::after{content:"نقابة المهندسين"}
.pk-tags .t-qvp,.pk-tags .t-svp{background:#1B2A41;border-color:#1B2A41;color:#EEDDB8}
.pk-tags .t-scfhs,.pk-tags .t-prac,.pk-tags .t-eng{background:#F6F8FB;border-color:#DEDACE;color:#8A5A0A}
.pk-more{display:flex;justify-content:center;margin-top:14px}
.pk-empty{padding:16px 4px;color:#5B6B85}
.pk-note{margin:12px 0 0;font-size:12.5px;color:#5B6B85}
.pk-help{display:grid;gap:12px}
@media (min-width:760px){.pk-help{grid-template-columns:repeat(3,minmax(0,1fr))}}
.pk-help .sd-card h3{margin:0 0 6px;font-size:17px}
.pk-help .sd-card p{margin:0 0 8px}
@media (max-width:640px){.pk-tool{padding:12px}.pk-list li{padding:9px 2px}.pk-tags{margin-inline-start:0;width:100%}}
@media print{.pk-bar,.pk-more,.pk-cards{display:none!important}.pk-tool{box-shadow:none;border:0;padding:0}.pk-list li{content-visibility:visible}}
</style>
<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', '@id': URL + '#webpage', url: URL, name: 'تصنيف مهن تأشيرة العمل للسعودية', inLanguage: 'ar', isPartOf: { '@id': 'https://saudia-visa.com/#website' }, about: 'تصنيف مهن تأشيرة العمل للسعودية حسب الشهادة والخبرة والتحقق والفحص المهني' },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://saudia-visa.com/' },
      { '@type': 'ListItem', position: 2, name: 'المهن والأوراق', item: 'https://saudia-visa.com/professions.html' },
      { '@type': 'ListItem', position: 3, name: 'تصنيف المهن', item: URL },
    ] },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
}, null, 1)}
</script>
${headAssets}
</head>
`;

const cards = ORDER.map((k) => `<button type="button" class="pk-card" data-pk="${k}" aria-pressed="false"><b class="sd-num">${count[k]}</b><span>${esc(T[k].ar)}</span><small lang="en" dir="ltr">${esc(T[k].en)}</small></button>`).join('\n          ');
const list = rows.map((r) => {
  const nm = r.href ? `<a href="${r.href}">${esc(r.name)}</a>` : `<span class="pk-n">${esc(r.name)}</span>`;
  const tags = r.t.map((k) => `<em class="t-${k}"></em>`).join('');
  return `<li data-t="${r.t.join(' ')}" data-c="${r.code}">${nm}<i>${r.code}</i><span class="pk-tags">${tags}</span></li>`;
}).join('\n');

const main = `<main id="main" tabindex="-1" data-sd-copy-src>

<section class="sd-has-ph sd-dark sd-auth-hero">
  <div class="sd-ph" aria-hidden="true" style="--sd-ph-pos:60% 45%"><img src="/images/pages/eligibility-1280.webp" srcset="/images/pages/eligibility-640.webp 640w, /images/pages/eligibility-1280.webp 1280w, /images/pages/eligibility-1920.webp 1920w" sizes="100vw" alt="" width="1280" height="640" fetchpriority="high" decoding="async"></div>
  <div class="sd-wrap">
    <nav aria-label="مسار التنقل"><ol class="sd-crumbs"><li><a href="/">الرئيسية</a></li><li><a href="/professions.html">المهن والأوراق</a></li><li aria-current="page">تصنيف المهن</li></ol></nav>
    <div class="sd-stack" style="--sd-gap:14px;max-width:760px;margin-top:18px">
      <div class="sd-chip">${ICON.grid}${N} مهنة من ملفات مكتبنا</div>
      <h1>تصنيف مهن تأشيرة العمل للسعودية</h1><p class="sd-h1-en" lang="en" dir="ltr">Saudi Work Visa Professions by Requirement</p>
      <p class="sd-lead">اعرف بسرعة أي المهن <strong>لا تحتاج شهادة جامعية</strong> أو <strong>لا تحتاج خبرة</strong>، وأيها تحتاج <strong>التحقق المهني (QVP)</strong> أو <strong>الفحص المهني (SVP)</strong> أو <strong>الهيئة السعودية للتخصصات الصحية</strong> أو <strong>مزاولة مهنة</strong>، ثم افتح أوراق المهنة مباشرة.</p>
    </div>
  </div>
</section>

<section class="sd-section sd-paper" style="padding-top:26px">
  <div class="sd-wrap">
    <div class="sd-stack" style="--sd-gap:30px;max-width:980px;margin-inline:auto">

      <div class="pk-cards" role="group" aria-label="اختر التصنيف">
          ${cards}
      </div>

      <aside class="pk-fit" role="note" aria-label="تنبيه اختيار المهنة">
        <b>اختر المهنة المطابقة لنشاط الشركة</b>
        <p>المسمى في التأشيرة يجب أن يطابق نشاط المنشأة في السعودية وطبيعة عمل الموظف الفعلي، لا أن يكون الأسهل في الأوراق. نراجع المسمى مع الشركة قبل إصدار التأشيرة.</p>
      </aside>

      <div class="pk-tool" id="pk-tool">
        <div class="pk-bar">
          <label class="pk-q">${ICON.search}<span class="sr-only">ابحث عن مهنة</span><input id="pk-q" type="search" inputmode="search" placeholder="ابحث باسم المهنة أو رمزها" autocomplete="off" data-testid="pk-search"></label>
          <span class="pk-count" id="pk-count" aria-live="polite"><b class="sd-num">${N}</b> مهنة</span>
          <button type="button" class="pk-clear" id="pk-clear" hidden>إلغاء التصنيف</button>
        </div>
        <ul class="pk-list" id="pk-list">
${list}
        </ul>
        <p class="pk-empty" id="pk-empty" hidden>ما في مهنة بهذا الاسم ضمن التصنيف المختار. جرّب كلمة أقصر أو ألغِ التصنيف، أو <a href="/professions.html">ابحث في صفحة المهن</a>.</p>
        <div class="pk-more"><button type="button" class="sd-btn sd-btn-outline" id="pk-more" hidden>عرض المزيد</button></div>
        <p class="pk-note">الشهادة والخبرة ومزاولة المهنة حسب أوراق المتقدم الأردني في ملفات مكتبنا. التحقق المهني والفحص المهني والهيئة الصحية حسب قائمة منصة الاعتماد المهني للأردن، ونحدّثها تلقائيًا. المنصة قد تفعّل أي مهنة في أي وقت، فتأكد من حالة مهنتك مباشرة على <a href="https://pacc.sa/" target="_blank" rel="noopener">منصة الاعتماد المهني pacc.sa</a> أو من <a href="/saudi-professional-accreditation-check/">أداة الفحص عندنا</a>، ونراجعها معك قبل التقديم. للسوريين: الحد الأدنى بكالوريوس، <a href="/saudi-work-visa-syrians-jordan/">التفاصيل هنا</a>.</p>
      </div>

      <section aria-labelledby="pk-how">
        <h2 id="pk-how" class="sd-auth-h2">كيف تستفيد من التصنيف؟</h2>
        <div class="pk-help">
          <div class="sd-card"><h3>معي شهادة مدرسية فقط</h3><p>اختر «بدون شهادة جامعية»، ثم افتح المهنة وشوف إذا بدها فحص مهني (SVP) أو مزاولة مهنة.</p><a href="/saudi-svp-exam-practice/">تدرّب على الفحص المهني</a></div>
          <div class="sd-card"><h3>خريج جديد بدون خبرة</h3><p>اختر «شهادة جامعية» ثم «بدون خبرة»، وانتبه أن مهن التحقق المهني (QVP) تطلب غالبًا خبرة سنتين بعد التخرج.</p><a href="/saudi-professional-accreditation-check/">افحص مهنتك في الاعتماد المهني</a></div>
          <div class="sd-card"><h3>شركة تختار مسمى لموظف</h3><p>ابدأ من مؤهل الموظف وخبرته، ثم اختر المسمى الأسهل بأوراقه. ونساعدكم نختار قبل إصدار التأشيرة.</p><a href="/corporate.html">خدمات الشركات</a></div>
        </div>
      </section>

      <section aria-labelledby="faq" id="faq-wrap">
        <h2 id="faq" class="sd-auth-h2">أسئلة شائعة عن تصنيف المهن</h2>
        <div class="sd-faq">
${FAQ.map(([q, a]) => `<details><summary><span>${esc(q)}</span>${ICON.chev}</summary><p>${esc(a)}</p></details>`).join('\n')}
        </div>
      </section>
    </div>
  </div>
</section>

<script>
(function(){'use strict';
var list=document.getElementById('pk-list');if(!list)return;
var items=[].slice.call(list.children),q=document.getElementById('pk-q'),more=document.getElementById('pk-more'),cnt=document.getElementById('pk-count'),empty=document.getElementById('pk-empty'),clr=document.getElementById('pk-clear');
var cards=[].slice.call(document.querySelectorAll('.pk-card')),sel=[],limit=60,STEP=60;
function norm(s){return String(s||'').replace(/[\\u064B-\\u0652\\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase().trim();}
items.forEach(function(li){li._n=norm(li.textContent);li._t=(li.getAttribute('data-t')||'').split(' ');});
function apply(){var w=norm(q.value),shown=0,match=0;
 items.forEach(function(li){var ok=sel.every(function(k){return li._t.indexOf(k)>-1;})&&(!w||li._n.indexOf(w)>-1);if(ok){match++;}var vis=ok&&match<=limit;li.hidden=!vis;if(vis)shown++;});
 cnt.innerHTML='<b class="sd-num">'+match+'</b> مهنة';empty.hidden=match>0;more.hidden=match<=limit;clr.hidden=!sel.length;
 try{var h=sel.length?'#'+sel.join('+'):'';if(location.hash!==h)history.replaceState(null,'',h||location.pathname);}catch(e){}}
cards.forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-pk'),i=sel.indexOf(k);
 if(i>-1)sel.splice(i,1);else{if(k==='uni')sel=sel.filter(function(x){return x!=='school';});if(k==='school')sel=sel.filter(function(x){return x!=='uni';});sel.push(k);}
 cards.forEach(function(c){c.setAttribute('aria-pressed',sel.indexOf(c.getAttribute('data-pk'))>-1?'true':'false');});limit=STEP;apply();});});
q.addEventListener('input',function(){limit=STEP;apply();});
more.addEventListener('click',function(){limit+=STEP*3;apply();});
clr.addEventListener('click',function(){sel=[];cards.forEach(function(c){c.setAttribute('aria-pressed','false');});limit=STEP;apply();});
var h=decodeURIComponent(location.hash.slice(1));if(h){h.split('+').forEach(function(k){var c=document.querySelector('.pk-card[data-pk="'+k+'"]');if(c&&sel.indexOf(k)<0){sel.push(k);c.setAttribute('aria-pressed','true');}});}
window.addEventListener('hashchange',function(){var h=decodeURIComponent(location.hash.slice(1));sel=h?h.split('+').filter(function(k){return document.querySelector('.pk-card[data-pk="'+k+'"]');}):[];cards.forEach(function(c){c.setAttribute('aria-pressed',sel.indexOf(c.getAttribute('data-pk'))>-1?'true':'false');});limit=STEP;apply();});
apply();
})();
</script>
`;

const html = head + bodyStart + main + tail;
const old = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
if (check) {
  if (old !== html) { console.log('p-classes: saudi-professions-classification/index.html is out of date — run node scripts/p-classes.mjs'); process.exit(1); }
  console.log(`p-classes: up to date (${N} professions)`);
} else {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  if (old !== html) writeFileSync(OUT, html);
  console.log(`p-classes: ${N} professions · ` + ORDER.map((k) => `${k} ${count[k]}`).join(' · ') + ` · ${Math.round(html.length / 1024)} KB`);
}
