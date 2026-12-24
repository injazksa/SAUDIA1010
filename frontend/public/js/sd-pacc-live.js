/* 2026-12-21 (owner): live professional-accreditation status on every profession page (/p/<name>-<code>.html).
   Asks /.netlify/functions/pacc-live (Netlify function → pacc.sa, cached 30 min) after the page has loaded, then:
   - shows under «الأوراق المطلوبة» what pacc.sa says today for Jordan, with the date and time it was checked;
   - if pacc.sa has activated the professional exam (SVP) in Jordan and the page does not ask for it yet, adds the
     item to the list itself (so it is printed too), like scripts/pacc-apply.mjs does at the next build;
   - never removes an item: an SVP that pacc.sa shows as not active is only noted (the office confirms it).
   Household professions keep their «تلقائي» documents; the three management titles (owner's decision) show nothing.
   If pacc.sa does not answer, the page stays exactly as it is. */
(function () {
  'use strict';
  var m = decodeURIComponent(location.pathname).match(/^\/p\/.+-(\d{6,7})\.html$/);
  if (!m) return;
  var code = m[1];
  if (['112001', '112002', '112004'].indexOf(code) >= 0) return;
  var HOUSEHOLD = ['H911101', 'H531102', 'H531101', 'H914105', '541403', 'H541403'];

  function listEl() {
    var hs = document.querySelectorAll('main h2');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].textContent.trim() === 'الأوراق المطلوبة') {
        var n = hs[i].nextElementSibling;
        if (n && n.tagName === 'UL') return n;
      }
    }
    return null;
  }
  function when(iso) {
    var d = new Date(iso), now = new Date();
    return (d.toDateString() === now.toDateString() ? 'اليوم ' : '') + d.toLocaleDateString('ar-JO-u-nu-latn') + ' الساعة ' +
      d.toLocaleTimeString('ar-JO-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
  }

  function run() {
    var ul = listEl();
    if (!ul) return;
    fetch('/.netlify/functions/pacc-live?code=' + code, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) return;
        var types = j.occ.map(function (o) { return o[3]; });
        var svpJO = j.occ.some(function (o) { return o[3] === 's' && (o[4] || []).indexOf('JOR') >= 0; });
        var qvp = types.indexOf('q') >= 0 || types.indexOf('e') >= 0, health = types.indexOf('h') >= 0;
        var txt = ul.textContent;
        var hasSVP = /SVP|الفحص المهني|الامتحان المهني/.test(txt);
        var added = false;

        if (svpJO && !qvp && !health && !hasSVP && HOUSEHOLD.indexOf(code) < 0) {
          var last = ul.lastElementChild;
          if (last) {
            var li = last.cloneNode(true);
            var spans = li.querySelectorAll('span');
            if (spans.length >= 2) {
              spans[0].textContent = String(ul.children.length + 1);
              spans[spans.length - 1].textContent = 'اجتياز الفحص المهني (SVP) لدى مركز معتمد — فعّلته منصة الاعتماد المهني لهذه المهنة في الأردن (تم التحقق ' + when(j.checked) + ').';
              li.setAttribute('data-pacc-live', 'svp');
              ul.appendChild(li);
              added = true;
            }
          }
        }

        var status;
        if (health) status = 'ضمن المجال الصحي: التصنيف والتسجيل المهني من الهيئة السعودية للتخصصات الصحية.';
        else if (qvp) status = 'التحقق المهني (QVP) مفعّل لهذه المهنة.';
        else if (svpJO) status = 'الفحص المهني (SVP) مفعّل لهذه المهنة في الأردن.' + (added ? ' أضفناه إلى الأوراق أعلاه.' : '');
        else if (j.occ.length) status = 'الفحص المهني (SVP) غير مفعّل حاليًا لهذه المهنة في الأردن.' + (hasSVP ? ' يؤكد المكتب معك بنده قبل البدء.' : '');
        else status = 'المهنة غير مدرجة حاليًا في قوائم منصة الاعتماد المهني.';

        var box = document.createElement('p');
        box.className = 'sd-pacc-live';
        box.setAttribute('role', 'status');
        box.innerHTML = '<i aria-hidden="true"></i><span><b>حالة الاعتماد المهني:</b> ' + status + ' <small>تم التحقق مباشرة من منصة الاعتماد المهني ' + when(j.checked) + ' · <a href="/saudi-professional-accreditation-check/?code=' + code + '#pc-tool">افحص بدولة أخرى</a></small></span>';
        ul.parentNode.insertBefore(box, ul.nextSibling);
        if (!document.getElementById('sd-pacc-live-css')) {
          var st = document.createElement('style');
          st.id = 'sd-pacc-live-css';
          st.textContent = '.sd-pacc-live{display:flex;gap:10px;align-items:flex-start;margin:-28px 0 32px;padding:12px 14px;border:1px solid #E7E6E1;border-radius:12px;background:#fff;color:#1B2A41;font-size:14.5px;line-height:1.7}' +
            '.sd-pacc-live i{flex:0 0 8px;height:8px;margin-top:9px;border-radius:50%;background:#C9A35E;box-shadow:0 0 0 3px rgba(201,163,94,.2)}' +
            '.sd-pacc-live small{display:block;color:#64748b;font-size:12.5px}.sd-pacc-live a{color:#8A6A2B;text-decoration:underline}' +
            '@media print{.sd-pacc-live{display:none!important}}';
          document.head.appendChild(st);
        }
      })
      .catch(function () {});
  }
  if (document.readyState === 'complete') run(); else addEventListener('load', run, { once: true });
})();
