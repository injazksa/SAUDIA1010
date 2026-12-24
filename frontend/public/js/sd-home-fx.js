/* owner 2026-12-19: home — count-up of the customer number + a slim search bar that stays reachable after the hero scrolls away. ~1.5KB, no libraries. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 1) count-up: the real number stays in the HTML (for Google and without JS); we only animate it once it is seen */
  var nums = [].slice.call(document.querySelectorAll('.sd-num[data-count]'));
  if (!reduce && 'IntersectionObserver' in window && nums.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, m = el.textContent.match(/^(\d+)(.*)$/); if (!m) return;
        var to = +m[1], suf = m[2], t0 = 0, dur = 1100;
        function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  }
  /* 2) sticky search: same form, same target (professions.html?search=) */
  var hero = document.getElementById('sd-home-search'); if (!hero || !('IntersectionObserver' in window)) return;
  var bar = document.createElement('div'); bar.className = 'sd-sticky-q'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<form action="professions.html" method="get" role="search"><input type="search" name="search" inputmode="search" autocomplete="off" placeholder="ابحث عن مهنتك أو رمزها" aria-label="ابحث عن مهنتك" tabindex="-1"><button type="submit" tabindex="-1">ابحث</button></form>';
  document.body.appendChild(bar);
  var f = bar.querySelector('form'), inp = bar.querySelector('input'), btn = bar.querySelector('button');
  f.addEventListener('submit', function (e) { if (!inp.value.trim()) { e.preventDefault(); location.href = 'professions.html'; } });
  function hh() { var h = document.querySelector('header'); bar.style.setProperty('--sd-hh', (h ? Math.round(h.getBoundingClientRect().height) : 64) + 'px'); }
  hh(); addEventListener('resize', hh, { passive: true });
  new IntersectionObserver(function (es) {
    var e = es[0], show = !e.isIntersecting && e.boundingClientRect.top < 0;
    bar.classList.toggle('on', show); bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    inp.tabIndex = btn.tabIndex = show ? 0 : -1; if (show) hh();
  }).observe(hero);
})();
