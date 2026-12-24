/* js/sd-install.js — «ثبّت التطبيق» hint.
   Owner 2026-12-21: a small, quiet navy pill that slides in under the header — never a sudden block over the content.
   • Shown only on: the home page, the professions search page (not while a documents list is open), the documents
     tracker, authorization, companies and investors pages — never on profession pages or over a documents list.
   • At most once per visit (browser session); hides itself after 8 s; closed with × = not shown again for 14 days.
   • Chrome / Edge / Android / desktop: «ثبّت» opens the browser's own install window (beforeinstallprompt).
   • iPhone / iPad Safari (no install window there): «ثبّت» opens the two steps (Share, then «إضافة إلى الشاشة الرئيسية»).
   • Never inside the installed app, never printed. Loaded by core.js after the page has finished loading. */
(function () {
  'use strict';
  if (window.__sdInstall) return; window.__sdInstall = true;
  var EN = /^en/i.test(document.documentElement.lang || '');
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) return;
  var KEY = 'sd-install-dismissed', SKEY = 'sd-install-seen';
  function dismissedRecently() { try { var t = +localStorage.getItem(KEY); return t && Date.now() - t < 14 * 864e5; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* private mode */ } }
  function seenThisVisit() { try { return !!sessionStorage.getItem(SKEY); } catch (e) { return false; } }
  function markSeen() { try { sessionStorage.setItem(SKEY, '1'); } catch (e) { /* private mode */ } }
  if (dismissedRecently() || seenThisVisit()) return;
  var p = decodeURIComponent(location.pathname).replace(/index\.html$/, '');
  var PAGES = /^\/(en\/?)?$|^\/professions\.html$|^\/saudi-visa-documents-tracker\.html$|^\/saudi-work-visa-authorization\.html$|^\/corporate\.html$|^\/saudi-investor-visa-jordan\/?$/;
  if (!PAGES.test(p) && !document.documentElement.classList.contains('sd-home')) return;
  function docsOpen() { return !!document.querySelector('ol.sd-wm-screen, #sd-docs, #professionModal:not(.hidden)'); }

  var CSS = '.sd-install{position:fixed;top:var(--sd-inst-top,72px);inset-inline-start:50%;transform:translateX(50%);z-index:9990;' +
    'display:flex;align-items:center;gap:6px;width:max-content;max-width:calc(100vw - 24px);min-height:38px;padding:4px 6px 4px 12px;border-radius:999px;' +
    'background:#1B2A41;color:#fff;border:1px solid rgba(201,163,94,.55);box-shadow:0 10px 26px -10px rgba(15,27,45,.55);' +
    'font:600 11.5px/1.5 "Noto Kufi Arabic",Tahoma,sans-serif;direction:' + (EN ? 'ltr' : 'rtl') + ';opacity:0;transition:opacity .45s ease,margin-top .45s ease;margin-top:-10px}' +
    (EN ? '.sd-install{transform:translateX(-50%)}' : '') +
    '.sd-install.on{opacity:1;margin-top:0}' +
    '.sd-install .si-ic{flex:none;width:22px;height:22px;border-radius:50%;background:rgba(201,163,94,.16);display:inline-flex;align-items:center;justify-content:center;color:#EEDDB8}' +
    '.sd-install .si-ic svg{width:13px;height:13px;display:block}' +
    '.sd-install .si-t{white-space:nowrap}' +
    '.sd-install button{font:inherit;border:0;cursor:pointer;color:inherit;background:none;padding:0}' +
    '.sd-install .si-go{flex:none;background:#C9A35E;color:#1B2A41;font-weight:800;border-radius:999px;padding:2px 11px;font-size:11.5px}' +
    '.sd-install .si-x{flex:none;width:22px;height:22px;border-radius:50%;color:rgba(255,255,255,.7);display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;position:relative}' +
    '.sd-install .si-x::after{content:"";position:absolute;inset:-10px;border-radius:50%}' +
    '.sd-install .si-how{display:none;flex-basis:100%;font-weight:500;font-size:12px;color:#E7EBF1;padding:2px 4px 4px}' +
    '.sd-install .si-how svg{display:inline-block;width:14px;height:14px;vertical-align:-2px;color:#EEDDB8;margin:0 2px}' +
    '.sd-install.how{flex-wrap:wrap;border-radius:16px;max-width:min(360px,calc(100vw - 24px))}.sd-install.how .si-how{display:block}' +
    '.sd-install button:focus-visible{outline:2px solid #EEDDB8;outline-offset:2px}' +
    '@media (min-width:768px){.sd-install{font-size:13px;padding:5px 6px 5px 12px;gap:8px}.sd-install .si-ic{width:26px;height:26px}.sd-install .si-go{font-size:12.5px;padding:3px 13px}}' +
    'body.sd-typing .sd-install,html.sda-open .sd-install,body:has(ol.sd-wm-screen) .sd-install,body:has(#sd-docs) .sd-install,body:has(#professionModal:not(.hidden)) .sd-install{display:none}' +
    '@media print{.sd-install{display:none!important}}@media (prefers-reduced-motion:reduce){.sd-install{transition:none}}';

  var PHONE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 8.5v6M9 11.5h6"/></svg>';
  var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m0 0-4 4m4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var TEXT = EN ? 'Add Saudia Visa to your screen' : 'ثبّت Saudia Visa على شاشتك';

  function show(goLabel, onGo, howHtml) {
    if (document.querySelector('.sd-install') || docsOpen()) return null;
    markSeen();
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement('div'); b.className = 'sd-install'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', EN ? 'Install the app' : 'تثبيت التطبيق');
    b.innerHTML = '<span class="si-ic">' + PHONE_IC + '</span><span class="si-t">' + TEXT + '</span>' +
      '<button type="button" class="si-go">' + goLabel + '</button>' +
      '<button type="button" class="si-x" aria-label="' + (EN ? 'Close' : 'إغلاق') + '">×</button>' +
      (howHtml ? '<span class="si-how">' + howHtml + '</span>' : '');
    try { var hd = document.querySelector('header, .uh-header, .sd-header'); var hb = hd ? hd.getBoundingClientRect().bottom : 60; b.style.setProperty('--sd-inst-top', Math.max(8, Math.round(hb) + 10) + 'px'); } catch (e) { /* default */ }
    document.body.appendChild(b);
    requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('on'); }); });
    var timer;
    var close = function (forDays) { clearTimeout(timer); if (forDays) remember(); b.classList.remove('on'); setTimeout(function () { b.remove(); }, 450); };
    var arm = function (ms) { clearTimeout(timer); timer = setTimeout(function () { if (document.body.contains(b)) close(false); }, ms); };
    b.querySelector('.si-x').addEventListener('click', function () { close(true); });
    b.querySelector('.si-go').addEventListener('click', function () { onGo(b, close, arm); });
    arm(8000);
    return b;
  }

  // Chrome / Edge / Android / desktop
  var deferred = window.__sdDeferredInstall || null;
  function offer() {
    if (!deferred) return;
    show(EN ? 'Install' : 'ثبّت', function (b, close) {
      var pr = deferred; deferred = null; window.__sdDeferredInstall = null;
      pr.prompt(); (pr.userChoice || Promise.resolve()).then(function () { close(true); }, function () { close(true); });
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; setTimeout(offer, 2500); });
  window.addEventListener('appinstalled', function () { var b = document.querySelector('.sd-install'); if (b) b.remove(); remember(); });
  if (deferred) setTimeout(offer, 2500);

  // iPhone / iPad Safari: «كيف؟» opens the two steps
  var ua = navigator.userAgent || '';
  var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var safari = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  if (safari) setTimeout(function () {
    var how = EN ? 'Tap ' + SHARE + ' then «Add to Home Screen»' : 'اضغط ' + SHARE + ' ثم «إضافة إلى الشاشة الرئيسية»';
    show(EN ? 'Install' : 'ثبّت', function (b, close, arm) { b.classList.toggle('how'); arm(15000); }, how);
  }, 2500);
})();
