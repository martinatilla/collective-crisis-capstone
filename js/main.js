/*
 * main.js: storage helpers, motion (reduced/paused), section menu, progress,
 * active-section tracking, toasts, epilogue trigger. Boots everything else.
 */

/* ---------- Storage: everything stays in this browser, and failures are harmless ---------- */
window.Store = {
  prefix: 'lockdown.',
  get: function (key, fallback) {
    try {
      var v = localStorage.getItem(this.prefix + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set: function (key, value) {
    try { localStorage.setItem(this.prefix + key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  },
  remove: function (key) {
    try { localStorage.removeItem(this.prefix + key); } catch (e) {}
  },
  /* Reader answers (ratings, choices, quiz). Used by the "clear my answers" control. */
  ANSWER_KEYS: ['ratings', 'face-it', 'quiz'],
  clearAnswers: function () {
    for (var i = 0; i < this.ANSWER_KEYS.length; i++) this.remove(this.ANSWER_KEYS[i]);
  }
};

/* ---------- Toasts: one at a time, dismissible ---------- */
window.Toast = (function () {
  var region, current, timer;
  function hide() {
    clearTimeout(timer);
    if (!current) return;
    var el = current;
    current = null;
    el.classList.add('is-leaving');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
  }
  function show(message, opts) {
    opts = opts || {};
    region = region || document.getElementById('toast-region');
    if (!region) return;
    if (current && current.parentNode) current.parentNode.removeChild(current);
    clearTimeout(timer);
    var el = document.createElement('div');
    el.className = 'toast';
    var p = document.createElement('p');
    p.textContent = message;
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Dismiss notification');
    close.innerHTML = '<span aria-hidden="true">×</span>';
    close.addEventListener('click', hide);
    el.appendChild(p);
    el.appendChild(close);
    region.appendChild(el);
    current = el;
    timer = setTimeout(hide, opts.timeout || 5000);
  }
  return { show: show, hide: hide };
})();

(function () {
  'use strict';

  var html = document.documentElement;

  /* ---------- Motion: OS preference + "pause animations" toggle ---------- */
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var userPaused = Store.get('paused', false) === true;

  function isReduced() { return mq.matches || userPaused; }

  function applyMotion() {
    var reduced = isReduced();
    html.classList.toggle('motion-paused', reduced);
    var btn = document.getElementById('btn-pause');
    if (btn) {
      btn.setAttribute('aria-pressed', String(reduced));
      var label = reduced ? 'Resume animations' : 'Pause animations';
      if (mq.matches) label = 'Animations reduced by your device setting';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    if (window.PandemicClock) PandemicClock.setReduced(reduced);
    if (window.Sky) Sky.refresh();
  }

  function initMotion() {
    var btn = document.getElementById('btn-pause');
    if (btn) btn.addEventListener('click', function () {
      if (mq.matches) {
        Toast.show('Your device asks for reduced motion, so animations stay off.');
        return;
      }
      userPaused = !userPaused;
      Store.set('paused', userPaused);
      applyMotion();
    });
    var onChange = function () { applyMotion(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- Sound (there is none) ---------- */
  function initSound() {
    var btn = document.getElementById('btn-sound');
    if (btn) btn.addEventListener('click', function () {
      Toast.show('This site has no sound. Enjoy the quiet.');
    });
  }

  /* ---------- Sections, menu, progress ---------- */
  var sections = [];

  function labelFor(sec) {
    var day = sec.getAttribute('data-day');
    return { day: day ? 'Day ' + day : (sec.id === 'wake-up' ? 'Start' : sec.id === 'epilogue' ? 'End' : 'Refs'),
             title: sec.getAttribute('data-nav') };
  }

  function buildMenu() {
    var list = document.getElementById('section-menu-list');
    if (!list) return;
    sections.forEach(function (sec) {
      var l = labelFor(sec);
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + sec.id;
      a.setAttribute('data-target', sec.id);
      var d = document.createElement('span');
      d.className = 'menu-day';
      d.textContent = l.day;
      a.appendChild(d);
      a.appendChild(document.createTextNode(l.title));
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function initMenu() {
    var btn = document.getElementById('btn-menu');
    var menu = document.getElementById('section-menu');
    if (!btn || !menu) return;

    function open() {
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var current = menu.querySelector('[aria-current="true"]') || menu.querySelector('a');
      if (current) current.focus();
    }
    function close(returnFocus) {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (returnFocus) btn.focus();
    }

    btn.addEventListener('click', function () { menu.hidden ? open() : close(false); });
    menu.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      close(false);
      // Move focus to the section heading so keyboard users land where they jumped.
      var target = document.getElementById(a.getAttribute('data-target'));
      var heading = target && target.querySelector('h1, h2');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        setTimeout(function () { heading.focus({ preventScroll: true }); }, 0);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); close(true); }
      if (!menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        var links = Array.prototype.slice.call(menu.querySelectorAll('a'));
        var i = links.indexOf(document.activeElement);
        if (i === -1) return;
        e.preventDefault();
        var next = links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length];
        next.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) close(false);
    });
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== btn) close(false);
    });
  }

  function setActive(sec) {
    var l = labelFor(sec);
    var label = document.getElementById('menu-label');
    if (label) label.textContent = sec.getAttribute('data-day') ? l.day : l.title;
    var btn = document.getElementById('btn-menu');
    if (btn) btn.setAttribute('aria-label', 'Section menu (now: ' + (sec.getAttribute('data-day') ? l.day + ', ' : '') + l.title + ')');
    var links = document.querySelectorAll('#section-menu-list a');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-target') === sec.id) links[i].setAttribute('aria-current', 'true');
      else links[i].removeAttribute('aria-current');
    }
  }

  function initActiveSection() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { io.observe(s); });
    setActive(sections[0]);
  }

  /* Progress bar + "Day" chapter ticks. Layout is read on resize only, never per scroll frame. */
  var scrollMax = 1, ticks = [], fill, ticking = false;

  function measure() {
    scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var container = document.getElementById('progress-ticks');
    if (!container) return;
    if (!ticks.length) {
      sections.forEach(function (sec) {
        if (!sec.getAttribute('data-day')) return;
        var t = document.createElement('span');
        t.className = 'tick';
        container.appendChild(t);
        ticks.push({ el: t, sec: sec, at: 0 });
      });
    }
    ticks.forEach(function (t) {
      var top = t.sec.getBoundingClientRect().top + window.pageYOffset;
      t.at = Math.min(1, top / scrollMax);
      t.el.style.left = (t.at * 100).toFixed(2) + '%';
    });
    updateProgress();
  }

  function updateProgress() {
    ticking = false;
    var p = Math.min(1, Math.max(0, window.pageYOffset / scrollMax));
    if (fill) fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    for (var i = 0; i < ticks.length; i++) ticks[i].el.classList.toggle('is-past', p >= ticks[i].at);
  }

  function initProgress() {
    fill = document.getElementById('progress-fill');
    measure();
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateProgress); }
      if (window.PandemicClock) PandemicClock.nudge();
    }, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  }

  /* ---------- Epilogue: the loop ends ---------- */
  function initEpilogue() {
    var ep = document.getElementById('epilogue');
    if (!ep || !('IntersectionObserver' in window)) return;

    var kickerDay = document.querySelector('[data-clock="epilogue-day"]');
    if (kickerDay) kickerDay.textContent = PandemicClock.dayNumberFor(PandemicClock.EPILOGUE_TIME).toLocaleString('en-US');

    new IntersectionObserver(function (entries) {
      var e = entries[0];
      if (e.isIntersecting && e.intersectionRatio >= 0.2) PandemicClock.endLoop();
      else if (!e.isIntersecting && e.boundingClientRect.top > 0) PandemicClock.resumeLoop();
    }, { threshold: [0, 0.2] }).observe(ep);
  }

  /* ---------- Boot ---------- */
  /* ---------- Welcome hint: points at the sun/moon window on every load ---------- */
  function initDayHint() {
    var icon = document.querySelector('.sb-mini');
    var bar = document.getElementById('statusbar');
    if (!icon || !bar) return;

    var pop = document.createElement('div');
    pop.className = 'day-hint';
    pop.setAttribute('role', 'status');
    var arrow = document.createElement('span');
    arrow.className = 'day-hint-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    var title = document.createElement('p');
    title.className = 'day-hint-title';
    title.textContent = 'We lost track of days and weeks…';
    var body = document.createElement('p');
    body.className = 'day-hint-body draft';
    body.textContent = html.classList.contains('motion-paused')
      ? '…and here they slip by too. Time is slowed right now: watch the sun and moon up here, and press play to let a whole day pass every 30 seconds.'
      : '…and here they slip by too: a whole day passes every 30 seconds. Watch the sun and moon up here, or press pause to slow time down.';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'day-hint-close';
    close.textContent = 'Got it';
    pop.appendChild(arrow);
    pop.appendChild(title);
    pop.appendChild(body);
    pop.appendChild(close);

    var timers = [], startY = window.pageYOffset, gone = false;

    function place() {
      var r = icon.getBoundingClientRect();
      var b = bar.getBoundingClientRect();
      var w = pop.offsetWidth;
      var cx = r.left + r.width / 2;
      var left = Math.max(12, Math.min(window.innerWidth - w - 12, cx - w * 0.72));
      pop.style.top = (b.bottom + 12) + 'px';
      pop.style.left = left + 'px';
      arrow.style.left = (cx - left) + 'px';
    }

    function onKey(e) { if (e.key === 'Escape') dismiss(); }
    function onScroll() { if (Math.abs(window.pageYOffset - startY) > 300) dismiss(); }

    function dismiss() {
      if (gone) return;
      gone = true;
      timers.forEach(clearTimeout);
      pop.classList.remove('is-visible');
      bar.classList.remove('is-hinting');
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', place);
      setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 400);
    }

    close.addEventListener('click', dismiss);
    var pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', dismiss);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', place);

    document.body.appendChild(pop);
    timers.push(setTimeout(function () {
      if (gone) return;
      startY = window.pageYOffset;   // browsers may restore scroll position after a refresh
      place();
      pop.classList.add('is-visible');
      bar.classList.add('is-hinting');
    }, 900));
    timers.push(setTimeout(dismiss, 14900));
  }

  function boot() {
    sections = Array.prototype.slice.call(document.querySelectorAll('main > section[data-nav]'));
    PandemicClock.init({ reduced: isReduced() });
    Sky.init();
    initMotion();
    applyMotion();
    initSound();
    if (window.Interactions) Interactions.init();
    buildMenu();
    initMenu();
    initActiveSection();
    initProgress();
    initEpilogue();
    initDayHint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
