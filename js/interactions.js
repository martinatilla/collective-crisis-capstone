/*
 * interactions.js: content rendered from js/data.js and the small interactions
 * that go with it.
 *   - Meme slots: stand-in, image or video (set render/src in data.js)
 *   - Humor-style flip cards
 *   - References and media credits
 *   - Share button and "clear my answers"
 * Milestone 2 adds Rate the Feed, Face It or Escape It, the quiz and the chart.
 */
(function () {
  'use strict';

  var DATA = window.SITE_DATA || {};

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function memeById(id) {
    var list = DATA.memes || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* A stable, fake like count per meme (no randomness between visits). */
  function likesFor(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    var n = 300 + (h % 9700);
    return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
  }

  function reducedMotion() {
    return document.documentElement.classList.contains('motion-paused');
  }

  /* Render one meme as a generic social post. Handles 'standin' | 'image' | 'video'. */
  function renderMeme(m) {
    var post = el('article', 'post');
    post.setAttribute('data-meme-id', m.id);

    var head = el('div', 'post-head');
    head.setAttribute('aria-hidden', 'true');
    head.appendChild(el('span', 'post-avatar'));
    head.appendChild(el('span', 'post-handle', m.handle || '@someone'));
    head.appendChild(el('span', 'post-time', '· 2h'));
    post.appendChild(head);

    var media;
    if (m.render === 'image' && m.src && (m.top || m.bottom)) {
      // Openly licensed photo with meme captions laid over it (captions stay editable text).
      media = el('div', 'meme meme-photo');
      media.setAttribute('role', 'img');
      media.setAttribute('aria-label', m.alt || '');
      var pic = el('img');
      pic.src = m.src;
      pic.alt = '';
      if (m.width && m.height) { pic.width = m.width; pic.height = m.height; }
      if (m.focus) pic.style.objectPosition = m.focus; // which part of the photo stays in the square
      pic.loading = 'lazy';
      pic.decoding = 'async';
      media.appendChild(pic);
      if (m.top) media.appendChild(el('p', 'meme-top' + (m.draft ? ' draft' : ''), m.top));
      if (m.bottom) media.appendChild(el('p', 'meme-bottom' + (m.draft ? ' draft' : ''), m.bottom));
    } else if (m.render === 'image' && m.src) {
      media = el('img', 'meme-media');
      media.src = m.src;
      media.alt = m.alt || '';
      if (m.width && m.height) { media.width = m.width; media.height = m.height; }  // no layout shift
      media.loading = 'lazy';
      media.decoding = 'async';
    } else if (m.render === 'video' && m.src) {
      media = el('video', 'meme-media');
      media.src = m.src;
      media.muted = true;
      media.loop = true;
      media.playsInline = true;
      media.preload = 'none';
      media.setAttribute('aria-label', m.alt || '');
      if (reducedMotion()) media.controls = true;
      else media.autoplay = true;
    } else {
      // Original stand-in: top/bottom caption over a simple illustrated panel.
      media = el('div', 'meme meme-standin');
      media.setAttribute('data-bg', m.bg || 'plain');
      media.setAttribute('role', 'img');
      media.setAttribute('aria-label', m.alt || (m.top + ' ' + m.bottom));
      var top = el('p', 'meme-top' + (m.draft ? ' draft' : ''), m.top);
      var art = el('span', 'meme-art', m.art || '');
      var bottom = el('p', 'meme-bottom' + (m.draft ? ' draft' : ''), m.bottom);
      media.appendChild(top);
      media.appendChild(art);
      media.appendChild(bottom);
    }
    post.appendChild(media);

    var foot = el('div', 'post-foot');
    foot.setAttribute('aria-hidden', 'true');
    foot.appendChild(el('span', '', '♥ ' + likesFor(m.id)));
    foot.appendChild(el('span', '', '↻ share'));
    post.appendChild(foot);
    return post;
  }

  function fillMemeSlots() {
    var slots = document.querySelectorAll('[data-meme-slot]');
    for (var i = 0; i < slots.length; i++) {
      var m = memeById(slots[i].getAttribute('data-meme-slot'));
      if (m) slots[i].appendChild(renderMeme(m));
    }
    var lists = document.querySelectorAll('[data-meme-list]');
    for (var j = 0; j < lists.length; j++) {
      var section = lists[j].getAttribute('data-meme-list');
      (DATA.memes || []).forEach(function (m) {
        if (m.section === section) lists[j].appendChild(renderMeme(m));
      });
    }
  }

  /* ---------- Flip cards ---------- */
  function initFlipCards() {
    var cards = document.querySelectorAll('.flip');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function () {
        var on = this.getAttribute('aria-pressed') !== 'true';
        this.setAttribute('aria-pressed', String(on));
      });
    }
  }

  /* ---------- References and media credits ---------- */
  function renderReferences() {
    var list = document.getElementById('ref-list');
    if (!list) return;
    (DATA.references || []).forEach(function (r) {
      var li = el('li', 'ref');
      li.id = 'ref-' + r.id;
      li.setAttribute('tabindex', '-1');
      var span = el('span');
      span.innerHTML = r.html;   // trusted, authored in data.js
      li.appendChild(span);
      if (r.doi) {
        li.appendChild(document.createTextNode(' '));
        var a = el('a', '', r.doi);
        a.href = r.doi;
        a.rel = 'noopener';
        li.appendChild(a);
      }
      if (r.todo) li.appendChild(el('span', 'todo note-todo', 'TODO ' + r.todo));
      list.appendChild(li);
    });
  }

  function renderCredits() {
    var list = document.getElementById('credit-list');
    if (!list) return;
    var standins = [];
    (DATA.memes || []).forEach(function (m) {
      if (m.render === 'standin' || !m.src) { standins.push(m.id); return; }
      var li = el('li');
      var label = m.top ? '"' + m.top + '"' : (m.creditLabel || m.id);
      li.appendChild(document.createTextNode(label + ': ' + (m.credit || 'Creator unknown')));
      if (m.license) {
        li.appendChild(document.createTextNode(' · '));
        if (m.licenseUrl) {
          var lic = el('a', '', m.license);
          lic.href = m.licenseUrl;
          lic.rel = 'license noopener';
          li.appendChild(lic);
        } else {
          li.appendChild(document.createTextNode(m.license));
        }
      }
      if (m.sourceUrl) {
        li.appendChild(document.createTextNode(' · '));
        var a = el('a', '', 'source');
        a.href = m.sourceUrl;
        a.rel = 'noopener';
        li.appendChild(a);
      }
      if (!m.credit || !m.license || !m.sourceUrl) li.appendChild(el('span', 'todo', ' TODO: complete the credit fields in js/data.js.'));
      list.appendChild(li);
    });
    if (standins.length) {
      list.appendChild(el('li', '', 'Memes ' + standins.join(', ') + ': original illustrations for this site.'));
    }
    list.appendChild(el('li', '', 'Window scene and all other artwork: original illustrations for this site.'));
  }

  /* ---------- Share and clear ---------- */
  function initShare() {
    var btn = document.getElementById('btn-share');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var url = location.href.split('#')[0].replace(/[?&]draft(=[^&]*)?/, '').replace(/\?$/, '');
      var data = {
        title: 'Humor in Collective Crisis',
        text: 'An interactive look at how memes and humor helped people cope during the COVID-19 pandemic.',
        url: url
      };
      if (navigator.share) {
        navigator.share(data).catch(function () {});
        return;
      }
      var done = function () { Toast.show('Copied! The link is on your clipboard.'); };
      var fail = function () { Toast.show('Copy this link: ' + url, { timeout: 9000 }); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fail);
      else fail();
    });
  }

  function initClear() {
    var btn = document.getElementById('btn-clear');
    if (!btn) return;
    btn.addEventListener('click', function () {
      Store.clearAnswers();
      Toast.show('Your answers are cleared from this browser.');
      document.dispatchEvent(new CustomEvent('answers:cleared'));
    });
  }

  /* ==========================================================
     Rate the Feed (Day 1): five 1–5 scales under each post.
     Answers live only in localStorage ("lockdown.ratings").
     A post counts as rated once Funny, Relatable and Would share are set.
     ========================================================== */
  var ratings = {};
  var feedMemes = [];

  function scales() { return DATA.rateScales || []; }
  function mainScales() { return scales().filter(function (s) { return s.main; }); }

  function isRated(id) {
    var r = ratings[id] || {};
    return mainScales().every(function (s) { return r[s.key] >= 1; });
  }

  function buildScale(meme, scale) {
    var fs = el('fieldset', 'scale');
    fs.appendChild(el('legend', 'scale-label', scale.label));
    var row = el('div', 'scale-row');
    var lo = el('span', 'scale-end', scale.lo);
    lo.setAttribute('aria-hidden', 'true');
    lo.title = scale.loText;
    row.appendChild(lo);
    for (var v = 1; v <= 5; v++) {
      var lab = el('label', 'scale-opt');
      var input = el('input');
      input.type = 'radio';
      input.name = 'rate-' + meme.id + '-' + scale.key;
      input.value = String(v);
      input.setAttribute('data-meme', meme.id);
      input.setAttribute('data-scale', scale.key);
      if (ratings[meme.id] && ratings[meme.id][scale.key] === v) input.checked = true;
      lab.appendChild(input);
      lab.appendChild(el('span', 'scale-num', String(v)));
      if (v === 1) lab.appendChild(el('span', 'visually-hidden', ' (' + scale.loText + ')'));
      if (v === 5) lab.appendChild(el('span', 'visually-hidden', ' (' + scale.hiText + ')'));
      row.appendChild(lab);
    }
    var hi = el('span', 'scale-end', scale.hi);
    hi.setAttribute('aria-hidden', 'true');
    hi.title = scale.hiText;
    row.appendChild(hi);
    fs.appendChild(row);
    return fs;
  }

  function buildRatePanel(meme, index, total) {
    var panel = el('div', 'rate');
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Rate post ' + (index + 1) + ' of ' + total);
    var head = el('p', 'rate-head');
    head.appendChild(el('span', '', 'Rate this post'));
    var done = el('span', 'rate-done', '✓ Rated');
    done.hidden = !isRated(meme.id);
    head.appendChild(done);
    panel.appendChild(head);

    var extra = [];
    scales().forEach(function (s) {
      if (s.main) panel.appendChild(buildScale(meme, s));
      else extra.push(s);
    });
    if (extra.length) {
      var more = el('details', 'more-scales');
      var r = ratings[meme.id] || {};
      if (extra.some(function (s) { return r[s.key]; })) more.open = true;
      more.appendChild(el('summary', '', extra.length + ' more: ' + extra.map(function (s) { return s.label.toLowerCase(); }).join(', ')));
      extra.forEach(function (s) { more.appendChild(buildScale(meme, s)); });
      panel.appendChild(more);
    }
    return panel;
  }

  function updateFeedProgress() {
    var pill = document.getElementById('feed-pill');
    var n = feedMemes.filter(function (m) { return isRated(m.id); }).length;
    if (pill) {
      var text = n + '/' + feedMemes.length + ' rated';
      if (pill.textContent !== text) pill.textContent = text;
      pill.classList.toggle('is-complete', n === feedMemes.length);
    }
    feedMemes.forEach(function (m) {
      var post = document.querySelector('.feed-item[data-meme-id="' + m.id + '"] .rate-done');
      if (post) post.hidden = !isRated(m.id);
    });
    if (carousel) carousel.refresh();
  }

  /* ----------------------------------------------------------
     Feed carousel: one post at a time. Arrows + "Post 3 of 7"
     above the post, clickable dots (filled once rated), a big
     Next button under the ratings, swipe on touch screens and
     arrow keys on the controls. Without JS nothing renders anyway.
     ---------------------------------------------------------- */
  var carousel = null;

  function initFeedCarousel(list) {
    var items = Array.prototype.slice.call(list.querySelectorAll('.feed-item'));
    var n = items.length;
    if (n < 2) return;
    var wrap = list.parentNode;
    var current = 0;

    list.setAttribute('aria-roledescription', 'carousel');
    items.forEach(function (item, i) {
      item.setAttribute('role', 'group');
      item.setAttribute('aria-roledescription', 'post');
      item.setAttribute('aria-label', (i + 1) + ' of ' + n);
    });

    // Top bar: ‹ Prev · Post 3 of 7 · Next ›
    var nav = el('div', 'feed-nav');
    var prev = el('button', 'feed-arrow', '‹ Prev');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous post');
    var status = el('p', 'feed-status');
    status.setAttribute('aria-live', 'polite');
    var next = el('button', 'feed-arrow', 'Next ›');
    next.type = 'button';
    next.setAttribute('aria-label', 'Next post');
    nav.appendChild(prev);
    nav.appendChild(status);
    nav.appendChild(next);

    // Dots: jump to any post; filled once that post is rated.
    var dots = el('div', 'feed-dots');
    dots.setAttribute('role', 'group');
    dots.setAttribute('aria-label', 'Jump to a post');
    var dotBtns = items.map(function (item, i) {
      var d = el('button', 'feed-dot');
      d.type = 'button';
      d.addEventListener('click', function () { show(i); });
      dots.appendChild(d);
      return d;
    });

    wrap.insertBefore(nav, list);
    wrap.insertBefore(dots, list);

    // Under the post: a big Next, or "On to Day 2" on the last post.
    var after = el('div', 'feed-after');
    var bigNext = el('button', 'btn feed-next', 'Next post →');
    bigNext.type = 'button';
    var onward = el('a', 'btn feed-onward', 'On to Day 2 ↓');
    onward.href = '#how-we-laughed';
    after.appendChild(bigNext);
    after.appendChild(onward);
    list.parentNode.insertBefore(after, list.nextSibling);

    function keepInView() {
      // After paging from the bottom button, bring the top of the new post back into view.
      var bar = document.querySelector('.statusbar');
      var offset = (bar ? bar.offsetHeight : 46) + 12;
      var top = wrap.getBoundingClientRect().top;
      if (top < offset) {
        var reduce = document.documentElement.classList.contains('motion-paused');
        window.scrollTo({ top: window.pageYOffset + top - offset, behavior: reduce ? 'auto' : 'smooth' });
      }
    }

    function show(i, opts) {
      i = Math.max(0, Math.min(n - 1, i));
      var dir = i > current ? 'next' : i < current ? 'prev' : '';
      current = i;
      items.forEach(function (item, k) {
        item.hidden = k !== i;
        item.classList.remove('is-entering-next', 'is-entering-prev');
      });
      if (dir) {
        void items[i].offsetWidth; // restart the entrance animation
        items[i].classList.add('is-entering-' + dir);
      }
      // Start loading the following post's image so paging feels instant.
      var upcoming = items[i + 1] && items[i + 1].querySelector('img');
      if (upcoming) upcoming.loading = 'eager';
      refresh();
      if (opts && opts.scroll) keepInView();
    }

    function refresh() {
      status.textContent = 'Post ' + (current + 1) + ' of ' + n;
      prev.disabled = current === 0;
      next.disabled = current === n - 1;
      var last = current === n - 1;
      bigNext.hidden = last;
      onward.hidden = !last;
      var ready = isRated(feedMemes[current].id);
      bigNext.classList.toggle('is-ready', ready);
      onward.classList.toggle('is-ready', ready);
      dotBtns.forEach(function (d, k) {
        var rated = isRated(feedMemes[k].id);
        d.classList.toggle('is-rated', rated);
        d.setAttribute('aria-label', 'Post ' + (k + 1) + (rated ? ', rated' : ', not rated yet'));
        if (k === current) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    }

    prev.addEventListener('click', function () { show(current - 1); });
    next.addEventListener('click', function () { show(current + 1); });
    bigNext.addEventListener('click', function () { show(current + 1, { scroll: true }); });

    // Arrow keys while focus is on the arrows or dots (not on the rating scales,
    // where arrow keys already move between 1–5).
    function onKey(e) {
      if (e.key === 'ArrowRight') { show(current + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { show(current - 1); e.preventDefault(); }
      else return;
      var focusTarget = nav.contains(e.target) ? (e.key === 'ArrowRight' ? next : prev) : dotBtns[current];
      if (focusTarget.disabled) focusTarget = dotBtns[current];
      focusTarget.focus();
    }
    nav.addEventListener('keydown', onKey);
    dots.addEventListener('keydown', onKey);

    // Swipe left/right on the post itself (not on the rating panel).
    var sx = null, sy = null;
    list.addEventListener('touchstart', function (e) {
      if (e.target.closest('.rate')) { sx = null; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    list.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    // Open on the first post that still needs rating.
    var firstOpen = feedMemes.findIndex(function (m) { return !isRated(m.id); });
    carousel = { show: show, refresh: refresh };
    show(firstOpen === -1 ? 0 : firstOpen);
  }

  function initRateFeed() {
    var list = document.getElementById('feed');
    if (!list) return;
    ratings = Store.get('ratings', {}) || {};
    feedMemes = (DATA.memes || []).filter(function (m) { return m.section === 'rate-the-feed'; });
    feedMemes.forEach(function (m, i) {
      var item = el('div', 'feed-item');
      item.setAttribute('data-meme-id', m.id);
      item.appendChild(renderMeme(m));
      item.appendChild(buildRatePanel(m, i, feedMemes.length));
      list.appendChild(item);
    });
    initFeedCarousel(list);

    list.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.type !== 'radio') return;
      var id = t.getAttribute('data-meme'), key = t.getAttribute('data-scale');
      ratings[id] = ratings[id] || {};
      ratings[id][key] = parseInt(t.value, 10);
      Store.set('ratings', ratings);
      updateFeedProgress();
      renderResults();
    });

    document.addEventListener('answers:cleared', function () {
      ratings = {};
      var inputs = list.querySelectorAll('input[type="radio"]');
      for (var i = 0; i < inputs.length; i++) inputs[i].checked = false;
      if (carousel) carousel.show(0);
      updateFeedProgress();
      renderResults();
    });

    updateFeedProgress();
  }

  /* ==========================================================
     Results (Day 7): the reader's averages vs Akram et al. (2021).
     Grouped horizontal bars in inline SVG, sized to the container so
     text stays legible on phones. Every bar carries its value label.
     ========================================================== */
  var SERIES = [
    { key: 'you',     name: 'You',                      color: '#257de0' },
    { key: 'anxious', name: 'Anxious group (n = 80)',   color: '#f47230' },
    { key: 'control', name: 'Control group (n = 100)',  color: '#00b894' }
  ];
  var SVGNS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, text) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function readerMeans() {
    var out = {}, counts = {};
    feedMemes.forEach(function (m) {
      var r = ratings[m.id] || {};
      scales().forEach(function (s) {
        if (r[s.key] >= 1) {
          out[s.key] = (out[s.key] || 0) + r[s.key];
          counts[s.key] = (counts[s.key] || 0) + 1;
        }
      });
    });
    var any = false;
    for (var k in out) { out[k] = out[k] / counts[k]; any = true; }
    return { means: out, counts: counts, any: any };
  }

  function fmt(v) { return v == null ? '–' : v.toFixed(2); }

  function drawChart(box, rows) {
    box.textContent = '';
    var W = Math.max(280, box.clientWidth || 600);
    var labelW = 40;                       // room for value labels past the bar end
    var x0 = 0, x1 = W - labelW;
    var barH = 11, barGap = 3, nameH = 22, groupGap = 18, axisH = 26;
    var groupH = nameH + SERIES.length * (barH + barGap);
    var H = rows.length * (groupH + groupGap) + axisH;
    var scaleX = function (v) { return x0 + (v - 1) / 4 * (x1 - x0); };   // 1–5 scale

    var svg = svgEl('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-labelledby': 'results-title', class: 'results-svg' });

    // Recessive gridlines + axis ticks at 1–5
    var plotBottom = H - axisH;
    for (var t = 1; t <= 5; t++) {
      var gx = scaleX(t);
      // Gridlines sit only behind each group's bars, never through the scale names.
      for (var gi2 = 0; gi2 < rows.length; gi2++) {
        var top = gi2 * (groupH + groupGap) + nameH - 3;
        svg.appendChild(svgEl('line', { x1: gx, x2: gx, y1: top, y2: top + groupH - nameH + 3, class: 'grid' + (t === 1 ? ' grid-base' : '') }));
      }
      svg.appendChild(svgEl('text', { x: gx, y: plotBottom + 17, class: 'tick', 'text-anchor': t === 1 ? 'start' : (t === 5 ? 'end' : 'middle') }, String(t)));
    }

    rows.forEach(function (row, gi) {
      var gy = gi * (groupH + groupGap);
      svg.appendChild(svgEl('text', { x: 0, y: gy + 15, class: 'row-name' }, row.scale));
      SERIES.forEach(function (s, si) {
        var v = row[s.key];
        var y = gy + nameH + si * (barH + barGap);
        if (v == null) {
          svg.appendChild(svgEl('text', { x: 2, y: y + barH - 1, class: 'bar-missing' }, 'You: not rated'));
          return;
        }
        var w = Math.max(4, scaleX(v) - x0);
        var g = svgEl('g', { class: 'bar' });
        // 4px rounded data end, square at the baseline
        var r = Math.min(4, w / 2);
        var d = 'M' + x0 + ',' + y + 'H' + (x0 + w - r) + 'Q' + (x0 + w) + ',' + y + ' ' + (x0 + w) + ',' + (y + r) +
                'V' + (y + barH - r) + 'Q' + (x0 + w) + ',' + (y + barH) + ' ' + (x0 + w - r) + ',' + (y + barH) + 'H' + x0 + 'Z';
        g.appendChild(svgEl('path', { d: d, fill: s.color }));
        g.appendChild(svgEl('title', {}, s.name + ' · ' + row.scale + ': ' + fmt(v)));
        g.appendChild(svgEl('text', { x: x0 + w + 5, y: y + barH - 1, class: 'bar-value' }, fmt(v)));
        svg.appendChild(g);
      });
    });
    box.appendChild(svg);
  }

  var resultsBox = null;

  function renderResults() {
    var wrap = document.getElementById('feed-results');
    if (!wrap) return;
    var empty = document.querySelector('.results-empty');
    var data = readerMeans();
    wrap.hidden = !data.any;
    if (empty) empty.hidden = data.any;
    if (!data.any) return;

    var rows = (DATA.akramMeans || []).map(function (a) {
      return { key: a.key, scale: a.scale, note: a.note, you: data.means[a.key], anxious: a.anxious, control: a.control };
    });
    var rated = feedMemes.filter(function (m) { return ratings[m.id] && Object.keys(ratings[m.id]).length; }).length;
    var basis = document.getElementById('results-basis');
    if (basis) basis.textContent = 'Your bars average your ratings of ' + rated + ' of ' + feedMemes.length + ' posts. Scale: 1 = not at all, 5 = very.';

    resultsBox = document.getElementById('results-chart');
    drawChart(resultsBox, rows);

    var tbody = document.getElementById('results-tbody');
    if (tbody) {
      tbody.textContent = '';
      rows.forEach(function (row) {
        var tr = el('tr');
        var th = el('th', '', row.scale);
        th.scope = 'row';
        tr.appendChild(th);
        tr.appendChild(el('td', '', fmt(row.you)));
        tr.appendChild(el('td', '', fmt(row.anxious)));
        tr.appendChild(el('td', '', fmt(row.control)));
        tr.appendChild(el('td', '', row.note));
        tbody.appendChild(tr);
      });
    }
  }

  function initResults() {
    var legend = document.getElementById('results-legend');
    if (legend) SERIES.forEach(function (s) {
      var li = el('li');
      var sw = el('span', 'swatch');
      sw.style.background = s.color;
      sw.setAttribute('aria-hidden', 'true');
      li.appendChild(sw);
      li.appendChild(document.createTextNode(s.name));
      legend.appendChild(li);
    });
    renderResults();
    var box = document.getElementById('results-chart');
    if (box && 'ResizeObserver' in window) {
      var lastW = 0;
      new ResizeObserver(function () {
        var w = box.clientWidth;
        if (Math.abs(w - lastW) > 8 && !box.closest('[hidden]')) { lastW = w; renderResults(); }
      }).observe(box);
    }
  }

  /* Epilogue pull-quote: the highlighter sweeps in once the line is mostly in view. */
  function initClosingThesis() {
    var q = document.querySelector('.closing-thesis');
    if (!q) return;
    if (!('IntersectionObserver' in window)) { q.classList.add('is-lit'); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { q.classList.add('is-lit'); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(q);
  }

  window.Interactions = {
    init: function () {
      initRateFeed();
      initResults();
      fillMemeSlots();
      initFlipCards();
      renderReferences();
      renderCredits();
      initShare();
      initClear();
      initClosingThesis();
    },
    renderMeme: renderMeme
  };
})();
