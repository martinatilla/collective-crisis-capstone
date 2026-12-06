/*
 * clock.js: the pandemic time model ("days blur together").
 *
 * - Pandemic time starts Monday, Jan 3, 2022, 7:00 AM.
 * - Full motion: 1 pandemic day = 30 real seconds (briefly ~2x while scrolling).
 * - Reduced motion / paused: 1 pandemic minute per real second, no flicker.
 * - The "lived" date rolls over at sunrise (6:00 AM), so each sunrise flips the date.
 * - Day counter: March 11, 2020 (WHO pandemic declaration) is Day 1.
 * - Blursday: every 4th to 6th lived day (seeded, persisted) the weekday reads "Blursday".
 * - Epilogue: endLoop() fast-forwards to Friday, May 5, 2023 and time returns to normal speed.
 *
 * All times are kept as "wall-clock" milliseconds in a fake UTC timezone, so there
 * are no daylight-saving or local-timezone surprises.
 */
(function () {
  'use strict';

  var SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;

  var START = Date.UTC(2022, 0, 3, 7, 0, 0);          // Mon, Jan 3, 2022, 7:00 AM
  var PANDEMIC_DAY_ONE = Date.UTC(2020, 2, 11);        // WHO declaration: Day 1
  var EPILOGUE_TIME = Date.UTC(2023, 4, 5, 8, 30, 0);  // Fri, May 5, 2023, 8:30 AM: clear morning
  var LOOP_LIMIT = Date.UTC(2023, 4, 1);               // natural time wraps back to START here
  var ROLLOVER_HOUR = 6;                               // the date flips at sunrise

  var REAL_MS_PER_PANDEMIC_DAY = 30 * SEC;
  var FULL_RATE = DAY / REAL_MS_PER_PANDEMIC_DAY;      // pandemic ms per real ms (2880)
  var REDUCED_STEP = MIN;                              // pandemic ms added per real second
  var FF_DURATION = 3200;                              // epilogue fast-forward, real ms
  var MAX_FRAME_MS = 250;                              // background tabs don't skip days

  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var state = {
    t: START,
    seed: 1,
    reduced: false,
    ended: false,        // loop has ended (epilogue): real-time ticking, sky holds
    ff: null,            // fast-forward in progress: {from, to, start, fromHour}
    boost: 1,
    boostTarget: 1,
    boostUntil: 0,
    preEpilogueT: null
  };

  var tickListeners = [];
  var dayListeners = [];
  var rafId = 0, intervalId = 0, lastFrame = 0, lastPersist = 0;
  var lastLived = null;
  var blursdays = [];   // sorted lived-day indices (0 = Jan 3, 2022)
  var rng = null;

  /* ---------- Pure helpers ---------- */

  function livedDateOf(t) {
    // Midnight (fake UTC) of the "lived" day: the day you woke up on.
    return Math.floor((t - ROLLOVER_HOUR * HOUR) / DAY) * DAY;
  }

  function dayNumberFor(dateMs) {
    return Math.round((livedDateOf(dateMs) - PANDEMIC_DAY_ONE) / DAY) + 1;
  }

  function hourOf(t) {
    return ((t % DAY) + DAY) % DAY / HOUR;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function resetBlursdays() {
    rng = mulberry32(state.seed);
    blursdays = [];
  }

  function isBlursday(livedDate) {
    if (livedDate >= livedDateOf(EPILOGUE_TIME)) return false;  // the last day is a real Friday
    var idx = Math.round((livedDate - livedDateOf(START)) / DAY);
    if (idx < 1) return false;
    while (!blursdays.length || blursdays[blursdays.length - 1] < idx) {
      var prev = blursdays.length ? blursdays[blursdays.length - 1] : 0;
      blursdays.push(prev + 4 + Math.floor(rng() * 3));   // every 4th to 6th day
    }
    return blursdays.indexOf(idx) !== -1;
  }

  function formatClock(t) {
    var d = new Date(t);
    var h = d.getUTCHours(), m = d.getUTCMinutes(), s = d.getUTCSeconds();
    var ampm = h < 12 ? 'AM' : 'PM';
    var h12 = h % 12 || 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + ' ' + ampm;
  }

  function snapshot() {
    var lived = livedDateOf(state.t);
    var d = new Date(lived);
    var ffProgress = state.ff ? Math.min(1, (performance.now() - state.ff.start) / FF_DURATION) : null;
    return {
      t: state.t,
      hour: hourOf(state.t),
      lived: lived,
      weekday: d.getUTCDay(),
      month: d.getUTCMonth(),
      date: d.getUTCDate(),
      year: d.getUTCFullYear(),
      dayNumber: dayNumberFor(state.t),
      blursday: isBlursday(lived),
      reduced: state.reduced,
      ended: state.ended,
      ff: state.ff ? { progress: ffProgress, fromHour: state.ff.fromHour, toHour: hourOf(state.ff.to) } : null
    };
  }

  /* ---------- Persistence ---------- */

  function load() {
    var saved = window.Store ? Store.get('time', null) : null;
    if (saved && typeof saved.t === 'number' && saved.t >= START && saved.t < LOOP_LIMIT) {
      state.t = saved.t;
    }
    state.seed = saved && typeof saved.seed === 'number' ? saved.seed : (Math.random() * 1e9) | 0;
    resetBlursdays();
  }

  function persist() {
    if (!window.Store) return;
    var t = (state.ended || state.ff) ? state.preEpilogueT : state.t;
    if (typeof t === 'number') Store.set('time', { t: Math.round(t), seed: state.seed });
  }

  /* ---------- Status bar rendering ---------- */

  var els = {};
  var lastClockText = '', lastTextAt = 0, scrambleTimer = 0;

  function cacheEls() {
    els.date = document.getElementById('sb-date');
    els.weekday = document.getElementById('sb-weekday');
    els.monthday = document.getElementById('sb-monthday');
    els.year = document.getElementById('sb-year');
    els.clock = document.getElementById('sb-clock');
    els.daycounts = document.querySelectorAll('[data-clock="daycount"]');
    els.group = document.querySelector('.sb-clockgroup');
  }

  function setWeekday(snap, animate) {
    if (!els.weekday) return;
    clearInterval(scrambleTimer);
    els.weekday.classList.remove('glitching');
    var target = snap.blursday ? 'Blursday' : WEEKDAYS[snap.weekday];
    els.weekday.classList.toggle('is-blursday', snap.blursday);
    if (!animate || !snap.blursday) { els.weekday.textContent = target; return; }

    // Letter-scramble into "Blursday", resolving left to right.
    var chars = 'abcdefghijklmnopqrstuvwxyz';
    var step = 0, steps = 14;
    els.weekday.classList.add('glitching');
    scrambleTimer = setInterval(function () {
      step++;
      var resolved = Math.floor(target.length * step / steps);
      var out = target.slice(0, resolved);
      for (var i = resolved; i < target.length; i++) {
        out += i === 0 ? 'B' : chars[(Math.random() * chars.length) | 0];
      }
      els.weekday.textContent = out;
      if (step >= steps) {
        clearInterval(scrambleTimer);
        els.weekday.textContent = target;
        els.weekday.classList.remove('glitching');
      }
    }, 50);
  }

  function renderDate(snap, flip) {
    if (!els.date) return;
    setWeekday(snap, flip);
    els.monthday.textContent = ', ' + MONTHS[snap.month] + ' ' + snap.date;
    els.year.textContent = ', ' + snap.year;
    var full = (snap.blursday ? 'Blursday' : WEEKDAYS_LONG[snap.weekday]) + ', ' +
      MONTHS_LONG[snap.month] + ' ' + snap.date + ', ' + snap.year;
    els.date.setAttribute('aria-label', full);
    var n = snap.dayNumber.toLocaleString('en-US');
    for (var i = 0; i < els.daycounts.length; i++) els.daycounts[i].textContent = n;
    if (flip) {
      els.date.classList.remove('is-flipping');
      void els.date.offsetWidth;   // restart the animation (once per pandemic day)
      els.date.classList.add('is-flipping');
    }
  }

  function renderClock(snap, now, force) {
    if (!els.clock) return;
    if (!force && now - lastTextAt < 60) return;   // ~16 text updates per second max
    lastTextAt = now;
    var text = formatClock(snap.t);
    if (text !== lastClockText) { els.clock.textContent = text; lastClockText = text; }
  }

  /* ---------- Engine ---------- */

  function emit(now, force) {
    var snap = snapshot();
    var dayChanged = snap.lived !== lastLived;
    if (dayChanged || force) {
      var animate = dayChanged && lastLived !== null && !state.reduced && !state.ff;
      lastLived = snap.lived;
      renderDate(snap, animate);
      if (dayChanged) for (var i = 0; i < dayListeners.length; i++) dayListeners[i](snap);
    }
    renderClock(snap, now, force || dayChanged);
    for (var j = 0; j < tickListeners.length; j++) tickListeners[j](snap);
    if (now - lastPersist > 5000) { lastPersist = now; persist(); }
  }

  function wrapIfNeeded() {
    if (state.t >= LOOP_LIMIT) state.t = START;   // Groundhog winter: start over
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    var dt = Math.min(now - lastFrame, MAX_FRAME_MS);
    lastFrame = now;

    if (state.ff) {
      var p = Math.min(1, (now - state.ff.start) / FF_DURATION);
      state.t = state.ff.from + (state.ff.to - state.ff.from) * easeInOutCubic(p);
      if (p >= 1) {
        state.t = state.ff.to;
        state.ff = null;
        state.ended = true;
        emit(now, true);
        startEngine();
        return;
      }
    } else {
      if (now > state.boostUntil) state.boostTarget = 1;
      state.boost += (state.boostTarget - state.boost) * Math.min(1, dt / 500);
      state.t += dt * FULL_RATE * state.boost;
      wrapIfNeeded();
    }
    emit(now, false);
  }

  function stepTick() {
    if (document.hidden) return;
    state.t += state.ended ? SEC : REDUCED_STEP;
    if (!state.ended) wrapIfNeeded();
    emit(performance.now(), false);
  }

  function stopEngine() {
    if (rafId) cancelAnimationFrame(rafId);
    if (intervalId) clearInterval(intervalId);
    rafId = 0; intervalId = 0;
  }

  function startEngine() {
    stopEngine();
    if (state.ff || (!state.ended && !state.reduced)) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(frame);
    } else {
      // Reduced motion, or the loop has ended: tick once a real second.
      intervalId = setInterval(stepTick, 1000);
    }
  }

  /* ---------- Public API ---------- */

  window.PandemicClock = {
    init: function (opts) {
      opts = opts || {};
      state.reduced = !!opts.reduced;
      load();
      cacheEls();
      emit(performance.now(), true);
      startEngine();
      var save = function () { persist(); };
      window.addEventListener('pagehide', save);
      document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    },

    setReduced: function (reduced) {
      if (state.reduced === !!reduced) return;
      state.reduced = !!reduced;
      state.boost = state.boostTarget = 1;
      if (state.ff && state.reduced) {            // finish a running fast-forward instantly
        state.t = state.ff.to; state.ff = null; state.ended = true;
      }
      emit(performance.now(), true);
      startEngine();
    },

    /* Speed the cycle up ~2x for a moment while the reader scrolls. */
    nudge: function () {
      if (state.reduced || state.ended || state.ff) return;
      state.boostTarget = 2;
      state.boostUntil = performance.now() + 1200;
    },

    /* Epilogue: blur through the days and land on May 5, 2023. */
    endLoop: function () {
      if (state.ended || state.ff) return;
      state.preEpilogueT = state.t;
      persist();
      if (state.reduced) {
        state.t = EPILOGUE_TIME;
        state.ended = true;
        emit(performance.now(), true);
      } else {
        state.ff = { from: state.t, to: EPILOGUE_TIME, start: performance.now(), fromHour: hourOf(state.t) };
      }
      startEngine();
    },

    /* Reader scrolled back up above the epilogue: the loop resumes where it was. */
    resumeLoop: function () {
      if (!state.ended && !state.ff) return;
      state.ff = null;
      state.ended = false;
      if (typeof state.preEpilogueT === 'number') state.t = state.preEpilogueT;
      state.preEpilogueT = null;
      emit(performance.now(), true);
      startEngine();
    },

    onTick: function (fn) { tickListeners.push(fn); },
    onDayChange: function (fn) { dayListeners.push(fn); },
    snapshot: snapshot,
    dayNumberFor: dayNumberFor,
    isBlursday: function (t) { return isBlursday(livedDateOf(t)); },
    EPILOGUE_TIME: EPILOGUE_TIME,
    START: START
  };
})();
