/* js/scenes/tree.js · BDAY.tree: the Christmas tree of scene 1.
   A dependency-free SVG tree (tiered boughs with needle texture, a spiral garland of bulbs, baubles,
   a star and a pile of gifts), drawn once from a seeded random so it is the same every visit.
   Look: after the Aurora Noël tree (dense green tiers, a warm gold garland, a glowing star).
   States on the root:  (none) = unlit in the dim room · is-igniting = the garland climbs the tree
   · is-lit = the final lit state. dark.js drives it: mount, ignite (the cord pull), set, reset. */
(function (BDAY) {
  'use strict';
  var T = { el: null, timer: 0 };
  var CX = 150, TOP = 58, BASE = 356, HALF = 132;   // tree geometry, viewBox 300 x 400

  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function f(n) { return n.toFixed(1); }
  /* half width of the cone at height y */
  function hw(y) { return Math.max(0, (y - TOP) / (BASE - TOP)) * HALF; }

  /* one bough tier: a jagged cone with a drooping scalloped hem */
  function tierPath(top, bot, half, r) {
    var m = 9, i, x, y, right = [], left = [];
    for (i = 0; i <= m; i++) {
      y = top + (bot - top) * i / m;
      x = half * Math.pow(i / m, 0.92) + (i && i < m ? (r() - 0.3) * 4 : 0);
      right.push([CX + x, y]);
      left.push([CX - x - (i && i < m ? (r() - 0.3) * 3 : 0), y]);
    }
    var d = 'M' + f(CX) + ' ' + f(top), k;
    for (i = 1; i <= m; i++) d += 'L' + f(right[i][0]) + ' ' + f(right[i][1]);
    var n = 7, x0 = right[m][0], x1 = left[m][0];
    for (k = 1; k <= n; k++) {
      var xa = x0 + (x1 - x0) * (k - 0.5) / n, xb = x0 + (x1 - x0) * k / n;
      d += 'Q' + f(xa) + ' ' + f(bot + 11 + r() * 5) + ' ' + f(xb) + ' ' + f(bot - 1 + r() * 3);
    }
    for (i = m - 1; i >= 0; i--) d += 'L' + f(left[i][0]) + ' ' + f(left[i][1]);
    return d + 'Z';
  }
  /* needle strokes scattered inside a tier, flicked down and outwards */
  function needles(top, bot, half, count, r) {
    var d = '', i, y, w, x, side, dx, dy;
    for (i = 0; i < count; i++) {
      y = top + (bot - top) * Math.pow(r(), 0.8);
      w = half * (y - top) / (bot - top);
      x = CX + (r() * 2 - 1) * w * 0.98;
      side = x < CX ? -1 : 1;
      dx = side * (1.5 + r() * 4.5);
      dy = 3 + r() * 6;
      d += 'M' + f(x) + ' ' + f(y) + 'l' + f(dx) + ' ' + f(dy);
    }
    return d;
  }

  function build() {
    var r = rng(2026), TIERS = [[58, 132, 44], [100, 188, 68], [146, 246, 92], [196, 306, 114], [250, 358, 134]];
    var defs = '<defs>' +
      '<linearGradient id="tr-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#143a28"/><stop offset="1" stop-color="#0a2016"/></linearGradient>' +
      '<linearGradient id="tr-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8a56"/><stop offset=".55" stop-color="#1c5e3c"/><stop offset="1" stop-color="#103f29"/></linearGradient>' +
      '<radialGradient id="tr-glow"><stop offset="0" stop-color="#FFE7BF" stop-opacity=".95"/><stop offset=".3" stop-color="#FFB25B" stop-opacity=".5"/><stop offset="1" stop-color="#FFB25B" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="tr-star" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#FFF8DA"/><stop offset=".6" stop-color="#FFD263"/><stop offset="1" stop-color="#E3A22C"/></radialGradient>' +
      '<radialGradient id="tr-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>' +
      '</defs>';
    var base = '', lit = '', i;
    TIERS.forEach(function (t, idx) {
      var d = tierPath(t[0], t[1], t[2], r), n = Math.round(60 + t[2] * 1.5);
      base += '<path d="' + d + '" fill="url(#tr-dark)"/><path d="' + needles(t[0], t[1], t[2], n, r) + '" stroke="#256a45" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".75"/>' +
        '<path d="' + needles(t[0], t[1], t[2], Math.round(n / 2), r) + '" stroke="#06140d" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".7"/>';
      lit += '<path d="' + d + '" fill="url(#tr-lit)"/><path d="' + needles(t[0], t[1], t[2], n, r) + '" stroke="#8fe0a6" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".5"/>';
    });
    var trunk = '<rect x="139" y="352" width="22" height="26" rx="3" fill="#3a2213"/><rect x="139" y="352" width="8" height="26" rx="3" fill="#56331c" opacity=".7"/>';

    /* the garland: a spiral round the cone; only the front half is drawn */
    var N = 190, turns = 4.6, y0 = 340, y1 = 76, pathOff = '', open = false, bulbs = '', pts = [], s, th, y, rad, x, dep;
    for (s = 0; s <= N; s++) {
      th = s / N * turns * Math.PI * 2 + 0.6;
      y = y0 + (y1 - y0) * s / N;
      rad = hw(y) * 0.93 + 2;
      dep = Math.sin(th);
      x = CX + rad * Math.cos(th);
      pts.push([x, y + dep * 6, dep, s]);
    }
    pts.forEach(function (p) {
      var front = p[2] > -0.1;
      if (front) { pathOff += (open ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); open = true; } else open = false;
    });
    var COLORS = ['#FFE2A8', '#FFD27A', '#FFE2A8', '#FFB25B', '#FF7B7B', '#FFE2A8', '#9BEFB6', '#FFD27A'], b = 0;
    pts.forEach(function (p) {
      if (p[2] <= 0.05 || p[3] % 4 !== 1) return;
      var c = COLORS[b++ % COLORS.length], d = ((y0 - (p[1] - p[2] * 6)) / (y0 - y1)) * 1.15;
      bulbs += '<circle class="bo" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.1" fill="#5c4538"/>' +
        '<g class="bl' + (b % 3 === 0 ? ' tw' : '') + '" style="--d:' + d.toFixed(2) + ';--tw:' + (r() * 2.4).toFixed(2) + 's">' +
        '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="9" fill="url(#tr-glow)"/>' +
        '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.5" fill="' + c + '"/></g>';
    });

    /* baubles: red, gold and silver, with a shade that lifts when the tree is lit */
    var BALLS = ['#C8283A', '#E8B94F', '#D9DEE6', '#C8283A', '#E8B94F', '#2f9a8a'], balls = '';
    for (i = 0; i < 17; i++) {
      var by = 96 + r() * 236, bw = hw(by) * 0.8, bx = CX + (r() * 2 - 1) * bw, br = 4.6 + r() * 2.2, bc = BALLS[i % BALLS.length];
      balls += '<g><circle cx="' + f(bx) + '" cy="' + f(by) + '" r="' + f(br) + '" fill="' + bc + '"/>' +
        '<circle class="od" cx="' + f(bx) + '" cy="' + f(by) + '" r="' + f(br) + '" fill="#1a0308"/>' +
        '<g class="ol"><circle cx="' + f(bx) + '" cy="' + f(by) + '" r="' + f(br) + '" fill="url(#tr-ball)"/>' +
        '<circle cx="' + f(bx - br * 0.35) + '" cy="' + f(by - br * 0.4) + '" r="' + f(br * 0.2) + '" fill="#fff"/></g></g>';
    }

    /* the star: five points, a halo and a one-off burst ring */
    var star = '', k, a, rr;
    for (k = 0; k < 10; k++) {
      a = -Math.PI / 2 + k * Math.PI / 5;
      rr = k % 2 ? 7.4 : 17.5;
      star += (k ? 'L' : 'M') + f(CX + rr * Math.cos(a)) + ' ' + f(46 + rr * Math.sin(a));
    }
    star += 'Z';
    var starSvg = '<g class="star"><circle class="star-halo" cx="150" cy="46" r="52" fill="url(#tr-glow)"/>' +
      '<circle class="star-ring" cx="150" cy="46" r="20" fill="none" stroke="#FFE7BF" stroke-width="2"/>' +
      '<path d="' + star + '" fill="#8a6a2e" stroke="#6b4f1f" stroke-width="1" stroke-linejoin="round"/>' +
      '<path class="star-on" d="' + star + '" fill="url(#tr-star)" stroke="#FFE7BF" stroke-width="1" stroke-linejoin="round"/></g>';

    /* gifts under the tree */
    function gift(x, y, w, h, c, rib) {
      return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + c + '"/>' +
        '<rect x="' + (x + w / 2 - 2.5) + '" y="' + y + '" width="5" height="' + h + '" fill="' + rib + '"/>' +
        '<rect x="' + x + '" y="' + (y + h * 0.36) + '" width="' + w + '" height="4" fill="' + rib + '" opacity=".9"/>' +
        '<path d="M' + (x + w / 2) + ' ' + y + 'q-9-10-12-3 q5 6 12 3 q9-10 12-3 q-5 6-12 3z" fill="' + rib + '"/></g>';
    }
    var gifts = '<g class="gifts">' +
      gift(52, 350, 36, 28, '#b3202f', '#f0d27a') + gift(92, 360, 26, 18, '#1f6b46', '#f4e6c8') +
      gift(184, 356, 30, 22, '#e8d9b8', '#c8283a') + gift(214, 346, 40, 32, '#1f6b46', '#e8b94f') +
      gift(256, 364, 24, 14, '#b3202f', '#f4e6c8') + '</g>';
    var floor = '<ellipse cx="150" cy="380" rx="128" ry="9" fill="#000" opacity=".5"/>';
    return '<svg viewBox="0 0 300 400" aria-hidden="true" focusable="false">' + defs + floor + trunk +
      '<g class="tr-base">' + base + '</g><g class="tr-lit">' + lit + '</g>' +
      '<path d="' + pathOff + '" fill="none" stroke="#4a3426" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path class="wire-lit" d="' + pathOff + '" fill="none" stroke="#FFD98A" stroke-width="1" stroke-linecap="round"/>' +
      balls + bulbs + gifts + starSvg + '</svg>';
  }

  T.mount = function (root) {
    if (T.el) return T.el;
    var el = document.createElement('div');
    el.className = 'tree';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i class="tree__halo"></i><i class="tree__floor"></i>' + build();
    root.appendChild(el);
    T.el = el;
    return el;
  };
  function clear() { if (T.timer) { BDAY.clock.cancel(T.timer); T.timer = 0; } }
  /* the cord pull: the garland climbs the tree, the star lands last */
  T.ignite = function () {
    var el = T.el;
    if (!el || el.classList.contains('is-lit')) return Promise.resolve();
    clear();
    if (BDAY.env.reducedMotion) { el.classList.add('is-lit'); return Promise.resolve(); }
    el.classList.remove('is-igniting');
    void el.getBoundingClientRect();
    el.classList.add('is-igniting', 'is-lit');
    return new Promise(function (resolve) {
      T.timer = BDAY.clock.after(2600, function () { T.timer = 0; el.classList.remove('is-igniting'); resolve(); });
    });
  };
  /* jump to a state at once (rotation mid-sequence, deep links, replay) */
  T.set = function (on) {
    var el = T.el;
    if (!el) return;
    clear();
    el.classList.remove('is-igniting');
    el.classList.toggle('is-lit', !!on);
  };
  T.reset = function () { T.set(false); };
  BDAY.tree = T;
})(window.BDAY = window.BDAY || {});
