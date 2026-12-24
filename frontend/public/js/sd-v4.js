/* V4 layout helpers (owner review copy 2026-12-20). Loaded by core.js on every page, ~4 KB.
 * 1) Phone tab bar (≤767px): الرئيسية · المهن · المساعد · واتساب · التواصل — replaces the scattered floating buttons.
 * 2) The hero «مساعد المكتب» card: suggestions and the input open the same local assistant with the question.
 * 3) [data-sd-share]: phone → the system share sheet; desktop → the site's existing share menu. Clean public links only. */
(function () {
  'use strict';
  if (window.__sdV4 || /^\/admin/.test(location.pathname)) return; window.__sdV4 = 1;
  var WA = 'https://wa.me/962789881009';
  var IC = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    jobs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    ask: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h6M9 13.5h4"/>',
    wa: '<path d="M20.5 3.5A11 11 0 0 0 3.4 17.1L2 22l5-1.3A11 11 0 0 0 20.5 3.5z"/><path d="M8.5 7.8c.3-.7.6-.7 1-.7h.7c.2 0 .5.1.6.5l.9 2.1c.1.2 0 .5-.1.7l-.6.7c-.1.2-.2.4 0 .6.6 1 1.4 1.8 2.4 2.4.2.1.4.1.6 0l.7-.6c.2-.2.5-.2.7-.1l2.1.9c.3.1.5.4.5.6v.7c0 .4 0 .7-.7 1-1 .5-2.6.4-4.6-.8-2-1.2-3.4-3-4-4.6-.4-1.2-.5-2.4-.2-3.4z"/>',
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  var CSS = '#sd-tabbar{display:none}#sd-tabsheet[hidden]{display:none!important}'
    + '@media (max-width:767px){'
    + 'body.sd-has-tabbar{padding-bottom:calc(68px + env(safe-area-inset-bottom,0px))!important}'
    + '#sd-tabbar{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;inset:auto 0 0 0;z-index:47;height:calc(66px + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);background:rgba(255,255,255,.98);border-top:1px solid #DDE3EC;box-shadow:0 -8px 22px -16px rgba(15,27,45,.45);transition:transform .2s ease}'
    + '#sd-tabbar a,#sd-tabbar button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:44px;border:0;background:none;color:#5B6B82;font:inherit;font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent}'
    + '#sd-tabbar svg{width:23px;height:23px}'
    + '#sd-tabbar [aria-current=page],#sd-tabbar [aria-expanded=true]{color:#1B2A41;font-weight:800}'
    + '#sd-tabbar [aria-current=page]::before,#sd-tabbar [aria-expanded=true]::before{content:"";position:absolute;top:0;inset-inline:22%;height:3px;border-radius:0 0 3px 3px;background:#C9A35E}'
    + '#sd-tabbar [data-tab=ask] svg{color:#8A6A2B}'
    + '#sd-tabbar [data-tab=wa] svg{color:#1F9D55}'
    + 'body.sd-tb-hide #sd-tabbar{transform:translateY(110%)}'
    + 'body.sd-kb #sd-tabbar,html.sda-open #sd-tabbar,html.uh-menu-open #sd-tabbar,body:has(#sd-drawer.open) #sd-tabbar{transform:translateY(110%)}'
    + 'body.sd-has-tabbar #sd-fab-dock,body.sd-has-tabbar #sv-floating-contact,body.sd-has-tabbar #page-share-fab,body.sd-has-tabbar #scroll-to-top-btn,body.sd-has-tabbar #sda-btn,body.sd-has-tabbar .sd-fab{display:none!important}'
    + 'body.sd-has-tabbar #page-share-menu{bottom:calc(78px + env(safe-area-inset-bottom,0px))!important}'
    + 'body.sd-has-tabbar #m-dock{bottom:calc(66px + env(safe-area-inset-bottom,0px))!important}'
    + '#sd-tabsheet{position:fixed;inset:0;z-index:48;background:rgba(15,27,45,.38);display:flex;align-items:flex-end}'
    + '#sd-tabsheet .sh-in{width:100%;background:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(80px + env(safe-area-inset-bottom,0px));display:grid;gap:8px;box-shadow:0 -10px 30px -14px rgba(15,27,45,.5)}'
    + '#sd-tabsheet b{font-size:16px;color:#1B2A41;margin-bottom:2px}'
    + '#sd-tabsheet a,#sd-tabsheet button{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 12px;border-radius:12px;border:1px solid #DDE3EC;background:#F7F9FC;color:#1B2A41;font:inherit;font-size:15px;font-weight:600;text-decoration:none;text-align:start;cursor:pointer}'
    + '#sd-tabsheet svg{width:22px;height:22px;color:#8A6A2B;flex:none}'
    + '#sd-tabsheet .v{margin-inline-start:auto;color:#5B6B82;font-size:13.5px;font-weight:500}'
    + '}'
    /* owner round 2: no floating call button (the header has «تواصل معنا»), no share button on the homepage,
       WhatsApp in a calm WhatsApp green so it reads as WhatsApp at a glance */
    + 'html body .sd-fab a.call,html body #sv-floating-contact .sv-fab-call{display:none!important}'
    + 'html.sd-home body #page-share-fab,html.sd-home body #page-share-menu{display:none!important}'
    + 'html body .sd-fab a[data-testid=floating-whatsapp],html body #sv-floating-contact .sv-fab-wa{background:#1F9D55!important;border-color:#1F9D55!important;color:#fff!important;box-shadow:0 8px 20px -6px rgba(31,157,85,.55)!important}'
    + 'html body .sd-fab a[data-testid=floating-whatsapp]:hover,html body #sv-floating-contact .sv-fab-wa:hover{background:#17864A!important}'
    + '.sd-hero-wa svg,.sd-hero-wa .ic{color:#1F9D55!important}'
    + '@media (max-width:767px){#sd-tabbar [data-tab=wa] svg{color:#1F9D55}#sd-tabsheet [data-wa] svg{color:#1F9D55}'
    + '#sd-up{position:fixed;left:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:46;display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid rgba(201,163,94,.6);background:rgba(27,42,65,.82);color:#F3E3BE;box-shadow:0 4px 14px rgba(15,27,45,.22);opacity:0;transform:translateY(10px) scale(.9);pointer-events:none;transition:opacity .25s,transform .25s;cursor:pointer}#sd-up span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}'
    + '#sd-up svg{width:16px;height:16px}'
    + '#sd-up.on{opacity:1;transform:none;pointer-events:auto}'
    + '#sd-up.glow{animation:sdUpGlow 1.6s ease-out 1}'
    + '@keyframes sdUpGlow{0%{box-shadow:0 0 0 0 rgba(201,163,94,.55)}100%{box-shadow:0 0 0 12px rgba(201,163,94,0)}}'
    + 'body.sd-kb #sd-up,html.sda-open #sd-up,html.uh-menu-open #sd-up{display:none}'
    + '}'
    + '@media (min-width:768px){#sd-up{display:none}}'
    + '@media (prefers-reduced-motion:reduce){#sd-up{transition:none}#sd-up.glow{animation:none}}'
    + '@media print{#sd-tabbar,#sd-tabsheet,#sd-up{display:none!important}}';
  (function () { var p = location.pathname; if (p === '/' || p === '/index.html' || p === '/en/' || p === '/en/index.html') document.documentElement.classList.add('sd-home'); })();
  var st = document.createElement('style'); st.id = 'sd-v4-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  function t(ar, en) { return EN ? en : ar; }

  /* the public link of this page: only the path, plus the profession code where it matters */
  function cleanUrl() {
    var u = location.origin + location.pathname, q = new URLSearchParams(location.search);
    var keep = ['job', 'code'].filter(function (k) { return /^\d{6,7}$/.test(q.get(k) || ''); });
    if (keep.length) u += '?' + keep[0] + '=' + q.get(keep[0]);
    return u;
  }
  function share() {
    var url = cleanUrl();
    if (navigator.share && window.matchMedia('(max-width:767px)').matches) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    var fab = document.getElementById('page-share-fab');
    if (fab) { fab.click(); return; }
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast(t('نُسخ رابط الصفحة', 'Link copied')); }, function () { prompt(t('انسخ الرابط', 'Copy the link'), url); });
    else prompt(t('انسخ الرابط', 'Copy the link'), url);
  }
  window.sdV4Share = share;
  var toastEl;
  function toast(m) { if (window.sdToast) return window.sdToast(m); if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'sd-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); } toastEl.textContent = m; toastEl.classList.add('show'); setTimeout(function () { toastEl.classList.remove('show'); }, 2200); }

  function openAssistant(q) {
    var go = function () { if (!window.SDAssistant) return; if (q && window.SDAssistant.ask) window.SDAssistant.ask(q); else window.SDAssistant.open(); };
    if (window.SDAssistant) return go();
    var b = document.getElementById('sda-btn');
    if (!b) { location.href = WA; return; }
    b.click();
    var n = 0, iv = setInterval(function () { if (window.SDAssistant || ++n > 60) { clearInterval(iv); if (q) go(); } }, 80);
  }
  window.sdV4Ask = openAssistant;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-sd-ask]'); if (!b) return; e.preventDefault(); openAssistant(b.getAttribute('data-sd-ask')); });

  /* round 2 (owner): every WhatsApp message to the office says which page it was sent from, so the office knows
     where the client came from (profession page, exam, investors, engineers…). Added at click time, after all other
     scripts have built their own message; nothing is sent automatically, the client still presses send. */
  function waSource(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/962789881009"],a[href*="api.whatsapp.com/send"]');
    if (!a) return;
    try {
      var u = new URL(a.getAttribute('href'), location.href), key = u.hostname.indexOf('wa.me') >= 0 ? 'text' : 'text';
      if (u.hostname.indexOf('api.whatsapp.com') >= 0 && (u.searchParams.get('phone') || '').indexOf('962789881009') < 0) return;
      var t = u.searchParams.get(key) || (document.documentElement.lang === 'en' ? 'Hello, I have a question.' : 'مرحبًا، لدي استفسار.');
      if (t.indexOf('saudia-visa.com') >= 0 || t.indexOf('— من صفحة') >= 0 || t.indexOf('— Sent from') >= 0) return;
      var h = document.querySelector('main h1, h1'), name = ((h && h.textContent) || document.title || '').replace(/\s+/g, ' ').trim().slice(0, 90);
      var ctx = (document.body.getAttribute('data-wa-ctx') || '').trim();
      var link = 'https://saudia-visa.com' + decodeURI(location.pathname) + (location.search || '');
      var en = document.documentElement.lang === 'en';
      t += '\n\n' + (en ? '— Sent from page: ' : '— من صفحة: ') + name + (ctx ? ' · ' + ctx : '') + '\n' + link;
      if (u.hostname.indexOf('wa.me') >= 0) a.setAttribute('href', 'https://wa.me/962789881009?text=' + encodeURIComponent(t));
      else { u.searchParams.set(key, t); a.setAttribute('href', u.toString()); }
    } catch (_) {}
  }
  document.addEventListener('click', waSource, true);
  document.addEventListener('auxclick', waSource, true);
  function run() {
    /* hero assistant card */
    document.querySelectorAll('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { openAssistant(b.getAttribute('data-ask')); }); });
    document.querySelectorAll('[data-ask-form]').forEach(function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); var i = f.querySelector('input'); var v = (i.value || '').trim(); i.value = ''; openAssistant(v || null); });
    });
    if (!window.__sdToolsShare) document.querySelectorAll('[data-sd-share]').forEach(function (b) {
      if (b.__sdV4) return; b.__sdV4 = 1;
      b.addEventListener('click', function (e) { e.stopImmediatePropagation(); share(); }, true);
    });

    /* phone tab bar */
    if (document.getElementById('sd-tabbar')) return;
    var path = location.pathname;
    var cur = path === '/' || /\/index\.html$/.test(path) && path.split('/').length < 3 ? 'home' : (/^\/(professions|p\/)/.test(path) || /\/professions\.html/.test(path)) ? 'jobs' : '';
    var nav = document.createElement('nav'); nav.id = 'sd-tabbar'; nav.setAttribute('aria-label', t('التنقل السريع', 'Quick navigation'));
    function item(k, label, href, extra) {
      return (href ? '<a href="' + href + '"' : '<button type="button"') + ' data-tab="' + k + '"' + (cur === k ? ' aria-current="page"' : '') + (extra || '') + '>' + svg(k) + '<span>' + label + '</span>' + (href ? '</a>' : '</button>');
    }
    nav.innerHTML = item('home', t('الرئيسية', 'Home'), EN ? '/en/' : '/')
      + item('jobs', t('المهن', 'Jobs'), '/professions.html')
      + item('ask', t('المساعد', 'Assistant'), '')
      + item('wa', t('واتساب', 'WhatsApp'), WA, ' target="_blank" rel="noopener"')
      + item('call', t('التواصل', 'Contact'), '', ' aria-haspopup="dialog" aria-expanded="false"');
    var sheet = document.createElement('div'); sheet.id = 'sd-tabsheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', t('التواصل', 'Contact'));
    sheet.innerHTML = '<div class="sh-in"><b>' + t('تواصل مع المكتب', 'Contact the office') + '</b>'
      + '<a href="tel:+962789881009">' + svg('call') + '<span>' + t('اتصال مباشر', 'Call') + '</span><span class="v" dir="ltr">+962 78 988 1009</span></a>'
      + '<a href="mailto:Visa@saudia-visa.com">' + svg('mail') + '<span>' + t('البريد الرسمي', 'Email') + '</span><span class="v" dir="ltr">Visa@saudia-visa.com</span></a>'
      + '<a href="/#contact">' + svg('pin') + '<span>' + t('موقع المكتب', 'Office location') + '</span><span class="v">' + t('جبل عمّان، الدوار الأول', 'Jabal Amman, 1st Circle') + '</span></a>'
      + '<button type="button" data-sheet-share>' + svg('share') + '<span>' + t('مشاركة هذه الصفحة', 'Share this page') + '</span></button></div>';
    document.body.appendChild(sheet); document.body.appendChild(nav); document.body.classList.add('sd-has-tabbar');
    var callBtn = nav.querySelector('[data-tab="call"]');
    function closeSheet() { sheet.hidden = true; callBtn.setAttribute('aria-expanded', 'false'); }
    callBtn.addEventListener('click', function () { var o = sheet.hidden; sheet.hidden = !o; callBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) { var a = sheet.querySelector('a'); if (a) a.focus(); } });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    sheet.querySelector('[data-sheet-share]').addEventListener('click', function () { closeSheet(); share(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { closeSheet(); callBtn.focus(); } });
    nav.querySelector('[data-tab="ask"]').addEventListener('click', function () { closeSheet(); openAssistant(null); });
    if (document.documentElement.classList.contains('sd-home')) { var shb = sheet.querySelector('[data-sheet-share]'); if (shb) shb.remove(); }
    /* phone: a small «للأعلى» pill, only after a long scroll down; it glows once when it appears */
    var up = document.createElement('button'); up.type = 'button'; up.id = 'sd-up'; up.setAttribute('aria-label', t('العودة إلى أعلى الصفحة', 'Back to top'));
    up.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg><span>' + t('للأعلى', 'Top') + '</span>';
    up.tabIndex = -1; document.body.appendChild(up);
    up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
    /* owner 2026-12-21: while the visitor reads a documents list and scrolls DOWN, the bar slides away so it never sits on
       the list; it comes back at once on any scroll up, at the end of the page, or when no documents list is on screen */
    var lastY = window.pageYOffset, DOCS = 'ol.sd-wm-screen,#sd-docs,main > ul.space-y-4,#smart-fallback-results ol';
    function docsInView() { var els = document.querySelectorAll(DOCS), h = window.innerHeight; for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.height && r.top < h - 80 && r.bottom > 120) return true; } return false; }
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset, dy = y - lastY; if (Math.abs(dy) < 6) return; lastY = y;
      var de = document.documentElement, atEnd = y + window.innerHeight >= de.scrollHeight - 40;
      document.body.classList.toggle('sd-tb-hide', dy > 0 && !atEnd && docsInView());
    }, { passive: true });
    var upOn = false, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var de = document.documentElement, on = window.pageYOffset > Math.max(window.innerHeight * 1.5, (de.scrollHeight - window.innerHeight) * 0.45);
        if (on !== upOn) { upOn = on; up.classList.toggle('on', on); up.tabIndex = on ? 0 : -1; if (on) { up.classList.remove('glow'); void up.offsetWidth; up.classList.add('glow'); } }
      });
    }, { passive: true });
    /* the keyboard is up: give the field the room */
    document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')) document.body.classList.add('sd-kb'); });
    document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!(a && a.matches && a.matches('input,textarea,select'))) document.body.classList.remove('sd-kb'); }, 120); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
