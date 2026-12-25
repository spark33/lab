/* Fixed Stars, direction "Atlas": a star chart you fill in, one puzzle per star. Plain JS, no build. */
(function () {
  'use strict';
  var R = window.FSRules, G = window.FSGame, SKY = window.FSSky;
  var EMPTY = 0, DOT = 1, STAR = 2, DOUBLE = 3;
  var NS = 'http://www.w3.org/2000/svg';
  var params = new URLSearchParams(location.search);
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GREEK = SKY.GREEK;

  var RULES = {
    tutorial: { lead: 'The first rule',
      text: ['Place one star in every row, every column and every outlined region.', 'Stars never touch, not even at a corner.'],
      mini: { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]], stars: [1, 7, 8, 14], clues: {} } },
    nearsight: { lead: 'Arrows',
      text: ['An arrow points to the nearest star in its row or column. Equally near, it shows both.', 'Arrow cells never hold a star.'],
      mini: { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]], stars: [1, 7, 8, 14],
        clues: { arrows: [{ r: 2, c: 2, dirs: ['down'] }] }, links: [[10, 14]] } },
    binary: { lead: 'No regions, only midpoints',
      text: ['One star per row and column. Each dot sits exactly halfway between two stars.', 'A dot on a cell does not block it.'],
      mini: { size: 4, regions: null, stars: [1, 7, 8, 14], clues: { dots: [{ R: 3, C: 3 }] }, links: [[7, 8]] } },
    wraparound: { lead: 'The edges meet',
      text: ['Left touches right and top touches bottom. A dashed edge means a region carries on across it.', 'Stars on opposite edges of a row or column touch.'],
      mini: { size: 4, torus: true, regions: [[0, 1, 1, 0], [0, 1, 1, 0], [2, 2, 3, 3], [2, 2, 3, 3]], stars: [], clues: {}, outline: [0, 3, 4, 7] } },
    starlight: { lead: 'Planets',
      text: ['No regions. A planet\'s lit side faces a star in its row or column. A dark side faces none.', 'Planets block the light and never hold a star.'],
      mini: { size: 5, regions: null, stars: [0, 7, 14, 16, 23],
        clues: { planets: [{ r: 0, c: 3, lit: ['left'] }, { r: 1, c: 3, lit: ['down', 'left'] }] }, links: [[3, 0], [8, 7], [8, 23]] } },
    doubles: { lead: 'Two of everything',
      text: ['Two stars in every row, column and region. One cell may hold a double, which counts as two.', 'Tap a star again, or press and hold, for a double.'],
      mini: { size: 6, variant: 'doubles', regions: [[0, 0, 1, 1, 2, 2], [0, 0, 1, 2, 2, 2], [0, 0, 1, 1, 2, 2], [4, 4, 4, 3, 3, 3], [4, 4, 4, 5, 3, 3], [4, 4, 5, 5, 5, 5]],
        stars: [0, 2, 12, 14], doubles: [10, 23, 25, 33], clues: {} } },
    gravity: { lead: 'Pull',
      text: ['A number adds up the first star in each of the 8 directions: 4 next to it, 2 two away, 1 three away.', 'Number cells never hold a star.'],
      mini: { size: 4, regions: [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]], stars: [1, 7, 8, 14],
        clues: { gravity: [{ r: 3, c: 3, v: 6 }] }, links: [[15, 14], [15, 7]] } }
  };
  var SHORT = {
    tutorial: 'One star in every row, column and region.',
    nearsight: 'Arrows point to the nearest star in their row or column.',
    binary: 'Each dot sits halfway between two stars.',
    wraparound: 'The edges meet. Stars across an edge touch.',
    starlight: 'Lit sides face a star. Dark sides face none.',
    doubles: 'Two stars per row, column and region. Hold for a double.',
    gravity: 'Next to it 4, two away 2, three away 1.'
  };

  // ---------- storage ----------
  var LS = 'fixedstars.atlas.v1', store;
  try { store = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { store = {}; }
  function fresh() { return { solved: {}, boards: {}, seen: {}, set: { sound: true, haptics: true, auto: true, timer: true } }; }
  if (params.get('reset') === '1') store = fresh();
  var f0 = fresh();
  Object.keys(f0).forEach(function (k) { if (!store[k]) store[k] = f0[k]; });
  var S = store.set;
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }

  // ---------- data ----------
  var packs = {}, byId = {}, ORDER = SKY.C.map(function (c) { return c.key; });
  function con(key) { return SKY.C[ORDER.indexOf(key)]; }
  function solvedCount(key) { return (packs[key] || []).filter(function (p) { return store.solved[p.id]; }).length; }
  function totalSolved() { return Object.keys(store.solved).filter(function (id) { return byId[id]; }).length; }
  function unlocked(vi) { return vi === 0 || params.get('unlock') === 'all' || solvedCount(ORDER[vi - 1]) >= 4; }
  function starName(p) { var i = packs[p.variant].indexOf(p); return GREEK[i] + ' ' + con(p.variant).gen; }
  function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ---------- dom helpers ----------
  var app = document.getElementById('app'), sheet = document.getElementById('sheet'), toastEl = document.getElementById('toast');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function s(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }
  var ICON = {
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    undo: '<path d="M8.5 13.5 4 9l4.5-4.5"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>',
    redo: '<path d="M15.5 13.5 20 9l-4.5-4.5"/><path d="M20 9H10a5.5 5.5 0 0 0 0 11h3"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M5 3.5V7.5h4"/>',
    hint: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/><path d="M10.5 7.5v6M7.5 10.5h6" stroke-width="1.3"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    rules: '<path d="M4 5.5c2.7-1 5.4-.8 8 .8 2.6-1.6 5.3-1.8 8-.8v13c-2.7-1-5.4-.8-8 .8-2.6-1.6-5.3-1.8-8-.8z"/><path d="M12 6.3v13.4"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'
  };
  function icon(name) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>';
  }
  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false; toastEl.classList.remove('out');
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.add('out'); }, 2600);
  }

  // ---------- sound & haptics ----------
  var Sound = {
    ctx: null, out: null,
    ensure: function () {
      if (!S.sound) return null;
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        var c = this.ctx = new AC();
        var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.connect(c.destination);
        this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(lp);
        var d = c.createDelay(); d.delayTime.value = 0.29; var fb = c.createGain(); fb.gain.value = 0.3;
        var wet = c.createGain(); wet.gain.value = 0.2;
        this.out.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(lp);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    voice: function (f, delay, gain, pan, decay) {
      var c = this.ensure(); if (!c) return;
      var t = c.currentTime + (delay || 0), p = c.createStereoPanner ? c.createStereoPanner() : null;
      var env = c.createGain(); env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(gain, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + (decay || 1.7));
      if (p) { p.pan.value = pan || 0; env.connect(p); p.connect(this.out); } else env.connect(this.out);
      [[1, 1], [2.0, 0.22], [2.76, 0.09], [5.4, 0.025]].forEach(function (pt, k) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = f * pt[0]; g.gain.value = pt[1];
        if (k) { g.gain.setValueAtTime(pt[1], t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5 / k); }
        o.connect(g); g.connect(env); o.start(t); o.stop(t + (decay || 1.7) + 0.05);
      });
    },
    freq: function (row, n) {
      var d = n - 1 - row, sc = [0, 2, 4, 7, 9];
      return 293.66 * Math.pow(2, (sc[d % 5] + 12 * Math.floor(d / 5)) / 12);
    },
    chime: function (row, n, col, delay) { this.voice(this.freq(row, n), delay, 0.2, n > 1 ? (col / (n - 1)) * 1.1 - 0.55 : 0); },
    tick: function () { this.voice(1760, 0, 0.025, 0, 0.09); },
    low: function () { this.voice(146.8, 0, 0.12, 0, 0.9); this.voice(155.6, 0.07, 0.07, 0, 0.8); },
    chord: function (delay) { var self = this; [293.66, 369.99, 440, 587.33].forEach(function (f, k) { self.voice(f, (delay || 0) + k * 0.09, 0.12, k % 2 ? 0.3 : -0.3, 2.6); }); }
  };
  var touched = false;
  document.addEventListener('pointerdown', function () { touched = true; }, true);
  function buzz(pat) { if (S.haptics && touched && navigator.vibrate) try { navigator.vibrate(pat); } catch (e) {} }

  // ---------- drawing ----------
  var uid = 0;
  function starShape(cx, cy, Rr, parent, cls) {
    var g = s('g', { class: 'estar' + (cls ? ' ' + cls : '') }, parent), a1 = '', a2 = '', rim = '';
    var rin = Rr * 0.25;
    for (var k = 0; k < 8; k++) {
      var a = (-90 + k * 45) * Math.PI / 180, L = k % 2 ? Rr * 0.58 : Rr;
      var tip = [cx + L * Math.cos(a), cy + L * Math.sin(a)];
      var bl = [cx + rin * Math.cos(a - Math.PI / 8), cy + rin * Math.sin(a - Math.PI / 8)];
      var br = [cx + rin * Math.cos(a + Math.PI / 8), cy + rin * Math.sin(a + Math.PI / 8)];
      a1 += 'M' + cx + ',' + cy + 'L' + bl + 'L' + tip + 'Z';
      a2 += 'M' + cx + ',' + cy + 'L' + tip + 'L' + br + 'Z';
      rim += (k ? 'L' : 'M') + bl + 'L' + tip + 'L' + br;
    }
    s('path', { d: rim + 'Z', class: 'rim' }, g);
    s('path', { d: a1, class: 'f1' }, g);
    s('path', { d: a2, class: 'f2' }, g);
    return g;
  }

  // Board view: static plate built once; cells, conflicts and clue states update in place.
  function BoardView(p, px, opts) {
    opts = opts || {};
    var n = p.size, cell = px / n, pad = Math.max(10, Math.round(cell * 0.26)), id = 'b' + (++uid), self = this;
    this.p = p; this.n = n; this.cell = cell; this.pad = pad; this.px = px;
    var svg = this.svg = s('svg', { class: 'board', width: px + pad * 2, height: px + pad * 2,
      viewBox: (-pad) + ' ' + (-pad) + ' ' + (px + pad * 2) + ' ' + (px + pad * 2), role: 'grid', 'aria-label': 'Puzzle board' });
    var defs = s('defs', {}, svg);
    var pat = s('pattern', { id: id + 'h', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    s('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'hatch-line' }, pat);
    s('rect', { x: 0, y: 0, width: px, height: px, class: 'plate' }, svg);
    var blocks = R.blockMap(p);
    this.blocks = blocks;
    var gBlocks = s('g', {}, svg);
    Object.keys(blocks).forEach(function (k) { var r = Math.floor(k / n), c = k % n; s('rect', { x: c * cell, y: r * cell, width: cell, height: cell, class: 'clue-cell' }, gBlocks); });
    this.gHatch = s('g', {}, svg); this.hatch = {};
    var grid = this.grid = s('g', { class: 'grid' }, svg);
    for (var k = 1; k < n; k++) {
      s('line', { x1: k * cell, y1: 0, x2: k * cell, y2: px }, grid);
      s('line', { x1: 0, y1: k * cell, x2: px, y2: k * cell }, grid);
    }
    // region boundaries: engraved dashes, dash pattern fitted so every cell edge starts on a dash
    var reg = p.regions, bnd = s('g', { class: 'bound' }, svg), dash = (cell / 4 * 0.72).toFixed(2) + ' ' + (cell / 4 * 0.28).toFixed(2);
    if (reg) {
      for (var r2 = 0; r2 < n; r2++) for (var c2 = 0; c2 < n; c2++) {
        if (c2 < n - 1 && reg[r2][c2] !== reg[r2][c2 + 1]) s('line', { x1: (c2 + 1) * cell, y1: r2 * cell, x2: (c2 + 1) * cell, y2: (r2 + 1) * cell, 'stroke-dasharray': dash }, bnd);
        if (r2 < n - 1 && reg[r2][c2] !== reg[r2 + 1][c2]) s('line', { x1: c2 * cell, y1: (r2 + 1) * cell, x2: (c2 + 1) * cell, y2: (r2 + 1) * cell, 'stroke-dasharray': dash }, bnd);
      }
    }
    // neatline: thin outer rule, a graduated band of ticks, a firm inner frame
    var frame = s('g', { class: 'frame' }, svg), o = pad - 2;
    s('rect', { x: -o, y: -o, width: px + 2 * o, height: px + 2 * o, class: 'neat' }, frame);
    var ticks = '';
    for (var t = 0; t <= n * 2; t++) {
      var x = t * cell / 2, L = t % 2 ? o * 0.35 : o * 0.62;
      ticks += 'M' + x + ',' + (-o) + 'v' + L + 'M' + x + ',' + (px + o) + 'v' + (-L) + 'M' + (-o) + ',' + x + 'h' + L + 'M' + (px + o) + ',' + x + 'h' + (-L);
    }
    s('path', { d: ticks, class: 'ticks' }, frame);
    if (!p.torus || !reg) s('rect', { x: 0, y: 0, width: px, height: px, class: 'inner' }, frame);
    else {
      for (var j = 0; j < n; j++) {
        var wrapV = reg[0][j] === reg[n - 1][j], wrapH = reg[j][0] === reg[j][n - 1], a0 = j * cell, a1 = (j + 1) * cell, m = (j + 0.5) * cell;
        var cls = function (wr) { return wr ? 'inner-wrap' : 'inner-seg'; };
        s('line', { x1: a0, y1: 0, x2: a1, y2: 0, class: cls(wrapV), 'stroke-dasharray': wrapV ? dash : null }, frame);
        s('line', { x1: a0, y1: px, x2: a1, y2: px, class: cls(wrapV), 'stroke-dasharray': wrapV ? dash : null }, frame);
        s('line', { x1: 0, y1: a0, x2: 0, y2: a1, class: cls(wrapH), 'stroke-dasharray': wrapH ? dash : null }, frame);
        s('line', { x1: px, y1: a0, x2: px, y2: a1, class: cls(wrapH), 'stroke-dasharray': wrapH ? dash : null }, frame);
        var q = o * 0.55;
        if (wrapV) s('path', { d: 'M' + (m - q * 0.6) + ',' + (-o * 0.35) + 'L' + m + ',' + (-o * 0.85) + 'L' + (m + q * 0.6) + ',' + (-o * 0.35) +
          'M' + (m - q * 0.6) + ',' + (px + o * 0.35) + 'L' + m + ',' + (px + o * 0.85) + 'L' + (m + q * 0.6) + ',' + (px + o * 0.35), class: 'wrapmark' }, frame);
        if (wrapH) s('path', { d: 'M' + (-o * 0.35) + ',' + (m - q * 0.6) + 'L' + (-o * 0.85) + ',' + m + 'L' + (-o * 0.35) + ',' + (m + q * 0.6) +
          'M' + (px + o * 0.35) + ',' + (m - q * 0.6) + 'L' + (px + o * 0.85) + ',' + m + 'L' + (px + o * 0.35) + ',' + (m + q * 0.6), class: 'wrapmark' }, frame);
      }
      s('path', { d: 'M0,0h.01M' + px + ',0h.01M0,' + px + 'h.01M' + px + ',' + px + 'h.01', class: 'inner-seg' }, frame);
    }
    // clues
    var gClue = s('g', { class: 'clues' }, svg); this.clueEl = {}; this.dotEl = [];
    var V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    ((p.clues && p.clues.arrows) || []).forEach(function (a) {
      var ci = a.r * n + a.c, cx = (a.c + 0.5) * cell, cy = (a.r + 0.5) * cell, g = s('g', { class: 'clue' }, gClue);
      a.dirs.forEach(function (d) {
        var v = V[d], ox = cx, oy = cy;
        if (a.dirs.length > 1) { var ot = V[a.dirs[0] === d ? a.dirs[1] : a.dirs[0]]; ox -= ot[0] * cell * 0.17; oy -= ot[1] * cell * 0.17; }
        var L1 = a.dirs.length > 1 ? 0.12 : 0.3, L2 = a.dirs.length > 1 ? 0.3 : 0.3, hw = cell * 0.105, hl = cell * 0.2;
        var sx = ox - v[0] * cell * L1, sy = oy - v[1] * cell * L1, ex = ox + v[0] * cell * L2, ey = oy + v[1] * cell * L2;
        var px2 = -v[1], py2 = v[0], bx = ex - v[0] * hl, by = ey - v[1] * hl;
        s('path', { d: 'M' + sx + ',' + sy + 'L' + bx + ',' + by, class: 'arrow-shaft' }, g);
        s('path', { d: 'M' + ex + ',' + ey + 'L' + (bx + px2 * hw) + ',' + (by + py2 * hw) + 'L' + (bx + v[0] * hl * 0.25) + ',' + (by + v[1] * hl * 0.25) + 'L' + (bx - px2 * hw) + ',' + (by - py2 * hw) + 'Z', class: 'arrow-head' }, g);
        s('circle', { cx: sx, cy: sy, r: Math.max(1.4, cell * 0.035), class: 'arrow-head' }, g);
      });
      self.clueEl[ci] = g;
    });
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      var ci = q.r * n + q.c, cx = (q.c + 0.5) * cell, cy = (q.r + 0.5) * cell, g = s('g', { class: 'clue planet' }, gClue);
      q.lit.forEach(function (side) {
        var v = V[side];
        s('line', { x1: cx + v[0] * cell * 0.27, y1: cy + v[1] * cell * 0.27, x2: cx + v[0] * cell * 0.46, y2: cy + v[1] * cell * 0.46, class: 'ray', 'stroke-width': Math.max(3, cell * 0.08) }, g);
      });
      s('circle', { cx: cx, cy: cy, r: cell * 0.19, class: 'orb' }, g);
      s('circle', { cx: cx, cy: cy, r: cell * 0.07, class: 'orb-core' }, g);
      self.clueEl[ci] = g;
    });
    ((p.clues && p.clues.gravity) || []).forEach(function (gq) {
      var ci = gq.r * n + gq.c, g = s('g', { class: 'clue' }, gClue);
      var t = s('text', { x: (gq.c + 0.5) * cell, y: (gq.r + 0.5) * cell, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': Math.round(cell * 0.44), class: 'num' }, g);
      t.textContent = String(gq.v);
      self.clueEl[ci] = g;
    });
    this.gCells = s('g', {}, svg);
    this.cells = []; this.state = [];
    for (var i = 0; i < n * n; i++) { this.cells.push(s('g', { class: 'cell' }, this.gCells)); this.state.push(-1); }
    this.centreDot = {};
    var gDots = s('g', { class: 'clues' }, svg);
    ((p.clues && p.clues.dots) || []).forEach(function (d) {
      var x = (d.C / 2 + 0.5) * cell, y = (d.R / 2 + 0.5) * cell, g = s('g', { class: 'clue bdot' }, gDots);
      if (d.R % 2 === 0 && d.C % 2 === 0) self.centreDot[(d.R / 2) * n + d.C / 2] = g;
      s('circle', { cx: x, cy: y, r: cell * 0.24, class: 'bdot-ring' }, g);
      s('circle', { cx: x, cy: y, r: Math.max(4, cell * 0.115), class: 'bdot-core' }, g);
      self.dotEl.push(g);
    });
    this.gHL = s('g', { class: 'hl' }, svg);
    this.gFx = s('g', { class: 'fx' }, svg);
    this.cursor = s('rect', { width: cell - 6, height: cell - 6, rx: 3, class: 'cursor', visibility: 'hidden' }, svg);
    this.hatchId = id + 'h';
  }
  BoardView.prototype.center = function (i) { var n = this.n; return [(i % n + 0.5) * this.cell, (Math.floor(i / n) + 0.5) * this.cell]; };
  BoardView.prototype.update = function (board, info, fresh) {
    var self = this, cell = this.cell, n = this.n;
    info = info || { conflicts: {}, badClues: {} };
    for (var i = 0; i < n * n; i++) {
      var v = board[i], bad = !!info.conflicts[i], key = v * 2 + (bad ? 1 : 0);
      if (key === this.state[i] && fresh !== i) continue;
      this.state[i] = key;
      var g = this.cells[i]; while (g.firstChild) g.removeChild(g.firstChild);
      g.setAttribute('class', 'cell' + (bad ? ' bad' : ''));
      var c = this.center(i);
      if (v === DOT) {
        var d = cell * 0.085;
        s('path', { d: 'M' + (c[0] - d) + ',' + (c[1] - d) + 'l' + 2 * d + ',' + 2 * d + 'M' + (c[0] + d) + ',' + (c[1] - d) + 'l' + (-2 * d) + ',' + 2 * d, class: 'mark' }, g);
      } else if (v === STAR) {
        var st = starShape(c[0], c[1], cell * 0.43, g, fresh === i && !reduced ? 'pop' : '');
        if (fresh === i && !reduced) s('circle', { cx: c[0], cy: c[1], r: cell * 0.42, class: 'ringout' }, g);
        st.setAttribute('style', 'transform-origin:' + c[0] + 'px ' + c[1] + 'px');
      } else if (v === DOUBLE) {
        var dg = s('g', { class: 'estar-pair' + (fresh === i && !reduced ? ' pop' : ''), style: 'transform-origin:' + c[0] + 'px ' + c[1] + 'px' }, g);
        starShape(c[0] + cell * 0.14, c[1] - cell * 0.13, cell * 0.33, dg);
        var front = starShape(c[0] - cell * 0.12, c[1] + cell * 0.12, cell * 0.33, dg, 'front');
        front.firstChild.setAttribute('class', 'rim cut');
        if (fresh === i && !reduced) s('circle', { cx: c[0], cy: c[1], r: cell * 0.44, class: 'ringout' }, g);
      }
    }
    // hatching for conflict cells and broken clues (a pattern, not only a colour)
    var want = {};
    Object.keys(info.conflicts).forEach(function (k) { want[k] = true; });
    Object.keys(info.badClues).forEach(function (k) { if (k[0] !== 'd') want[k] = true; });
    Object.keys(this.hatch).forEach(function (k) { if (!want[k]) { self.gHatch.removeChild(self.hatch[k]); delete self.hatch[k]; } });
    Object.keys(want).forEach(function (k) {
      if (self.hatch[k]) return;
      var r = Math.floor(k / n), c2 = k % n;
      self.hatch[k] = s('rect', { x: c2 * cell, y: r * cell, width: cell, height: cell, fill: 'url(#' + self.hatchId + ')', class: 'hatch' }, self.gHatch);
    });
    Object.keys(this.clueEl).forEach(function (k) { self.clueEl[k].classList.toggle('bad', !!info.badClues[k]); });
    this.dotEl.forEach(function (g, k) { g.classList.toggle('bad', !!info.badClues['d' + k]); });
    Object.keys(this.centreDot).forEach(function (k) { self.centreDot[k].classList.toggle('on-star', R.weight(board[k]) > 0); self.centreDot[k].classList.toggle('on-mark', board[k] === DOT); });
  };
  // Outline a set of cells (hint / coach), ring target cells.
  BoardView.prototype.highlight = function (unit, targets, dots, ghosts) {
    var g = this.gHL, cell = this.cell, n = this.n, self = this;
    while (g.firstChild) g.removeChild(g.firstChild);
    if (unit && unit.length) {
      var inU = {}, d = '';
      unit.forEach(function (c) { inU[c] = true; });
      unit.forEach(function (c) {
        var r = Math.floor(c / n), k = c % n, x = k * cell, y = r * cell;
        if (r === 0 || !inU[c - n]) d += 'M' + x + ',' + y + 'h' + cell;
        if (r === n - 1 || !inU[c + n]) d += 'M' + x + ',' + (y + cell) + 'h' + cell;
        if (k === 0 || !inU[c - 1]) d += 'M' + x + ',' + y + 'v' + cell;
        if (k === n - 1 || !inU[c + 1]) d += 'M' + (x + cell) + ',' + y + 'v' + cell;
      });
      unit.forEach(function (c) { var q = self.center(c); s('rect', { x: q[0] - cell / 2, y: q[1] - cell / 2, width: cell, height: cell, class: 'hl-fill' }, g); });
      s('path', { d: d, class: 'hl-line' }, g);
    }
    var many = (targets || []).length > 3;
    (targets || []).forEach(function (c) {
      var q = self.center(c), r0 = cell * (many ? 0.2 : 0.36), t = cell * (many ? 0.06 : 0.1);
      s('circle', { cx: q[0], cy: q[1], r: r0, class: 'reticle' }, g);
      s('path', { d: 'M' + q[0] + ',' + (q[1] - r0 - t) + 'v' + 2 * t * 0.9 + 'M' + q[0] + ',' + (q[1] + r0 + t) + 'v' + (-2 * t * 0.9) +
        'M' + (q[0] - r0 - t) + ',' + q[1] + 'h' + 2 * t * 0.9 + 'M' + (q[0] + r0 + t) + ',' + q[1] + 'h' + (-2 * t * 0.9), class: 'reticle' }, g);
    });
    (ghosts || []).forEach(function (c) {
      var q = self.center(c), d = cell * 0.11;
      s('path', { d: 'M' + (q[0] - d) + ',' + (q[1] - d) + 'l' + 2 * d + ',' + 2 * d + 'M' + (q[0] + d) + ',' + (q[1] - d) + 'l' + (-2 * d) + ',' + 2 * d, class: 'ghost' }, g);
    });
    var dl = (self.p.clues && self.p.clues.dots) || [];
    (dots || []).forEach(function (k) {
      var x = (dl[k].C / 2 + 0.5) * cell, y = (dl[k].R / 2 + 0.5) * cell;
      s('circle', { cx: x, cy: y, r: cell * 0.32, class: 'reticle' }, g);
    });
  };
  BoardView.prototype.cellAt = function (e) {
    var rect = this.svg.getBoundingClientRect(), scale = rect.width / (this.px + this.pad * 2);
    var x = (e.clientX - rect.left) / scale - this.pad, y = (e.clientY - rect.top) / scale - this.pad;
    var c = Math.floor(x / this.cell), r = Math.floor(y / this.cell);
    if (r < 0 || c < 0 || r >= this.n || c >= this.n) return -1;
    return r * this.n + c;
  };
  // Lines between cells (rule cards and the solve figure). Returns the line elements.
  BoardView.prototype.link = function (a, b, cls) {
    var p1 = this.center(a), p2 = this.center(b), dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.sqrt(dx * dx + dy * dy);
    var inset = this.cell * 0.3, ux = dx / L, uy = dy / L;
    var ln = s('line', { x1: p1[0] + ux * inset, y1: p1[1] + uy * inset, x2: p2[0] - ux * inset, y2: p2[1] - uy * inset, class: cls || 'link' }, this.gFx);
    ln._len = Math.max(0, L - 2 * inset);
    return ln;
  };

  // Prim's tree over the stars, from the top-left one: the order the solved figure is drawn in.
  function figure(p, board) {
    var n = p.size, stars = [];
    for (var i = 0; i < n * n; i++) if (R.weight(board[i])) stars.push(i);
    if (!stars.length) return { start: -1, edges: [] };
    var inT = {}, edges = [], start = stars[0];
    inT[start] = true;
    function dist(a, b) { var dr = Math.floor(a / n) - Math.floor(b / n), dc = a % n - b % n; return dr * dr + dc * dc; }
    while (edges.length < stars.length - 1) {
      var best = null;
      stars.forEach(function (a) {
        if (!inT[a]) return;
        stars.forEach(function (b) { if (!inT[b]) { var d = dist(a, b); if (!best || d < best[2]) best = [a, b, d]; } });
      });
      inT[best[1]] = true; edges.push([best[0], best[1]]);
    }
    return { start: start, edges: edges };
  }

  // ---------- atlas (home) ----------
  var cur = null;
  function layoutChart(W) {
    var wide = W >= 760, fw = wide ? Math.min(440, W * 0.4) : Math.min(W - 56, 330), fh = wide ? 280 : 236;
    var top = 24, step = wide ? 300 : 356, pos = [];
    SKY.C.forEach(function (c, k) {
      var cx = wide ? W * (k % 2 ? 0.7 : 0.3) : W / 2 + (k % 2 ? 1 : -1) * Math.min(10, W * 0.02);
      pos.push({ x: cx - fw / 2, y: top + k * step + 54, w: fw, h: fh, lx: cx - fw / 2, ly: top + k * step + 22 });
    });
    return { pos: pos, H: top + (SKY.C.length - 1) * step + fh + 120, wide: wide };
  }
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

  function renderHome() {
    stopTimer(); cur = null;
    document.body.className = 'on-atlas';
    app.innerHTML = '';
    var total = totalSolved();
    var head = h('header', { class: 'atlas-head' }, [
      h('div', { class: 'ah-text' }, [
        h('h1', { text: 'Fixed Stars' }),
        h('p', { text: total ? total + ' of 56 stars charted' : 'An atlas of 56 stars, each one a puzzle.' })
      ]),
      h('button', { class: 'icon-btn', 'aria-label': 'Settings', html: icon('settings'), on: { click: showSettings } })
    ]);
    app.appendChild(head);
    var W = Math.min(document.documentElement.clientWidth, 1040);
    var L = layoutChart(W), svg = s('svg', { class: 'chart', width: W, height: L.H, viewBox: '0 0 ' + W + ' ' + L.H, role: 'img', 'aria-label': 'Star atlas' });
    // graticule: declination arcs and hour lines around a pole above the chart
    var gr = s('g', { class: 'graticule' }, svg), pole = [W * 0.5, -W * 0.9];
    for (var k = 1; k < 30; k++) { var rr = W * 0.9 + k * 150; if (rr - W * 0.9 > L.H + 200) break; s('circle', { cx: pole[0], cy: pole[1], r: rr }, gr); }
    for (var a = -60; a <= 60; a += 12) {
      var ang = (90 + a) * Math.PI / 180;
      s('line', { x1: pole[0], y1: pole[1], x2: pole[0] + Math.cos(ang) * (L.H * 3), y2: pole[1] + Math.sin(ang) * (L.H * 3) }, gr);
    }
    // ecliptic
    var ec = '';
    for (var x = 0; x <= W + 1; x += W / 24) ec += (ec ? 'L' : 'M') + x.toFixed(1) + ',' + (60 + (L.H - 120) * (x / W) + Math.sin(x / W * Math.PI * 2) * 60).toFixed(1);
    s('path', { d: ec, class: 'ecliptic' }, svg);
    // field stars, seeded so they never move between visits
    var rand = rng(7), fs = s('g', { class: 'field' }, svg), count = Math.round(W * L.H / 5200);
    for (var i = 0; i < count; i++) s('circle', { cx: (rand() * W).toFixed(1), cy: (rand() * L.H).toFixed(1), r: rand() < 0.12 ? 1.3 : 0.7 }, fs);
    var targets = [], freshId = store.fresh; store.fresh = null; save();
    var focusY = 0;
    SKY.C.forEach(function (c, vi) {
      var P = L.pos[vi], open = unlocked(vi), list = packs[c.key], done = solvedCount(c.key), complete = done === list.length;
      var g = s('g', { class: 'con' + (open ? '' : ' locked') + (complete ? ' complete' : '') }, svg);
      var pt = function (k) { return [P.x + c.pts[k][0] * P.w, P.y + c.pts[k][1] * P.h]; };
      var freshHere = freshId && list.some(function (p) { return p.id === freshId; }), justDone = freshHere && complete;
      c.edges.forEach(function (e) {
        var A = pt(e[0]), B = pt(e[1]), lit = store.solved[list[e[0]].id] && store.solved[list[e[1]].id];
        var ln = s('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], class: 'edge' + (lit ? ' lit' : '') + (complete ? ' full' : '') }, g);
        if (justDone && !reduced) {
          var len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          ln.setAttribute('stroke-dasharray', len); ln.setAttribute('stroke-dashoffset', len);
          ln.style.animation = 'draw 700ms cubic-bezier(.3,.7,.2,1) ' + (300 + c.edges.indexOf(e) * 160) + 'ms forwards';
        }
      });
      var next = open ? list.filter(function (p) { return !store.solved[p.id]; })[0] : null;
      list.forEach(function (p, k) {
        var q = pt(k), solved = !!store.solved[p.id], sg = s('g', { class: 'cstar' }, g);
        if (solved) {
          var big = k === 0 ? 11.5 : 9.5;
          var st = starShape(q[0], q[1], big, sg, p.id === freshId && !reduced ? 'pop slow' : '');
          st.setAttribute('style', 'transform-origin:' + q[0] + 'px ' + q[1] + 'px');
          if (p.id === freshId && !reduced) s('circle', { cx: q[0], cy: q[1], r: 16, class: 'ringout' }, sg);
        } else if (open) {
          var started = store.boards[p.id] && store.boards[p.id].b && store.boards[p.id].b.some(function (v) { return v; });
          s('circle', { cx: q[0], cy: q[1], r: 4.5, class: 'open-star' + (started ? ' started' : '') }, sg);
        } else s('circle', { cx: q[0], cy: q[1], r: 2.2, class: 'faint-star' }, sg);
        if (open) {
          var lab = s('text', { x: q[0] + (c.pts[k][0] > 0.85 ? -13 : 13), y: q[1] - 9, class: 'greek', 'text-anchor': c.pts[k][0] > 0.85 ? 'end' : 'start' }, sg);
          lab.textContent = GREEK[k];
        }
        if (next === p) {
          var r0 = 13, t = 5;
          s('circle', { cx: q[0], cy: q[1], r: r0, class: 'reticle' }, sg);
          s('path', { d: 'M' + q[0] + ',' + (q[1] - r0 - t) + 'v' + t + 'M' + q[0] + ',' + (q[1] + r0) + 'v' + t + 'M' + (q[0] - r0 - t) + ',' + q[1] + 'h' + t + 'M' + (q[0] + r0) + ',' + q[1] + 'h' + t, class: 'reticle' }, sg);
        }
        targets.push({ x: q[0], y: q[1], p: p, vi: vi, open: open });
      });
      var name = s('text', { x: P.lx, y: P.ly, class: 'con-name' }, g); name.textContent = c.name;
      var sub = s('text', { x: P.lx, y: P.ly + 21, class: 'con-sub' }, g);
      sub.textContent = open ? c.latin + ', ' + (complete ? 'complete' : done + ' of 8 charted') : 'Chart 4 stars of ' + SKY.C[vi - 1].name + ' to reveal';
      targets.push({ label: true, x0: P.lx - 8, y0: P.ly - 26, x1: P.lx + 220, y1: P.ly + 28, vi: vi, open: open });
      if ((freshHere || (!freshId && open && next && !focusY))) focusY = P.ly - 20;
    });
    var wrap = h('div', { class: 'chart-wrap' }, [svg]);
    app.appendChild(wrap);
    svg.addEventListener('click', function (e) {
      var rect = svg.getBoundingClientRect(), x = (e.clientX - rect.left) * W / rect.width, y = (e.clientY - rect.top) * L.H / rect.height;
      var best = null, bd = 30 * 30;
      targets.forEach(function (t) {
        if (t.label) { if (x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1 && !best) best = t; return; }
        var d = (t.x - x) * (t.x - x) + (t.y - y) * (t.y - y); if (d < bd) { bd = d; best = t; }
      });
      if (!best) return;
      Sound.ensure();
      if (!best.open) { buzz(6); return toast('Chart 4 stars of ' + SKY.C[best.vi - 1].name + ' to reveal ' + SKY.C[best.vi].name + '.'); }
      if (best.label) return showRules(ORDER[best.vi], 'atlas');
      location.hash = '#/p/' + best.p.id;
    });
    // resume bar
    var last = store.last && byId[store.last];
    if (last && !store.solved[last.id] && store.boards[last.id] && store.boards[last.id].b.some(function (v) { return v; })) {
      app.appendChild(h('div', { class: 'resume' }, [
        h('button', { class: 'resume-btn', on: { click: function () { location.hash = '#/p/' + last.id; } } }, [
          h('span', { class: 'r-name', text: 'Resume ' + starName(last) }),
          h('span', { class: 'r-meta', text: S.timer ? fmt(store.boards[last.id].t || 0) : con(last.variant).name })
        ])
      ]));
    }
    app.appendChild(h('p', { class: 'atlas-foot', text: 'Prototype. Progress is kept in this browser.' }));
    if (wrap.offsetTop + focusY > window.innerHeight * 0.55) requestAnimationFrame(function () { window.scrollTo(0, Math.max(0, wrap.offsetTop + focusY - 120)); });
    else window.scrollTo(0, 0);
  }

  // ---------- puzzle ----------
  var timerI = null;
  function stopTimer() { if (timerI) { clearInterval(timerI); timerI = null; } if (cur) persist(); }
  function persist() {
    if (!cur) return;
    cur.elapsed = elapsed();
    cur.t0 = performance.now();
    store.boards[cur.p.id] = { b: cur.g.board.slice(), a: cur.g.auto.slice(), t: cur.elapsed, h: cur.g.hintsUsed };
    store.last = cur.p.id; save();
  }
  function elapsed() { return cur.elapsed + (cur.running ? performance.now() - cur.t0 : 0); }
  function parseCells(str, n) { return (str || '').split(',').filter(Boolean).map(function (t) { var a = t.split('.'); return (+a[0]) * n + (+a[1]); }); }

  function openPuzzle(id) {
    var p = byId[id]; if (!p) { location.hash = '#/'; return; }
    stopTimer();
    var n = p.size, saved = store.boards[id], board = saved && saved.b, autoA = saved && saved.a;
    var dbg = params.get('stars') || params.get('dots') || params.get('doubles');
    if (dbg) {
      board = new Array(n * n).fill(EMPTY); autoA = null;
      parseCells(params.get('dots'), n).forEach(function (i) { board[i] = DOT; });
      parseCells(params.get('stars'), n).forEach(function (i) { board[i] = STAR; });
      parseCells(params.get('doubles'), n).forEach(function (i) { board[i] = DOUBLE; });
    }
    var forceSolve = params.get('solve') === '1' || params.get('fxat');
    if (forceSolve) { board = R.solutionBoard(p); autoA = null; }
    var g = new G.Game(p, { board: board, auto: autoA, autoMark: S.auto && !dbg && !forceSolve, hintsUsed: saved && saved.h });
    var already = !!store.solved[id] && R.isSolved(p, g.board);
    cur = { p: p, g: g, elapsed: saved && !forceSolve ? saved.t || 0 : 0, t0: performance.now(), running: false, hint: null, coach: null, done: already, cursor: -1 };
    if (already) cur.final = cur.elapsed;
    if (!already && !forceSolve && ((p.id === packs.tutorial[0].id && !store.coachDone) || params.get('coach') === '1')) cur.coach = { step: 0 };
    renderPuzzle();
    store.last = id; save();
    if (forceSolve) { setTimeout(function () { onSolved(true); }, 60); return; }
    if (!already) startTimer();
    if (!cur.coach && !store.seen[p.variant] && params.get('norule') !== '1') showRules(p.variant, 'first');
    if (params.get('hint') === '1') setTimeout(doHint, 30);
  }
  function startTimer() {
    cur.running = true; cur.t0 = performance.now();
    timerI = setInterval(function () { if (!cur) return; updateClock(); if (Math.floor(elapsed() / 1000) % 5 === 0) persist(); }, 1000);
  }
  function updateClock() { var el = document.querySelector('.clock'); if (el && cur) el.textContent = S.timer ? fmt(cur.done ? cur.final : elapsed()) : ''; }

  function boardPx(n) {
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var room = vh - 58 - 74 - 160 - 16, k = 1 + 0.52 / n;
    var px = Math.floor(Math.min((vw - 16) / k, Math.max(room / k, n * 40), 620));
    return px - (px % n);
  }

  function renderPuzzle() {
    var p = cur.p, c = con(p.variant), list = packs[p.variant], idx = list.indexOf(p);
    document.body.className = 'on-play';
    app.innerHTML = '';
    var play = h('div', { class: 'play' });
    play.appendChild(h('header', { class: 'bar' }, [
      h('button', { class: 'icon-btn', 'aria-label': 'Back to the atlas', html: icon('back'), on: { click: function () { location.hash = '#/'; } } }),
      h('div', { class: 'title' }, [h('h2', { text: starName(p) }), h('p', { text: c.name + ', ' + p.size + '×' + p.size })]),
      h('div', { class: 'bar-r' }, [
        h('button', { class: 'icon-btn', 'aria-label': 'Rules', html: icon('rules'), on: { click: function () { showRules(p.variant, 'play'); } } }),
        h('button', { class: 'icon-btn', 'aria-label': 'Settings', html: icon('settings'), on: { click: showSettings } })
      ])
    ]));
    var status = h('div', { class: 'status', 'aria-live': 'polite' }, [h('div', { class: 'st-text' }), h('div', { class: 'st-side' }, [h('span', { class: 'count' }), h('span', { class: 'clock' })])]);
    var stage = h('div', { class: 'stage' });
    stage.appendChild(status);
    var px = boardPx(p.size);
    var view = cur.view = new BoardView(p, px);
    var bw = h('div', { class: 'board-wrap' }); bw.appendChild(view.svg);
    stage.appendChild(bw);
    var tools = h('nav', { class: 'tools' });
    function tool(name, label, fn) {
      var b = h('button', { class: 'tool', 'data-t': name, on: { click: fn } }, []);
      b.innerHTML = icon(name) + '<span>' + label + '</span>';
      tools.appendChild(b); return b;
    }
    tool('undo', 'Undo', function () { if (cur.g.undo()) after(-1, true); });
    tool('redo', 'Redo', function () { if (cur.g.redo()) after(-1, true); });
    tool('restart', 'Restart', function () { if (cur.g.restart()) { after(-1, true); toast('Board cleared. Undo brings it back.'); } });
    tool('hint', 'Hint', doHint);
    stage.appendChild(tools);
    play.appendChild(stage);
    play.appendChild(h('div', { class: 'solve-card', hidden: 'hidden' }));
    app.appendChild(play);
    view.update(cur.g.board, cur.g.info());
    if (!cur.done) attachInput(view);
    else { view.svg.classList.add('is-solved'); drawFigure(1); showCard(false); }
    refresh();
  }

  function refresh() {
    if (!cur) return;
    var g = cur.g, info = g.info(), p = cur.p;
    document.querySelector('.count').textContent = info.starCount + '/' + g.target();
    updateClock();
    var tb = function (n) { return document.querySelector('.tool[data-t="' + n + '"]'); };
    if (tb('undo')) { tb('undo').disabled = !g.undoStack.length || cur.done; tb('redo').disabled = !g.redoStack.length || cur.done; tb('restart').disabled = cur.done || !g.board.some(function (v) { return v; }); tb('hint').disabled = cur.done; }
    var st = document.querySelector('.st-text');
    st.innerHTML = ''; st.className = 'st-text';
    if (cur.done) return;
    if (cur.hint) {
      var hh = cur.hint;
      st.classList.add('is-hint');
      st.appendChild(h('p', { text: hh.text }));
      var acts = h('div', { class: 'st-acts' });
      if (hh.action) acts.appendChild(h('button', { class: 'chip primary', text: hh.verb, on: { click: function () { var x = cur.hint; cur.hint = null; if (cur.g.applyHint(x)) { cur.view.highlight(); after(-1, true); } } } }));
      else if (g.undoStack.length) acts.appendChild(h('button', { class: 'chip primary', text: 'Undo last move', on: { click: function () { cur.hint = null; cur.view.highlight(); if (cur.g.undo()) after(-1, true); } } }));
      acts.appendChild(h('button', { class: 'chip', text: 'Close', on: { click: function () { cur.hint = null; cur.view.highlight(); refresh(); } } }));
      st.appendChild(acts);
      return;
    }
    if (cur.coach) { coachText(st, info); return; }
    var bad = Object.keys(info.conflicts).length || Object.keys(info.badClues).length;
    if (bad) {
      st.classList.add('is-bad');
      var why = ['touch', 'row', 'col', 'region', 'short', 'clue', 'arrow', 'dot', 'dark', 'lit', 'grav'].filter(function (k) { return info.reasons[k]; })[0];
      var T = { touch: 'Two stars touch. Stars never touch, not even at a corner.', row: info.perUnit > 1 ? 'A row holds more than two stars.' : 'Two stars share a row.',
        col: info.perUnit > 1 ? 'A column holds more than two stars.' : 'Two stars share a column.', region: info.perUnit > 1 ? 'A region holds more than two stars.' : 'Two stars share a region.',
        short: 'A row, column or region can no longer reach two stars.', clue: 'A star sits on a clue.', arrow: 'An arrow disagrees with the stars around it.',
        dot: 'A dot can no longer sit halfway between two stars.', dark: 'A star sits on a planet\'s dark side.', lit: 'A lit side has no cell left for its star.', grav: 'A number\'s pull does not add up.' };
      st.appendChild(h('p', null, [h('span', { class: 'swatch', 'aria-hidden': 'true' }), T[why] || 'Something breaks a rule.']));
    } else st.appendChild(h('p', { class: 'muted', text: SHORT[p.variant] }));
  }

  function coachText(st, info) {
    var g = cur.g, co = cur.coach, n = g.n;
    if (co.target == null) {
      var tmp = new G.Game(cur.p, { board: g.board.map(function () { return 0; }) });
      var hh = tmp.hint();
      while (hh && hh.kind !== 'single' && hh.kind !== 'reveal' && tmp.applyHint(hh)) hh = tmp.hint();
      co.target = hh ? hh.cells[0] : R.solutionBoard(cur.p).indexOf(STAR); co.unit = hh && hh.unit;
    }
    var stars = info.starCount, t = co.target, text;
    if (stars === 0 && g.board[t] !== DOT) { text = 'One star in every row, every column and every outlined region. Start here: tap the ringed cell twice.'; cur.view.highlight(co.unit, [t]); }
    else if (stars === 0) { text = 'One tap marks a cell as empty. Tap it once more to place a star.'; cur.view.highlight(co.unit, [t]); }
    else if (stars === 1) { text = S.auto ? 'Stars never touch, not even at a corner. The crosses show every cell this star rules out.' : 'Stars never touch, not even at a corner, so mark its neighbours and the rest of its row, column and region.'; cur.view.highlight(); }
    else if (stars < 4) { text = 'Keep going. Drag across cells to mark several at once. The lens below gives a hint when you are stuck.'; cur.view.highlight(); co.step = 2; }
    else { cur.coach = null; store.coachDone = true; save(); cur.view.highlight(); return refresh(); }
    st.classList.add('is-coach');
    st.appendChild(h('p', { text: text }));
  }

  function doHint() {
    if (!cur || cur.done) return;
    Sound.ensure();
    var hh = cur.g.hint();
    if (!hh) return;
    cur.hint = hh;
    var marks = hh.action && hh.action.mark;
    cur.view.highlight(hh.unit, marks ? [] : hh.cells, hh.dots, marks || []);
    buzz(5);
    refresh();
  }

  // After any board change: redraw, sounds, conflict feedback, solved check.
  function after(changed, quiet) {
    var g = cur.g, info = g.info(), v = changed >= 0 ? g.board[changed] : -1;
    var badN = Object.keys(info.conflicts).length + Object.keys(info.badClues).length;
    cur.view.update(g.board, info, v === STAR || v === DOUBLE ? changed : -1);
    if (cur.hint && changed >= 0) { cur.hint = null; cur.view.highlight(); }
    if (!quiet) {
      if (v === STAR || v === DOUBLE) { Sound.chime(Math.floor(changed / g.n), g.n, changed % g.n); buzz(v === DOUBLE ? [8, 40, 8] : 9); }
      else if (v === DOT) { Sound.tick(); buzz(3); }
    }
    if (!quiet && badN > (cur.lastBad || 0)) { Sound.low(); buzz([12, 50, 12]); }
    cur.lastBad = badN;
    persist();
    if (g.solved()) return onSolved(false);
    refresh();
  }

  function attachInput(view) {
    var svg = view.svg, g = cur.g, drag = null;
    svg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    svg.addEventListener('pointerdown', function (e) {
      if (cur.done || cur.anim) return;
      var i = view.cellAt(e); if (!g.tappable(i)) return;
      e.preventDefault(); Sound.ensure();
      try { svg.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { start: i, last: i, moved: false, long: false };
      if (g.K > 1) drag.timer = setTimeout(function () {
        if (!drag || drag.moved) return;
        drag.long = true; g.toggleDouble(i); after(i);
      }, 430);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag || drag.long) return;
      var i = view.cellAt(e); if (i < 0 || i === drag.last) return;
      if (!drag.moved) { drag.moved = true; clearTimeout(drag.timer); g.dragStart(drag.start); }
      g.paintLine(drag.last, i); drag.last = i;
      view.update(g.board, g.info());
    });
    function end(e) {
      if (!drag) return;
      var d = drag; drag = null; clearTimeout(d.timer);
      if (d.long) return;
      if (d.moved) { if (g.dragEnd()) { Sound.tick(); after(-1, true); } return; }
      if (e.type !== 'pointerup') return;
      g.cycle(d.start); after(d.start);
    }
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  // Keyboard: arrows move, space cycles, x marks, s or enter stars, d double, z undo, y redo, h hint.
  document.addEventListener('keydown', function (e) {
    if (!cur || !sheet.hidden) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); return; }
    if (cur.done) { if (e.key === 'Enter' || e.key === 'n') { var nb = document.querySelector('.solve-card .primary'); if (nb) nb.click(); } return; }
    var g = cur.g, n = g.n, k = e.key, mod = e.metaKey || e.ctrlKey;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey ? g.redo() : g.undo()) after(-1, true); return; }
    if (mod) return;
    var mv = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[k];
    if (mv !== undefined) {
      e.preventDefault();
      if (cur.cursor < 0) cur.cursor = 0;
      else {
        var r = Math.floor(cur.cursor / n), c = cur.cursor % n;
        if (k === 'ArrowUp') r = (r + n - 1) % n; if (k === 'ArrowDown') r = (r + 1) % n;
        if (k === 'ArrowLeft') c = (c + n - 1) % n; if (k === 'ArrowRight') c = (c + 1) % n;
        cur.cursor = r * n + c;
      }
      var q = cur.view.center(cur.cursor), cs = cur.view.cell;
      cur.view.cursor.setAttribute('x', q[0] - cs / 2 + 3); cur.view.cursor.setAttribute('y', q[1] - cs / 2 + 3);
      cur.view.cursor.setAttribute('visibility', 'visible');
      return;
    }
    var i = cur.cursor;
    if (k === 'z') { if (g.undo()) after(-1, true); return; }
    if (k === 'y') { if (g.redo()) after(-1, true); return; }
    if (k === 'h') { doHint(); return; }
    if (i < 0 || !g.tappable(i)) return;
    Sound.ensure();
    if (k === ' ') { e.preventDefault(); g.cycle(i); after(i); }
    else if (k === 'x' || k === '.') { g.set(i, g.board[i] === DOT ? EMPTY : DOT); after(i); }
    else if (k === 's' || k === 'Enter') { g.set(i, g.board[i] === STAR ? EMPTY : STAR); after(i); }
    else if (k === 'd' && g.K > 1) { g.toggleDouble(i); after(i); }
    else if (k === 'Backspace' || k === 'Delete') { g.set(i, EMPTY); after(i); }
  });

  // ---------- solve moment ----------
  function drawFigure(t) {
    var fx = cur.view.gFx;
    if (!cur.fig) {
      while (fx.firstChild) fx.removeChild(fx.firstChild);
      var f = figure(cur.p, cur.g.board);
      cur.fig = { edges: f.edges, start: f.start, lines: f.edges.map(function (e) { return cur.view.link(e[0], e[1], 'fig'); }), rung: {} };
      cur.fig.lines.forEach(function (ln) { ln.setAttribute('stroke-dasharray', ln._len + ' ' + (ln._len + 1)); ln.setAttribute('stroke-dashoffset', ln._len); });
    }
    var F = cur.fig, m = F.lines.length, per = 1 / Math.max(1, m);
    F.lines.forEach(function (ln, k) {
      var u = Math.max(0, Math.min(1, (t - k * per) / per));
      ln.setAttribute('stroke-dashoffset', (ln._len * (1 - u)).toFixed(2));
    });
    return F;
  }
  function ringStar(i) {
    var g = cur.view.cells[i], q = cur.view.center(i);
    if (reduced) return;
    var c = s('circle', { cx: q[0], cy: q[1], r: cur.view.cell * 0.42, class: 'ringout' }, g);
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 900);
  }
  function onSolved(debug) {
    var p = cur.p, g = cur.g, n = g.n;
    persist(); cur.running = false; cur.done = true; stopTimer();
    var fxat = params.get('fxat');
    cur.final = cur.elapsed;
    var wasSolved = !!store.solved[p.id], vi = ORDER.indexOf(p.variant), before = solvedCount(p.variant);
    var rec = store.solved[p.id] || {};
    if (!debug || !wasSolved) {
      rec.best = rec.best ? Math.min(rec.best, cur.final) : cur.final;
      rec.hints = g.hintsUsed;
      store.solved[p.id] = rec;
    }
    cur.newBest = !wasSolved || cur.final <= rec.best;
    cur.unlockMsg = (!wasSolved && vi < ORDER.length - 1 && before === 3 && solvedCount(p.variant) === 4 && params.get('unlock') !== 'all') ? SKY.C[vi + 1].name + ' now shows on the atlas.' : '';
    if (!wasSolved) store.fresh = p.id;
    if (p.id === packs.tutorial[0].id) store.coachDone = true;
    save();
    cur.coach = null; cur.hint = null;
    cur.view.highlight(); cur.view.cursor.setAttribute('visibility', 'hidden');
    refresh();
    var svg = cur.view.svg;
    svg.classList.add('is-solved');
    var F = drawFigure(0), m = F.lines.length, stepMs = 260, total = 240 + m * stepMs;
    if (fxat) { drawFigure(+fxat); return; }
    if (reduced) { drawFigure(1); Sound.chord(); return showCard(true); }
    cur.anim = true;
    var t0 = performance.now(), fired = 0, skip = false;
    function chimeAt(k) {
      var cellI = k < 0 ? F.start : F.edges[k][1];
      Sound.chime(Math.floor(cellI / n), n, cellI % n); ringStar(cellI); buzz(6);
    }
    function frame() {
      var el = performance.now() - t0;
      var t = skip ? 1 : Math.max(0, (el - 240) / (m * stepMs));
      drawFigure(Math.min(1, t));
      var doneE = Math.max(0, Math.min(m, Math.floor((el - 240) / stepMs)));
      if (!skip) while (fired < doneE) chimeAt(fired++);
      if (t >= 1 || skip) {
        cur.anim = false; document.removeEventListener('pointerdown', skipper, true);
        setTimeout(function () { Sound.chord(0.1); buzz([10, 60, 10, 60, 24]); showCard(true); }, skip ? 0 : 280);
        return;
      }
      requestAnimationFrame(frame);
    }
    function skipper() { skip = true; }
    document.addEventListener('pointerdown', skipper, true);
    chimeAt(-1);
    requestAnimationFrame(frame);
  }
  function showCard(animate) {
    var p = cur.p, list = packs[p.variant], idx = list.indexOf(p), c = con(p.variant), rec = store.solved[p.id] || {};
    var card = document.querySelector('.solve-card'); if (!card) return;
    var next = list.filter(function (q) { return !store.solved[q.id]; })[0] || list[idx + 1];
    var vi = ORDER.indexOf(p.variant), nextVar = null;
    if (!next && vi < ORDER.length - 1 && unlocked(vi + 1)) nextVar = packs[ORDER[vi + 1]].filter(function (q) { return !store.solved[q.id]; })[0];
    var timeLine = S.timer && cur.final ? 'Charted in ' + fmt(cur.final) + (rec.best && rec.best < cur.final ? '. Your best is ' + fmt(rec.best) + '.' : '.') : 'Charted.';
    card.innerHTML = '';
    card.appendChild(h('h3', { text: starName(p) }));
    card.appendChild(h('p', { class: 'sc-meta', text: c.name + ', star ' + (idx + 1) + ' of 8. ' + timeLine }));
    if (cur.unlockMsg) card.appendChild(h('p', { class: 'sc-unlock', text: cur.unlockMsg }));
    var acts = h('div', { class: 'sc-acts' }, [
      h('button', { class: 'btn', text: 'Atlas', on: { click: function () { location.hash = '#/'; } } }),
      animate ? null : h('button', { class: 'btn', text: 'Play again', on: { click: function () { delete store.boards[p.id]; save(); openPuzzle(p.id); } } }),
      (next || nextVar) ? h('button', { class: 'btn primary', text: next ? 'Next star' : 'On to ' + con(nextVar.variant).name,
        on: { click: function () { location.hash = '#/p/' + (next || nextVar).id; } } }) : null
    ]);
    card.appendChild(acts);
    card.hidden = false;
    document.querySelector('.tools').classList.add('gone');
    if (animate && !reduced) card.classList.add('rise');
  }

  // ---------- sheets ----------
  function openSheet(inner, onClose) {
    sheet.innerHTML = '';
    var scrim = h('div', { class: 'scrim', on: { click: function () { closeSheet(); } } });
    sheet.appendChild(scrim); sheet.appendChild(inner); sheet.hidden = false;
    sheet._onClose = onClose;
    requestAnimationFrame(function () { sheet.classList.add('open'); });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.classList.remove('open'); sheet.hidden = true; sheet.innerHTML = '';
    var cb = sheet._onClose; sheet._onClose = null; if (cb) cb();
  }

  function showRules(key, mode) {
    var c = con(key), rule = RULES[key], mini = rule.mini, vi = ORDER.indexOf(key);
    var mp = { size: mini.size, torus: !!mini.torus, regions: mini.regions, clues: mini.clues, variant: mini.variant || key };
    var board = new Array(mini.size * mini.size).fill(EMPTY);
    var view = new BoardView(mp, mini.size > 4 ? 204 : 176);
    view.update(board, null);
    var order = mini.stars.map(function (i) { return [i, STAR]; }).concat((mini.doubles || []).map(function (i) { return [i, DOUBLE]; }))
      .sort(function (a, b) { return a[0] - b[0]; });
    var timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      board = board.map(function () { return EMPTY; }); view.update(board, null);
      var fx = view.gFx; while (fx.firstChild) fx.removeChild(fx.firstChild);
      view.highlight();
      var step = reduced ? 0 : 420, k0 = 1;
      order.forEach(function (o, k) {
        timers.push(setTimeout(function () {
          board[o[0]] = o[1]; view.update(board, null, o[0]);
          if (!sheet.hidden && mode !== 'quiet') Sound.chime(Math.floor(o[0] / mini.size), mini.size, o[0] % mini.size);
        }, (k + k0) * step));
      });
      timers.push(setTimeout(function () {
        (mini.links || []).forEach(function (l) {
          var ln = view.link(l[0], l[1], 'rule-link');
          if (!reduced) { ln.setAttribute('stroke-dasharray', ln._len); ln.setAttribute('stroke-dashoffset', ln._len); ln.style.animation = 'draw 600ms ease-out forwards'; }
        });
        if (mini.outline) view.highlight(mini.outline, []);
      }, (order.length + k0 + 0.5) * step));
    }
    var inner = h('div', { class: 'sheet-inner rules-sheet', role: 'dialog', 'aria-label': c.name + ' rules' }, [
      h('div', { class: 'rs-head' }, [h('h2', { text: c.name }), h('p', { text: rule.lead + (vi ? ', rule ' + (vi + 1) + ' of 7' : '') })]),
      h('div', { class: 'rs-board' }, [view.svg]),
      h('div', { class: 'rs-text' }, rule.text.map(function (t) { return h('p', { text: t }); })),
      h('div', { class: 'sheet-acts' }, [
        h('button', { class: 'btn', text: 'Watch again', on: { click: function () { Sound.ensure(); play(); } } }),
        h('button', { class: 'btn primary', text: mode === 'play' ? 'Back to the puzzle' : mode === 'atlas' ? 'Play ' + GREEK[Math.max(0, packs[key].findIndex(function (q) { return !store.solved[q.id]; }))] + ' ' + c.gen : 'Begin',
          on: { click: function () {
            store.seen[key] = true; save(); closeSheet();
            if (mode === 'atlas') { var nx = packs[key].filter(function (q) { return !store.solved[q.id]; })[0] || packs[key][0]; location.hash = '#/p/' + nx.id; }
          } } })
      ])
    ]);
    openSheet(inner, function () { timers.forEach(clearTimeout); store.seen[key] = true; save(); });
    play();
  }

  function showSettings() {
    function row(key, label, desc) {
      var id = 'set-' + key;
      var inp = h('input', { type: 'checkbox', id: id, role: 'switch', on: { change: function () {
        S[key] = inp.checked; save();
        if (key === 'sound' && S.sound) Sound.chime(2, 6, 3);
        if (key === 'haptics') buzz(10);
        if (key === 'auto' && cur && !cur.done) { cur.g.setAutoMark(S.auto); after(-1, true); }
        if (key === 'timer') updateClock();
      } } });
      inp.checked = !!S[key];
      return h('label', { class: 'set-row', for: id }, [h('span', { class: 'set-txt' }, [h('span', { class: 'set-l', text: label }), h('span', { class: 'set-d', text: desc })]), inp, h('span', { class: 'switch', 'aria-hidden': 'true' })]);
    }
    var confirmReset = false;
    var resetBtn = h('button', { class: 'btn danger', text: 'Reset all progress', on: { click: function () {
      if (!confirmReset) { confirmReset = true; resetBtn.textContent = 'Tap again to erase all 56 stars'; return; }
      var keep = store.set; store = fresh(); store.set = keep; S = store.set; save(); closeSheet(); location.hash = '#/'; renderHome();
    } } });
    var inner = h('div', { class: 'sheet-inner', role: 'dialog', 'aria-label': 'Settings' }, [
      h('div', { class: 'rs-head row' }, [h('h2', { text: 'Settings' }), h('button', { class: 'icon-btn', 'aria-label': 'Close', html: icon('close'), on: { click: closeSheet } })]),
      row('sound', 'Sound', 'A soft chime for each star, pitched to its row.'),
      row('haptics', 'Haptics', navigator.vibrate ? 'A light tap when you place a star.' : 'Not supported on this device.'),
      row('auto', 'Auto-mark', 'Cross out the cells a star rules out.'),
      row('timer', 'Timer', 'Show the clock while you play.'),
      h('div', { class: 'set-more' }, [
        h('button', { class: 'btn', text: 'Replay the first lesson', on: { click: function () { store.coachDone = false; save(); closeSheet(); location.hash = '#/p/' + packs.tutorial[0].id; if (cur && cur.p.id === packs.tutorial[0].id) { delete store.boards[cur.p.id]; openPuzzle(cur.p.id); } } } }),
        resetBtn
      ])
    ]);
    openSheet(inner);
  }

  // ---------- router ----------
  function route() {
    closeSheet();
    var hs = location.hash.replace(/^#\/?/, '').split('/');
    if (hs[0] === 'p' && hs[1]) openPuzzle(hs[1]);
    else renderHome();
    if (params.get('settings') === '1') showSettings();
    var rk = params.get('rules'); if (rk && RULES[rk]) showRules(rk, 'quiet');
  }
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (cur) { var hl = cur.hint; cur.fig = null; renderPuzzle(); if (hl) doHint(); } }, 150); });
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () {
    if (!cur || cur.done) return;
    if (document.hidden) { persist(); cur.running = false; } else { cur.t0 = performance.now(); cur.running = true; }
  });

  Promise.all(ORDER.map(function (k) {
    return fetch('../../packs/' + k + '.json').then(function (r) { return r.json(); }).then(function (d) {
      packs[k] = d.puzzles; d.puzzles.forEach(function (p) { byId[p.id] = p; });
    });
  })).then(function () {
    if (params.get('demo')) {
      var k = +params.get('demo');
      ORDER.forEach(function (key, vi) { packs[key].slice(0, Math.max(0, k - vi * 2)).forEach(function (p) { store.solved[p.id] = store.solved[p.id] || { best: 60000 + p.size * 9000 }; }); });
      store.coachDone = true;
    }
    if (params.get('fresh')) store.fresh = params.get('fresh');
    // First launch with no destination: straight into the first star, with the lesson.
    if (!location.hash && !store.coachDone && !totalSolved() && !location.search) history.replaceState(null, '', '#/p/' + packs.tutorial[0].id);
    route();
  }).catch(function (e) { app.textContent = 'Could not load the puzzle packs.'; console.error(e); });
})();
