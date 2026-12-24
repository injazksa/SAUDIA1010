/* js/sd-svp.js — محاكي الفحص المهني SVP (تدريب تقريبي) · 2026-12-20 (V4 copy, local only)
   Data: /data/svp/index.json, /data/svp/<code>.json, /data/svp/domains.json (loaded on demand).
   Question row: [id, skill, level, question, CORRECT, wrong1, wrong2, explanation] — options are shuffled per round.
   Saved on this device only (localStorage «sdsvp:v1:<code>»): question ids, order, answers, deadline, preferences. */
(function () {
  'use strict';
  var app = document.getElementById('svp-app');
  if (!app) return;
  var view = document.getElementById('svp-view');
  var VER = '2026-12-24p';
  var MODES = {
    quick: { n: 5, dom: 0, min: 0, label: 'تدريب سريع', sub: '5 أسئلة من مهنتك، الشرح بعد كل سؤال' },
    short: { n: 25, dom: 0, min: 25, label: 'محاكاة قصيرة', sub: '25 سؤالًا · 25 دقيقة' },
    long: { n: 30, dom: 0, min: 30, label: 'محاكاة كاملة', sub: '30 سؤالًا · 30 دقيقة' }
  };
  var LETTERS = ['أ', 'ب', 'ج', 'د'];
  var IDX = null, DOM = null, PACC = null, bank = null, job = null, S = null, timer = null, cur = 0;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function getJSON(u) { return fetch(u, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function key(c) { return 'sdsvp:v1:' + c; }
  function load(c) { try { var x = JSON.parse(localStorage.getItem(key(c)) || 'null'); if (x && x.v === 1) return x; } catch (e) {} return { v: 1, seen: {}, last: [], hist: [], round: null, prefs: {} }; }
  function save() { if (!job) return; try { localStorage.setItem(key(job.code), JSON.stringify(S)); } catch (e) {} }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // formulas and shortcuts keep their left-to-right order inside Arabic text
  function rich(s) { return esc(s).replace(/(=[A-Z]+\([^\s؟]*|\$[A-Z]\$\d+|Ctrl \+ [A-Z])/g, '<bdi dir="ltr">$1</bdi>'); }
  var LV = { 1: 'سهل', 2: 'متوسط', 3: 'صعب' };
  // how to read this kind of question (shown in the review)
  function howTo(q) {
    var t = q[3];
    if (/\d/.test(q[4]) && /كم|ما نسبة|ما سعر|ما معدل|ما الجهد/.test(t)) return 'سؤال حساب: اكتب الأرقام المعطاة، وحدد المطلوب ووحدته، ثم احسب قبل أن تنظر إلى الخيارات.';
    if (/أول|أولًا|قبل/.test(t)) return 'انتبه لكلمة «أول» أو «قبل»: قد يكون أكثر من خيار مفيدًا، والمطلوب الخطوة التي تسبق غيرها، وغالبًا هي إيقاف الخطر أو التأكد.';
    if (/الترتيب/.test(t)) return 'سؤال ترتيب: حدد الخطوة الأولى والأخيرة، ثم استبعد الخيار الذي يخالف إحداهما.';
    if (/السبب|الاحتمال|الأقرب|الأرجح|علامة|تدل|يدل|ماذا يعني|ماذا تعني/.test(t)) return 'سؤال تشخيص: اربط العلامة المذكورة بالجزء المسؤول عنها، واستبعد ما لا يفسر كل ما ورد في السؤال.';
    if (/^لماذا|فائدة|الهدف|الغرض|أهمية/.test(t)) return 'سؤال عن السبب: ابحث عن الخيار الذي يشرح النتيجة الفعلية على العمل أو السلامة، لا عن معلومة جانبية.';
    if (/الأصح|الصحيح|التصرف|تفعل|الأفضل|الأنسب|المناسب|الموقف|كيف/.test(t)) return 'سؤال موقف: اختر التصرف الآمن الذي يعالج المشكلة نفسها ويلتزم بالتعليمات، وابتعد عن الحل السريع أو إخفاء الخطأ.';
    return 'سؤال معرفة: حدد الكلمة الأساسية في السؤال، ثم استبعد الخيار الذي يصف شيئًا آخر من المهنة.';
  }
  function num(n) { return '<span class="sd-num">' + n + '</span>'; }
  function byId() { var m = {}; bank.q.forEach(function (q) { m[q[0]] = q; }); (DOM.q[bank.domain] || []).forEach(function (q) { m[q[0]] = q; }); return m; }
  function skillLabel(k) { return k === 'dom' ? 'أساسيات ' + (DOM.names[bank.domain] || 'المجال') : (bank.skills[k] || k); }
  function setURL(code) { try { var u = new URL(location.href); if (code) u.searchParams.set('job', code); else u.searchParams.delete('job'); history.replaceState(null, '', u.pathname + u.search + '#svp-app'); } catch (e) {} }
  function announce(t) { var l = document.getElementById('svp-live'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); } }
  function top() { var y = app.getBoundingClientRect().top + window.pageYOffset - 84; if (Math.abs(window.pageYOffset - y) > 40) window.scrollTo({ top: y, behavior: 'smooth' }); }

  /* ---------- 1. choose a profession ---------- */
  var STEP = 10, shownN = 0;
  function card(j) {
    var st = load(j.code), last = st.hist[st.hist.length - 1];
    return '<button type="button" class="svp-job" data-job="' + j.code + '"><b>' + esc(j.name) + '</b><span><span class="svp-en">' + esc(j.en) + ' · </span>' + num(j.code) + '</span><i>' +
      (st.round && !st.round.done ? 'جولة غير مكتملة' : last ? 'آخر نتيجة ' + num(last.p + '%') : num(j.count) + ' سؤالًا') + '</i></button>';
  }
  function renderPick() {
    stopTimer(); job = null; bank = null; setURL('');
    var T = IDX.jobs.filter(function (j) { return j.top; }); shownN = T.length;
    view.innerHTML = '<div class="svp-pick"><label class="svp-lbl" for="svp-q">شو مهنتك أو شو رمزها؟</label>' +
      '<input id="svp-q" class="svp-input" type="search" placeholder="مثال: عامل مخزن" autocomplete="off" aria-controls="svp-qout">' +
      '<div id="svp-qout" aria-live="polite"></div>' +
      '<div id="svp-list"><h3 class="svp-grp">الأكثر طلبًا للفحص</h3><div class="svp-jobs">' + T.map(card).join('') + '</div>' +
      '<button type="button" class="sd-btn sd-btn-outline svp-more" data-act="more"></button></div></div>';
    moreLabel();
    var q = document.getElementById('svp-q'), t = null;
    q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { search(q.value); }, 120); });
    q.addEventListener('focus', function () { pacc().catch(function () {}); }, { once: true });
  }
  function moreLabel() {
    var b = view.querySelector('.svp-more'), left = IDX.jobs.length - shownN; if (!b) return;
    if (left <= 0) b.remove(); else b.innerHTML = 'إظهار المزيد (' + num(left) + ')';
  }
  function showMore() {
    var box = view.querySelector('#svp-list .svp-jobs'), from = shownN;
    box.insertAdjacentHTML('beforeend', IDX.jobs.slice(from, from + STEP).map(card).join('')); shownN = Math.min(IDX.jobs.length, from + STEP); moreLabel();
    var f = box.children[from]; if (f) f.focus({ preventScroll: true });
  }
  function pacc() { return PACC ? Promise.resolve(PACC) : getJSON('/data/pacc.json').then(function (d) { return (PACC = d); }); }

  /* search that understands everyday words, plurals and typing mistakes */
  var SAY = { 'شوفير': 'سائق', 'سواق': 'سائق', 'سايق': 'سائق', 'باص': 'حافله', 'تريلا': 'مقطوره', 'تريله': 'مقطوره', 'موتور': 'دراجه', 'موتوسيكل': 'دراجه', 'دليفري': 'دراجه', 'شبابيك': 'نوافذ', 'سوبرماركت': 'بقال', 'بقاله': 'بقال', 'دكان': 'بقال', 'سيارات': 'مركبات', 'هاوسكيبنج': 'تدبير', 'فندق': 'فندقي', 'قلاب': 'شاحنه', 'فوركلفت': 'شوكيه', 'كلارك': 'شوكيه', 'ونش': 'رافعه', 'كرين': 'رافعه',
    'دهان': 'طلاء', 'دهين': 'طلاء', 'بويجي': 'طلاء', 'مواسرجي': 'سباك', 'سنكري': 'سباك', 'كهربجي': 'كهربائي', 'كهربا': 'كهربائي', 'مكنسيان': 'ميكانيكي', 'مكنيكي': 'ميكانيكي', 'ميكانيك': 'ميكانيكي',
    'طباخ': 'طاهي', 'شيف': 'طاهي', 'طبخ': 'طاهي', 'جرسون': 'مضيف', 'نادل': 'مضيف', 'ويتر': 'مضيف', 'باريستا': 'قهوه', 'قهوجي': 'قهوه', 'لحام': 'جزار', 'ملحمه': 'جزار', 'مخبز': 'خباز', 'فران': 'خباز',
    'كوافير': 'مصفف', 'كوافيره': 'مصفف', 'صالون': 'حلاق', 'عتال': 'تحميل', 'حمال': 'تحميل', 'مستودع': 'مخزن', 'مخازن': 'مخزن', 'مستودعات': 'مخزن', 'ستور': 'مخزن', 'ليبل': 'ملصقات', 'ستيكر': 'ملصقات', 'لصق': 'ملصقات',
    'تانك': 'خزانات', 'تنك': 'خزانات', 'نظافه': 'تنظيف', 'كلينر': 'تنظيف', 'باكينج': 'تغليف', 'باطون': 'خرسانه', 'صبه': 'خرسانه', 'طوب': 'بناء', 'بنا': 'بناء', 'معماري': 'بناء', 'كراتين': 'تغليف', 'كرتون': 'مقوي',
    'مغسله': 'غسيل', 'دراي': 'غسيل', 'كوي': 'كي', 'مبلط': 'بلاط', 'بليط': 'بلاط', 'زراعه': 'زراعي', 'مزارع': 'زراعي', 'جنايني': 'حدائق', 'سيلز': 'بائع', 'مبيعات': 'بائع', 'بياع': 'بائع', 'سكرتير': 'اداري', 'سكرتيره': 'اداري', 'ممرض': 'تمريض', 'ممرضه': 'تمريض', 'فحيص': 'فحص', 'مقوم': 'مقيم', 'مثمن': 'مقيم', 'ترزي': 'خياط', 'خياطه': 'خياط', 'برجر': 'وجبات', 'شاورما': 'وجبات', 'كنافه': 'حلويات', 'حلونجي': 'حلويات' };
  var ALSO = { '9214024': 'كهرباء سيارات', '9214013': 'كهربائي سيارات عام general auto electrician', '9214035': 'مساعد كهربائي سيارات معاون كهربائي سيارات', '832207': 'سائق مزرعة سائق زراعي', '834101': 'جرار زراعي سائق تركتور تراكتور tractor driver', '832204': 'سائق اسعاف سيارة اسعاف ambulance driver', '833205': 'سائق قمامة سيارة قمامة سائق نفايات شاحنة نفايات garbage truck', '832206': 'صف سيارات سائق فاليه فاليه فالي باركنج valet', '9141055': 'سائق سيارة خاص مساند سائق مساند', '834206': 'سائق جريدر جريدر قريدر grader', '933201': 'عربة حصان سائق كارو animal cart', '933101': 'عربة يدوية جر عربة hand cart', '933102': 'دراجة نقل تريسكل cargo bike', '753104': 'صانع عقال عقال', '753302': 'مطرز تطريز يدوي embroiderer', '815307': 'الة تطريز ماكينة تطريز embroidery machine', '753103': 'خياط مشالح خياط بشوت مشلح بشت خياط فرو bisht', '753201': 'باترونست صانع باترون باترون pattern maker', '753105': 'خياط عسكري بدلات عسكرية ملابس عسكرية', '815305': 'مكبس كي ماكينة مكبس pressing machine', '522309': 'لوازم خياطة محل خرز haberdashery', '522311': 'بائع اقمشة بائع قماش محل اقمشة fabric seller', '522305': 'ملابس داخلية لانجري lingerie', '524905': 'بسطة سوق بائع بسطة بائع سوق market seller', '522313': 'بائع ذهب محل ذهب محل مجوهرات jewelry seller jewellery seller gold seller', '522314': 'محل ساعات watch seller', '522315': 'الات موسيقية ادوات موسيقية musical instruments', '522316': 'بائع ورد محل ورد بائع زهور florist', '522319': 'بائع سيارات معرض سيارات مبيعات سيارات car salesman car seller', '524903': 'بائع فحم بائع حطب charcoal', '521201': 'بائع طعام متجول طعام متجول street food', '521101': 'كشك kiosk', '952002': 'بائع جرائد جرائد newspaper seller', '952001': 'بائع جوال street vendor', '731301': 'صائغ ذهب صايغ صياغة ذهب goldsmith', '514202': 'مانيكير باديكير بدكير عناية اظافر فنية اظافر manicure nail technician', '532103': 'رعاية معاقين مرافق معاق ذوي الاحتياجات ذوي اعاقة disability care', '512003': 'طباخ سفينة طباخ قطار طاهي سفينة ship cook', '512004': 'طباخ منزلي طبخ بيتي اكل بيتي home cook', '512002': 'محضر سلطات تحضير سلطات اطعمة باردة cold food', '751502': 'مصنف اطعمة تصنيف اطعمة متذوق food grader', '962303': 'توزيع فواتير bill distributor', '962401': 'جمع حطب firewood collector', '962402': 'جمع مياه سقا ماء water collector', '962201': 'مهن فريدة odd job', '811302': 'انتاج نفط تشغيل نفط مشغل نفط oil production operator', '811305': 'حفر ابار حفار ابار water well driller', '811308': 'مضخة ابار مضخة بئر well pump', '811306': 'تبطين ابار نفط oil casing', '811307': 'تبطين ابار مياه تبطين بئر', '931302': 'خلطة خرسانية خلاط باطون يدوي خلطة اسمنت concrete mixer worker', '712401': 'عزل انابيب عزل مراجل pipe insulation', '741302': 'خطوط كهرباء خطوط طاقة كهربائي ضغط عالي power line worker', '713304': 'تنظيف مداخن chimney', '912104': 'غسيل ستائر تنظيف ستائر curtain', '912203': 'تنظيف سفن ship cleaner', '912204': 'تنظيف قطارات train cleaner', '921202': 'مزرعة دواجن مزرعة دجاج عامل دواجن تربية دجاج poultry', '834207': 'معدات ثقيلة سائق معدات اليات ثقيلة heavy equipment', '951003': 'غسيل سيارات متنقل غسيل متنقل mobile car wash', '524904': 'خضرجي بائع خضار بائع خضرة بائع فواكه خضار وفواكه vegetable seller', '961302': 'تنظيف حدائق نظافة حدائق عامل حديقة عامة park cleaner', '522303': 'عطارة محل بهارات بائع بهارات بائع اعشاب spice seller', '834301': 'رافعة كرين ونش مشغل كرين سائق رافعة crane', '712602': 'تركيب انابيب تمديد انابيب مواسير pipe fitter', '713203': 'بخاخ سيارات دهان سيارات صبغ سيارات بوية سيارات car painter', '741207': 'صيانة اجهزة كهربائية تصليح ثلاجات وغسالات appliance repair', '834203': 'بلدوزر جرافة bulldozer', '932901': 'عامل مصنع عامل انتاج factory worker', '522310': 'مبيعات اثاث بائع مفروشات محل اثاث furniture salesman', '753101': 'خياطة خياطة نسائية خياط نسائي dressmaker', '962102': 'حمال حمال حقائب شيال porter carrier', '962901': 'مواقف سيارات موقف سيارات باركنج parking', '522101': 'امين متجر store keeper', '524601': 'كاونتر counter', '754301': 'مراقب جوده مراقبه جوده مراقبه الجوده quality control', '932902': 'فرز منتجات عامل فرز sorting', '932903': 'عامل ورشه workshop worker', '821902': 'تجميع منتجات بلاستيك plastic', '834201': 'شيول لودر wheel loader loader operator', '834202': 'مدحله road roller', '834205': 'سفلته اسفلت فرادة اسفلت asphalt', '834303': 'منسق رافعات منسق حركه رافعات crane coordinator', '721502': 'عامل رافعه عامل رافعات rigger', '713303': 'سطح مبنى اسطح roof clean', '713302': 'جلي بلاط جلاء tile cleaning', '712403': 'عزل حراري thermal insulation insulation', '522308': 'تجميل مكياج ميك اب cosmetic', '522317': 'لوازم زراعيه مواد زراعيه agricultural supplies', '522321': 'قطع غيار قطع سيارات spare parts vehicle supplies', '524502': 'مرفا ميناء port worker stevedore', '815301': 'الة خياطه ماكينه خياطه sewing machine', '815701': 'الة غسيل ملابس لاندري laundry', '815703': 'الة كي ironing machine', '713301': 'facade', '912102': 'كوي مكوى مصبغة', '921401': 'حدائق بستنة garden', '912903': 'مجاري sewer', '941102': 'فود ترك food truck', '751103': 'جزار ملحمة butcher', '941201': 'جلي غسيل صحون dishwasher steward', '753102': 'ثوب بدلة tailor', '833204': 'جبالة خرسانة mixer', '821901': 'تركيب', '921101': 'مزارع مزرعة', '931206': 'حفريات digging', '711901': 'سقالة scaffolder', '912201': 'غسيل مغسلة سيارات car wash', '833202': 'صهريج تنكر وقود tanker', '832101': 'توصيل طلبات', '911202': 'غرف', '522302': 'كافتيريا' };
  var WEAK = /^(عامل|عمال|عامله|موظف|فني|مهنه|مهنتي|مهنتك|معلم|انا|بدي|بشتغل|اشتغل|شغلي|في|علي|عن|من|رمز|رمزها|امتحان|فحص|شو|worker|the|a|of|job|my|i|am)$/;
  function norm(s) { return String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).toLowerCase().replace(/[^\u0621-\u064Aa-z0-9]+/g, ' ').trim(); }
  function stem(w) { if (w.length > 4) w = w.replace(/^(وال|بال|ال|لل)/, ''); return w.length > 4 ? w.replace(/(ات|ين|ون|يه|ه)$/, '') : w; }
  function near(a, b) { // one typing mistake (two in long words): missing, extra, wrong or swapped letter
    var max = Math.min(a.length, b.length) > 6 ? 2 : 1; if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > max) return false;
    var p2, p = [], c, i, k; for (k = 0; k <= b.length; k++) p[k] = k;
    for (i = 1; i <= a.length; i++) { c = [i]; for (k = 1; k <= b.length; k++) { c[k] = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) c[k] = Math.min(c[k], p2[k - 2] + 1); } p2 = p; p = c; }
    return p[b.length] <= max;
  }
  // 0 = no match; higher is closer. fuzzy=false first, typing mistakes only when nothing else fits
  function score(words, name, fuzzy) {
    var W = name.w || (name.w = norm(name.t).split(' ').reduce(function (a, y) { var z = stem(y); a.push(y); if (z !== y) a.push(z); return a; }, [])), sum = 0, strong = 0;
    for (var i = 0; i < words.length; i++) {
      var best = 0, w = words[i];
      w.alt.forEach(function (x) { W.forEach(function (y) { var v = x === y ? 4 : x.length > 1 && y.indexOf(x) === 0 ? 3 : x.length > 3 && y.indexOf(x) > 0 ? 2 : fuzzy && near(x, y) ? 1.5 : 0; if (v > best) best = v; }); });
      if (w.weak) { sum += best / 8; continue; }
      if (!best) return 0; strong++; sum += best;
    }
    return strong || !words.some(function (w) { return !w.weak; }) ? sum + 1 / (W.length + 1) : 0;
  }
  function rank(list, words, fuzzy, max) { return list.map(function (x) { var v = score(words, x.n, fuzzy); return [v && x.o && x.o[3] === 's' && x.o[4] && x.o[4].indexOf(0) >= 0 ? v + 0.4 : v, x]; }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, max).map(function (x) { return x[1]; }); }
  function search(v) {
    var out = document.getElementById('svp-qout'), list = document.getElementById('svp-list'), n = norm(v); if (!out) return;
    list.hidden = n.length > 1; if (n.length < 2) { out.innerHTML = ''; return; }
    IDX.jobs.forEach(function (j) { if (!j.n) j.n = { t: j.name + ' ' + j.en + ' ' + j.code + ' ' + (ALSO[j.code] || '') }; });
    var words = n.split(' ').map(function (w) { var a = [w, stem(w)], s = SAY[w] || SAY[w.replace(/^ال/, '')]; if (s) a.push(stem(s)); return { alt: a, weak: WEAK.test(w) }; });
    var hits = rank(IDX.jobs, words, false, 6), typo = false;
    function draw(rows, wait) {
      var h = hits.length ? '<h3 class="svp-grp">' + (typo ? 'هل تقصد؟' : 'اختر مهنتك') + '</h3><div class="svp-jobs">' + hits.map(card).join('') + '</div>' : '';
      if (rows && rows.length) h += '<h3 class="svp-grp">' + (hits.length ? 'مهن مشابهة' : typo ? 'هل تقصد؟' : 'نتائج البحث') + '</h3>' + rows.map(row).join('');
      out.innerHTML = h || (wait ? '<p class="svp-hint">جارٍ البحث في قائمة المهن…</p>' : '<div class="svp-note">لم نجد مهنة بهذا الاسم. جرّب كلمة واحدة، مثل: تنظيف، سائق، مخزن.</div>');
    }
    function uniq(a) { var m = {}; hits.forEach(function (j) { m[norm(j.name)] = 1; }); return a.filter(function (x) { var k = norm(x.o[1]); return m[k] ? false : (m[k] = 1); }).slice(0, 4); }
    draw(null, true);
    pacc().then(function (d) {
      var q = document.getElementById('svp-q'); if (!q || norm(q.value) !== n) return;
      if (!d.idx) d.idx = d.occ.map(function (o) { return { o: o, n: { t: o[1] + ' ' + o[2] + ' ' + o[0] } }; });
      var other = d.idx.filter(function (x) { return !IDX.jobs.some(function (j) { return j.code === String(x.o[0]); }); }), rows = uniq(rank(other, words, false, 12));
      if (!hits.length && !rows.length) { typo = true; hits = rank(IDX.jobs, words, true, 4); rows = uniq(rank(other, words, true, 12)); }
      draw(rows);
    }).catch(function () { if (!hits.length) out.innerHTML = '<div class="svp-note">تعذّر تحميل قائمة المهن. تأكد من الاتصال وحاول مرة أخرى.</div>'; });
  }
  function row(x) {
    var o = x.o, c = String(o[0]), jo = (o[4] || []).indexOf(0) >= 0, t = o[3], msg, near2 = null;
    if (t === 's' && jo) { msg = 'تحتاج الفحص المهني SVP، وأسئلتها قيد الإعداد.'; for (var k = 4; k > 1 && !near2; k--) near2 = IDX.jobs.filter(function (j) { return j.code.slice(0, k) === c.slice(0, k); })[0]; }
    else if (t === 's') msg = 'الفحص المهني غير مفعّل لها حاليًا في الأردن.';
    else if (t === 'q') msg = 'ضمن التحقق المهني QVP (شهادة وخبرة)، بدون امتحان SVP.';
    else if (t === 'h') msg = 'مهنة صحية: تتبع الهيئة السعودية للتخصصات الصحية.';
    else msg = 'مستثناة من الاعتماد المهني.';
    var pg = PACC.pages && PACC.pages[o[0]];
    return '<div class="svp-note"><b>' + esc(o[1]) + '</b> (' + num(c) + ')<br>' + msg + (near2 ? ' <button type="button" class="svp-link" data-job="' + near2.code + '">تدرّب على مهنة قريبة: ' + esc(near2.name) + '</button>' : ' <a href="/saudi-professional-accreditation-check/?code=' + c + '">التفاصيل</a>') + (pg ? ' · <a href="/p/' + encodeURIComponent(pg) + '.html">أوراق المهنة</a>' : '') + '</div>';
  }

  /* ---------- 2. settings ---------- */
  function openJob(code) {
    var j = IDX.jobs.filter(function (x) { return x.code === code; })[0];
    if (!j) { renderPick(); return; }
    document.body.setAttribute('data-wa-ctx', 'امتحان SVP التجريبي لمهنة ' + j.name + ' (' + j.code + ')');
    view.innerHTML = '<p class="svp-hint">جارٍ تحميل أسئلة ' + esc(j.name) + '…</p>';
    Promise.all([getJSON('/data/svp/' + code + '.json?v=' + j.ver), DOM ? DOM : getJSON('/data/svp/domains.json?v=' + VER)]).then(function (r) {
      bank = r[0]; DOM = r[1]; job = j; S = load(code); setURL(code);
      if (S.round && !S.round.done && S.round.ids.some(function (id) { return !byId()[id]; })) S.round = null; // bank changed
      renderSetup();
    }).catch(function () { view.innerHTML = '<div class="svp-note">تعذّر تحميل الأسئلة. تحقق من الاتصال ثم <button type="button" class="svp-link" data-act="pick">حاول مرة أخرى</button>.</div>'; });
  }
  function renderSetup() {
    stopTimer();
    var p = S.prefs, mode = p.mode || 'short', lvl = p.level || 'mix', fb = p.fb || 'end', tm = p.timer !== false;
    var h = '<div class="svp-setup">';
    h += '<div class="svp-jobhead"><div><span class="svp-eyebrow">المهنة</span><h2>' + esc(job.name) + ' <small>' + esc(job.en) + ' · ' + num(job.code) + '</small></h2></div>';
    h += '<button type="button" class="svp-link" data-act="pick">تغيير المهنة</button></div>';
    if (S.round && !S.round.done) {
      var r = S.round, ans = Object.keys(r.ans).length;
      h += '<div class="svp-resume"><div><b>لديك جولة غير مكتملة</b><span>' + MODES[r.mode].label + ' · أجبت ' + num(ans) + ' من ' + num(r.ids.length) + (r.deadline ? ' · الوقت المتبقي ' + num(fmt(r.deadline - Date.now())) : '') + '</span></div>';
      h += '<div class="svp-row"><button type="button" class="sd-btn sd-btn-primary" data-act="resume">أكمل الجولة</button><button type="button" class="sd-btn sd-btn-outline" data-act="discard">ابدأ من جديد</button></div></div>';
    }
    h += '<fieldset class="svp-fs"><legend>نوع التدريب</legend><div class="svp-opts">';
    Object.keys(MODES).forEach(function (k) { h += '<label class="svp-opt"><input type="radio" name="svp-mode" value="' + k + '"' + (k === mode ? ' checked' : '') + '><span><b>' + MODES[k].label + '</b><i>' + MODES[k].sub + '</i></span></label>'; });
    h += '</div></fieldset>';
    h += '<div class="svp-grid2"><label class="svp-lbl">مستوى الأسئلة<select id="svp-lvl" class="svp-input"><option value="mix"' + (lvl === 'mix' ? ' selected' : '') + '>مختلط</option><option value="1"' + (lvl === '1' ? ' selected' : '') + '>أسهل</option><option value="2"' + (lvl === '2' ? ' selected' : '') + '>متوسط</option><option value="3"' + (lvl === '3' ? ' selected' : '') + '>صعب (الأصعب أولًا)</option></select></label>';
    h += '<label class="svp-lbl">عرض الإجابة الصحيحة<select id="svp-fb" class="svp-input"><option value="now"' + (fb === 'now' ? ' selected' : '') + '>بعد كل سؤال مباشرة (أسهل للتعلّم)</option><option value="end"' + (fb === 'end' ? ' selected' : '') + '>في النهاية (مثل الامتحان)</option></select></label></div>';
    h += '<label class="svp-check"><input type="checkbox" id="svp-tm"' + (tm ? ' checked' : '') + '> تشغيل المؤقت (الوقت ينتهي ويُسلَّم الامتحان تلقائيًا)</label>';
    var un = bank.q.filter(function (q) { return !S.seen[q[0]]; }).length;
    h += '<p class="svp-hint">أسئلة هذه المهنة ' + num(bank.q.length) + (un ? '، لم تظهر لك منها ' + num(un) + ' بعد، وتظهر أولًا.' : '. مرّت عليك كلها، وتبدأ بالأقل ظهورًا.') + '</p>';
    h += '<button type="button" class="sd-btn sd-btn-primary svp-start" data-act="start">ابدأ التدريب</button>';
    if (S.hist.length) {
      h += '<div class="svp-hist"><b>نتائجك السابقة على هذا الجهاز</b><ul>' + S.hist.slice(-5).reverse().map(function (x) { return '<li><span>' + esc(new Date(x.d).toLocaleDateString('ar-JO-u-nu-latn')) + '</span><span>' + esc(MODES[x.m] ? MODES[x.m].label : '') + '</span><b>' + num(x.s + '/' + x.n) + ' (' + num(x.p + '%') + ')</b></li>'; }).join('') + '</ul></div>';
    }
    h += '<p class="svp-small">الأسئلة تدريبية متوقعة أعدّها المكتب، وليست أسئلة الامتحان الرسمي. ' + (job.page ? '<a href="/p/' + encodeURIComponent(job.page) + '.html">أوراق مهنة ' + esc(job.name) + '</a> · ' : '<a href="/professions.html?search=' + job.code + '">أوراق مهنة ' + esc(job.name) + '</a> · ') + '<a href="/saudi-professional-accreditation-check/?code=' + job.code + '">حالة المهنة في الاعتماد المهني</a></p>';
    h += '</div>';
    view.innerHTML = h;
    view.querySelector('.svp-opts').addEventListener('change', function () { var m = view.querySelector('[name=svp-mode]:checked').value; if (m === 'quick') document.getElementById('svp-fb').value = 'now'; });
  }

  /* ---------- 3. build a round ---------- */
  function pickFrom(pool, n, taken) {
    // least-seen questions first over ALL skills; inside one tier the skills take turns. Two questions with the same
    // answer text do not meet in one round.
    var last = {}, out = [], used = taken.__a = taken.__a || {}; S.last.forEach(function (id) { last[id] = 1; });
    function tier(q) { return (S.seen[q[0]] || 0) * 2 + (last[q[0]] ? 1 : 0); }
    var tiers = pool.map(tier).filter(function (t, i, x) { return x.indexOf(t) === i; }).sort(function (x, y) { return x - y; });
    [0, 1].forEach(function (relax) {
      tiers.forEach(function (t) {
        var groups = {};
        shuffle(pool.filter(function (q) { return !taken[q[0]] && tier(q) === t; })).forEach(function (q) { (groups[q[1]] = groups[q[1]] || []).push(q); });
        var keys = shuffle(Object.keys(groups));
        while (out.length < n && keys.some(function (k) { return groups[k].length; })) keys.forEach(function (k) {
          var x = groups[k].shift(); if (!x || out.length >= n || (!relax && used[norm(x[4])])) return;
          out.push(x); taken[x[0]] = 1; used[norm(x[4])] = 1;
        });
      });
    });
    return out;
  }
  function byLevel(pool, lvl) { if (lvl === 'mix') return pool; var f = pool.filter(function (q) { return String(q[2]) === lvl; }); return f; }
  function buildRound(mode, lvl, fb, tm, onlyIds) {
    var M = MODES[mode], taken = {}, list;
    if (onlyIds) list = onlyIds.map(function (id) { return byId()[id]; }).filter(Boolean);
    else {
      var spec = bank.q, dom = DOM.q[bank.domain] || [], nd = M.dom, ns = M.n - nd;
      list = pickFrom(byLevel(spec, lvl), ns, taken);
      if (list.length < ns && lvl !== 'mix') list = list.concat(pickFrom(byLevel(spec, lvl === '2' ? '3' : '2'), ns - list.length, taken)); // nearest level next
      if (list.length < ns) list = list.concat(pickFrom(spec, ns - list.length, taken));
      var d = pickFrom(byLevel(dom, lvl), nd, taken);
      if (d.length < nd) d = d.concat(pickFrom(dom, nd - d.length, taken));
      if (d.length < nd) d = d.concat(pickFrom(spec, nd - d.length, taken)); // domain shortage → more from the profession
      list = shuffle(list.concat(d));
    }
    var ids = list.map(function (q) { return q[0]; });
    var mins = onlyIds ? Math.max(5, Math.round(ids.length)) : M.min;
    S.round = { mode: mode, lvl: lvl, fb: fb, ids: ids, ord: ids.map(function () { return shuffle([0, 1, 2]); }), ans: {}, flag: {}, start: Date.now(), deadline: tm && mins ? Date.now() + mins * 60000 : 0, retry: !!onlyIds, done: false, warned: {} };
    S.prefs = { mode: mode, level: lvl, fb: fb, timer: tm };
    save(); cur = 0; renderExam();
  }

  /* ---------- 4. the exam ---------- */
  function fmt(ms) { ms = Math.max(0, ms); var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); s = s % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function tick() {
    var r = S && S.round; if (!r || r.done || !r.deadline) return stopTimer();
    var left = r.deadline - Date.now(), el = document.getElementById('svp-time');
    if (el) { el.textContent = fmt(left); el.parentNode.classList.toggle('is-low', left < 300000); }
    if (left <= 300000 && !r.warned.five && left > 60000) { r.warned.five = 1; save(); announce('بقيت 5 دقائق'); }
    if (left <= 60000 && !r.warned.one) { r.warned.one = 1; save(); announce('بقيت دقيقة واحدة'); }
    if (left <= 0) { stopTimer(); finish(true); }
  }
  function renderExam() {
    var r = S.round, M = MODES[r.mode], m = byId();
    if (r.deadline && r.deadline <= Date.now()) { finish(true); return; }
    var q = m[r.ids[cur]], ord = r.ord[cur], a = r.ans[q[0]], locked = r.fb === 'now' && a != null;
    var answered = Object.keys(r.ans).length;
    var h = '<div class="svp-exam">';
    h += '<div class="svp-bar"><div><b>' + esc(job.name) + '</b><span>' + (r.retry ? 'إعادة الأخطاء' : M.label) + '</span></div>';
    h += '<div class="svp-count">سؤال ' + num(cur + 1) + ' من ' + num(r.ids.length) + '</div>';
    h += r.deadline ? '<div class="svp-timer" role="timer" aria-label="الوقت المتبقي"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg><span id="svp-time" class="sd-num">' + fmt(r.deadline - Date.now()) + '</span></div>' : '<div class="svp-timer is-off">بدون مؤقت</div>';
    h += '</div>';
    if (r.fb === 'now') { var okN = r.ids.filter(function (id) { return r.ans[id] === 0; }).length; h += '<div class="svp-tally" aria-label="نتيجتك حتى الآن"><span class="t-ok">صح ' + num(okN) + '</span><span class="t-bad">خطأ ' + num(answered - okN) + '</span><span>باقي ' + num(r.ids.length - answered) + '</span></div>'; }
    h += '<div class="svp-prog" aria-hidden="true"><i style="width:' + Math.round(answered / r.ids.length * 100) + '%"></i></div>';
    h += '<div class="svp-qcard"><div class="svp-qmeta"><span>' + esc(skillLabel(q[1])) + ' · ' + (LV[q[2]] || '') + '</span>';
    h += '<button type="button" class="svp-flag' + (r.flag[q[0]] ? ' on' : '') + '" data-act="flag" aria-pressed="' + (r.flag[q[0]] ? 'true' : 'false') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H5"/></svg>' + (r.flag[q[0]] ? 'مُعلَّم للمراجعة' : 'علّم للمراجعة') + '</button>';
    if (hasVoice()) h += '<button type="button" class="svp-flag" data-act="speak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 0 1 0 6"/></svg>استمع</button>';
    h += '</div><h3 class="svp-qtext" id="svp-qt">' + rich(q[3]) + '</h3><div class="svp-choices" role="radiogroup" aria-labelledby="svp-qt">';
    ord.forEach(function (oi, k) {
      var cls = 'svp-ch';
      if (a === oi) cls += ' sel';
      if (locked) { if (oi === 0) cls += ' ok'; else if (a === oi) cls += ' bad'; }
      h += '<button type="button" role="radio" aria-checked="' + (a === oi ? 'true' : 'false') + '" class="' + cls + '" data-opt="' + oi + '"' + (locked ? ' disabled' : '') + '><b>' + LETTERS[k] + '</b><span>' + rich(q[4 + oi]) + '</span></button>';
    });
    h += '</div>';
    if (locked) h += '<div class="svp-exp ' + (a === 0 ? 'is-ok' : 'is-bad') + '"><b>' + (a === 0 ? 'إجابة صحيحة' : 'الإجابة الصحيحة: ' + rich(q[4])) + '</b><p>' + esc(q[7]) + '</p></div>';
    h += '</div>';
    h += '<div class="svp-nav"><button type="button" class="sd-btn sd-btn-outline" data-act="prev"' + (cur ? '' : ' disabled') + '>السابق</button>';
    h += cur < r.ids.length - 1 ? '<button type="button" class="sd-btn sd-btn-primary" data-act="next">التالي</button>' : '<button type="button" class="sd-btn sd-btn-primary" data-act="ask-submit">إنهاء وتسليم</button>';
    h += '</div>';
    if (r.fb !== 'now') h += '<p class="svp-hint">تقدر ترجع لأي سؤال وتغيّر جوابك قبل التسليم.</p>';
    h += '<details class="svp-map"' + (r.ids.length <= 10 ? ' open' : '') + '><summary>كل الأسئلة · أجبت ' + num(answered) + ' من ' + num(r.ids.length) + '</summary><div class="svp-dots">';
    r.ids.forEach(function (id, i) { h += '<button type="button" data-go="' + i + '" class="' + (r.ans[id] != null ? 'done ' : '') + (r.flag[id] ? 'flag ' : '') + (i === cur ? 'cur' : '') + '" aria-label="السؤال ' + (i + 1) + '">' + (i + 1) + '</button>'; });
    h += '</div><button type="button" class="svp-link" data-act="ask-submit">تسليم الآن</button></details>';
    h += '<div id="svp-confirm"></div></div>';
    view.innerHTML = h;
    stopTimer(); if (r.deadline) timer = setInterval(tick, 1000);
  }
  function choose(oi) {
    var r = S.round, id = r.ids[cur];
    if (r.fb === 'now' && r.ans[id] != null) return;
    r.ans[id] = oi; save(); renderExam();
    if (r.fb === 'now') announce(oi === 0 ? 'إجابة صحيحة' : 'إجابة غير صحيحة');
    var c = view.querySelector('.svp-ch.sel'); if (c) c.focus();
  }
  function askSubmit() {
    var r = S.round, un = r.ids.filter(function (id) { return r.ans[id] == null; }).length, fl = Object.keys(r.flag).filter(function (k) { return r.flag[k]; }).length;
    var box = document.getElementById('svp-confirm');
    box.innerHTML = '<div class="svp-confirm" role="alertdialog" aria-labelledby="svp-cf"><b id="svp-cf">تسليم الامتحان؟</b><p>' + (un ? 'بقي ' + num(un) + ' سؤالًا دون إجابة وستُحسب خطأ. ' : 'أجبت عن كل الأسئلة. ') + (fl ? 'لديك ' + num(fl) + ' مُعلَّم للمراجعة.' : '') + '</p><div class="svp-row"><button type="button" class="sd-btn sd-btn-primary" data-act="submit">نعم، سلّم</button><button type="button" class="sd-btn sd-btn-outline" data-act="cancel">رجوع للأسئلة</button></div></div>';
    box.querySelector('[data-act=submit]').focus();
  }
  function finish(timeUp) {
    stopTimer();
    var r = S.round; if (!r || r.done) { renderResult(); return; }
    var m = byId(), s = 0;
    r.ids.forEach(function (id) { if (r.ans[id] === 0) s++; S.seen[id] = (S.seen[id] || 0) + 1; });
    r.done = true; r.end = Date.now(); r.timeUp = !!timeUp; r.score = s;
    S.last = r.ids.slice();
    S.hist.push({ d: r.end, m: r.mode, s: s, n: r.ids.length, p: Math.round(s / r.ids.length * 100) }); S.hist = S.hist.slice(-20);
    save(); renderResult(); if (timeUp) announce('انتهى الوقت، وسُلِّم الامتحان تلقائيًا');
  }

  /* ---------- 5. result ---------- */
  function renderResult() {
    var r = S.round, m = byId(), n = r.ids.length, s = r.score, p = Math.round(s / n * 100);
    var wrong = r.ids.filter(function (id) { return r.ans[id] !== 0; });
    var sk = {}; r.ids.forEach(function (id) { var q = m[id], k = q[1]; sk[k] = sk[k] || { t: 0, ok: 0 }; sk[k].t++; if (r.ans[id] === 0) sk[k].ok++; });
    var mins = Math.max(1, Math.round((r.end - r.start) / 60000));
    var h = '<div class="svp-result" id="svp-result">';
    h += '<div class="svp-score"><div class="svp-ring" style="--p:' + p + '"><b class="sd-num">' + p + '%</b></div><div><span class="svp-eyebrow">نتيجة التدريب · ' + esc(job.name) + ' (' + num(job.code) + ')</span>';
    h += '<h2>' + num(s) + ' إجابة صحيحة من ' + num(n) + '</h2><p>' + (r.timeUp ? 'انتهى الوقت وسُلِّم تلقائيًا. ' : '') + 'المدة ' + num(mins) + ' دقيقة · ' + (r.retry ? 'إعادة الأخطاء' : MODES[r.mode].label) + ' · ' + esc(new Date(r.end).toLocaleDateString('ar-JO-u-nu-latn')) + '</p>';
    h += '<p class="svp-small">' + (p >= 80 ? 'ممتاز! مستواك جيد في هذا التدريب. راجع الأخطاء القليلة وجرّب جولة جديدة.' : p >= 60 ? 'جيد جدًا، أنت على الطريق الصحيح. راجع شرح الأخطاء تحت وكرّر التدريب.' : 'بداية جيدة! اقرأ شرح كل سؤال تحت، ثم أعد الأخطاء؛ أغلب الأسئلة تعتمد على أساسيات المهنة والسلامة.') + ' النسبة تدريبية ولا تمثل درجة النجاح الرسمية.</p></div></div>';
    var none = r.ids.filter(function (id) { return r.ans[id] == null; }).length;
    h += '<div class="svp-tally"><span class="t-ok">صح ' + num(s) + '</span><span class="t-bad">خطأ ' + num(n - s - none) + '</span><span>بدون إجابة ' + num(none) + '</span></div>';
    h += '<div class="svp-skills"><b>حسب المهارة</b>';
    Object.keys(sk).forEach(function (k) { var x = sk[k], pp = Math.round(x.ok / x.t * 100); h += '<div class="svp-sk"><span>' + esc(skillLabel(k)) + '</span><i><em style="width:' + pp + '%"></em></i><b class="sd-num">' + x.ok + '/' + x.t + '</b></div>'; });
    h += '</div>';
    h += '<div class="svp-actions sd-noprint">' + (wrong.length ? '<button type="button" class="sd-btn sd-btn-primary" data-act="retry">أعد الأخطاء · ' + num(wrong.length) + '</button>' : '') + '<button type="button" class="sd-btn ' + (wrong.length ? 'sd-btn-outline' : 'sd-btn-primary') + '" data-act="new">جولة بأسئلة جديدة</button><button type="button" class="sd-btn sd-btn-outline" data-act="print">طباعة النتيجة</button><button type="button" class="sd-btn sd-btn-outline" data-act="share-res">شارك نتيجتك</button><button type="button" class="sd-btn sd-btn-outline" data-act="share">ادعُ صديقًا للتجربة</button><button type="button" class="sd-btn sd-btn-outline" data-act="ai">اسأل المساعد</button></div>';
    h += '<div class="svp-review"><div class="svp-rhead"><b>مراجعة الإجابات</b><div class="svp-seg sd-noprint" role="group" aria-label="عرض"><button type="button" class="on" data-filter="all">الكل</button><button type="button" data-filter="bad">الأخطاء فقط · ' + num(wrong.length) + '</button><button type="button" data-filter="ok">الصحيحة · ' + num(s) + '</button></div></div><ol>';
    r.ids.forEach(function (id, i) {
      var q = m[id], a = r.ans[id], ok = a === 0;
      h += '<li class="' + (ok ? 'r-ok' : 'r-bad') + '"><p class="svp-rq"><span class="sd-num">' + (i + 1) + '</span> - ' + rich(q[3]) + '</p>';
      h += '<p class="svp-ra">' + (a == null ? '<span class="t-bad">لم تُجب.</span><br><span class="t-ok">الصحيح:</span> ' + rich(q[4]) : ok ? '<span class="t-ok">إجابتك صحيحة:</span> ' + rich(q[4]) : '<span class="t-bad">إجابتك:</span> ' + rich(q[4 + a]) + '<br><span class="t-ok">الصحيح:</span> ' + rich(q[4])) + '</p><p class="svp-rx"><b>السبب:</b> ' + esc(q[7]) + '</p>' + (ok ? '' : '<p class="svp-rx"><b>كيف تحلل السؤال:</b> ' + esc(howTo(q)) + '</p>') + '</li>';
    });
    h += '</ol></div>';
    h += '<p class="svp-disc">تدريب تقريبي متوقع أعدّه مكتب تأشيرات السعودية في الأردن (السعودية فيزا) لمساعدتك على الاستعداد. الأسئلة ليست أسئلة الامتحان الرسمي ولا يُعتمد عليها في النتيجة. الامتحان الرسمي ومواعيده عبر برنامج الفحص المهني السعودي فقط.</p>';
    h += '<div class="svp-row sd-noprint"><button type="button" class="svp-link" data-act="setup">إعدادات التدريب</button><button type="button" class="svp-link" data-act="pick">مهنة أخرى</button></div></div>';
    view.innerHTML = h;
  }
  function share(r) {
    var url = location.origin + '/saudi-svp-exam-practice/?job=' + job.code, t = 'امتحان الفحص المهني SVP التجريبي – ' + job.name;
    var text = r && r.done ? 'حصلت على ' + Math.round(r.score / r.ids.length * 100) + '% (' + r.score + ' من ' + r.ids.length + ') في امتحان الفحص المهني SVP التجريبي لمهنة ' + job.name + '. جرّبه مجانًا:' : 'جرّب امتحان الفحص المهني SVP التجريبي لمهنة ' + job.name + ' مجانًا، أسئلة متوقعة مع الشرح – السعودية فيزا، مكتب تأشيرات السعودية في الأردن:';
    var btn = view.querySelector(r ? '[data-act=share-res]' : '[data-act=share]');
    if (navigator.share) navigator.share({ title: t, text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(function () { announce('تم نسخ النص والرابط'); if (btn) btn.textContent = 'تم النسخ، الصقه لصديقك'; });
    else window.prompt('انسخ الرابط', url);
  }
  function hasVoice() { try { return !!(window.speechSynthesis && speechSynthesis.getVoices().some(function (v) { return /^ar/i.test(v.lang); })); } catch (e) { return false; } }
  function speak() {
    var r = S.round, q = byId()[r.ids[cur]], txt = q[3] + '. ' + r.ord[cur].map(function (oi, k) { return LETTERS[k] + ': ' + q[4 + oi]; }).join('. ');
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt); u.lang = 'ar'; var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); })[0]; if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
  }

  /* ---------- events ---------- */
  view.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var jb = t.getAttribute('data-job'); if (jb) { openJob(jb); top(); return; }
    var op = t.getAttribute('data-opt'); if (op != null) { choose(+op); return; }
    var go = t.getAttribute('data-go'); if (go != null) { cur = +go; renderExam(); top(); return; }
    var f = t.getAttribute('data-filter');
    if (f) { [].forEach.call(t.parentNode.children, function (b) { b.classList.toggle('on', b === t); }); [].forEach.call(view.querySelectorAll('.svp-review li.r-ok'), function (li) { li.hidden = f === 'bad'; }); [].forEach.call(view.querySelectorAll('.svp-review li.r-bad'), function (li) { li.hidden = f === 'ok'; }); return; }
    var act = t.getAttribute('data-act'), r = S && S.round;
    switch (act) {
      case 'pick': renderPick(); top(); break;
      case 'setup': renderSetup(); top(); break;
      case 'start': buildRound(view.querySelector('[name=svp-mode]:checked').value, document.getElementById('svp-lvl').value, document.getElementById('svp-fb').value, document.getElementById('svp-tm').checked); top(); break;
      case 'resume': cur = Math.max(0, r.ids.findIndex(function (id) { return r.ans[id] == null; })); renderExam(); top(); break;
      case 'more': showMore(); break;
      case 'discard': Object.keys(r.ans).forEach(function (id) { S.seen[id] = (S.seen[id] || 0) + 1; }); S.last = Object.keys(r.ans); S.round = null; save(); renderSetup(); break;
      case 'flag': r.flag[r.ids[cur]] = !r.flag[r.ids[cur]]; save(); renderExam(); break;
      case 'speak': speak(); break;
      case 'prev': if (cur) { cur--; renderExam(); } break;
      case 'next': if (cur < r.ids.length - 1) { cur++; renderExam(); } break;
      case 'ask-submit': askSubmit(); break;
      case 'cancel': document.getElementById('svp-confirm').innerHTML = ''; break;
      case 'submit': finish(false); top(); break;
      case 'retry': buildRound(r.mode, r.lvl, r.fb, !!r.deadline, r.ids.filter(function (id) { return r.ans[id] !== 0; })); top(); break;
      case 'new': buildRound(r.retry ? (S.prefs.mode || 'short') : r.mode, r.lvl, r.fb, !!r.deadline); top(); break;
      case 'print': if (window.SD_print) window.SD_print(document.getElementById('svp-result'), 'نتيجة تدريب الفحص المهني: ' + job.name + ' (' + job.code + ')', 'تدريب تقريبي – ليست أسئلة الامتحان الرسمي'); else window.print(); break;
      case 'share': share(); break;
      case 'share-res': share(r); break;
      case 'ai': if (window.sdV4Ask) window.sdV4Ask('ما هو الفحص المهني SVP لمهنة ' + job.name + '؟'); else if (window.SDAssistant) window.SDAssistant.open(); else location.href = 'https://wa.me/962789881009'; break;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!S || !S.round || S.round.done || !view.querySelector('.svp-exam')) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    var k = e.key; if (k === '1' || k === '2' || k === '3') { var b = view.querySelectorAll('.svp-ch')[+k - 1]; if (b && !b.disabled) b.click(); }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S && S.round && !S.round.done && S.round.deadline && view.querySelector('.svp-exam')) tick(); });

  /* ---------- start ---------- */
  getJSON('/data/svp/index.json?v=' + VER).then(function (d) {
    IDX = d;
    var m = /[?&]job=(\d{6,7})/.exec(location.search);
    if (m && IDX.jobs.some(function (j) { return j.code === m[1]; })) openJob(m[1]); else renderPick();
  }).catch(function () { view.innerHTML = '<div class="svp-note">تعذّر تحميل المحاكي. تحقق من الاتصال ثم أعد تحميل الصفحة.</div>'; });
  window.SDSvp = { open: function (c) { openJob(String(c)); top(); } };
})();
