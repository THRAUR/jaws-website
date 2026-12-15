/* Jaws website case study: small, dependency-free enhancements.
   Everything here is optional: with JavaScript off the page shows the
   before and after as two captioned pictures and the film as a normal video. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Before / after: a range input over two stacked pictures ---------- */
  document.querySelectorAll('[data-compare]').forEach(function (box) {
    var range = box.querySelector('input[type="range"]');
    var out = box.querySelector('[data-compare-value]');
    if (!range) return;

    function set(v) {
      box.style.setProperty('--pos', v + '%');
      if (out) out.textContent = v < 50 ? 'Showing mostly the new site' : v > 50 ? 'Showing mostly the old site' : 'Showing half of each site';
    }
    range.addEventListener('input', function () { set(+range.value); });

    /* One slow sweep the first time it is seen, so a visitor sees that it moves.
       Skipped under reduced motion, and stopped the moment anyone touches it. */
    var touched = false;
    ['pointerdown', 'keydown', 'focus'].forEach(function (ev) {
      range.addEventListener(ev, function () { touched = true; box.classList.add('is-touched'); });
    });
    set(+range.value);
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var start = null, from = +range.value;
      // 50 -> 82 -> 18 -> 50 over 2.6 s, eased
      var keys = [from, 82, 18, from];
      function step(ts) {
        if (touched) return;
        if (start === null) start = ts;
        var t = Math.min(1, (ts - start) / 2600);
        var seg = Math.min(2, Math.floor(t * 3));
        var local = t * 3 - seg;
        var e = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
        var v = keys[seg] + (keys[seg + 1] - keys[seg]) * e;
        range.value = Math.round(v);
        set(v);
        if (t < 1) requestAnimationFrame(step);
      }
      setTimeout(function () { if (!touched) requestAnimationFrame(step); }, 500);
    }, { threshold: 0.6 });
    io.observe(box);
  });

  /* ---------- The film: plays only while on screen, never under reduced motion ---------- */
  document.querySelectorAll('[data-film]').forEach(function (wrap) {
    var video = wrap.querySelector('video');
    var btn = wrap.querySelector('[data-film-toggle]');
    if (!video || !btn) return;

    // Our own control replaces the browser's (which stay when JS is off).
    video.removeAttribute('controls');
    wrap.classList.add('has-toggle');

    var userPaused = reduceMotion.matches;
    var visible = false;

    function label() {
      var playing = !video.paused;
      btn.setAttribute('aria-pressed', playing ? 'false' : 'true');
      btn.querySelector('[data-film-label]').textContent = playing ? 'Pause' : 'Play';
      wrap.classList.toggle('is-playing', playing);
    }
    function sync() {
      if (visible && !userPaused && document.visibilityState === 'visible') {
        if (video.preload === 'none') video.preload = 'auto';
        var p = video.play();
        if (p && p.catch) p.catch(function () { /* autoplay refused: leave the poster */ });
      } else if (!video.paused) {
        video.pause();
      }
    }
    btn.addEventListener('click', function () {
      userPaused = !video.paused;
      if (userPaused) video.pause(); else { video.preload = 'auto'; video.play(); }
    });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    document.addEventListener('visibilitychange', sync);
    reduceMotion.addEventListener && reduceMotion.addEventListener('change', function (e) {
      if (e.matches) { userPaused = true; video.pause(); }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        sync();
      }, { threshold: 0.35 }).observe(wrap);
    }
    label();
  });

  /* ---------- Counters: roll up once when seen (static numbers stay in the HTML) ---------- */
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    var counters = document.querySelectorAll('[data-count]');
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target, end = +el.getAttribute('data-count'), from = +(el.getAttribute('data-from') || 0);
        var dur = 900, t0 = null;
        el.style.minWidth = el.offsetWidth + 'px';
        function tick(ts) {
          if (t0 === null) t0 = ts;
          var t = Math.min(1, (ts - t0) / dur);
          var e = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(from + (end - from) * e));
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.8 });
    counters.forEach(function (c) { cio.observe(c); });
  }
})();
