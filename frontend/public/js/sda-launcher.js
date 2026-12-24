/* مساعد السعودية فيزا — launcher (owner-approved 2026-12-19). A small button on every page; the assistant itself
   (js/sd-assistant.js + data/assistant-kb.json) is downloaded only when the visitor opens it, so pages stay fast. */
(function () {
  if (typeof document === 'undefined' || window.__sdaLauncher) return; window.__sdaLauncher = 1;
  function run() {
    if (!document.body || document.getElementById('sda-btn') || /^\/admin/.test(location.pathname)) return;
    var st = document.createElement('style');
    st.textContent = '#sda-btn{position:fixed;z-index:46;bottom:16px;right:16px;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 16px 0 14px;border-radius:999px;border:2px solid #C9A35E;background:#1B2A41;color:#fff;font:inherit;font-weight:700;font-size:14.5px;box-shadow:0 10px 26px -10px rgba(27,42,65,.7);cursor:pointer;transition:transform .2s}'
      + '#sda-btn:hover{transform:translateY(-2px)}#sda-btn svg{width:22px;height:22px;color:#E7C987}#sda-btn .s{display:none}'
      /* owner 2026-12-24: on computers the button never sits on the text — a narrow card (icon, Arabic, English) that fits in the
         empty margin beside the page; on narrower windows a round icon that steps aside while the visitor scrolls down */
      + '@media (min-width:1340px){#sda-btn{right:6px;width:72px;height:auto;flex-direction:column;gap:3px;padding:9px 4px 8px;border-radius:16px;font-size:12.5px;line-height:1.35;text-align:center}#sda-btn .l i{display:block;font-style:normal}#sda-btn .l i+i{font-size:11.5px;font-weight:600;opacity:.85}}'
      + '@media (min-width:641px) and (max-width:1339px){#sda-btn{width:46px;height:46px;padding:0;justify-content:center;right:10px;transition:transform .25s,opacity .25s}#sda-btn .l{display:none}#sda-btn.sda-away{transform:translateX(70px);opacity:0;pointer-events:none}}'
      + '@media (max-width:640px){#sda-btn{bottom:calc(9px + env(safe-area-inset-bottom,0px));right:12px;height:46px;padding:0 13px 0 12px;font-size:14px;z-index:46}#sda-btn .l{display:none}#sda-btn .s{display:inline}'
      /* owner 2026-12-19: on phones every floating button has its own place in the bottom bar — none covers another, and any open window (z 50+) covers them */
      + 'html body.sd-fab-docked #scroll-to-top-btn{right:146px!important;left:auto!important}'
      + 'body:has(#m-dock) #sda-btn{bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:61;width:46px;padding:0;justify-content:center}body:has(#m-dock) #sda-btn .s{display:none}body:has(#m-dock) footer{padding-bottom:72px!important}'
      + '}@media (max-width:379px){html body.sd-fab-docked #scroll-to-top-btn{display:none!important}}'
      + 'body.sd-typing #sda-btn,.sda-open #sda-btn,html.uh-menu-open #sda-btn,body:has(#sd-drawer.open) #sda-btn,body:has(#uh-drawer.is-open) #sda-btn{display:none}@media print{#sda-btn{display:none!important}}';
    document.head.appendChild(st);
    var b = document.createElement('button'); b.id = 'sda-btn'; b.type = 'button'; b.setAttribute('aria-label', 'اسأل المساعد — Ask the assistant'); b.setAttribute('data-testid', 'assistant-open');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h6M9 13.5h4"/></svg><span class="l"><i>اسأل</i><i style="font-size:inherit;font-weight:inherit;opacity:1">المساعد</i><i>Ask</i></span><span class="s">اسأل · Ask</span>';
    var loading = false;
    b.addEventListener('click', function () {
      if (window.SDAssistant) return window.SDAssistant.open();
      if (loading) return; loading = true; b.setAttribute('aria-busy', 'true');
      var s = document.createElement('script'); s.src = '/js/sd-assistant.js?v=20261224z'; s.async = true;
      s.onload = function () { b.removeAttribute('aria-busy'); if (window.SDAssistant) window.SDAssistant.open(); };
      s.onerror = function () { loading = false; b.removeAttribute('aria-busy'); location.href = 'https://wa.me/962789881009'; };
      document.head.appendChild(s);
    });
    document.body.appendChild(b);
    // tablets and small laptops: the round icon hides while the page moves; when it stops, the icon comes back in the first
    // free place beside the edge (from the bottom up) — never over text or a button; no free place = it stays away
    var mid = window.matchMedia('(min-width:641px) and (max-width:1339px)'), tm = 0;
    function covers(l, t) {
      for (var x = l - 2; x <= l + 48; x += 10) for (var y = t - 2; y <= t + 48; y += 10) {
        var e = document.elementFromPoint(x, y); if (!e) continue;
        if (e.closest('a,button,input,select,textarea,summary,label,img,video,iframe')) return true;
        for (var i = 0; i < e.childNodes.length; i++) { var n = e.childNodes[i]; if (n.nodeType !== 3 || !n.data.trim()) continue; var g = document.createRange(); g.selectNodeContents(n); var R = g.getClientRects(); for (var k = 0; k < R.length; k++) if (x >= R[k].left - 1 && x <= R[k].right + 1 && y >= R[k].top - 1 && y <= R[k].bottom + 1) return true; }
      }
      return false;
    }
    function place() {
      if (!mid.matches || !b.offsetWidth) { b.classList.remove('sda-away'); b.style.bottom = ''; return; }
      var H = window.innerHeight, l = document.documentElement.clientWidth - 56, spot = -1; b.style.pointerEvents = 'none';
      for (var o = 16; o < H - 170; o += 26) if (!covers(l, H - o - 46)) { spot = o; break; }
      b.style.pointerEvents = ''; if (spot >= 0) b.style.bottom = spot + 'px'; b.classList.toggle('sda-away', spot < 0);
    }
    function later(ms) { clearTimeout(tm); tm = setTimeout(place, ms); }
    window.addEventListener('scroll', function () { if (!mid.matches) return; b.classList.add('sda-away'); later(180); }, { passive: true });
    window.addEventListener('resize', function () { later(200); });
    window.addEventListener('load', function () { later(300); });
    if (mid.matches) b.classList.add('sda-away'); later(500);
    // links such as <a href="#assistant"> open it
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href="#assistant"],[data-sd-assistant]'); if (a) { e.preventDefault(); b.click(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* owner 2026-12-22: browsers without :has() (iOS before 15.4, Firefox before 121) drop every rule that uses it, so the
   floating buttons could overlap the phone's bottom bar. On those browsers only, mirror the :has() rules with classes. */
(function () {
  try { if (window.CSS && CSS.supports && CSS.supports('selector(:has(*))')) return; } catch (e) {}
  var X = ':not(#sdx-none)';
  var CSSX = [
    'body.sdx-dock #sda-btn' + X + '{bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:61;width:46px;padding:0;justify-content:center}',
    'body.sdx-dock #sda-btn' + X + ' .s{display:none}',
    'body.sdx-dock footer' + X + '{padding-bottom:72px!important}',
    'body.sd-typing #sda-btn' + X + ',.sda-open #sda-btn' + X + ',html.uh-menu-open #sda-btn' + X + ',body.sdx-drawer #sda-btn' + X + '{display:none}',
    'body.sdx-float .sd-fab' + X + '{display:none}',
    'body.sd.sdx-dock' + X + '{padding-bottom:76px}',
    'body.sd.sdx-dock #sv-floating-contact' + X + ',body.sd.sdx-dock #page-share-fab' + X + ',body.sd.sdx-dock #scroll-to-top-btn' + X + '{display:none!important}',
    'html.uh-menu-open .sd-sticky-q' + X + ',body.sdx-drawer .sd-sticky-q' + X + ',.sda-open .sd-sticky-q' + X + '{visibility:hidden!important}',
    'html.sdx-print' + X + '{overflow:visible!important;height:auto!important}'
  ].join('\n');
  function run() {
    var b = document.body, h = document.documentElement;
    if (!b || document.getElementById('sdx-nohas')) return;
    var st = document.createElement('style'); st.id = 'sdx-nohas'; st.appendChild(document.createTextNode(CSSX)); (document.head || h).appendChild(st);
    function set(el, c, on) { if (el.classList.contains(c) !== on) { if (on) el.classList.add(c); else el.classList.remove(c); } }
    function upd() {
      set(b, 'sdx-dock', !!document.querySelector('#m-dock,.m-dock'));
      set(b, 'sdx-drawer', !!document.querySelector('#sd-drawer.open,#uh-drawer.is-open'));
      set(b, 'sdx-float', !!document.getElementById('sv-floating-contact'));
      set(h, 'sdx-print', b.classList.contains('sdp-mode'));
    }
    upd();
    if (window.MutationObserver) new MutationObserver(upd).observe(b, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
