/* A weighted wheel glide: the mouse wheel sets a target and the page eases to it (about 0.9s to settle),
   so a flick of the wheel glides to a stop instead of jumping. It moves the real window scroll every frame,
   so the pinned chapters and every scroll-driven piece read the same position they always did.
   Off for touch, trackpad pinch (ctrl), reduced motion, and any wheel inside something that scrolls on its
   own or handles the wheel itself (the 3D model, a menu, a text box). Keyboard and scrollbar stay native. */
(function () {
  if (!window.matchMedia || !matchMedia('(pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var target = window.scrollY, current = window.scrollY, running = false, lastSet = -1;
  var max = function () { return document.documentElement.scrollHeight - window.innerHeight; };

  function ownsWheel(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.matches('canvas, textarea, select, [data-no-glide]')) return true;
      var s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }

  function step() {
    if (!running) return;
    current += (target - current) * 0.12;
    if (Math.abs(target - current) < 0.5) current = target;
    lastSet = Math.round(current);
    window.scrollTo({ top: current, behavior: 'instant' });
    if (current !== target) requestAnimationFrame(step); else running = false;
  }

  window.addEventListener('wheel', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.deltaX && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (ownsWheel(e.target)) return;
    var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    e.preventDefault();
    if (!running) { current = window.scrollY; target = current; }
    target = Math.max(0, Math.min(max(), target + dy));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });

  /* a jump from elsewhere (keyboard, scrollbar, an anchor link) becomes the new resting point */
  window.addEventListener('scroll', function () {
    if (running && Math.abs(window.scrollY - lastSet) <= 1) return;
    if (running && Math.abs(window.scrollY - lastSet) > 2) running = false;
    target = current = window.scrollY;
  }, { passive: true });
})();
