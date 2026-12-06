/*
 * sky.js: the hero window's sun/moon/sky cycle, the status-bar mini window,
 * and the ambient page tint. Everything is locked to PandemicClock.
 *
 * Only `opacity` and `transform` are changed per frame. Sky colors crossfade
 * between four gradient layers (night, day, dawn, dusk).
 *
 * Reduced motion / paused: the sky is redrawn at most once per pandemic hour
 * (about once per real minute), so the sun is effectively static.
 * Epilogue fast-forward: the sky does NOT strobe through days; it crossfades
 * into a soft "blur" layer and resolves on a clear morning.
 */
(function () {
  'use strict';

  // Keyframes around the 24-hour day: [hour, layer]
  var KEYS = [
    [0, 'night'], [5, 'night'], [6.5, 'dawn'], [8.5, 'day'],
    [16, 'day'], [18, 'dusk'], [19.5, 'night'], [24, 'night']
  ];
  var ORDER = ['night', 'day', 'dawn', 'dusk'];   // DOM stacking order (bottom to top)

  // Hero sun/moon arc, in scene units
  var ARC = { cx: 500, cy: 600, rx: 320, ry: 430 };
  // Mini window arc, in mini-svg units
  var MINI = { cx: 18, cy: 20, rx: 15, ry: 16 };

  var hero = {}, mini = {}, ambient = {};
  var heroVisible = true;
  var lastHourBucket = null;
  var cache = new Map();

  function setOpacity(el, v) {
    if (!el) return;
    v = Math.round(v * 1000) / 1000;
    if (cache.get(el) === v) return;
    cache.set(el, v);
    el.style.opacity = v;
  }

  function setTranslate(el, x, y) {
    if (!el) return;
    var v = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    if (cache.get(el) === v) return;
    cache.set(el, v);
    el.style.transform = v;
  }

  /* Weights of each sky layer at a given hour, plus the stacking opacities. */
  function skyAt(hour) {
    var i = 0;
    while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++;
    var a = KEYS[i], b = KEYS[i + 1];
    var t = (hour - a[0]) / (b[0] - a[0]);
    t = Math.max(0, Math.min(1, t));
    t = t * t * (3 - 2 * t);   // smoothstep

    var weights = { night: 0, day: 0, dawn: 0, dusk: 0 };
    weights[a[1]] += 1 - t;
    weights[b[1]] += t;

    var opacity = { night: 0, day: 0, dawn: 0, dusk: 0 };
    if (a[1] === b[1]) {
      opacity[a[1]] = 1;
    } else {
      // Lower layer fully on; upper layer fades.
      var ia = ORDER.indexOf(a[1]), ib = ORDER.indexOf(b[1]);
      if (ib > ia) { opacity[a[1]] = 1; opacity[b[1]] = t; }
      else         { opacity[b[1]] = 1; opacity[a[1]] = 1 - t; }
    }
    return { weights: weights, opacity: opacity };
  }

  /* Position on an arc. Sun: visible 5.5h–18.5h. Moon: 18.5h–5.5h. */
  function bodies(hour) {
    var sunAngle = Math.PI * (hour - 6) / 12;
    var m = hour >= 12 ? hour - 18.5 : hour + 5.5;    // 0 at moonrise (18:30)
    var moonAngle = Math.PI * m / 11;
    return {
      sunAngle: sunAngle,
      sunUp: hour > 5.4 && hour < 18.6,
      moonAngle: moonAngle,
      moonUp: m > -0.1 && m < 11.1
    };
  }

  function arcPoint(arc, angle) {
    return { x: arc.cx - arc.rx * Math.cos(angle), y: arc.cy - arc.ry * Math.sin(angle) };
  }

  function render(snap) {
    var hour = snap.hour;
    var ffMix = 0;

    if (snap.ff) {
      // Hold the underlying sky still and crossfade a blur layer over it (no strobing).
      var p = snap.ff.progress;
      hour = p < 0.5 ? snap.ff.fromHour : snap.ff.toHour;
      ffMix = p < 0.15 ? p / 0.15 : (p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1);
    } else if (snap.reduced) {
      var bucket = Math.floor(hour);
      if (bucket === lastHourBucket) return;
      lastHourBucket = bucket;
      hour = bucket + 0.5;
    }
    if (!snap.reduced) lastHourBucket = null;

    var sky = skyAt(hour);
    var w = sky.weights;
    var b = bodies(hour);
    var sunP = arcPoint(ARC, b.sunAngle), moonP = arcPoint(ARC, b.moonAngle);
    var bodyFade = 1 - ffMix;

    // ----- Hero (skip work while it's off screen) -----
    if (heroVisible && hero.svg) {
      ORDER.forEach(function (k) { setOpacity(hero.layers[k], sky.opacity[k]); });
      setOpacity(hero.ff, ffMix);
      setTranslate(hero.sun, sunP.x, sunP.y);
      setOpacity(hero.sun, (b.sunUp ? 1 : 0) * bodyFade);
      setTranslate(hero.moon, moonP.x, moonP.y);
      setOpacity(hero.moon, (b.moonUp ? 1 : 0) * bodyFade);
      setOpacity(hero.stars, Math.min(1, w.night + 0.35 * (w.dawn + w.dusk)) * bodyFade);
      setOpacity(hero.lights, Math.min(1, w.night + 0.7 * w.dusk + 0.4 * w.dawn));
      setOpacity(hero.lamp, 0.35 + 0.65 * Math.min(1, w.night + 0.6 * w.dusk));
      setOpacity(hero.screen, 0.55 + 0.45 * w.night);
      setOpacity(hero.daylight, w.day + 0.6 * w.dawn + 0.4 * w.dusk);
    }

    // ----- Status-bar mini window -----
    ORDER.forEach(function (k) { setOpacity(mini.layers[k], sky.opacity[k]); });
    var ms = arcPoint(MINI, b.sunAngle), mm = arcPoint(MINI, b.moonAngle);
    setTranslate(mini.sun, ms.x, ms.y);
    setOpacity(mini.sun, b.sunUp ? 1 : 0);
    setTranslate(mini.moon, mm.x, mm.y);
    setOpacity(mini.moon, b.moonUp ? 1 : 0);

    // ----- Ambient page tint (very subtle; cards keep fixed contrast) -----
    setOpacity(ambient.dawn, 0.16 * w.dawn);
    setOpacity(ambient.day, 0.13 * w.day);
    setOpacity(ambient.dusk, 0.16 * w.dusk);
  }

  function makeStars(group) {
    if (!group) return;
    var ns = 'http://www.w3.org/2000/svg';
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    for (var i = 0; i < 46; i++) {
      var c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', (186 + rnd() * 628).toFixed(1));
      c.setAttribute('cy', (106 + rnd() * 380).toFixed(1));
      c.setAttribute('r', (0.8 + rnd() * 1.6).toFixed(2));
      c.setAttribute('fill', '#ffffff');
      if (i % 4 === 0) c.setAttribute('class', 'twinkle');
      group.appendChild(c);
    }
  }

  window.Sky = {
    init: function () {
      var svg = document.getElementById('scene');
      if (svg) {
        hero.svg = svg;
        hero.layers = {};
        ORDER.forEach(function (k) { hero.layers[k] = svg.querySelector('[data-sky="' + k + '"]'); });
        hero.ff = svg.querySelector('[data-sky="ff"]');
        hero.sun = document.getElementById('sun');
        hero.moon = document.getElementById('moon');
        hero.stars = document.getElementById('stars');
        hero.lights = document.getElementById('city-lights');
        hero.lamp = svg.querySelector('.lamp-glow');
        hero.screen = svg.querySelector('.screen-glow');
        hero.daylight = svg.querySelector('.wall-daylight');
        makeStars(hero.stars);

        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (entries) {
            heroVisible = entries[0].isIntersecting;
            if (heroVisible) render(PandemicClock.snapshot());
          }).observe(svg);
        }
      }

      mini.layers = {};
      ORDER.forEach(function (k) { mini.layers[k] = document.querySelector('[data-mini="' + k + '"]'); });
      mini.sun = document.getElementById('mini-sun');
      mini.moon = document.getElementById('mini-moon');

      ambient.dawn = document.querySelector('[data-tint="dawn"]');
      ambient.day = document.querySelector('[data-tint="day"]');
      ambient.dusk = document.querySelector('[data-tint="dusk"]');

      PandemicClock.onTick(render);
      render(PandemicClock.snapshot());
    },
    /* Force a full redraw (e.g. after toggling reduced motion). */
    refresh: function () { lastHourBucket = null; render(PandemicClock.snapshot()); }
  };
})();
