// The journey: the ground under the page changes with scroll, the mark opens the booking form,
// and the strata at the bottom reveal as they arrive. Reduced motion keeps the first colours
// and the open form, and drops the grain and the sweep.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;
  var bg = document.querySelector('.journey-bg');
  if (!bg) return;

  // 1. the bleed starts from the hero film: sample four regions of a frame into colours
  function sampleHero() {
    var video = document.querySelector('.hero-scene__img');
    if (!video || video.readyState < 2) return;
    try {
      var c = document.createElement('canvas');
      c.width = 32; c.height = 18;
      var ctx = c.getContext('2d');
      ctx.drawImage(video, 0, 0, c.width, c.height);
      var px = ctx.getImageData(0, 0, c.width, c.height).data;
      var zones = [[0, 0], [1, 0], [1, 1], [0, 1]];
      zones.forEach(function (z, i) {
        var x0 = z[0] ? 16 : 0, y0 = z[1] ? 9 : 0;
        var r = 0, g = 0, b = 0, n = 0;
        for (var y = y0; y < y0 + 9; y++) {
          for (var x = x0; x < x0 + 16; x++) {
            var k = (y * c.width + x) * 4;
            r += px[k]; g += px[k + 1]; b += px[k + 2]; n++;
          }
        }
        bg.style.setProperty('--c' + (i + 1), 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')');
      });
    } catch (e) { /* a frame that cannot be read keeps the default colours */ }
  }
  var hero = document.querySelector('.hero-scene__img');
  if (hero) {
    hero.addEventListener('loadeddata', sampleHero, { once: true });
    sampleHero();
  }

  // 2. the layers: colour bleeds out at the top, the sift sweeps through the middle, the earth comes last
  var layers = {
    bleed: bg.querySelector('.journey-bg__bleed'),
    sift: bg.querySelector('.journey-bg__sift'),
    earth: bg.querySelector('.journey-bg__earth')
  };
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function setLayers(p) {
    var bleed = 1 - smooth(0.0, 0.32, p);
    var sift = Math.max(0, 1 - Math.abs(p - 0.5) / 0.26) * 0.9;
    var earth = smooth(0.6, 0.92, p);
    if (layers.bleed) layers.bleed.style.opacity = bleed.toFixed(3);
    if (layers.sift) layers.sift.style.opacity = sift.toFixed(3);
    if (layers.earth) layers.earth.style.opacity = earth.toFixed(3);
    root.style.setProperty('--jp', p.toFixed(4));
    // the sift rotates a little as the visitor goes down, so the ground seems to turn
    if (layers.sift) layers.sift.style.transform = 'rotate(' + (p * 90).toFixed(1) + 'deg)';
  }
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var p = progress();
      setLayers(p);
      grainLevel = p > 0.22 && p < 0.86 ? 1 : 0;
      if (grain) grain.classList.toggle('is-on', grainLevel > 0);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  setLayers(progress());

  // 3. the sift: grains fall through the ground while the middle of the page is in view
  var grain = bg.querySelector('.journey-bg__grain');
  var grainLevel = 0;
  if (grain && !reduced.matches) {
    var g = grain.getContext('2d');
    var parts = [];
    var palette = ['#6f5a40', '#8f7555', '#b7a07d', '#4f4130', '#d8c8a8'];
    function fit() {
      grain.width = Math.round(window.innerWidth / 2);
      grain.height = Math.round(window.innerHeight / 2);
    }
    fit();
    window.addEventListener('resize', fit);
    function spawn() {
      parts.push({
        x: Math.random() * grain.width,
        y: -4,
        vy: 0.6 + Math.random() * 1.6,
        drift: (Math.random() - 0.5) * 0.3,
        r: 0.6 + Math.random() * 1.6,
        c: palette[(Math.random() * palette.length) | 0]
      });
    }
    function frame() {
      g.clearRect(0, 0, grain.width, grain.height);
      if (grainLevel > 0 && parts.length < 220) { for (var i = 0; i < 3; i++) spawn(); }
      for (var j = parts.length - 1; j >= 0; j--) {
        var q = parts[j];
        q.y += q.vy; q.x += q.drift;
        if (q.y > grain.height + 4) { parts.splice(j, 1); continue; }
        g.fillStyle = q.c;
        g.beginPath(); g.arc(q.x, q.y, q.r, 0, Math.PI * 2); g.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // 4. the floating mark: a circle that opens into the booking form
  var mark = document.createElement('button');
  mark.type = 'button';
  mark.className = 'float-mark';
  mark.setAttribute('aria-expanded', 'false');
  mark.setAttribute('aria-controls', 'float-panel');
  mark.setAttribute('aria-label', 'Book a call');
  mark.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="float-mark__ring"><circle cx="12" cy="12" r="8.5"/></g><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>';
  document.body.appendChild(mark);

  var panel = document.createElement('div');
  panel.className = 'float-panel';
  panel.id = 'float-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'float-h');
  panel.innerHTML =
    '<button type="button" class="float-panel__close" aria-label="Close">&times;</button>' +
    '<h3 id="float-h">Book a call</h3>' +
    '<p class="float-panel__lede">Tell us the project and the schedule software you run it in.</p>' +
    '<form novalidate>' +
    '<div class="fp-field"><label for="fp-name">Name</label><input id="fp-name" name="name" autocomplete="name" required></div>' +
    '<div class="fp-field"><label for="fp-email">Email</label><input id="fp-email" name="email" type="email" autocomplete="email" required></div>' +
    '<div class="fp-field"><label for="fp-software">Schedule software</label><input id="fp-software" name="software" placeholder="P6 or MS Project" required></div>' +
    '<div class="fp-field"><label for="fp-scope">Scope</label><select id="fp-scope" name="scope" required>' +
    '<option value="">Choose a scope</option><option>4D logistics model</option><option>Drone scan-to-model</option><option>Custom work</option><option>Not sure yet</option></select></div>' +
    '<div class="fp-field"><label for="fp-project">Project</label><textarea id="fp-project" name="project" required></textarea></div>' +
    '<button type="submit" class="float-panel__send">Send the request</button>' +
    '<p class="float-panel__note" role="status"></p>' +
    '</form>';
  document.body.appendChild(panel);

  function setOpen(open) {
    panel.classList.toggle('is-open', open);
    mark.classList.toggle('is-hidden', open);
    mark.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var first = panel.querySelector('input'); if (first) first.focus(); }
    else { mark.focus(); }
  }
  mark.addEventListener('click', function () { setOpen(true); });
  panel.querySelector('.float-panel__close').addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false); });

  var form = panel.querySelector('form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var note = form.querySelector('.float-panel__note');
    var v = function (n) { return (form.elements[n].value || '').trim(); };
    var missing = ['name', 'email', 'software', 'scope', 'project'].filter(function (n) { return !v(n); });
    if (missing.length || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) {
      note.textContent = 'Fill in each line, with an email like name@example.com.';
      return;
    }
    var body = 'Name: ' + v('name') + '\nEmail: ' + v('email') + '\nSchedule software: ' + v('software') +
      '\nScope: ' + v('scope') + '\n\nProject:\n' + v('project');
    note.textContent = 'Opening your mail app with the request.';
    location.href = 'mailto:hello@scopehound.example?subject=' + encodeURIComponent('Call request: ' + v('scope')) + '&body=' + encodeURIComponent(body);
  });

  // 5. the strata: each band lands as the section comes into view
  var strata = document.querySelector('.strata');
  if (strata && 'IntersectionObserver' in window && !reduced.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { strata.classList.add('is-in'); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(strata);
  } else if (strata) {
    strata.classList.add('is-in');
  }
})();
