(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.remove('no-js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };

  /* ---------------- intro ---------------- */
  var intro = document.getElementById('intro');
  var heroStart = 0;
  if (intro) {
    var kill = function () { intro.classList.add('is-done'); };
    if (reduce) { intro.parentNode.removeChild(intro); intro = null; }
    else {
      heroStart = 720;
      window.setTimeout(kill, heroStart);
      window.setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); intro = null; }, 1900);
    }
  }

  /* ---------------- nav + progress ---------------- */
  var nav = document.getElementById('nav');
  var bar = document.getElementById('progressBar');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('is-stuck', y > 40);
    if (bar) {
      var h = document.body.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
  }

  /* ---------------- parallax ---------------- */
  var parallaxEls = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var vh = window.innerHeight;

  function onParallax() {
    if (reduce || !parallaxEls.length) return;
    var mid = vh / 2;
    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var f = parseFloat(el.getAttribute('data-parallax')) || 0;
      var offset = (r.top + r.height / 2 - mid) * f;
      el.style.setProperty('--py', offset.toFixed(1) + 'px');
    }
  }

  var ticking = false;
  function schedule() {
    if (ticking) return;
    ticking = true;
    raf(function () {
      onScroll();
      onParallax();
      ticking = false;
    });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; schedule(); }, { passive: true });
  onScroll();
  onParallax();

  /* ---------------- reveal on scroll ---------------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  reveals.forEach(function (el) {
    var d = el.getAttribute('data-delay');
    if (d) el.style.setProperty('--d', d + 'ms');
  });

  var sections = [].slice.call(document.querySelectorAll('.section'));

  /* the hero entrance waits for the intro curtain to lift, so the motion is seen */
  var heroQueue = [];
  if (heroStart) {
    reveals = reveals.filter(function (el) {
      if (!el.closest('.hero')) return true;
      heroQueue.push(el);
      return false;
    });
    window.setTimeout(function () {
      heroQueue.forEach(function (el) { el.classList.add('is-in'); });
    }, heroStart);
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });

    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        sio.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });
    sections.forEach(function (el) { sio.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    sections.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* safety net: reveal anything the observer misses, and never leave content hidden */
  var sweep = function () {
    reveals.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) el.classList.add('is-in');
    });
    sections.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
    });
  };
  window.setTimeout(sweep, 1200);
  window.addEventListener('load', function () { window.setTimeout(sweep, 200); });
  window.addEventListener('scroll', sweep, { passive: true });
  /* absolute failsafe: if the observer never worked at all, show everything */
  window.setTimeout(function () {
    if (document.querySelector('.reveal.is-in, .section.is-in')) return;
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    sections.forEach(function (el) { el.classList.add('is-in'); });
  }, 2000);

  /* ---------------- counters ---------------- */
  var counters = [].slice.call(document.querySelectorAll('[data-count]'));

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;
    if (reduce) { el.textContent = String(target).padStart(pad, '0'); return; }
    var start = null, dur = 1200;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased)).padStart(pad, '0');
      if (p < 1) raf(step);
    }
    raf(step);
  }

  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        cio.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------------- cursor + project peek ---------------- */
  var cur = document.getElementById('cur');
  var peek = document.getElementById('peek');
  var peekNum = document.getElementById('peekNum');
  var peekName = document.getElementById('peekName');
  var peekMeta = document.getElementById('peekMeta');
  var peekImg = document.getElementById('peekImg');

  if (cur && finePointer && !reduce) {
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var cx = mx, cy = my, px = mx, py = my;
    var running = false;

    function loop() {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      px += (mx - px) * 0.13;
      py += (my - py) * 0.13;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (peek && peek.classList.contains('is-on')) {
        var ox = mx + 26, oy = my + 26;
        var pw = peek.offsetWidth, ph = peek.offsetHeight;
        if (ox + pw > window.innerWidth - 16) ox = mx - pw - 26;
        if (oy + ph > window.innerHeight - 16) oy = my - ph - 26;
        peek.style.transform = 'translate3d(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px,0) scale(1)';
      }
      raf(loop);
    }

    document.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!running) { running = true; cur.classList.add('is-on'); raf(loop); }
    }, { passive: true });

    document.addEventListener('pointerleave', function () { cur.classList.remove('is-on'); });

    var hoverTargets = 'a, button, .project__link, .chips li, input, textarea, [data-cursor]';
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest(hoverTargets) : null;
      cur.classList.toggle('is-grow', !!t);
    });

    /* project hover preview */
    [].slice.call(document.querySelectorAll('.project__link')).forEach(function (link) {
      link.addEventListener('pointerenter', function () {
        if (!peek) return;
        peekNum.textContent = link.getAttribute('data-peek-num') || '';
        peekName.textContent = link.getAttribute('data-peek-name') || '';
        peekMeta.textContent = link.getAttribute('data-peek-meta') || '';
        if (peekImg) {
          var src = link.getAttribute('data-peek-img');
          if (src) { peekImg.src = src; peekImg.style.display = 'block'; }
          else { peekImg.removeAttribute('src'); peekImg.style.display = 'none'; }
        }
        peek.classList.add('is-on');
      });
      link.addEventListener('pointerleave', function () {
        if (peek) peek.classList.remove('is-on');
      });
    });
  }

  /* ---------------- smooth anchor scroll ---------------- */
  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function scrollToTarget(target) {
    var navH = nav ? nav.offsetHeight : 0;
    var top = target.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - navH - 8;
    if (reduce) { window.scrollTo(0, top); return; }
    var startY = window.scrollY || window.pageYOffset;
    var dist = top - startY;
    var dur = Math.min(1100, Math.max(500, Math.abs(dist) * 0.55));
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      window.scrollTo(0, startY + dist * easeInOut(p));
      if (p < 1) raf(step);
    }
    raf(step);
  }

  [].slice.call(document.querySelectorAll('a[href^="#"]')).forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target);
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });

  /* ---------------- mobile menu ---------------- */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');

  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('menu-open', open);
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) setMenu(false);
    });
  }

  /* ---------------- year ---------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
