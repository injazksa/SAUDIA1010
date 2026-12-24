/* sd-share.js — 2026-12-21. One review dialog before anything is shared.
 * SDShare.open({ title, code, url, note }) shows the exact message, then: copy message, copy link,
 * device share sheet (when the device has one), WhatsApp (no number: the user picks the chat).
 * Nothing is sent automatically. The link is a clean public page: no names, rows or company data. */
(function () {
  if (window.SDShare) return;
  var dlg, cur = null;
  var CSS = '.sds-dlg{border:0;padding:0;border-radius:18px;width:min(460px,calc(100vw - 24px));max-height:calc(100dvh - 32px);box-shadow:0 24px 60px rgba(27,42,65,.28);color:#1B2A41;background:#fff;font-family:inherit}'
    + '.sds-dlg::backdrop{background:rgba(15,24,38,.5)}'
    + '.sds-in{padding:18px 18px 16px;display:flex;flex-direction:column;gap:12px}'
    + '.sds-hd{display:flex;align-items:flex-start;gap:10px}.sds-hd h2{flex:1;margin:0;font-size:18px;line-height:1.4;color:#1B2A41}'
    + '.sds-x{flex:none;width:40px;height:40px;border-radius:12px;border:1px solid #E3E8EF;background:#fff;color:#1B2A41;font-size:22px;line-height:1;cursor:pointer}'
    + '.sds-x:hover{border-color:#1B2A41}'
    + '.sds-note{margin:0;font-size:14px;color:#55627A;line-height:1.7}'
    + '.sds-msg{margin:0;padding:12px 14px;border:1px solid #E3E8EF;border-radius:12px;background:#FAFBFC;font-size:14.5px;line-height:1.8;white-space:pre-wrap;word-break:break-word;direction:rtl;text-align:start}'
    + '.sds-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}'
    + '.sds-acts button{min-height:46px;border-radius:12px;border:1px solid #CBD3DF;background:#fff;color:#1B2A41;font:inherit;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 10px}'
    + '.sds-acts button:hover{border-color:#1B2A41}'
    + '.sds-acts .sds-main{background:#1B2A41;border-color:#1B2A41;color:#fff}.sds-acts .sds-main:hover{background:#2C4061}'
    + '.sds-acts .sds-wa{color:#1F9D55;border-color:#BFE3CD}'
    + '.sds-acts svg{width:18px;height:18px;flex:none}'
    + '.sds-ok{min-height:20px;margin:0;font-size:13.5px;color:#8A6A2B;font-weight:700;text-align:center}'
    + '@media(max-width:380px){.sds-acts{grid-template-columns:1fr}}';
  var I = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>'
  };
  function lang() { return (document.documentElement.lang || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar'; }
  var T = {
    ar: { h: 'مراجعة قبل المشاركة', note: 'المستلم يفتح صفحة أوراق المهنة فقط. لا يظهر في الرابط اسم ولا رقم ولا بيانات شركة.', cm: 'نسخ الرسالة', cl: 'نسخ الرابط', sh: 'مشاركة', wa: 'واتساب', okm: 'نُسخت الرسالة', okl: 'نُسخ الرابط', x: 'إغلاق', docs: 'الأوراق المطلوبة لتأشيرة العمل إلى السعودية بمهنة', brand: 'السعودية فيزا – مكتب تأشيرات السعودية في الأردن' },
    en: { h: 'Review before sharing', note: 'The recipient only opens the profession’s documents page. The link carries no name, number or company data.', cm: 'Copy message', cl: 'Copy link', sh: 'Share', wa: 'WhatsApp', okm: 'Message copied', okl: 'Link copied', x: 'Close', docs: 'Documents for a Saudi work visa as', brand: 'Saudia Visa – Saudi visa office in Jordan' }
  };
  function abs(u) { try { return new URL(u, location.origin).href; } catch (e) { return u; } }
  function message(o) {
    var t = T[lang()], head = o.text || (t.docs + ' ' + o.title + (o.code ? ' (' + o.code + ')' : ''));
    var u = abs(o.url); try { u = decodeURI(u); } catch (e) {}
    return head + '\n' + u + '\n— ' + t.brand;
  }
  function copy(s, ok) {
    function done() { say(ok); }
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).then(done, fallback); } else fallback();
    function fallback() { var a = document.createElement('textarea'); a.value = s; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) {} a.remove(); }
  }
  function say(s) { var p = dlg.querySelector('.sds-ok'); p.textContent = s; clearTimeout(say.t); say.t = setTimeout(function () { p.textContent = ''; }, 2600); }
  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.className = 'sds-dlg'; dlg.setAttribute('data-sd-layer', '');
    dlg.setAttribute('aria-labelledby', 'sds-h');
    dlg.innerHTML = '<div class="sds-in"><div class="sds-hd"><h2 id="sds-h"></h2><button type="button" class="sds-x" data-a="x">×</button></div>'
      + '<p class="sds-note"></p><p class="sds-msg" dir="auto"></p>'
      + '<div class="sds-acts"><button type="button" class="sds-main" data-a="cm">' + I.copy + '<span></span></button>'
      + '<button type="button" data-a="cl">' + I.link + '<span></span></button>'
      + '<button type="button" data-a="sh">' + I.share + '<span></span></button>'
      + '<button type="button" class="sds-wa" data-a="wa">' + I.wa + '<span></span></button></div>'
      + '<p class="sds-ok" role="status" aria-live="polite"></p></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) { dlg.close(); return; }
      var b = e.target.closest('button[data-a]'); if (!b || !cur) return;
      var a = b.getAttribute('data-a'), t = T[lang()], m = message(cur);
      if (a === 'x') dlg.close();
      else if (a === 'cm') copy(m, t.okm);
      else if (a === 'cl') copy(abs(cur.url), t.okl);
      else if (a === 'sh') { if (navigator.share) navigator.share({ title: cur.title, text: m, url: abs(cur.url) }).catch(function () {}); else copy(m, t.okm); }
      else if (a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(m), '_blank', 'noopener');
    });
  }
  window.SDShare = {
    message: message,
    open: function (o) {
      if (!dlg) build();
      cur = o; var t = T[lang()];
      dlg.querySelector('#sds-h').textContent = o.heading || t.h;
      dlg.querySelector('.sds-note').textContent = o.note || t.note;
      var ms = message(o).split('\n'), mp = dlg.querySelector('.sds-msg'); mp.textContent = '';
      ms.forEach(function (l, i) { var sp = document.createElement('span'); sp.textContent = l; sp.style.display = 'block'; if (i === 1) { sp.dir = 'ltr'; sp.style.textAlign = 'left'; sp.style.color = '#2C4061'; } mp.appendChild(sp); });
      dlg.querySelector('[data-a="x"]').setAttribute('aria-label', t.x);
      ['cm', 'cl', 'sh', 'wa'].forEach(function (k) { dlg.querySelector('[data-a="' + k + '"] span').textContent = t[k]; });
      dlg.querySelector('[data-a="sh"]').hidden = !navigator.share;
      dlg.querySelector('.sds-ok').textContent = '';
      if (!dlg.open) dlg.showModal();
      dlg.querySelector('[data-a="cm"]').focus();
    },
    close: function () { if (dlg && dlg.open) dlg.close(); }
  };
})();
