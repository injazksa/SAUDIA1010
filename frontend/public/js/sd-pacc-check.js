/* 2026-12-20 (owner): «افحص مهنتك في الاعتماد المهني» — the check runs inside our site.
   Data: /data/pacc.json, a snapshot of the public lists of pacc.sa (scripts/pacc-sync.mjs), loaded only when the visitor
   starts typing or the tool scrolls into view. Same rules as pacc.sa:
   QVP (التحقق المهني) = active in every country · QVP health sector = الهيئة السعودية للتخصصات الصحية ·
   SVP (الفحص المهني) = active only in the countries listed for the occupation. */
(function () {
  'use strict';
  var root = document.getElementById('pc-tool');
  if (!root) return;
  var q = document.getElementById('pc-q');
  var sel = document.getElementById('pc-country');
  var list = document.getElementById('pc-list');
  var out = document.getElementById('pc-out');
  var form = document.getElementById('pc-form');
  var D = null, loading = null, idx = [], hi = -1, current = null;
  var WA = 'https://wa.me/962789881009?text=';

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); })
      .replace(/[^\u0600-\u06FFa-z0-9]+/g, ' ').trim();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function load() {
    if (D) return Promise.resolve(D);
    if (loading) return loading;
    root.setAttribute('aria-busy', 'true');
    loading = fetch('/data/pacc.json?v=20261221').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      D = d; root.removeAttribute('aria-busy');
      var byCode = {};
      d.occ.forEach(function (o) { (byCode[o[0]] = byCode[o[0]] || []).push(o); });
      D.byCode = byCode;
      var seen = {};
      d.occ.forEach(function (o) {
        if (seen[o[0]]) return; seen[o[0]] = 1;
        idx.push({ code: o[0], ar: o[1], en: o[2], k: norm(o[1] + ' ' + (d.alias[o[0]] || '') + ' ' + o[2]) });
      });
      Object.keys(d.alias).forEach(function (c) { if (!seen[c]) { seen[c] = 1; idx.push({ code: c, ar: d.alias[c], en: '', k: norm(d.alias[c]), siteOnly: true }); } });
      var opts = d.countries.map(function (c, i) { return '<option value="' + c[0] + '"' + (c[0] === 'JOR' ? ' selected' : '') + '>' + esc(c[1]) + '</option>' + (i === 11 ? '<option disabled>──────────</option>' : ''); }).join('');
      var keep = sel.value;
      sel.innerHTML = opts;
      if (keep) sel.value = keep;
      var st = document.getElementById('pc-updated');
      if (st) st.textContent = d.updated;
      return d;
    }).catch(function () {
      root.removeAttribute('aria-busy'); loading = null;
      out.innerHTML = '<div class="pc-res pc-err" role="alert"><p>تعذّر تحميل قوائم الاعتماد المهني الآن. حاول مرة أخرى، أو <a href="' + WA + encodeURIComponent('مرحبًا، أريد التأكد من الاعتماد المهني لمهنتي: ') + '" target="_blank" rel="noopener">اسألنا على واتساب</a>.</p></div>';
    });
    return loading;
  }

  function search(text) {
    var t = norm(text);
    if (!t) return [];
    if (/^\d{3,7}$/.test(t)) return idx.filter(function (x) { return x.code.indexOf(t) === 0; }).slice(0, 8);
    var w = t.split(' ');
    var res = [];
    idx.forEach(function (x) {
      for (var i = 0; i < w.length; i++) if (x.k.indexOf(w[i]) === -1) return;
      var a = norm(x.ar), s = a === t ? 0 : a.indexOf(t) === 0 ? 1 : x.k.indexOf(t) !== -1 ? 2 : 3;
      res.push([s, (D.pages[x.code] ? 0 : 1) + (x.code.length > 6 ? 1 : 0), a.length, x]);
    });
    res.sort(function (p, n) { return p[0] - n[0] || p[1] - n[1] || p[2] - n[2]; });
    return res.slice(0, 8).map(function (r) { return r[3]; });
  }

  function kindOf(code) {
    var o = D.byCode[code] || [];
    return o.map(function (x) { return x[3]; });
  }
  var LBL = { q: 'تحقق مهني QVP', e: 'تحقق مهني QVP · هندسي', h: 'الهيئة الصحية', s: 'فحص مهني SVP' };

  function showList(items) {
    hi = -1;
    if (!items.length) { list.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
    list.innerHTML = items.map(function (x, i) {
      var k = x.siteOnly ? '' : kindOf(x.code).map(function (t) { return '<i class="pc-tag pc-t-' + t + '">' + LBL[t] + '</i>'; }).join('');
      return '<li role="option" id="pc-o' + i + '" data-code="' + x.code + '"><b>' + esc(x.ar) + '</b><span class="sd-num">' + x.code + '</span>' + k + '</li>';
    }).join('');
    list.hidden = false; q.setAttribute('aria-expanded', 'true');
  }
  function move(d) {
    var li = list.querySelectorAll('li');
    if (!li.length) return;
    hi = (hi + d + li.length) % li.length;
    [].forEach.call(li, function (e, i) { e.setAttribute('aria-selected', i === hi ? 'true' : 'false'); });
    q.setAttribute('aria-activedescendant', 'pc-o' + hi);
  }

  function svgI(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var I = {
    ok: svgI('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="m9 12 2 2 4-4"/>'),
    no: svgI('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>'),
    med: svgI('<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>'),
    doc: svgI('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
    calc: svgI('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>'),
    wa: svgI('<path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5z"/>'),
    pr: svgI('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>'),
    ext: svgI('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    sh: svgI('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>')
  };

  // V4 2026-12-20: professions with a practice bank in /saudi-svp-exam-practice/ (keep in step with /data/svp/index.json)
  var SVP_SIM = ['933301', '911203', '933402', '931301', '931201', '912902', '932101', '932102', '512001', '514101', '712601', '723101', '741101', '941202', '741201', '514102', '832201', '522301', '412001', '751201', '722101', '753301', '751101', '833201', '834401', '513202', '513101', '833101', '832205', '723302', '711401', '751203', '941101', '933401', '912101', '522304', '522307', '522302', '522102', '522312', '522318', '522320', '911204', '911202', '912201', '912301', '912103', '832101', '833203', '833202', '921101', '751103', '711901', '931206', '941201', '753102', '833204', '821901', '713301', '912102', '921401', '921402', '912903', '912202', '941102', '522306', '834301', '712602', '713203', '741207', '834203', '932901', '522310', '753101', '962102', '962901', '522101', '524601', '754301', '932902', '932903', '821902', '834201', '834202', '834205', '721502', '834303', '713303', '713302', '712403', '522308', '522317', '522321', '524502', '815301', '815701', '815703', '834207', '951003', '524904', '961302', '522303', '9214024', '9214013', '9214035', '832207', '834101', '832204', '833205', '832206', '9141055', '834206', '933201', '933101', '933102', '753104', '753302', '815307', '753103', '753201', '753105', '815305', '522309', '522311', '522305', '524905', '522313', '522314', '522315', '522316', '522319', '524903', '521201', '521101', '952002', '952001', '731301', '514202', '532103', '512003', '512004', '512002', '751502', '962303', '962401', '962402', '962201', '811302', '811305', '811308', '811306', '811307', '931302', '712401', '741302', '713304', '912104', '912203', '912204', '921202'];
  function dual(n) { return n === 1 ? 'دولة واحدة' : n === 2 ? 'دولتين' : '<span class="sd-num">' + n + '</span> ' + (n % 100 >= 3 && n % 100 <= 10 ? 'دول' : 'دولة'); }
  function card(o, cIso, cName) {
    var t = o[3];
    if (t === 'h') return '<div class="pc-prog pc-h"><span class="pc-ico">' + I.med + '</span><div><h3>الهيئة السعودية للتخصصات الصحية</h3><p>نظرًا لأن مهنتك ضمن <strong>المجال الصحي</strong>، تكون المتابعة مع الهيئة السعودية للتخصصات الصحية (التصنيف والتسجيل المهني)، وليس التحقق المهني (QVP) ولا الفحص المهني (SVP).</p><p class="pc-mean">في أوراق مهنتك عندنا: «شهادة التصنيف والتسجيل المهني من الهيئة السعودية للتخصصات الصحية (ممارسة)»، ونتابعها معك. <a href="/pillar-mumaris-plus.html">دليل ممارس بلس</a></p></div></div>';
    if (t === 'q' || t === 'e') return '<div class="pc-prog pc-on"><span class="pc-ico">' + I.ok + '</span><div><h3>برنامج التحقق المهني (QVP) <em class="pc-pill">مفعّل</em></h3><p>المهنة التي اخترتها <strong>مفعّلة</strong> في ' + esc(cName) + ' (التحقق المهني مفعّل في جميع الدول).</p><p class="pc-mean">ماذا يعني لك: مهنة تتطلب <strong>شهادة جامعية</strong> مع <strong>خبرة</strong> بنفس المسمى، ويُطلب «الحصول على شهادة التحقق المهني (QVP)» ضمن الأوراق.' + (t === 'e' ? ' ولأنها مهنة هندسية، يلزم أيضًا التسجيل في الهيئة السعودية للمهندسين بعد مصادقة الشهادة.' : '') + '</p></div></div>';
    var on = (o[4] || []).some(function (i) { return D.countries[i][0] === cIso; });
    var where = (o[4] || []).length;
    return '<div class="pc-prog ' + (on ? 'pc-on' : 'pc-off') + '"><span class="pc-ico">' + (on ? I.ok : I.no) + '</span><div><h3>برنامج الفحص المهني (SVP) <em class="pc-pill">' + (on ? 'مفعّل' : 'لم يُفعّل بعد') + '</em></h3><p>المهنة التي اخترتها ' + (on ? '<strong>مفعّلة</strong> في ' : '<strong>لم تُفعّل بعد</strong> في ') + esc(cName) + '.' + (where ? ' <span class="sd-muted">(مفعّل حاليًا في ' + dual(where) + ')</span>' : '') + '</p><p class="pc-mean">' + (on ? 'ماذا يعني لك: يلزم <strong>اجتياز الفحص المهني</strong> (امتحان حسب مسمى التأشيرة) قبل إصدار التأشيرة. <a href="/saudi-labor-exam-jordan.html">الفحص المهني وحجز موعده</a>' + (SVP_SIM.indexOf(o[0]) >= 0 ? ' · <a href="/saudi-svp-exam-practice/?job=' + o[0] + '">تدرّب على أسئلة متوقعة للفحص</a>' : '') : 'ماذا يعني لك: الفحص المهني <strong>غير مطلوب حاليًا</strong> لهذه المهنة للمقيمين في ' + esc(cName) + '. قد يُفعَّل في أي وقت، لذلك نتأكد منه معك قبل البدء.') + '</p></div></div>';
  }

  // 2026-12-21 (owner): live status from pacc.sa (/.netlify/functions/pacc-live, Netlify function, cached 30 min per code).
  // The saved list (/data/pacc.json) answers at once; the live answer then replaces it, with today's date and time.
  var LIVE = {};
  function isoIdx(iso) {
    for (var i = 0; i < D.countries.length; i++) if (D.countries[i][0] === iso) return i;
    D.countries.push([iso, iso, iso]); return D.countries.length - 1;
  }
  function live(code) {
    if (LIVE[code]) return LIVE[code].p;
    var L = LIVE[code] = { state: 'wait' };
    L.p = fetch('/.netlify/functions/pacc-live?code=' + code, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw 0;
        L.state = 'ok'; L.checked = j.checked;
        L.occ = j.occ.map(function (o) { return [o[0], o[1], o[2], o[3], (o[4] || []).map(isoIdx)]; });
      })
      .catch(function () { L.state = 'fail'; });
    return L.p;
  }
  function sig(rows, iso) { return rows.map(function (o) { return o[3] + (o[3] === 's' ? ((o[4] || []).some(function (i) { return D.countries[i][0] === iso; }) ? '1' : '0') : ''); }).sort().join(','); }
  function when(iso) {
    var d = new Date(iso), now = new Date();
    var t = d.toLocaleTimeString('ar-JO-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
    var same = d.toDateString() === now.toDateString();
    return (same ? 'اليوم ' : '') + '<span class="sd-num">' + d.toLocaleDateString('ar-JO-u-nu-latn') + '</span> الساعة <span class="sd-num">' + t + '</span>';
  }
  function render(code) {
    var L = LIVE[code];
    var occ = (L && L.state === 'ok') ? L.occ : (D.byCode[code] || []);
    var cIso = sel.value || 'JOR';
    var cRow = D.countries.filter(function (c) { return c[0] === cIso; })[0] || ['JOR', 'الأردن'];
    var page = D.pages[code], alias = D.alias[code];
    var name = occ.length ? occ[0][1] : (alias || code);
    current = { code: code, name: name, country: cRow[1] };
    var h = '<div class="pc-res" id="pc-result" tabindex="-1">';
    h += '<div class="pc-head"><div><span class="sd-eyebrow">نتيجة الفحص</span><h2 class="pc-name">' + esc(name) + '</h2>';
    h += '<p class="pc-sub"><span>رمز المهنة <b class="sd-num">' + code + '</b></span>' + (occ.length && occ[0][2] ? '<span lang="en" dir="ltr">' + esc(occ[0][2]) + '</span>' : '') + '<span>دولة الإقامة: <b>' + esc(cRow[1]) + '</b></span></p>';
    if (alias && occ.length && norm(alias) !== norm(name)) h += '<p class="pc-alias">اسمها في قائمة مكتبنا: «' + esc(alias) + '».</p>';
    h += '</div></div>';
    if (!occ.length) {
      h += '<div class="pc-prog pc-off"><span class="pc-ico">' + I.no + '</span><div><h3>غير موجودة في قوائم منصة الاعتماد المهني</h3><p>هذه المهنة لا تظهر حاليًا في قائمة التحقق المهني (QVP) ولا في قائمة الفحص المهني (SVP) المنشورتين على منصة الاعتماد المهني.</p><p class="pc-mean">راجع أوراق مهنتك مع المكتب، فنحن نؤكد لك المطلوب قبل البدء.</p></div></div>';
    } else {
      occ.forEach(function (o) { h += card(o, cIso, cRow[1]); });
    }
    var msg = 'مرحبًا، فحصت مهنتي في الاعتماد المهني على موقعكم:\nالمهنة: ' + name + '\nالرمز: ' + code + '\nدولة الإقامة: ' + cRow[1] + '\nأريد معرفة الأوراق والخطوة التالية.';
    h += '<div class="pc-actions sd-noprint"><div class="pc-main">';
    if (page) h += '<a class="sd-btn sd-btn-primary" href="/p/' + encodeURIComponent(page) + '.html">' + I.doc + 'أوراق المهنة المطلوبة</a>';
    h += '<a class="sd-btn sd-btn-gold" href="' + WA + encodeURIComponent(msg) + '" target="_blank" rel="noopener" data-keep-msg data-track="pacc-check-whatsapp">' + I.wa + 'اسألنا عن مهنتك</a>';
    h += '</div><div class="pc-more"><a class="sd-btn sd-btn-outline" href="/calculator.html">' + I.calc + 'التكلفة</a>';
    h += '<button class="sd-btn sd-btn-outline" type="button" data-pc-share>' + I.sh + 'مشاركة</button>';
    h += '<button class="sd-btn sd-btn-outline" type="button" data-pc-print>' + I.pr + 'طباعة</button>';
    h += '</div></div>';
    var src;
    if (L && L.state === 'ok') {
      src = '<span class="pc-live"><i aria-hidden="true"></i>تم التحقق مباشرة من منصة الاعتماد المهني: ' + when(L.checked) + '.</span>';
      if (sig(L.occ, cIso) !== sig(D.byCode[code] || [], cIso)) src += ' تغيّرت الحالة عن آخر نسخة محفوظة لدينا (<span class="sd-num">' + esc(D.updated) + '</span>)، والنتيجة أعلاه هي الحالية.';
    } else if (L && L.state === 'fail') {
      src = 'تعذّر الاتصال المباشر بمنصة الاعتماد المهني الآن، فالنتيجة حسب آخر نسخة محفوظة لدينا بتاريخ <span class="sd-num">' + esc(D.updated) + '</span>.';
    } else {
      src = '<span class="pc-wait">جارٍ التحقق مباشرة من منصة الاعتماد المهني…</span> النتيجة الآن حسب آخر نسخة محفوظة بتاريخ <span class="sd-num">' + esc(D.updated) + '</span>.';
    }
    h += '<p class="pc-src" aria-live="polite">' + src + ' التفعيل قد يتغير في أي وقت، ويؤكده لك المكتب قبل البدء. <a href="https://pacc.sa/" target="_blank" rel="noopener nofollow">pacc.sa ' + I.ext + '</a></p>';
    h += '</div>';
    out.innerHTML = h;
    try { history.replaceState(null, '', location.pathname + '?code=' + code + (cIso !== 'JOR' ? '&c=' + cIso : '') + '#pc-tool'); } catch (e) {}
    var r = document.getElementById('pc-result');
    if (lastShown !== code) { lastShown = code; if (r && r.getBoundingClientRect().top > window.innerHeight * 0.7) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (!L) live(code).then(function () { if (current && current.code === code) render(code); });
  }
  var lastShown = '';

  function choose(code) {
    list.hidden = true; q.setAttribute('aria-expanded', 'false');
    var x = idx.filter(function (i) { return i.code === code; })[0];
    if (x) q.value = x.ar + ' – ' + x.code;
    render(code);
  }

  function submit() {
    load().then(function () {
      if (!D) return;
      var v = q.value.trim();
      var m = v.match(/(\d{6,7})/);
      if (m && (D.byCode[m[1]] || D.alias[m[1]])) return choose(m[1]);
      var r = search(v);
      if (r.length) return choose(r[0].code);
      out.innerHTML = '<div class="pc-res pc-err" role="status"><p>لم نجد «' + esc(v) + '» في القوائم. جرّب كتابة جزء من اسم المهنة (مثل: محاسب، مهندس، فني) أو رمزها (6 أو 7 أرقام)، أو <a href="' + WA + encodeURIComponent('مرحبًا، أريد معرفة الاعتماد المهني لمهنة: ' + v) + '" target="_blank" rel="noopener">اسألنا على واتساب</a>.</p></div>';
    });
  }

  q.addEventListener('focus', load, { once: true });
  q.addEventListener('input', function () { load().then(function () { if (D) showList(search(q.value)); }); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') { list.hidden = true; }
    else if (e.key === 'Enter' && hi >= 0 && !list.hidden) { e.preventDefault(); choose(list.querySelectorAll('li')[hi].getAttribute('data-code')); }
  });
  list.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); choose(li.getAttribute('data-code')); } });
  document.addEventListener('click', function (e) { if (!root.contains(e.target)) list.hidden = true; });
  function hideList() { list.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
  q.addEventListener('blur', function () { setTimeout(hideList, 120); });
  sel.addEventListener('focus', hideList);
  form.addEventListener('submit', hideList);
  sel.addEventListener('focus', load, { once: true });
  sel.addEventListener('change', function () { if (current) render(current.code); });
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  [].forEach.call(document.querySelectorAll('[data-pc-try]'), function (b) {
    b.addEventListener('click', function () { q.value = b.getAttribute('data-pc-try'); submit(); });
  });

  out.addEventListener('click', function (e) {
    var pr = e.target.closest('[data-pc-print]'), sh = e.target.closest('[data-pc-share]');
    if (pr) {
      var el = document.getElementById('pc-result');
      if (window.SD_print) window.SD_print(el, 'فحص الاعتماد المهني: ' + current.name + ' (' + current.code + ')'); else window.print();
    }
    if (sh) {
      var data = { title: 'فحص الاعتماد المهني: ' + current.name, text: current.name + ' – رمز ' + current.code + ' – ' + current.country + ' | مكتب تأشيرات السعودية في الأردن', url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(data.text + '\n' + data.url).then(function () { sh.lastChild.textContent = 'تم نسخ الرابط'; });
    }
  });

  // deep link: ?code=241101&c=SYR  (used by the profession pages and the share link)
  var sp = new URLSearchParams(location.search), pc = sp.get('code'), cc = sp.get('c');
  if (pc && /^\d{6,7}$/.test(pc)) {
    load().then(function () {
      if (!D) return;
      if (cc) sel.value = cc;
      if (D.byCode[pc] || D.alias[pc]) choose(pc);
    });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '200px' });
    io.observe(root);
  }
})();
