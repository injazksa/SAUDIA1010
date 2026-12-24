/* sd-batch.js — 2026-12-21. Companies: one profession or code per line (up to 15 rows) →
 * grouped results with "open documents" and "share" per profession.
 * Data: /data/prof-index.json (≈40 KB gzip), fetched only when the visitor starts typing.
 * Order: 6-digit code → exact Arabic / English / alias → otherwise choices (not shareable until one is picked).
 * Nothing is sent; no names or phones are asked for; links carry no row numbers or company data. */
(function () {
  var root = document.getElementById('sd-batch'); if (!root) return;
  var MAX = 15, data = null, loading = null, byCode = {}, byName = {}, list = [];
  var ta = root.querySelector('textarea'), out = root.querySelector('.sdb-out'), btn = root.querySelector('[data-b="run"]'),
    demo = root.querySelector('[data-b="demo"]'), cnt = root.querySelector('.sdb-count'), stale = root.querySelector('.sdb-stale');
  var EN = (document.documentElement.lang || '').slice(0, 2) === 'en';
  var picks = {};

  function digits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }); }
  function norm(s) {
    return digits(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/^(ال)(?=\S{3,})/, '').replace(/[^\u0600-\u06FFa-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) loading = fetch('/data/prof-index.json?v=20261222').then(function (r) { return r.json(); }).then(function (j) {
      data = j; list = j.rows;
      list.forEach(function (r) {
        byCode[r[0]] = r;
        [r[1], r[2]].concat(r[4] || []).forEach(function (n) { if (!n) return; var k = norm(n); if (k && !byName[k]) byName[k] = r; });
      });
      return data;
    });
    return loading;
  }
  var COMMON = { 'مهندس': ['214201', '216101', '215101', '214401'], 'engineer': ['214201', '216101', '215101', '214401'] };
  function near(q) {
    var k0 = norm(q); if (COMMON[k0]) return COMMON[k0].map(function (c) { return byCode[c]; }).filter(Boolean);
    var k = k0, w = k.split(' ').filter(function (x) { return x.length > 1; }); if (!w.length) return [];
    var sc = [];
    list.forEach(function (r) {
      var a = norm(r[1]), e = norm(r[2] || ''), s = 0;
      w.forEach(function (x) { if ((' ' + a + ' ').indexOf(' ' + x) > -1) s += 2; else if (a.indexOf(x) > -1) s += 1; if (e && (' ' + e + ' ').indexOf(' ' + x) > -1) s += 2; });
      if (s) { if (a.indexOf(k) === 0 || e.indexOf(k) === 0) s += 3; if (r[3]) s += 1.5; sc.push([s - a.length / 100, r]); }
    });
    sc.sort(function (x, y) { return y[0] - x[0]; });
    return sc.slice(0, 3).map(function (x) { return x[1]; });
  }
  function resolve(line) {
    var t = digits(line).trim(), m = t.match(/\b(\d{6,7})\b/);
    if (m && byCode[m[1]]) return { kind: 'ok', r: byCode[m[1]] };
    var k = norm(t.replace(/\b\d{6,}\b/g, ''));
    if (k && byName[k]) return { kind: 'ok', r: byName[k] };
    var c = near(t); return c.length ? { kind: 'pick', c: c } : { kind: 'none' };
  }
  function lines() { return ta.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function url(r) { return r[3] ? '/p/' + r[3] + '.html' : '/professions.html?search=' + r[0]; }
  function title(r) { return EN && r[2] ? r[2] : r[1]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var L = EN
    ? { rows: 'row', rowsN: 'rows', open: 'Open documents', share: 'Share', pick: 'Which profession do you mean?', none: 'Not found in our list — search the professions guide', ok: 'professions ready', max: 'Only the first 15 rows are reviewed.', chk: 'Search', of: 'of the rows', rowL: 'Row', more: 'None of these? Search the guide' }
    : { rows: 'صف', rowsN: 'صفوف', open: 'فتح الأوراق', share: 'مشاركة', pick: 'أي مهنة تقصد؟', none: 'لم نجدها في القائمة — ابحث في دليل المهن', ok: 'مهن جاهزة', max: 'تُراجع أول 15 صفًا فقط.', chk: 'ابحث', of: 'من الصفوف', rowL: 'الصف', more: 'ليست منها؟ ابحث في دليل المهن' };

  function count() {
    var n = lines().length; cnt.textContent = Math.min(n, MAX) + ' / ' + MAX;
    cnt.classList.toggle('is-over', n > MAX);
    if (out.querySelector('.sdb-item')) { stale.hidden = false; out.classList.add('is-stale'); }
  }
  function run() {
    btn.disabled = true;
    load().then(function () {
      btn.disabled = false; stale.hidden = true; out.classList.remove('is-stale');
      var ls = lines(), over = ls.length > MAX; ls = ls.slice(0, MAX);
      var groups = {}, order = [], issues = [];
      ls.forEach(function (l, i) {
        var res = picks[norm(l)] ? { kind: 'ok', r: picks[norm(l)] } : resolve(l);
        if (res.kind === 'ok') { var c = res.r[0]; if (!groups[c]) { groups[c] = { r: res.r, rows: [] }; order.push(c); } groups[c].rows.push(i + 1); }
        else issues.push({ i: i + 1, l: l, res: res });
      });
      var h = '';
      if (over) h += '<p class="sdb-warn" role="note">' + L.max + '</p>';
      if (order.length) h += '<h3 class="sdb-h">' + order.length + ' ' + L.ok + '</h3><ul class="sdb-list">' + order.map(function (c) {
        var g = groups[c], n = g.rows.length;
        return '<li class="sdb-item"><div class="sdb-name"><strong>' + esc(title(g.r)) + '</strong><span class="sdb-code">' + c + '</span>'
          + '<span class="sdb-rows">' + (n > 1 ? n + ' ' + L.rowsN : '1 ' + L.rows) + ' · ' + L.rowL + ' ' + g.rows.join('، ') + '</span></div>'
          + '<div class="sdb-acts"><a class="sdb-open" href="' + url(g.r) + '">' + L.open + '</a>'
          + '<button type="button" class="sdb-share" data-code="' + c + '">' + L.share + '</button></div></li>';
      }).join('') + '</ul>';
      if (issues.length) h += '<ul class="sdb-list sdb-issues">' + issues.map(function (x) {
        if (x.res.kind === 'pick') return '<li class="sdb-item is-pick"><div class="sdb-name"><span class="sdb-rows">' + L.rowL + ' ' + x.i + '</span><strong>' + esc(x.l) + '</strong><span class="sdb-q">' + L.pick + '</span></div>'
          + '<div class="sdb-choices">' + x.res.c.map(function (r) { return '<button type="button" data-pick="' + r[0] + '" data-line="' + esc(x.l) + '">' + esc(title(r)) + ' <span class="sdb-code">' + r[0] + '</span></button>'; }).join('') + '<a class="sdb-more" href="/professions.html?search=' + encodeURIComponent(x.l) + '">' + L.more + '</a></div></li>';
        return '<li class="sdb-item is-none"><div class="sdb-name"><span class="sdb-rows">' + L.rowL + ' ' + x.i + '</span><strong>' + esc(x.l) + '</strong></div>'
          + '<a class="sdb-open" href="/professions.html?search=' + encodeURIComponent(x.l) + '">' + L.none + '</a></li>';
      }).join('') + '</ul>';
      out.innerHTML = h;
      var hd = out.querySelector('.sdb-h, .sdb-item'); if (hd && window.innerWidth < 768) hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, function () { btn.disabled = false; out.innerHTML = '<p class="sdb-warn">' + (EN ? 'Could not load the list. Check your connection and try again.' : 'تعذّر تحميل القائمة. تحقّق من الاتصال وحاول مرة أخرى.') + '</p>'; });
  }
  ta.addEventListener('focus', load, { once: true });
  ta.addEventListener('input', count);
  btn.addEventListener('click', run);
  if (demo) demo.addEventListener('click', function () { ta.value = EN ? 'Accountant\n933402\nCivil Engineer\nwarehouse worker\nengineer' : 'محاسب\n933402\nمهندس مدني\nعامل مستودع\nمحاسب\nمهندس'; count(); run(); });
  out.addEventListener('click', function (e) {
    var p = e.target.closest('[data-pick]');
    if (p) { picks[norm(p.getAttribute('data-line'))] = byCode[p.getAttribute('data-pick')]; run(); return; }
    var s = e.target.closest('.sdb-share'); if (!s) return;
    var r = byCode[s.getAttribute('data-code')];
    function go() { window.SDShare.open({ title: title(r), code: r[0], url: url(r) }); }
    if (window.SDShare) go(); else { var sc = document.createElement('script'); sc.src = '/js/sd-share.js?v=20261221b'; sc.onload = go; document.head.appendChild(sc); }
  });
  count();
})();
