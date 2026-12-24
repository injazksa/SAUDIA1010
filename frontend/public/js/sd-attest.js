/* js/sd-attest.js — certificates.html: three taps (document, country, stamps already on it) → the next step, the stamps in order and the papers.
   Rules are the office's own (saudi-document-attestation-jordan.js); the long guide stays there. Nothing is sent or stored. */
(function () {
  'use strict';
  var box = document.getElementById('attest'); if (!box) return;
  var WA = 'https://wa.me/962789881009?text=';
  var MFA = 'وزارة الخارجية الأردنية', EMB = 'تصديق السفارة السعودية في عمّان (يتابعه المكتب)';
  var SMFA = 'وزارة الخارجية السعودية', MUS = 'نتيجة «مصادقة» (يقدّم المكتب طلبها عنك)';
  var LINK = { r: 'صورة الإقامة السعودية', v: 'عقد العمل، وصورة التأشيرة إن صدرت' };
  var D = {
    university: { n: 'شهادة جامعية', jo: ['الجامعة', 'وزارة التعليم العالي', MFA, MUS], sa: ['الجامعة', SMFA, EMB], out: 'الجامعة', p: ['أصل الشهادة الجامعية', 'كشف العلامات'], link: 1, notesa: 'لاستخدام الشهادة في الأردن أيضًا: ختم السفارة الأردنية في السعودية، ثم وزارة الخارجية الأردنية.', more: '/saudi-university-certificate-attestation/' },
    school: { n: 'شهادة مدرسية أو ثانوية', jo: ['وزارة التربية والتعليم', MFA], p: ['أصل الشهادة المدرسية'], last: 'وزارة التربية والتعليم الأردنية، وجهات أخرى حسب الحالة' },
    experience: { n: 'شهادة خبرة', jo: ['مكتب العمل', MFA], sa: ['الغرفة التجارية السعودية', SMFA, EMB], out: 'الشركة التي أصدرت الشهادة', emb: 'السفارة الأردنية في تلك الدولة', psa: ['صورة عن شهادة الخبرة مختومة من الغرفة التجارية ووزارة الخارجية السعودية', 'صورة عن إقامة المستفيد في السعودية'], p: ['أصل شهادة الخبرة', 'صورة عن إقامة المستفيد في السعودية'], note: 'هذا المسار لتصديق شهادة الخبرة وحدها. إذا كانت الشهادة لملف تأشيرة عمل، راجع أوراق مهنتك.' },
    civil: { n: 'ميلاد، زواج، طلاق أو وفاة', jo: [MFA], p: ['الوثيقة الأصلية'], pjo: ['صورة طبق الأصل مختومة من وزارة الخارجية الأردنية، مثل نسخة «سند»'], note1: 'للوثائق المدنية الأردنية تكفي الصورة طبق الأصل المختومة، ولا يلزم الأصل.' },
    medical: { n: 'تقرير طبي', jo: ['الطبيب أو المستشفى', 'نقابة الأطباء عند انطباقها', 'وزارة الصحة الأردنية', MFA], p: ['أصل التقرير الطبي أو الإجازة المرضية'], note: 'يجب ألا يذكر التقرير أي نوع دواء.' },
    agency: { n: 'وكالة', jo: ['المحكمة أو كاتب العدل', MFA], p: ['أصل الوكالة'], last: 'كاتب العدل ووزارة الخارجية الأردنية، حسب الحالة', note: 'الوكالة تكون خاصة بالسعودية والغرض مكتوب فيها بالتفصيل. الوكالة العامة مقبولة للإرث والتركة فقط.' },
    commercial: { n: 'وثائق شركة', jo: ['دائرة مراقبة الشركات', MFA], p: ['عقد تأسيس الشركة', 'السجل التجاري', 'ميزانية آخر سنة، وختم الخارجية ظاهر على صفحة المركز المالي', 'إقامة صاحب الشركة في السعودية، أو وكالة لشخص مقيم فيها'], sa: ['الغرفة التجارية السعودية', SMFA, EMB], psa: ['صورة عن السجل التجاري والوثائق مختومة من الغرفة التجارية ووزارة الخارجية السعودية'] },
    other: { n: 'وثيقة أخرى', jo: ['الجهة الأردنية التي أصدرتها', MFA], p: ['الوثيقة كما صدرت'], note: 'أرسل صورة واضحة للمكتب ليؤكد المسار قبل التسليم.' }
  };
  var C = { jordan: 'الأردن', saudi: 'السعودية', other: 'دولة أخرى' };
  var S = { d: '', c: '', l: '', on: {} };
  function el(id) { return document.getElementById(id); }
  function chain() {
    var x = D[S.d];
    if (S.c === 'jordan') return x.jo.concat(EMB);
    if (S.c === 'saudi') return x.sa || [SMFA + ' (ختم على الأصل)', EMB, x.last || 'الأختام الأردنية المطلوبة لهذه الوثيقة، يحددها المكتب'];
    return [x.out || 'الجهة التي أصدرت الوثيقة', 'وزارة خارجية تلك الدولة', x.emb || (x.link ? 'سفارة تلك الدولة في عمّان' : 'سفارة تلك الدولة في عمّان، أو السفارة الأردنية فيها'), MFA].concat(x.link ? [MUS] : [], EMB);
  }
  function canTick(s) { return s !== EMB && !/يحدد|حسب الحالة/.test(s); }
  function papers() {
    var x = D[S.d], p = (S.c === 'jordan' && x.pjo ? x.pjo : S.c === 'saudi' && x.psa ? x.psa : x.p).slice();
    if (x.link && S.l && S.l !== 'n') p.push(LINK[S.l]);
    if (x.link && S.c !== 'saudi') p.push('نتيجة «مصادقة»، أو نقدّم الطلب عنك');
    return p;
  }
  function li(a) { return a.map(function (t) { return '<li>' + t + '</li>'; }).join(''); }
  function show() {
    [].forEach.call(box.querySelectorAll('[data-d]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-d') === S.d); });
    [].forEach.call(box.querySelectorAll('[data-c]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === S.c); });
    [].forEach.call(box.querySelectorAll('[data-l]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-l') === S.l); });
    el('at-q2').hidden = !S.d;
    var uni = S.d && D[S.d].link, q3 = el('at-q3'); q3.hidden = !(uni && S.c);
    var out = el('at-out'), ready = S.d && S.c && (!uni || S.l); out.hidden = !ready; if (!ready) return;
    var x = D[S.d], ch = chain(), next = -1, i, title = x.n + '، صادرة من ' + C[S.c];
    for (i = 0; i < ch.length; i++) if (!S.on[i]) { next = i; break; }
    var stop = uni && S.l === 'n', nt = stop ? 'ابدأ بطلب «مصادقة»، ونقدّمه عنك. تصديق السفارة يحتاج أيضًا إقامة سعودية، أو عقد عمل وتأشيرة.' : ch[next] === EMB ? 'أختامك جاهزة. سلّم الأوراق للمكتب ليتابع تصديق السفارة.' : ch[next];
    var notes = [x.note, S.c === 'jordan' ? x.note1 : '', S.c === 'saudi' ? x.notesa || '' : '', S.c === 'saudi' && !x.psa ? 'يلزم الأصل للوثائق الصادرة من السعودية، ولا تكفي الصورة' + (S.d === 'agency' ? ' إلا للوكالة المصدقة إلكترونيًا من الخارجية السعودية.' : '.') : ''].filter(Boolean);
    el('at-title').textContent = title;
    el('at-next').innerHTML = '<span>خطوتك التالية</span><b>' + nt + '</b>';
    el('at-chain').innerHTML = ch.map(function (s, k) {
      return '<div role="listitem" class="st ' + (S.on[k] ? 'done' : k === next && !stop ? 'now' : '') + '">' + (canTick(s) ? '<label><input type="checkbox" class="at-cb" data-s="' + k + '"' + (S.on[k] ? ' checked' : '') + '><i aria-hidden="true">' + (S.on[k] ? '✓' : k + 1) + '</i><span>' + s + '</span><em>' + (S.on[k] ? 'موجود' : 'اضغط إن كان موجودًا') + '</em></label>' : '<div><i aria-hidden="true">' + (k + 1) + '</i><span>' + s + '</span></div>') + '</div>';
    }).join('');
    el('at-papers').innerHTML = li(papers());
    el('at-notes').innerHTML = notes.map(function (n) { return '<p>' + n + '</p>'; }).join('');
    var have = ch.filter(function (s, k) { return S.on[k]; });
    el('at-wa').href = WA + encodeURIComponent('مرحبًا، أريد تصديق: ' + title + '.\nالأختام الموجودة: ' + (have.length ? have.join('، ') : 'لا يوجد بعد') + '.\nأرجو تأكيد المطلوب.');
    el('at-more').href = x.more || 'saudi-document-attestation-jordan.html';
  }
  box.addEventListener('change', function (e) {
    var k = e.target.getAttribute('data-s'); if (k === null) return;
    S.on[k] = e.target.checked; show(); var n = box.querySelector('[data-s="' + k + '"]'); if (n) n.focus({ preventScroll: true });
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-d')) { S.d = b.getAttribute('data-d'); S.on = {}; }
    else if (b.hasAttribute('data-c')) { S.c = b.getAttribute('data-c'); S.on = {}; }
    else if (b.hasAttribute('data-l')) S.l = b.getAttribute('data-l');
    else if (b.id === 'at-print') { var o = el('at-out'); if (window.SD_print) window.SD_print(o, 'مسار تصديق: ' + D[S.d].n, 'بلد الإصدار: ' + C[S.c]); else window.print(); return; }
    else if (b.id === 'at-reset') { S = { d: '', c: '', l: '', on: {} }; show(); el('attest').scrollIntoView({ block: 'start' }); return; }
    else return;
    show();
    var t = !el('at-out').hidden ? el('at-out') : !el('at-q3').hidden ? el('at-q3') : el('at-q2'), r = t.getBoundingClientRect();
    if (r.top > innerHeight * 0.55 || r.top < 0) t.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  show();
})();
