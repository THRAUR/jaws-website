/* Jaws website case study: progressive enhancement.
   Without JavaScript the page is complete and static. With it: the slider, the
   film's play/pause, counters, one-shot reveals. With `html.motion` (set in the
   <head> only where sticky works and reduced motion is off) also the scroll
   scenes: tall containers with a sticky panel, whose progress p (0 to 1) is
   written as CSS variables; CSS turns those into transforms, opacity and clips. */
(function () {
  'use strict';
  var html = document.documentElement;
  if (html.classList.contains('no-js')) { html.classList.remove('no-js'); html.classList.add('js'); }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phoneMQ = window.matchMedia('(max-width: 699px)');
  var motion = html.classList.contains('motion');
  var isPhone = phoneMQ.matches;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a)); }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function e(p, a, b) { return ease(seg(p, a, b)); }
  function fx(n) { return n.toFixed(4); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function srcFor(el) {
    return el.getAttribute(isPhone ? 'data-src-phone' : 'data-src-desk') || el.getAttribute('data-src-desk') || el.getAttribute('data-src');
  }
  function hydrate(list) {
    list.forEach(function (img) { var s = srcFor(img); if (s && img.getAttribute('src') !== s) img.setAttribute('src', s); });
  }

  /* ---------- before / after ---------- */
  var compare = $('[data-compare]');
  var range = compare && $('input[type="range"]', compare);
  var stage = compare && $('.compare-stage', compare);
  var sayOut = compare && $('[data-compare-value]', compare);
  var userTouched = false, lastSay = '';
  function setPos(v) {
    if (!compare) return;
    compare.style.setProperty('--pos', v + '%');
    var say = v < 50 ? 'Showing mostly the new site' : v > 50 ? 'Showing mostly the old site' : 'Showing half of each site';
    if (sayOut && say !== lastSay) { sayOut.textContent = say; lastSay = say; }
  }
  if (range) {
    var touch = function () { userTouched = true; compare.classList.add('is-touched'); };
    range.addEventListener('input', function () { touch(); setPos(+range.value); });
    range.addEventListener('pointerdown', touch);
    range.addEventListener('keydown', touch);
    setPos(+range.value);
  }

  /* ---------- the film ---------- */
  var film = $('[data-film]');
  var video = film && $('video', film);
  var toggle = film && $('[data-film-toggle]', film);
  var label = film && $('[data-film-label]', film);
  var bar = film && $('.film-progress i', film);
  var filmScene = $('[data-scene="film"]');
  var chapterHost = motion ? filmScene : (film && film.closest('section'));
  var PHASE0 = video ? parseFloat(video.getAttribute('data-phase0') || '0') : 0; // film time (s) at video time 0
  var LOOP = 35, CH = [0, 5.9, 14.6];
  var userPaused = false, filmVisible = false, filmOn = !motion;

  function loadVideo() {
    if (!video || video.getAttribute('data-loaded')) return;
    video.setAttribute('data-loaded', '1');
    if (motion && isPhone) {
      var base = video.getAttribute('data-src-phone');
      while (video.firstChild) video.removeChild(video.firstChild);
      [['webm', 'video/webm'], ['mp4', 'video/mp4']].forEach(function (s) {
        var el = document.createElement('source'); el.src = base + '.' + s[0]; el.type = s[1]; video.appendChild(el);
      });
    }
    video.preload = 'auto';
    video.load();
  }
  function updateToggle() {
    if (!film) return;
    var playing = video && !video.paused;
    film.classList.toggle('is-playing', !!playing);
    if (toggle) {
      toggle.setAttribute('aria-pressed', playing ? 'false' : 'true');
      toggle.setAttribute('aria-label', playing ? 'Pause film' : 'Play film');
    }
    if (label) label.textContent = playing ? 'Pause' : 'Play';
  }
  function filmGate() {
    if (!video) return;
    var want = filmVisible && filmOn && !userPaused && !reduce.matches && document.visibilityState === 'visible';
    if (want && video.paused) {
      loadVideo();
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () { updateToggle(); });
    } else if (!want && !video.paused) {
      video.pause();
    }
  }
  var lastCh = 0, filmTicking = false;
  function tickFilm() {
    if (filmTicking || !video) return;
    filmTicking = true;
    (function loop() {
      if (video.paused) { filmTicking = false; return; }
      var d = video.duration || LOOP, t = video.currentTime;
      if (bar) bar.style.transform = 'scaleX(' + fx(t / d) + ')';
      var ph = (PHASE0 + t) % LOOP;
      var ch = ph < CH[1] ? 1 : ph < CH[2] ? 2 : 3;
      if (ch !== lastCh && chapterHost) { chapterHost.setAttribute('data-chapter', ch); lastCh = ch; }
      requestAnimationFrame(loop);
    })();
  }
  if (video) {
    video.removeAttribute('controls');
    if (motion) {
      var poster = $('.film-poster', film);
      if (poster) { hydrate([poster]); video.setAttribute('poster', poster.getAttribute('src') || ''); }
    }
    film.classList.add('has-toggle');
    video.addEventListener('playing', function () { film.classList.add('has-frames'); updateToggle(); tickFilm(); });
    video.addEventListener('pause', updateToggle);
    if (toggle) toggle.addEventListener('click', function () {
      if (video.paused) { userPaused = false; loadVideo(); var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else { userPaused = true; video.pause(); }
      updateToggle();
    });
    $$('[data-seek]').forEach(function (b) {
      b.addEventListener('click', function () {
        var start = CH[+b.getAttribute('data-seek') - 1] + .05;
        loadVideo();
        try { video.currentTime = ((start - PHASE0) % LOOP + LOOP) % LOOP; } catch (err) {}
        userPaused = false; filmGate();
      });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { filmVisible = en[0].isIntersecting; filmGate(); }, { threshold: .25 }).observe(film);
    } else { filmVisible = true; }
    document.addEventListener('visibilitychange', filmGate);
    updateToggle();
  }

  /* ---------- counters and one-shot reveals ---------- */
  function countUp(root) {
    $$('[data-count]', root).forEach(function (el) {
      var to = +el.getAttribute('data-count'), t0 = performance.now(), dur = 900;
      (function step() {
        var k = clamp((performance.now() - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      })();
    });
  }
  var reveals = $$('[data-reveal]');
  if (!motion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.classList.contains('numbers')) countUp(en.target);
        rio.unobserve(en.target);
      });
    }, { threshold: .25, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) {
      if (el.classList.contains('numbers')) $$('[data-count]', el).forEach(function (n) { n.textContent = '0'; });
      rio.observe(el);
    });
  }

  if (!motion) return;

  /* =================== scroll scenes =================== */
  var hero = $('[data-scene="hero"]');
  var heroPin = hero && $('.pin', hero);
  var handoff = hero && $('.handoff', hero);
  var filmPin = filmScene && $('.pin', filmScene);
  var langsScene = $('[data-scene="langs"]');
  var langImgs = langsScene ? $$('.lang-step', langsScene) : [];
  var langCodes = langsScene ? $$('.langs span', langsScene) : [];
  var langBar = langsScene && $('.langs-bar', langsScene);
  var langCaption = langsScene && $('[data-lang-caption]', langsScene);
  var LANG_PATHS = ['/en', '/zh-TW', '/zh-CN', '/ja', '/it', '/fr', '/es', '/de'];
  var heroHydrated = false, langsHydrated = false;

  var scenes = $$('[data-scene]').map(function (el) {
    return { el: el, name: el.getAttribute('data-scene'), pin: $('.pin', el), top: 0, h: 1, ph: 1, last: -1, active: -1 };
  });
  var views = $$('[data-view]').map(function (el) {
    var steps = (el.getAttribute('data-steps') || '').split(',').filter(Boolean).map(Number);
    var type = el.classList.contains('swap') ? 'swap' : el.hasAttribute('data-history') ? 'history' : 'steps';
    return {
      el: el, type: type, steps: steps, done: 0, top: 0, h: 0, last: -1,
      rows: type === 'history' ? $$('tbody tr', el).map(function (r) { return { el: r, top: 0, on: false }; }) : null
    };
  });
  var vh = window.innerHeight, T = null, lastWidth = window.innerWidth;

  function offsetWithin(el, ancestor) {
    var x = 0, y = 0;
    while (el && el !== ancestor) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }
  function measure() {
    var y = window.pageYOffset;
    vh = window.innerHeight;
    isPhone = phoneMQ.matches;
    scenes.forEach(function (s) {
      var r = s.el.getBoundingClientRect();
      s.top = r.top + y; s.h = s.el.offsetHeight; s.ph = s.pin ? s.pin.offsetHeight : vh; s.last = -1;
    });
    views.forEach(function (v) {
      var r = v.el.getBoundingClientRect(); v.top = r.top + y; v.h = r.height; v.last = -1;
      if (v.rows) v.rows.forEach(function (row) { row.top = row.el.getBoundingClientRect().top + y; });
    });
    // Where the film sits inside its panel: the hand-off lands exactly there.
    var media = filmPin && $('.film-media', filmPin);
    if (media && handoff) {
      var o = offsetWithin(media, filmPin);
      T = { x: o.x, y: o.y, w: media.offsetWidth, h: media.offsetHeight };
      handoff.style.setProperty('--tx0', T.x + 'px'); handoff.style.setProperty('--ty0', T.y + 'px');
      handoff.style.setProperty('--tw', T.w + 'px'); handoff.style.setProperty('--th', T.h + 'px');
    }
    // Phone: how far the hero column lifts so the stage reaches the top of the screen.
    if (hero && stage && heroPin) {
      var lift = isPhone ? Math.max(0, offsetWithin(stage, heroPin).y - 12) : 0;
      hero.style.setProperty('--liftpx', lift + 'px');
    }
    // Language underline stops
    if (langCodes.length) {
      var base = langCodes[0].parentNode.getBoundingClientRect().left;
      langCodes.forEach(function (c) { var r = c.getBoundingClientRect(); c._x = r.left - base; c._w = r.width; });
      scenes.forEach(function (s) { if (s.name === 'langs') s.active = -1; });
    }
  }

  var handlers = {
    hero: function (s, p) {
      if (p === s.last) return; s.last = p;
      var wipe = e(p, .08, .45), lift = isPhone ? e(p, .10, .30) : 0;
      // Lights out is a hard wipe from the right (no grey half-fade), then the still grows, fully dark.
      var dark = e(p, .52, .66), grow = e(p, .66, .92), fade = isPhone ? lift : e(p, .48, .58);
      if (p > .2 && !heroHydrated) { heroHydrated = true; hydrate($$('.after-dark, .handoff img', hero)); }
      if (p > .4) loadVideo();
      var pr = heroPin.getBoundingClientRect(), sr = stage.getBoundingClientRect();   // reads before writes
      var st = s.el.style;
      st.setProperty('--lift', fx(lift)); st.setProperty('--dark', fx(dark));
      st.setProperty('--grow', fx(grow)); st.setProperty('--fade', fx(fade));
      // The stage's own dark layer follows the same seam as the panel's.
      var seam = pr.width * (1 - dark);
      st.setProperty('--darkx', fx(clamp((seam - (sr.left - pr.left)) / Math.max(1, sr.width))));
      if (!userTouched) {
        var pos = Math.round(500 * (1 - wipe)) / 10;
        setPos(pos); if (range) range.value = Math.round(pos);
      }
      var on = grow > .001;
      s.el.classList.toggle('is-handoff', on);
      if (on && T) {
        var k = 1 - grow, sc = sr.width / T.w;
        var tx = (sr.left - pr.left - T.x) * k, ty = (sr.top - pr.top - T.y) * k;
        var scale = 1 + (sc - 1) * k;
        var clipB = Math.max(0, T.h - sr.height / sc) * k;
        handoff.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + fx(scale) + ')';
        handoff.style.clipPath = 'inset(0 0 ' + clipB.toFixed(2) + 'px 0)';
      }
    },
    film: function (s, p, raw) {
      var on = raw >= 0;
      if (on !== filmOn) { filmOn = on; s.el.classList.toggle('is-on', on); filmGate(); }
      if (p === s.last) return; s.last = p;
      var st = s.el.style;
      st.setProperty('--t1', fx(e(p, 0, .07))); st.setProperty('--t1b', fx(e(p, .02, .09)));
      var t2 = isPhone ? e(p, .14, .22) : e(p, .06, .14);
      st.setProperty('--t2', fx(t2)); st.setProperty('--t2b', fx(isPhone ? t2 : e(p, .08, .16))); st.setProperty('--t2c', fx(isPhone ? t2 : e(p, .10, .18)));
      st.setProperty('--t3', fx(e(p, .88, 1)));
      s.el.classList.toggle('is-chapters', t2 > .5);
    },
    langs: function (s, p, raw) {
      // start loading a screen or so before the scene, so nothing arrives on camera
      if (raw > -1.5 && !langsHydrated) { langsHydrated = true; hydrate(langImgs); }
      if (p === s.last) return; s.last = p;
      var n = langImgs.length, active = 0;
      langImgs.forEach(function (img, i) {
        var r = i === 0 ? 1 : e(p, i / n, (i + .4) / n);
        img.style.setProperty('--r', fx(r));
        if (r > .5) active = i;
      });
      if (active !== s.active) {
        s.active = active;
        langCodes.forEach(function (c, i) { c.classList.toggle('on', i === active); });
        var c = langCodes[active];
        if (c && langBar) { langBar.style.setProperty('--ux', c._x + 'px'); langBar.style.setProperty('--uw', c._w + 'px'); }
        if (langCaption) langCaption.textContent = LANG_PATHS[active];
      }
    }
  };

  function viewFrame(v, y) {
    var top = v.top - y;
    if (top > vh * 1.2 || top + v.h < -vh * .2) return;
    var t = clamp((vh * .9 - top) / (vh * .55));
    if (v.type === 'swap') {
      if (t === v.last) return; v.last = t;
      v.el.style.setProperty('--va', fx(e(t, 0, .5)));
      v.el.style.setProperty('--vb', fx(e(t, .55, .95)));
    } else if (v.type === 'history') {
      v.rows.forEach(function (row) {
        var on = row.top - y < vh * .75;
        if (on !== row.on) { row.on = on; row.el.classList.toggle('on', on); }
      });
    } else {
      while (v.done < v.steps.length && t >= v.steps[v.done]) { v.done++; v.el.classList.add('s' + v.done); }
    }
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.pageYOffset;
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i], raw = (y - s.top) / Math.max(1, s.h - s.ph);
      if (handlers[s.name]) handlers[s.name](s, clamp(raw), raw);
    }
    for (var j = 0; j < views.length; j++) viewFrame(views[j], y);
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* ---------- controlled scroll ----------
     Wheel, touch and keys move a target; the page glides to it with a top speed,
     lower inside the pinned scenes, so every visitor sees the animation at the same
     pace however hard they flick. Input may only run a little ahead of the page, so
     it stops soon after you do. Left native: pinch-zoom and panning while zoomed,
     sideways drags (the slider), the scrollbar, links, Home/End and find-in-page;
     any scroll this did not make resyncs it. */
  var SCENE_MAX = .6, FREE_MAX = 1.8;   // top speed, in viewport heights per second
  var LEAD = .45;                       // how far input may run ahead of the page, in viewport heights
  var cs = { cur: window.pageYOffset, tgt: window.pageYOffset, last: 0, running: false };
  function zoomed() { return !!(window.visualViewport && window.visualViewport.scale > 1.01); }
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function inScene(y) {
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (y >= s.top - vh * .15 && y <= s.top + s.h - s.ph + vh * .05) return true;
    }
    return false;
  }
  function syncIfIdle() { if (!cs.running) cs.cur = cs.tgt = window.pageYOffset; }
  function push(d, lead) {
    lead = vh * (lead || LEAD);
    cs.tgt = Math.max(0, Math.min(maxScroll(), cs.tgt + d));
    if (cs.tgt > cs.cur + lead) cs.tgt = cs.cur + lead;
    if (cs.tgt < cs.cur - lead) cs.tgt = cs.cur - lead;
    if (!cs.running) { cs.running = true; cs.last = performance.now(); requestAnimationFrame(glide); }
  }
  function glide(now) {
    if (!cs.running) return;
    var dt = Math.min(.05, Math.max(.001, (now - cs.last) / 1000)); cs.last = now;
    var d = cs.tgt - cs.cur;
    if (Math.abs(d) < .5) { cs.cur = cs.tgt; window.scrollTo(0, cs.cur); cs.running = false; return; }
    var step = d * (1 - Math.exp(-dt * 7));
    var cap = (inScene(cs.cur) ? SCENE_MAX : FREE_MAX) * vh * dt;
    if (step > cap) step = cap; else if (step < -cap) step = -cap;
    cs.cur += step;
    window.scrollTo(0, cs.cur);
    requestAnimationFrame(glide);
  }
  // A scroll this did not make (scrollbar, a link, find-in-page, focus): follow it.
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset;
    if (Math.abs(y - cs.cur) > (cs.running ? vh * .25 : 2)) { cs.running = false; cs.cur = cs.tgt = y; }
  }, { passive: true });
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || zoomed() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    syncIfIdle();
    push(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? vh : 1));
  }, { passive: false });
  var touch = null;
  window.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || zoomed()) { touch = null; return; }
    var p = e.touches[0];
    // a finger on the glass catches the glide where it is, like native momentum
    cs.running = false; cs.cur = cs.tgt = window.pageYOffset;
    touch = { x: p.clientX, y: p.clientY, lastY: p.clientY, mode: 0, hist: [{ y: p.clientY, t: e.timeStamp }] };
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!touch || e.touches.length !== 1) { touch = null; return; }
    var p = e.touches[0];
    if (!touch.mode) {
      var ax = Math.abs(p.clientX - touch.x), ay = Math.abs(p.clientY - touch.y);
      if (ax < 6 && ay < 6) return;
      touch.mode = ay > ax ? 1 : 2;   // 1: vertical, ours; 2: sideways, native (the slider)
      touch.lastY = p.clientY;
    }
    if (touch.mode !== 1) return;
    e.preventDefault();
    var d = touch.lastY - p.clientY; touch.lastY = p.clientY;
    touch.hist.push({ y: p.clientY, t: e.timeStamp }); if (touch.hist.length > 6) touch.hist.shift();
    push(d);
  }, { passive: false });
  window.addEventListener('touchend', function (e) {
    if (touch && touch.mode === 1) {
      // let go: carry on briefly in the direction of the flick (still under the top speed)
      var h = touch.hist, a = h[0], b = h[h.length - 1], span = b.t - a.t;
      if (span > 0 && e.timeStamp - b.t < 90) push((a.y - b.y) / span * 280);
    }
    touch = null;
  }, { passive: true });
  window.addEventListener('touchcancel', function () { touch = null; }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var el = e.target, tag = el && el.tagName, k = e.key, d = 0;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return;
    if (k === 'ArrowDown') d = 90; else if (k === 'ArrowUp') d = -90;
    else if (k === 'PageDown') d = vh * .85; else if (k === 'PageUp') d = -vh * .85;
    else if (k === ' ' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') d = (e.shiftKey ? -1 : 1) * vh * .85;
    else return;
    e.preventDefault();
    syncIfIdle();
    push(d, Math.abs(d) / vh + .05);   // a key press always gets its full distance
  });

  measure(); frame();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () {
    // Height-only changes are a phone toolbar coming and going: keep the layout.
    if (window.innerWidth === lastWidth) { vh = window.innerHeight; request(); return; }
    lastWidth = window.innerWidth; measure(); request();
  });
  if ('ResizeObserver' in window) {
    var rq = false;
    new ResizeObserver(function () {
      if (rq) return; rq = true;
      requestAnimationFrame(function () { rq = false; measure(); frame(); });
    }).observe(document.body);
  }
  window.addEventListener('load', function () {
    measure(); frame();
    // the dark stills are needed half-way through the first scene: fetch them once the page is in
    setTimeout(function () { if (!heroHydrated) { heroHydrated = true; hydrate($$('.after-dark, .handoff img', hero)); } }, 900);
  });
  if (reduce.addEventListener) reduce.addEventListener('change', function () { location.reload(); });
})();
