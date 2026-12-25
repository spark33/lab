/* Fixed Stars / Ink: screens, board drawing, input, sound, solve moment. Plain JS, no build. */
(function () {
  'use strict';
  var R = window.FSRules, G = window.InkGame;
  var EMPTY = R.EMPTY, DOT = R.DOT, STAR = R.STAR, DOUBLE = R.DOUBLE;
  var SVGNS = 'http://www.w3.org/2000/svg', INK = '#141414', PAPER = '#ffffff';
  var params = new URLSearchParams(location.search);
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the seven packs ----------
  var VARIANTS = [
    { key: 'tutorial', name: 'Basics', color: '#2850E0', on: '#fff',
      rule: 'One star in every row, column and region.', hint: 'One star in every row, column and region. Stars never touch.' },
    { key: 'nearsight', name: 'Nearsight', color: '#E2432A', on: '#fff',
      rule: 'Arrows point to the nearest star in their row or column.', hint: 'Each arrow points to the nearest star in its row or column.' },
    { key: 'binary', name: 'Binary', color: '#0F8A55', on: '#fff',
      rule: 'No regions. Each dot sits halfway between two stars.', hint: 'No regions. Each dot sits halfway between two stars.' },
    { key: 'wraparound', name: 'Wraparound', color: '#CC2F7A', on: '#fff',
      rule: 'The edges connect. Regions and stars cross them.', hint: 'The edges connect. Stars across an edge touch.' },
    { key: 'starlight', name: 'Starlight', color: '#B77F00', on: '#fff',
      rule: 'No regions. Planets show which sides face a star.', hint: 'A lit side faces a star in that line; a dark side faces none.' },
    { key: 'doubles', name: 'Doubles', color: '#7B3FC4', on: '#fff',
      rule: 'Two stars per row, column and region. A cell can hold two.', hint: 'Two per row, column and region. Hold a cell for a double.' },
    { key: 'gravity', name: 'Gravity', color: '#0A7C8C', on: '#fff',
      rule: 'Numbers add up the pull of the nearest stars.', hint: 'Each number: 4 per star next to it, 2 two away, 1 three away.' }
  ];
  function V(key) { for (var i = 0; i < VARIANTS.length; i++) if (VARIANTS[i].key === key) return VARIANTS[i]; }
  var QUADS = [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]];
  // Rule cards: tiny boards you finish by tapping. targets: [cell, value].
  var CARDS = {
    tutorial: { mini: { size: 4, regions: QUADS, clues: {} }, steps: [
      { text: 'One star in every row, every column and every outlined region. Stamp the missing one.', given: [1, 7, 8], targets: [[14, STAR]] },
      { text: 'Stars never touch, not even at a corner. Find the other three.', given: [7], targets: [[1, STAR], [8, STAR], [14, STAR]] }] },
    nearsight: { mini: { size: 4, regions: QUADS, clues: { arrows: [{ r: 2, c: 2, dirs: ['down'] }] } }, steps: [
      { text: 'An arrow points to the nearest star in its row or its column. Arrow cells never hold a star. Finish the board.', given: [1, 7], targets: [[8, STAR], [14, STAR]] }] },
    binary: { mini: { size: 4, regions: null, clues: { dots: [{ R: 3, C: 3 }] } }, steps: [
      { text: 'No regions here. Each dot sits exactly halfway between two stars. Find the pair this dot sits between.', given: [1, 14], targets: [[7, STAR], [8, STAR]] }] },
    wraparound: { mini: { size: 5, torus: true, regions: [[0,1,1,2,2],[1,1,1,2,2],[2,2,1,2,2],[0,3,2,2,2],[0,4,4,4,0]], clues: {} }, steps: [
      { text: 'The edges connect: left meets right, top meets bottom. A region can carry on across an edge. Stamp the last two stars.', given: [7, 14, 16], targets: [[0, STAR], [23, STAR]] }] },
    starlight: { mini: { size: 5, regions: null, clues: { planets: [{ r: 0, c: 3, lit: ['left'] }, { r: 1, c: 3, lit: ['down', 'left'] }] } }, steps: [
      { text: 'No regions. A planet’s lit side faces a star in its row or column; a dark side faces none. Stamp the last two.', given: [7, 14, 16], targets: [[0, STAR], [23, STAR]] }] },
    doubles: { mini: { size: 6, variant: 'doubles', regions: [[0,0,1,1,2,2],[0,0,1,2,2,2],[0,0,1,1,2,2],[4,4,4,3,3,3],[4,4,4,5,3,3],[4,4,5,5,5,5]], clues: {} }, steps: [
      { text: 'Two stars in every row, column and region. A double counts as two. This bottom-left area needs both its stars in one cell: tap it.', given: [0, 2, 12, 14], doubles: [10, 23, 33], targets: [[25, DOUBLE]] }] },
    gravity: { mini: { size: 4, regions: QUADS, clues: { gravity: [{ r: 3, c: 3, v: 6 }] } }, steps: [
      { text: 'A number adds up the nearest star in each of 8 directions: 4 if next to it, 2 if two away, 1 if three. This 6 is 4 + 2. Finish it.', given: [1, 7], targets: [[8, STAR], [14, STAR]] }] }
  };
  Object.keys(CARDS).forEach(function (k) { var m = CARDS[k].mini; m.id = 'card-' + k; m.variant = m.variant || k; m.torus = !!m.torus; });

  // ---------- storage ----------
  var LS = 'fixedstars.ink.v1', store;
  function fresh() { return { solved: {}, best: {}, boards: {}, seen: {}, daily: {}, started: false, last: null,
    settings: { sound: true, haptics: true, autoCross: false, order: 'cross', timer: true } }; }
  try { store = JSON.parse(localStorage.getItem(LS)) || fresh(); } catch (e) { store = fresh(); }
  var def = fresh(); Object.keys(def).forEach(function (k) { if (store[k] === undefined) store[k] = def[k]; });
  Object.keys(def.settings).forEach(function (k) { if (store.settings[k] === undefined) store.settings[k] = def.settings[k]; });
  if (params.get('reset') === '1') store = fresh();
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }
  var S = function () { return store.settings; };

  var packs = {}, byId = {};
  function solvedCount(key) { return (packs[key] || []).filter(function (p) { return store.solved[p.id]; }).length; }
  function unlocked(vi) { return vi === 0 || params.get('unlock') === 'all' || solvedCount(VARIANTS[vi - 1].key) >= 4; }
  function puzzleName(p) { return V(p.variant).name + ' No. ' + (packs[p.variant].indexOf(p) + 1); }

  function todayKey() {
    if (/^\d{4}-\d{2}-\d{2}$/.test(params.get('today') || '')) return params.get('today');
    var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayPuzzle() { var d = G.dailyFor(todayKey()); return packs[d.variant][d.index]; }
  var WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKNOTE = ['Monday is gentle. The week gets harder.', 'Tuesday: arrows.', 'Wednesday: no regions, only dots.',
    'Thursday: the edges wrap.', 'Friday: planets and light.', 'Saturday: two of everything.', 'Sunday is the big one.'];
  function dateLine(key) {
    var a = key.split('-').map(Number), wd = G.dailyFor(key).weekday;
    return WEEKDAYS[wd] + ' ' + a[2] + ' ' + MONTHS[a[1] - 1];
  }

  // ---------- dom helpers ----------
  var app = document.getElementById('app'), sheet = document.getElementById('sheet'), scrim = document.getElementById('scrim');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (k === 'style' && typeof attrs[k] === 'object') Object.keys(attrs[k]).forEach(function (q) { el.style.setProperty(q, attrs[k][q]); });
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function s(tag, attrs, kids) {
    var el = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) el.appendChild(c); });
    return el;
  }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2000);
  }

  // Icons: 24-unit grid, 2px round strokes, drawn as one set.
  var ICONS = {
    back: 'M15 5l-7 7 7 7',
    undo: 'M9 7L4.5 11.5 9 16M5 11.5h9.5a5 5 0 010 10H12',
    redo: 'M15 7l4.5 4.5L15 16M19 11.5H9.5a5 5 0 000 10H12',
    hint: 'M9.5 18.5h5M10 21.5h4M12 2.5a6.5 6.5 0 00-3.8 11.8c.6.5.8 1.1.8 1.8v.4h6v-.4c0-.7.3-1.3.8-1.8A6.5 6.5 0 0012 2.5z',
    restart: 'M4.5 12a7.5 7.5 0 102.2-5.3M4.5 3.5v3.7h3.7',
    gear: 'M12 8.8a3.2 3.2 0 110 6.4 3.2 3.2 0 010-6.4zM12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7',
    book: 'M4 5.5c2.7-1.3 5.3-1.3 8 0v14c-2.7-1.3-5.3-1.3-8 0zM12 5.5c2.7-1.3 5.3-1.3 8 0v14c-2.7-1.3-5.3-1.3-8 0z',
    share: 'M12 3.5v11M7.5 8L12 3.5 16.5 8M5 12.5v7h14v-7',
    close: 'M6 6l12 12M18 6L6 18',
    lock: 'M7 11V8a5 5 0 0110 0v3M5.5 11h13v9.5h-13z'
  };
  function icon(name) {
    return s('svg', { viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true', class: 'icon' },
      [s('path', { d: ICONS[name], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
  }
  function iconBtn(name, label, fn, cls) {
    return h('button', { class: 'icon-btn ' + (cls || ''), 'aria-label': label, title: label, on: { click: fn } }, [icon(name)]);
  }

  // ---------- sound (soft WebAudio synth, silent until the first tap) ----------
  var ac = null, unlockedAudio = false;
  function audio() {
    if (!S().sound || !unlockedAudio) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  document.addEventListener('pointerdown', function () { unlockedAudio = true; }, { capture: true, once: true });
  document.addEventListener('keydown', function () { unlockedAudio = true; }, { capture: true, once: true });
  function env(a, g, t, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function thump(when, pitch) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(pitch || 190, t); o.frequency.exponentialRampToValueAtTime((pitch || 190) * 0.5, t + 0.09);
    env(a, g, t, 0.22, 0.12); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.14);
    noise(when, 0.03, 0.07, 1400, 'lowpass');
  }
  var nbuf = null;
  function noise(when, dur, peak, freq, type) {
    var a = audio(); if (!a) return;
    if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 0.2, a.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = a.currentTime + (when || 0), src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = nbuf; f.type = type || 'bandpass'; f.frequency.value = freq || 3000;
    env(a, g, t, peak || 0.05, dur || 0.04); src.connect(f).connect(g).connect(a.destination); src.start(t); src.stop(t + (dur || 0.04) + 0.02);
  }
  function note(freq, when, dur, peak) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle'; o.frequency.value = freq; env(a, g, t, peak || 0.05, dur || 0.3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + (dur || 0.3) + 0.05);
  }
  var sfx = {
    stamp: function () { thump(0, 190); },
    double: function () { thump(0, 190); thump(0.07, 160); },
    cross: function () { noise(0, 0.035, 0.05, 3200, 'bandpass'); },
    erase: function () { noise(0, 0.03, 0.03, 5000, 'highpass'); },
    conflict: function () { note(330, 0, 0.16, 0.045); note(262, 0.09, 0.22, 0.045); },
    hint: function () { note(660, 0, 0.18, 0.03); },
    press: function (n, step) { for (var r = 0; r < n; r++) thump(r * step / 1000, 150 + r * 6); },
    done: function (at) { [523.25, 659.25, 783.99].forEach(function (f, k) { note(f, at + k * 0.06, 0.6, 0.035); }); }
  };
  function buzz(pattern) { if (S().haptics && navigator.vibrate) try { navigator.vibrate(pattern); } catch (e) {} }

  // ---------- board drawing ----------
  var uid = 0;
  function starPath(cx, cy, r1, rot) {
    var pts = [], r2 = r1 * 0.46, a0 = -Math.PI / 2 + (rot || 0);
    for (var i = 0; i < 10; i++) {
      var a = a0 + i * Math.PI / 5, rr = i % 2 ? r2 : r1;
      pts.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function jit(i, k) { var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }   // stable -0.5..0.5
  function crossPath(x, y, a, i) {
    var j = a * 0.16;
    return 'M' + (x - a + jit(i, 1) * j) + ',' + (y - a + jit(i, 2) * j) + 'Q' + (x + jit(i, 3) * j * 2) + ',' + (y + jit(i, 4) * j * 2) + ' ' + (x + a + jit(i, 5) * j) + ',' + (y + a + jit(i, 6) * j) +
      'M' + (x + a + jit(i, 7) * j) + ',' + (y - a + jit(i, 8) * j) + 'Q' + (x + jit(i, 9) * j * 2) + ',' + (y + jit(i, 10) * j * 2) + ' ' + (x - a + jit(i, 11) * j) + ',' + (y + a + jit(i, 12) * j);
  }
  function edgesOf(set, n, cell) {   // outline of a set of cells
    var d = '';
    Object.keys(set).forEach(function (k) {
      var i = +k, r = Math.floor(i / n), c = i % n, x = c * cell, y = r * cell;
      if (r === 0 || !set[i - n]) d += 'M' + x + ',' + y + 'h' + cell;
      if (r === n - 1 || !set[i + n]) d += 'M' + x + ',' + (y + cell) + 'h' + cell;
      if (c === 0 || !set[i - 1]) d += 'M' + x + ',' + y + 'v' + cell;
      if (c === n - 1 || !set[i + 1]) d += 'M' + (x + cell) + ',' + y + 'v' + cell;
    });
    return d;
  }
  function doneRegions(p, board, info) {
    var out = {}; if (!p.regions) return out;
    var n = p.size, K = R.perUnit(p), sum = {}, bad = {};
    for (var i = 0; i < n * n; i++) {
      var g = p.regions[Math.floor(i / n)][i % n];
      sum[g] = (sum[g] || 0) + R.weight(board[i]);
      if (info.conflicts[i]) bad[g] = true;
    }
    Object.keys(sum).forEach(function (g) { if (sum[g] === K && !bad[g]) out[g] = true; });
    return out;
  }

  // opts: info, color, print, anim ('print' | null), fresh {i:true}, freshX {i:true}, hl {cells,target}, cursor, prevDone, thin
  function drawBoard(p, board, size, opts) {
    opts = opts || {};
    var n = p.size, cell = size / n, pad = p.torus ? Math.max(6, Math.round(cell * 0.2)) : 2, col = opts.color || INK;
    var info = opts.info || { conflicts: {}, badClues: {} }, blocks = R.blockMap(p), clues = R.clueMap(p), id = 'b' + (++uid);
    var thick = opts.thin ? Math.max(1.5, cell * 0.07) : Math.max(3, Math.round(cell * 0.075 * 2) / 2), thin = opts.thin ? 0.75 : 1;
    var svg = s('svg', { width: size + pad * 2, height: size + pad * 2, viewBox: (-pad) + ' ' + (-pad) + ' ' + (size + pad * 2) + ' ' + (size + pad * 2),
      class: 'board' + (opts.print ? ' printed' : ''), role: 'img', 'aria-label': opts.label || (n + ' by ' + n + ' board') });
    var defs = s('defs');
    var pat = s('pattern', { id: id + 'h', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      [s('rect', { width: 6, height: 6, fill: PAPER }), s('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: INK, 'stroke-width': 2.2, 'stroke-opacity': 0.55 })]);
    defs.appendChild(pat); svg.appendChild(defs);
    svg.appendChild(s('rect', { x: 0, y: 0, width: size, height: size, fill: PAPER }));
    var done = opts.print ? {} : doneRegions(p, board, info);
    // completed regions soak up a little of the pack colour
    if (p.regions && !opts.print) {
      for (var i = 0; i < n * n; i++) {
        var g = p.regions[Math.floor(i / n)][i % n];
        if (done[g]) svg.appendChild(s('rect', { x: (i % n) * cell, y: Math.floor(i / n) * cell, width: cell, height: cell, fill: col,
          class: 'soak' + (opts.prevDone && !opts.prevDone[g] ? ' soak-new' : '') }));
      }
    }
    if (opts.print) {   // press run: each row inked left to right
      for (var r0 = 0; r0 < n; r0++) {
        svg.appendChild(s('rect', { x: 0, y: r0 * cell - 0.5, width: size, height: cell + 1, fill: col, class: opts.anim ? 'roll' : '',
          style: opts.anim ? 'animation-delay:' + (r0 * opts.step) + 'ms' : '' }));
      }
    }
    if (opts.hl) {
      opts.hl.cells.forEach(function (i) {
        svg.appendChild(s('rect', { x: (i % n) * cell, y: Math.floor(i / n) * cell, width: cell, height: cell, fill: col, class: 'hl-fill' + (opts.hl.still ? ' still' : '') }));
      });
    }
    for (var b = 0; b < n * n; b++) {
      var x0 = (b % n) * cell, y0 = Math.floor(b / n) * cell;
      if (blocks[b] !== undefined) svg.appendChild(s('rect', { x: x0, y: y0, width: cell, height: cell, fill: opts.print ? PAPER : '#F1F1F1' }));
      if (!opts.print && (info.conflicts[b] || info.badClues[b])) svg.appendChild(s('rect', { x: x0, y: y0, width: cell, height: cell, fill: 'url(#' + id + 'h)', class: 'hatch' }));
    }
    var gridCol = opts.print ? 'rgba(255,255,255,.35)' : '#CFCFCF';
    for (var k = 1; k < n; k++) {
      svg.appendChild(s('line', { x1: k * cell, y1: 0, x2: k * cell, y2: size, stroke: gridCol, 'stroke-width': thin }));
      svg.appendChild(s('line', { x1: 0, y1: k * cell, x2: size, y2: k * cell, stroke: gridCol, 'stroke-width': thin }));
    }
    var reg = p.regions, rd = '';
    if (reg) {
      for (var r2 = 0; r2 < n; r2++) for (var c2 = 0; c2 < n; c2++) {
        if (c2 < n - 1 && reg[r2][c2] !== reg[r2][c2 + 1]) rd += 'M' + (c2 + 1) * cell + ',' + r2 * cell + 'v' + cell;
        if (r2 < n - 1 && reg[r2][c2] !== reg[r2 + 1][c2]) rd += 'M' + c2 * cell + ',' + (r2 + 1) * cell + 'h' + cell;
      }
      if (rd) svg.appendChild(s('path', { d: rd, stroke: INK, 'stroke-width': thick, 'stroke-linecap': 'square', fill: 'none' }));
    }
    // frame (Wraparound: where a region crosses the seam the frame opens into a dashed line with a notch)
    if (!p.torus || !reg) svg.appendChild(s('rect', { x: 0, y: 0, width: size, height: size, fill: 'none', stroke: INK, 'stroke-width': thick }));
    else {
      var solid = '', dash = '', notch = '', nl = pad * 0.95;
      for (var j = 0; j < n; j++) {
        var a0 = j * cell, mid = (j + 0.5) * cell;
        if (reg[0][j] === reg[n - 1][j]) { dash += 'M' + a0 + ',0h' + cell + 'M' + a0 + ',' + size + 'h' + cell; notch += 'M' + mid + ',0v' + (-nl) + 'M' + mid + ',' + size + 'v' + nl; }
        else solid += 'M' + a0 + ',0h' + cell + 'M' + a0 + ',' + size + 'h' + cell;
        if (reg[j][0] === reg[j][n - 1]) { dash += 'M0,' + a0 + 'v' + cell + 'M' + size + ',' + a0 + 'v' + cell; notch += 'M0,' + mid + 'h' + (-nl) + 'M' + size + ',' + mid + 'h' + nl; }
        else solid += 'M0,' + a0 + 'v' + cell + 'M' + size + ',' + a0 + 'v' + cell;
      }
      svg.appendChild(s('path', { d: solid, stroke: INK, 'stroke-width': thick, 'stroke-linecap': 'square', fill: 'none' }));
      svg.appendChild(s('path', { d: dash, stroke: INK, 'stroke-width': Math.max(1.5, thick * 0.45), 'stroke-dasharray': (cell / 8) + ' ' + (cell / 8), fill: 'none' }));
      svg.appendChild(s('path', { d: notch, stroke: opts.print ? col : INK, 'stroke-width': Math.max(2, thick * 0.7), fill: 'none' }));
    }
    var clueCol = function (key) { return info.badClues[key] ? INK : INK; };
    // Nearsight arrows
    Object.keys(clues).forEach(function (key) {
      var ci = +key, r = Math.floor(ci / n), c = ci % n, cx = (c + 0.5) * cell, cy = (r + 0.5) * cell, dirs = clues[ci], hd = cell * 0.13;
      dirs.forEach(function (d) {
        var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d], sx, sy, ex, ey, L = cell * 0.3;
        if (dirs.length === 1) { sx = cx - v[0] * L; sy = cy - v[1] * L; ex = cx + v[0] * L; ey = cy + v[1] * L; }
        else {
          var o = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dirs[0] === d ? dirs[1] : dirs[0]];
          var ox = cx - o[0] * cell * 0.2, oy = cy - o[1] * cell * 0.2;
          sx = ox - v[0] * cell * 0.1; sy = oy - v[1] * cell * 0.1; ex = ox + v[0] * cell * 0.3; ey = oy + v[1] * cell * 0.3;
        }
        var px = -v[1], py = v[0];
        svg.appendChild(s('path', { d: 'M' + sx + ',' + sy + 'L' + ex + ',' + ey + 'M' + (ex - v[0] * hd + px * hd) + ',' + (ey - v[1] * hd + py * hd) + 'L' + ex + ',' + ey + 'L' + (ex - v[0] * hd - px * hd) + ',' + (ey - v[1] * hd - py * hd),
          fill: 'none', stroke: clueCol(ci), 'stroke-width': Math.max(2, cell * 0.07), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      });
    });
    // Starlight planets: ring; a lit side gets a heavy ray. A broken planet gets a second ring.
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      var cx = (q.c + 0.5) * cell, cy = (q.r + 0.5) * cell, bad = info.badClues[q.r * n + q.c];
      svg.appendChild(s('circle', { cx: cx, cy: cy, r: cell * 0.19, fill: PAPER, stroke: INK, 'stroke-width': Math.max(1.75, cell * 0.05) }));
      if (bad) svg.appendChild(s('circle', { cx: cx, cy: cy, r: cell * 0.08, fill: INK }));
      q.lit.forEach(function (side) {
        var v = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }[side], a = cell * 0.28, z = cell * 0.46;
        svg.appendChild(s('line', { x1: cx + a * v[0], y1: cy + a * v[1], x2: cx + z * v[0], y2: cy + z * v[1], stroke: INK, 'stroke-width': Math.max(3, cell * 0.085) }));
      });
    });
    // Gravity numbers
    ((p.clues && p.clues.gravity) || []).forEach(function (g) {
      var bad = info.badClues[g.r * n + g.c];
      var t = s('text', { x: (g.c + 0.5) * cell, y: (g.r + 0.53) * cell, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': Math.round(cell * (bad ? 0.44 : 0.5)), class: 'num', fill: INK });
      t.textContent = String(g.v);
      if (bad) svg.appendChild(s('rect', { x: g.c * cell + cell * 0.14, y: g.r * cell + cell * 0.14, width: cell * 0.72, height: cell * 0.72, fill: PAPER, stroke: INK, 'stroke-width': 2 }));
      svg.appendChild(t);
    });
    // marks and stars
    var centreDot = {};
    ((p.clues && p.clues.dots) || []).forEach(function (d) { if (d.R % 2 === 0 && d.C % 2 === 0) centreDot[(d.R / 2) * n + d.C / 2] = true; });
    var starFill = opts.print ? '#fff' : col;
    for (var m = 0; m < n * n; m++) {
      var rr = Math.floor(m / n), cc = m % n, x = (cc + 0.5) * cell, y = (rr + 0.5) * cell, rot = jit(m, 20) * 0.16;
      var delay = opts.anim ? 'animation-delay:' + (rr * opts.step + opts.step * 1.4) + 'ms' : '';
      if (board[m] === DOT && !opts.print) {
        svg.appendChild(s('path', { d: crossPath(x, y, cell * (centreDot[m] ? 0.26 : 0.16), m), fill: 'none', stroke: '#8A8A8A', 'stroke-width': Math.max(1.6, cell * 0.05),
          'stroke-linecap': 'round', class: 'cross' + (opts.freshX && opts.freshX[m] ? ' cross-new' : ''), pathLength: 2 }));
      } else if (board[m] === STAR || board[m] === DOUBLE) {
        var bad2 = !opts.print && info.conflicts[m];
        var gEl = s('g', { class: 'st' + (opts.fresh && opts.fresh[m] ? ' stamp' : '') + (opts.anim ? ' restamp' : ''), style: delay });
        var paths = board[m] === STAR ? [[x, y + cell * 0.02, cell * 0.36]] : [[x + cell * 0.13, y - cell * 0.11, cell * 0.29], [x - cell * 0.11, y + cell * 0.12, cell * 0.29]];
        if (opts.fresh && opts.fresh[m]) gEl.appendChild(s('path', { d: starPath(paths[0][0], paths[0][1], paths[0][2], rot), fill: col, class: 'spread' }));
        if (opts.anim) paths.forEach(function (q) { svg.appendChild(s('path', { d: starPath(q[0], q[1], q[2], rot), fill: col })); });   // the inked star, until the press reaches its row
        paths.forEach(function (q, qi) {
          var a = { d: starPath(q[0], q[1], q[2], rot) };
          if (bad2) { a.fill = PAPER; a.stroke = INK; a['stroke-width'] = Math.max(2, cell * 0.06); a['stroke-linejoin'] = 'round'; }
          else { a.fill = starFill; if (qi === 1) { a.stroke = opts.print ? col : PAPER; a['stroke-width'] = Math.max(1.5, cell * 0.05); a['paint-order'] = 'stroke'; a['stroke-linejoin'] = 'round'; } }
          gEl.appendChild(s('path', a));
        });
        svg.appendChild(gEl);
      }
    }
    // Binary dots, drawn last (doubled coordinates).
    ((p.clues && p.clues.dots) || []).forEach(function (d, k) {
      var x = (d.C / 2 + 0.5) * cell, y = (d.R / 2 + 0.5) * cell, bad = info.badClues['d' + k];
      var rdot = Math.max(4, cell * 0.13), onStar = d.R % 2 === 0 && d.C % 2 === 0 && R.weight(board[(d.R / 2) * n + d.C / 2]);
      if (onStar) svg.appendChild(s('circle', { cx: x, cy: y, r: rdot * 0.75, fill: PAPER, stroke: INK, 'stroke-width': Math.max(1.5, rdot * 0.4) }));
      else svg.appendChild(s('circle', { cx: x, cy: y, r: rdot, fill: INK, stroke: PAPER, 'stroke-width': Math.max(1.2, cell * 0.03) }));
      if (bad) svg.appendChild(s('circle', { cx: x, cy: y, r: rdot * 1.75, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '3 2.5' }));
    });
    if (opts.hl) {
      var set = {}; opts.hl.cells.forEach(function (i) { set[i] = true; });
      svg.appendChild(s('path', { d: edgesOf(set, n, cell), stroke: col, 'stroke-width': Math.max(3, thick * 1.1), fill: 'none', 'stroke-linecap': 'square', class: 'hl-edge' + (opts.hl.still ? ' still' : '') }));
      if (opts.hl.target != null) {
        var t2 = opts.hl.target;
        svg.appendChild(s('circle', { cx: (t2 % n + 0.5) * cell, cy: (Math.floor(t2 / n) + 0.5) * cell, r: cell * 0.36, fill: 'none', stroke: col,
          'stroke-width': Math.max(2.5, cell * 0.06), 'stroke-dasharray': (cell * 0.12) + ' ' + (cell * 0.09), class: 'hl-target' + (opts.hl.still ? ' still' : '') }));
      }
    }
    if (opts.cursor != null && opts.cursor >= 0) {
      var cu = opts.cursor;
      svg.appendChild(s('rect', { x: (cu % n) * cell + 3, y: Math.floor(cu / n) * cell + 3, width: cell - 6, height: cell - 6, fill: 'none', stroke: col, 'stroke-width': 3, rx: 2 }));
    }
    return { svg: svg, pad: pad, cell: cell, size: size };
  }

  // ---------- home ----------
  var timerT = null, cur = null, keyHandler = null;
  function leavePuzzle() {
    if (cur) { pauseClock(); persist(); }
    cur = null; clearInterval(timerT); timerT = null;
  }
  function weekStrip() {
    var key = todayKey(), num = G.dayNumber(key), wd = G.dailyFor(key).weekday, ol = h('ol', { class: 'week', 'aria-label': 'This week' });
    for (var k = 0; k < 7; k++) {
      var dk = G.keyOfDay(num - wd + k), done = !!store.daily[dk], isToday = k === wd, future = k > wd;
      ol.appendChild(h('li', { class: (done ? 'done' : '') + (isToday ? ' is-today' : '') + (future ? ' future' : ''),
        style: { '--c': V(G.WEEK[k]).color }, 'aria-label': WEEKDAYS[k] + (done ? ', solved' : '') },
        [h('span', { class: 'sq' }), h('span', { class: 'wd', text: WEEKDAYS[k][0] })]));
    }
    return ol;
  }
  function renderHome() {
    leavePuzzle();
    app.className = 'screen-home';
    app.innerHTML = '';
    var key = todayKey(), tp = todayPuzzle(), tv = V(tp.variant), done = store.daily[key];
    var mast = h('header', { class: 'mast' }, [
      h('div', null, [h('h1', { text: 'Fixed Stars' }), h('p', { class: 'date', text: dateLine(key) })]),
      iconBtn('gear', 'Settings', openSettings)
    ]);
    var thumb = drawBoard(tp, done ? R.solutionBoard(tp) : new Array(tp.size * tp.size).fill(EMPTY), 132, { color: tv.color, print: !!done, thin: true, label: 'Today’s board' }).svg;
    var st = G.streak(store.daily, key);
    var today = h('section', { class: 'today', style: { '--c': tv.color, '--on': tv.on } }, [
      h('div', { class: 'today-text' }, [
        h('h2', { text: done ? 'Done for today' : 'Today’s puzzle' }),
        h('p', { class: 'today-name', text: puzzleName(tp) + ', ' + tp.size + '×' + tp.size }),
        h('p', { class: 'today-note', text: done ? 'Solved in ' + G.fmtTime(done.ms) + '. A new one at midnight.' : WEEKNOTE[G.dailyFor(key).weekday] }),
        h('div', { class: 'today-actions' }, done ? [
          h('button', { class: 'btn on', on: { click: function () { shareDaily(); } } }, [icon('share'), 'Share']),
          h('button', { class: 'btn ghost-on', text: 'See it', on: { click: function () { go('#/today'); } } })
        ] : [h('button', { class: 'btn on', text: store.boards['today:' + key] ? 'Continue' : 'Play', on: { click: function () { go('#/today'); } } })])
      ]),
      h('div', { class: 'today-thumb' }, [thumb])
    ]);
    var streak = h('section', { class: 'streak' }, [
      h('p', { class: 'streak-num' }, [h('b', { text: String(st) }), ' day streak']),
      weekStrip()
    ]);
    var col1 = h('div', { class: 'col col-a' }, [mast, today, streak]);
    var last = store.last && byId[store.last];
    if (last && !store.solved[last.id] && store.boards[last.id]) {
      col1.appendChild(h('button', { class: 'resume', style: { '--c': V(last.variant).color }, on: { click: function () { go('#/p/' + last.id); } } }, [
        h('span', { class: 'resume-k', text: 'Continue' }), h('span', { class: 'resume-v', text: puzzleName(last) })]));
    }
    var list = h('ul', { class: 'packs' });
    VARIANTS.forEach(function (v, vi) {
      var open = unlocked(vi), n = solvedCount(v.key);
      var bar = h('span', { class: 'bar8', 'aria-hidden': 'true' });
      for (var k = 0; k < 8; k++) bar.appendChild(h('i', { class: k < n ? 'on' : '' }));
      var sw = h('span', { class: 'swatch' + (open ? '' : ' locked') });
      if (open) sw.appendChild(s('svg', { viewBox: '0 0 24 24', width: 22, height: 22 }, [s('path', { d: starPath(12, 12.6, 10, 0), fill: '#fff' })]));
      else sw.appendChild(icon('lock'));
      list.appendChild(h('li', null, [h('button', { class: 'pack' + (open ? '' : ' is-locked'), style: { '--c': v.color },
        on: { click: function () {
          if (open) go('#/v/' + v.key);
          else toast('Solve ' + (4 - solvedCount(VARIANTS[vi - 1].key)) + ' more ' + VARIANTS[vi - 1].name + ' to open ' + v.name + '.');
        } } }, [
        sw,
        h('span', { class: 'pack-text' }, [h('span', { class: 'pack-name', text: v.name }),
          h('span', { class: 'pack-rule', text: open ? v.rule : 'Opens after 4 ' + VARIANTS[vi - 1].name + ' solves.' })]),
        h('span', { class: 'pack-prog' }, [h('span', { class: 'pack-count', text: n + '/8' }), bar])
      ])]));
    });
    var col2 = h('div', { class: 'col col-b' }, [h('h2', { class: 'sect', text: 'Packs' }), list,
      h('p', { class: 'foot', text: 'Seven ways to bend Star Battle. Each pack opens the next. Progress stays in this browser.' })]);
    app.appendChild(h('div', { class: 'home' }, [col1, col2]));
  }

  // ---------- pack (level select) ----------
  function renderPack(key) {
    leavePuzzle();
    var v = V(key), vi = VARIANTS.indexOf(v); if (!v || !unlocked(vi)) return go('#/');
    app.className = 'screen-pack';
    app.innerHTML = '';
    var grid = h('ol', { class: 'tiles' });
    packs[key].forEach(function (p, i) {
      var solved = !!store.solved[p.id], saved = store.boards[p.id], started = !solved && saved && saved.b.some(function (x) { return x; });
      var th = drawBoard(p, solved ? R.solutionBoard(p) : new Array(p.size * p.size).fill(EMPTY), 120, { color: v.color, print: solved, thin: true }).svg;
      grid.appendChild(h('li', null, [h('button', { class: 'tile' + (solved ? ' solved' : '') + (started ? ' started' : ''),
        'aria-label': v.name + ' ' + (i + 1) + (solved ? ', solved' : started ? ', started' : ''), on: { click: function () { go('#/p/' + p.id); } } }, [
        h('span', { class: 'tile-board' }, [th]),
        h('span', { class: 'tile-meta' }, [h('b', { text: 'No. ' + (i + 1) }),
          h('span', { text: solved && store.best[p.id] ? G.fmtTime(store.best[p.id]) : started ? 'Started' : p.size + '×' + p.size })])
      ])]));
    });
    app.appendChild(h('div', { class: 'pack-screen', style: { '--c': v.color } }, [
      h('div', { class: 'topbar' }, [iconBtn('back', 'Home', function () { go('#/'); }), h('span'),
        iconBtn('book', 'How ' + v.name + ' works', function () { openCard(key, false); })]),
      h('header', { class: 'pack-head' }, [h('h1', { text: v.name }), h('p', { class: 'pack-rule', text: v.rule }),
        h('p', { class: 'pack-count', text: solvedCount(key) + ' of 8 solved' })]),
      grid
    ]));
  }

  // ---------- puzzle ----------
  function parseCells(str, n) {
    return (str || '').split(',').filter(Boolean).map(function (t) { var a = t.split('.'); return (+a[0]) * n + (+a[1]); });
  }
  function openPuzzle(p, daily) {
    leavePuzzle();
    var key = daily ? 'today:' + todayKey() : p.id, saved = store.boards[key];
    var g = G.create(p, saved && saved.b);
    if (saved) { g.stampAt = saved.sa || {}; g.seq = saved.sq || 0; }
    var debug = params.get('stars') || params.get('dots') || params.get('doubles');
    if (debug) {
      g.board = new Array(p.size * p.size).fill(EMPTY);
      parseCells(params.get('dots'), p.size).forEach(function (i) { g.board[i] = DOT; });
      parseCells(params.get('stars'), p.size).forEach(function (i) { g.board[i] = STAR; g.stampAt[i] = ++g.seq; });
      parseCells(params.get('doubles'), p.size).forEach(function (i) { g.board[i] = DOUBLE; g.stampAt[i] = ++g.seq; });
    }
    var wasSolved = R.isSolved(p, g.board) && !!(daily ? store.daily[todayKey()] : store.solved[p.id]);
    cur = { p: p, v: V(p.variant), g: g, key: key, daily: daily, elapsed: (saved && saved.e) || 0, t0: null, hints: (saved && saved.h) || 0,
      solved: wasSolved, showSolved: wasSolved, hl: null, hint: null, cursor: -1, prevDone: null, lastConflicts: 0, fresh: {}, freshX: {} };
    if (!daily) { store.last = p.id; }
    store.started = true; save();
    buildPuzzle();
    if (params.get('solve') === '1') {
      cur.g.board.forEach(function (x, i) { if (!R.weight(x)) cur.g.board[i] = EMPTY; });
      var sol = R.solutionBoard(p), order = [];
      sol.forEach(function (x, i) { if (R.weight(x)) order.push(i); });
      order.forEach(function (i) { G.setCell(cur.g, i, sol[i], false); });
      cur.elapsed = cur.elapsed || 134000;
      changed({ kind: 'set' });
      return;
    }
    if (!cur.solved) startClock();
    if (!store.seen[p.variant] && params.get('norule') !== '1') openCard(p.variant, true);
    if (params.get('hint') === '1') setTimeout(doHint, 50);
  }
  function persist() {
    if (!cur) return;
    store.boards[cur.key] = { b: cur.g.board.slice(), e: elapsedNow(), h: cur.hints, sa: cur.g.stampAt, sq: cur.g.seq };
    save();
  }
  function elapsedNow() { return cur.elapsed + (cur.t0 ? Date.now() - cur.t0 : 0); }
  function startClock() { if (!cur.t0 && !cur.solved) cur.t0 = Date.now(); clearInterval(timerT); timerT = setInterval(tickClock, 500); tickClock(); }
  function pauseClock() { if (cur && cur.t0) { cur.elapsed += Date.now() - cur.t0; cur.t0 = null; } }
  function tickClock() { if (!cur || !cur.els) return; cur.els.time.textContent = G.fmtTime(elapsedNow()); }
  document.addEventListener('visibilitychange', function () {
    if (!cur) return;
    if (document.hidden) { pauseClock(); persist(); } else if (!cur.solved) startClock();
  });

  function boardPx(n, torus) {
    var vw = document.documentElement.clientWidth || window.innerWidth, vh = document.documentElement.clientHeight || window.innerHeight;
    var wide = vw >= 1000;
    var w = Math.min(wide ? vw - 420 : vw - 24, wide ? 640 : 560) - (torus ? 16 : 4);
    var hh = vh - (wide ? 130 : vw < 700 ? 250 : 270);
    var px = Math.floor(Math.max(Math.min(w, hh), n * 40));
    return px - (px % n);
  }

  function buildPuzzle() {
    var p = cur.p, v = cur.v;
    app.className = 'screen-puzzle';
    app.innerHTML = '';
    var els = cur.els = {};
    els.time = h('span', { class: 'time', 'aria-label': 'Time' });
    els.count = h('span', { class: 'count' });
    els.boardWrap = h('div', { class: 'board-wrap', tabindex: '0', 'aria-label': puzzleName(p) + ' board. Arrow keys move, space cycles, x crosses, s stars.' });
    els.status = h('div', { class: 'status', 'aria-live': 'polite' });
    els.foot = h('div', { class: 'foot-area' });
    var title = cur.daily ? 'Today' : puzzleName(p);
    var screen = h('div', { class: 'puzzle' + (cur.showSolved ? ' is-solved' : ''), style: { '--c': v.color, '--on': v.on } }, [
      h('div', { class: 'topbar' }, [
        iconBtn('back', 'Back', function () { go(cur && cur.daily ? '#/' : '#/v/' + p.variant); }),
        h('div', { class: 'title' }, [h('span', { class: 'chip' }), h('span', { text: title }), cur.daily ? h('small', { text: puzzleName(p) }) : h('small', { text: p.size + '×' + p.size })]),
        h('div', { class: 'top-right' }, [iconBtn('book', 'Rules', function () { openCard(p.variant, false); }), iconBtn('gear', 'Settings', openSettings)])
      ]),
      h('div', { class: 'meta' }, [els.time, els.count]),
      els.boardWrap, els.status, els.foot
    ]);
    if (!S().timer) els.time.classList.add('hidden');
    app.appendChild(screen);
    attachInput(els.boardWrap);
    update({});
  }

  function coachOn() { return !cur.daily && (cur.p.id === 'tutorial-01' || cur.p.id === 'tutorial-02') && !cur.solved; }

  // Redraw board + status + footer. ev: {fresh, freshX}
  function update(ev) {
    var p = cur.p, v = cur.v, g = cur.g, els = cur.els, info = R.analyse(p, g.board);
    var size = boardPx(p.size, p.torus), hl = cur.hl;
    if (!hl && coachOn() && !cur.showSolved) {
      var ch = G.hint(p, g.board);
      if (ch && (ch.kind === 'single' || ch.kind === 'conflict')) { hl = { cells: ch.cells, target: ch.target, still: true }; cur.coach = ch; } else cur.coach = ch;
    } else cur.coach = null;
    var opts = { info: info, color: v.color, fresh: ev.fresh, freshX: ev.freshX, hl: hl, cursor: cur.cursor, prevDone: cur.prevDone,
      print: cur.showSolved, anim: ev.press ? 'print' : null, step: ev.step, label: puzzleName(p) };
    var d = drawBoard(p, g.board, size, opts);
    cur.drawn = d;
    cur.prevDone = doneRegions(p, g.board, info);
    els.boardWrap.innerHTML = ''; els.boardWrap.appendChild(d.svg);
    els.boardWrap.classList.toggle('done', !!cur.showSolved);
    if (els.boardWrap.parentNode) els.boardWrap.parentNode.classList.toggle('is-solved', !!cur.showSolved);
    var K = info.perUnit, total = p.size * K;
    els.count.textContent = info.starCount + ' of ' + total + ' stars';
    tickClock();
    // status line
    els.status.innerHTML = ''; els.status.className = 'status';
    if (cur.showSolved) { els.status.classList.add('hidden'); }
    else if (cur.hint) {
      els.status.classList.add('is-hint');
      els.status.appendChild(h('p', { text: cur.hint.text }));
      if (cur.hint.action) els.status.appendChild(h('button', { class: 'btn small', text: cur.hint.action, on: { click: applyHint } }));
    } else {
      var why = G.reasonText(info);
      if (why) { els.status.classList.add('is-bad'); els.status.appendChild(h('p', null, [h('b', { text: 'Not quite. ' }), why])); }
      else if (cur.coach) els.status.appendChild(h('p', { text: g.board.some(function (x) { return R.weight(x); }) ? cur.coach.text :
        'Tap a cell twice to stamp a star, once to cross it out. ' + (cur.coach.kind === 'single' ? 'Start with the outlined ' + (cur.coach.cells.length === 1 ? 'one-cell region' : 'area') + '.' : '') }));
      else els.status.appendChild(h('p', { class: 'muted', text: v.hint }));
    }
    // footer: toolbar while playing, results when solved
    els.foot.innerHTML = ''; els.foot.className = 'foot-area' + (cur.showSolved ? ' res' : '');
    if (cur.showSolved) {
      if (!ev.press) els.foot.appendChild(results(false));
    } else {
      var tb = h('div', { class: 'toolbar' }, [
        toolBtn('undo', 'Undo', !g.undo.length, function () { if (G.undo(cur.g)) changed({ kind: 'undo' }); }),
        toolBtn('redo', 'Redo', !g.redo.length, function () { if (G.redo(cur.g)) changed({ kind: 'redo' }); }),
        toolBtn('hint', 'Hint', false, doHint),
        toolBtn('restart', 'Restart', !g.board.some(function (x) { return x; }), function () { if (G.restart(cur.g)) changed({ kind: 'restart' }); })
      ]);
      els.foot.appendChild(tb);
    }
  }
  function toolBtn(ic, label, disabled, fn) {
    return h('button', { class: 'tool', disabled: disabled ? 'disabled' : false, on: { click: fn } }, [icon(ic), h('span', { text: label })]);
  }

  // After any board change.
  function changed(ev) {
    var p = cur.p, g = cur.g;
    cur.hint = null; cur.hl = null;
    var info = R.analyse(p, g.board), nconf = Object.keys(info.conflicts).length + Object.keys(info.badClues).length;
    if (nconf > cur.lastConflicts) { sfx.conflict(); buzz([18, 40, 18]); }
    else if (ev.kind === 'star') { ev.value === DOUBLE ? sfx.double() : sfx.stamp(); buzz(12); }
    else if (ev.kind === 'cross') { sfx.cross(); buzz(4); }
    else if (ev.kind === 'erase') sfx.erase();
    cur.lastConflicts = nconf;
    persist();
    if (R.isSolved(p, g.board) && !cur.solved) return solved();
    var fresh = {}, freshX = {};
    if (ev.kind === 'star') fresh[ev.i] = true;
    (ev.crossed || []).forEach(function (i) { freshX[i] = true; });
    if (ev.kind === 'cross') freshX[ev.i] = true;
    (ev.painted || []).forEach(function (i) { freshX[i] = true; });
    update({ fresh: fresh, freshX: freshX });
  }

  // ---------- the solve moment: a press run ----------
  function solved() {
    var p = cur.p, v = cur.v, n = p.size;
    pauseClock(); clearInterval(timerT);
    cur.solved = true; cur.showSolved = true;
    var ms = cur.elapsed, prevBest = store.best[p.id];
    var vi = VARIANTS.indexOf(v), before = solvedCount(p.variant);
    store.solved[p.id] = true;
    cur.newBest = !prevBest || ms < prevBest;
    if (cur.newBest) store.best[p.id] = ms;
    cur.prevBest = prevBest;
    cur.unlockNote = !cur.unlockShown && before === 3 && vi < VARIANTS.length - 1 && params.get('unlock') !== 'all' ? VARIANTS[vi + 1].name + ' is open.' : '';
    if (cur.daily) store.daily[todayKey()] = { id: p.id, ms: ms, hints: cur.hints, pattern: G.sharePattern(cur.g) };
    persist();
    var step = reduceMotion ? 0 : Math.round(Math.min(110, 640 / n));
    update({ press: true, step: step });
    var total = reduceMotion ? 0 : n * step + step * 1.4 + 360;
    if (!reduceMotion) { sfx.press(n, step); sfx.done(total / 1000 - 0.1); }
    buzz([12, 50, 12, 50, 30]);
    var finished = false;
    function finish() {
      if (finished || !cur || !cur.showSolved) return; finished = true;
      cur.els.boardWrap.querySelectorAll('.roll, .restamp').forEach(function (el) { el.style.animation = 'none'; });
      cur.els.foot.innerHTML = ''; cur.els.foot.appendChild(results(true));
    }
    cur.els.boardWrap.addEventListener('pointerdown', finish, { once: true });
    setTimeout(finish, total);
    if (params.get('freeze')) {
      var at = +params.get('freeze');
      setTimeout(function () { (document.getAnimations ? document.getAnimations() : []).forEach(function (a) { a.pause(); a.currentTime = at; }); finished = true; }, 20);
    }
  }
  function results(fresh) {
    var p = cur.p, v = cur.v, rec = cur.daily ? store.daily[todayKey()] : null;
    var ms = rec ? rec.ms : (store.boards[cur.key] ? store.boards[cur.key].e : cur.elapsed);
    var best = store.best[p.id];
    var pattern = rec && rec.pattern ? rec.pattern : G.sharePattern(cur.g);
    var stats = [];
    stats.push(statBox(fresh && cur.newBest && cur.prevBest ? 'New best' : 'Best', G.fmtTime(best || ms)));
    stats.push(statBox('Hints', String(cur.hints)));
    if (cur.daily) stats.push(statBox('Streak', G.streak(store.daily, todayKey()) + (G.streak(store.daily, todayKey()) === 1 ? ' day' : ' days')));
    else stats.push(statBox('Pack', solvedCount(p.variant) + ' of 8'));
    var list = packs[p.variant], idx = list.indexOf(p), next = list[idx + 1];
    var btns = [h('button', { class: 'btn', on: { click: function () { share(); } } }, [icon('share'), 'Share'])];
    if (cur.daily) btns.push(h('button', { class: 'btn primary', text: 'Home', on: { click: function () { go('#/'); } } }));
    else btns.push(h('button', { class: 'btn primary', text: next ? 'Next puzzle' : 'Back to packs', on: { click: function () { go(next ? '#/p/' + next.id : '#/'); } } }));
    var el = h('div', { class: 'results' + (fresh ? ' enter' : '') }, [
      h('div', { class: 'res-top' }, [
        h('div', null, [h('p', { class: 'res-k', text: fresh ? 'Solved' : 'Solved earlier' }), h('p', { class: 'res-time', text: G.fmtTime(ms) })]),
        patternSvg(pattern)
      ]),
      h('div', { class: 'stats' }, stats),
      cur.unlockNote ? h('p', { class: 'unlock', text: cur.unlockNote }) : null,
      h('div', { class: 'res-btns' }, btns),
      !fresh && !cur.daily ? h('button', { class: 'link', text: 'Play it again', on: { click: replay } }) : null
    ]);
    return el;
  }
  function statBox(k, v) { return h('div', { class: 'stat' }, [h('span', { class: 'stat-v', text: v }), h('span', { class: 'stat-k', text: k })]); }
  function patternSvg(pattern) {
    var n = pattern.length, c = 9, gap = 2, w = n * c + (n - 1) * gap;
    var svgEl = s('svg', { width: w, height: w, viewBox: '0 0 ' + w + ' ' + w, class: 'pattern', role: 'img', 'aria-label': 'The order you stamped each row' });
    pattern.forEach(function (k, r) {
      for (var cc = 0; cc < n; cc++) svgEl.appendChild(s('rect', { x: cc * (c + gap), y: r * (c + gap), width: c, height: c,
        fill: cc === k ? 'var(--c)' : 'none', stroke: cc === k ? 'none' : '#BDBDBD', 'stroke-width': 1.2 }));
    });
    return svgEl;
  }
  function replay() {
    var p = cur.p;
    delete store.boards[p.id]; save();
    openPuzzle(p, false);
  }
  function shareTextFor(p, ms, hints, pattern, daily) {
    var key = todayKey(), a = key.split('-').map(Number);
    var head = daily ? 'Fixed Stars, ' + a[2] + ' ' + MONTHS[a[1] - 1].slice(0, 3) + ' ' + a[0] : 'Fixed Stars';
    var line = (daily ? 'Today: ' : '') + puzzleName(p) + '. ' + G.fmtTime(ms) + ', ' + (hints ? hints + (hints === 1 ? ' hint' : ' hints') : 'no hints') +
      (daily ? ', ' + G.streak(store.daily, key) + '-day streak' : '');
    return G.shareText(head, line, pattern);
  }
  function doShare(text) {
    if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied. Paste it anywhere.'); }, function () { toast(text.split('\n')[1]); });
    else toast(text.split('\n')[1]);
  }
  function share() {
    var rec = cur.daily ? store.daily[todayKey()] : null;
    doShare(shareTextFor(cur.p, rec ? rec.ms : cur.elapsed, cur.hints, rec && rec.pattern ? rec.pattern : G.sharePattern(cur.g), cur.daily));
  }
  function shareDaily() {
    var rec = store.daily[todayKey()]; if (!rec) return;
    doShare(shareTextFor(byId[rec.id], rec.ms, rec.hints || 0, rec.pattern || [], true));
  }

  // ---------- hints ----------
  function doHint() {
    if (!cur || cur.solved) return;
    var hnt = G.hint(cur.p, cur.g.board);
    if (!hnt) return;
    if (hnt.kind !== 'conflict' && hnt.kind !== 'tidy') cur.hints++;
    cur.hint = hnt; cur.hl = hnt.kind === 'reveal' ? null : { cells: hnt.cells, target: hnt.kind === 'single' ? hnt.target : null };
    sfx.hint(); persist();
    update({});
  }
  function applyHint() {
    var hnt = cur.hint; if (!hnt) return;
    if (hnt.kind === 'reveal') cur.hints++;
    var before = cur.g.board.slice();
    G.applyHint(cur.g, hnt);
    var painted = []; cur.g.board.forEach(function (x, i) { if (x !== before[i] && x === DOT) painted.push(i); });
    changed(hnt.kind === 'reveal' ? { kind: 'star', i: hnt.target, value: hnt.value } : { kind: 'cross', painted: painted, i: -1 });
  }

  // ---------- input: tap cycle, drag paints crosses, long-press doubles, keyboard ----------
  function attachInput(wrap) {
    var drag = null;
    function cellAt(e) {
      var d = cur && cur.drawn; if (!d) return -1;
      var svgEl = wrap.querySelector('svg'), rect = svgEl.getBoundingClientRect(), n = cur.p.size;
      var scale = rect.width / (d.size + d.pad * 2);
      var x = (e.clientX - rect.left) / scale - d.pad, y = (e.clientY - rect.top) / scale - d.pad;
      var c = Math.floor(x / d.cell), r = Math.floor(y / d.cell);
      if (r < 0 || c < 0 || r >= n || c >= n) return -1;
      return r * n + c;
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (!cur || cur.showSolved || e.button > 0) return;
      var i = cellAt(e); if (i < 0 || cur.g.blocks[i] !== undefined) return;
      e.preventDefault();
      try { wrap.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { start: i, last: i, moved: false, mode: null, painted: [], long: false };
      if (cur.g.K > 1) drag.lt = setTimeout(function () {
        if (!drag || drag.moved) return;
        drag.long = true;
        var to = cur.g.board[i] === DOUBLE ? EMPTY : DOUBLE, crossed = G.setCell(cur.g, i, to, S().autoCross);
        if (crossed) changed(to === DOUBLE ? { kind: 'star', i: i, value: DOUBLE, crossed: crossed } : { kind: 'erase', i: i });
      }, 430);
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!drag || drag.long) return;
      var i = cellAt(e); if (i < 0 || i === drag.last) return;
      var n = cur.p.size;
      if (!drag.moved) {
        drag.moved = true; clearTimeout(drag.lt);
        G.snapshot(cur.g);
        drag.mode = cur.g.board[drag.start] === DOT ? 'erase' : 'cross';
        if (G.paint(cur.g, drag.start, drag.mode)) drag.painted.push(drag.start);
      }
      var ar = Math.floor(drag.last / n), ac2 = drag.last % n, br = Math.floor(i / n), bc = i % n, steps = Math.max(Math.abs(br - ar), Math.abs(bc - ac2));
      for (var t = 1; t <= steps; t++) {
        var j = Math.round(ar + (br - ar) * t / steps) * n + Math.round(ac2 + (bc - ac2) * t / steps);
        if (G.paint(cur.g, j, drag.mode)) { drag.painted.push(j); drag.mode === 'cross' ? sfx.cross() : sfx.erase(); }
      }
      drag.last = i;
      var fx = {}; drag.painted.forEach(function (k) { fx[k] = true; });
      update({ freshX: drag.mode === 'cross' ? fx : {} });
    });
    function end(e) {
      if (!drag) return;
      var d = drag; drag = null; clearTimeout(d.lt);
      if (d.long) return;
      if (d.moved) { cur.cursor = -1; changed({ kind: d.mode === 'cross' ? 'none' : 'none', painted: [] }); return; }
      if (e.type !== 'pointerup') return;
      act(d.start, G.nextValue(cur.g, d.start, S().order));
    }
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function act(i, value) {
    var crossed = G.setCell(cur.g, i, value, S().autoCross);
    if (!crossed) return;
    changed(R.weight(value) ? { kind: 'star', i: i, value: value, crossed: crossed } : value === DOT ? { kind: 'cross', i: i } : { kind: 'erase', i: i });
  }
  document.addEventListener('keydown', function (e) {
    if (!sheet.hidden) { if (e.key === 'Escape') closeSheet(); return; }
    if (!cur || cur.showSolved || e.metaKey || e.ctrlKey || e.altKey) return;
    var n = cur.p.size, k = e.key, c = cur.cursor;
    var mv = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[k];
    if (mv !== undefined) {
      e.preventDefault();
      if (c < 0) c = 0;
      else if (k === 'ArrowLeft' && c % n === 0) c += n - 1; else if (k === 'ArrowRight' && c % n === n - 1) c -= n - 1;
      else c = (c + mv + n * n) % (n * n);
      cur.cursor = c; update({}); return;
    }
    var lower = k.toLowerCase();
    if (lower === 'z' && e.shiftKey || lower === 'y') { if (G.redo(cur.g)) changed({ kind: 'redo' }); return; }
    if (lower === 'z' || lower === 'u') { if (G.undo(cur.g)) changed({ kind: 'undo' }); return; }
    if (lower === 'h') { doHint(); return; }
    if (c < 0 || cur.g.blocks[c] !== undefined) return;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); act(c, G.nextValue(cur.g, c, S().order)); }
    else if (lower === 'x' || lower === '.') act(c, cur.g.board[c] === DOT ? EMPTY : DOT);
    else if (lower === 's' || lower === '*') act(c, cur.g.board[c] === STAR ? EMPTY : STAR);
    else if (lower === 'd' && cur.g.K > 1) act(c, cur.g.board[c] === DOUBLE ? EMPTY : DOUBLE);
    else if (k === 'Backspace' || k === 'Delete') act(c, EMPTY);
  });

  // ---------- sheets: rule cards and settings ----------
  var sheetClose = null;
  function openSheet(content, kind, onClose) {
    sheet.innerHTML = ''; sheet.className = 'sheet ' + kind; sheet.appendChild(content);
    sheet.hidden = false; scrim.hidden = false; sheetClose = onClose || null;
    if (cur) pauseClock();
    requestAnimationFrame(function () { sheet.classList.add('open'); scrim.classList.add('open'); });
    sheet.setAttribute('tabindex', '-1'); setTimeout(function () { try { sheet.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true; scrim.hidden = true; sheet.classList.remove('open'); scrim.classList.remove('open');
    var fn = sheetClose; sheetClose = null; if (fn) fn();
    if (cur && !cur.solved && !document.hidden) startClock();
  }
  scrim.addEventListener('click', function () { if (sheet.classList.contains('settings')) closeSheet(); });

  function openCard(key, first) {
    var v = V(key), card = CARDS[key], stepI = 0, mini = card.mini;
    var wrap = h('div', { class: 'card', role: 'dialog', 'aria-label': 'How ' + v.name + ' works', style: { '--c': v.color, '--on': v.on } });
    function finishCard() { store.seen[key] = true; save(); closeSheet(); }
    function renderStep() {
      var st = card.steps[stepI], n = mini.size, board = new Array(n * n).fill(EMPTY), placed = {};
      st.given.forEach(function (i) { board[i] = STAR; });
      (st.doubles || []).forEach(function (i) { board[i] = DOUBLE; });
      var prompt = h('p', { class: 'card-prompt', 'aria-live': 'polite', text: st.text });
      var holder = h('div', { class: 'card-board' });
      var nextBtn = h('button', { class: 'btn', text: 'Skip', on: { click: function () {
        if (stepI < card.steps.length - 1 && done) { stepI++; renderStep(); } else finishCard();
      } } });
      var done = false, fresh = {};
      function draw(press) {
        var d = drawBoard(mini, board, n > 4 ? 220 : 200, { color: v.color, fresh: fresh, print: press, anim: press ? 'print' : null, step: 70, info: { conflicts: {}, badClues: {} } });
        holder.innerHTML = ''; holder.appendChild(d.svg); fresh = {};
        d.svg.addEventListener('pointerdown', function (e) {
          if (done) return;
          var rect = d.svg.getBoundingClientRect(), scale = rect.width / (d.size + d.pad * 2);
          var c = Math.floor(((e.clientX - rect.left) / scale - d.pad) / d.cell), r = Math.floor(((e.clientY - rect.top) / scale - d.pad) / d.cell);
          if (r < 0 || c < 0 || r >= n || c >= n) return;
          var i = r * n + c;
          if (R.weight(board[i]) || R.blockMap(mini)[i] !== undefined) return;
          var tgt = st.targets.filter(function (t) { return t[0] === i; })[0];
          if (tgt) {
            board[i] = tgt[1]; placed[i] = true; fresh[i] = true; tgt[1] === DOUBLE ? sfx.double() : sfx.stamp(); buzz(12);
            if (st.targets.every(function (t) { return placed[t[0]]; })) {
              done = true; sfx.press(n, 70);
              prompt.textContent = stepI < card.steps.length - 1 ? 'That’s it. One more.' : 'That’s the rule. Now the real thing.';
              nextBtn.textContent = stepI < card.steps.length - 1 ? 'Next' : (first ? 'Play' : 'Back to the puzzle');
              nextBtn.className = 'btn primary';
              draw(false); setTimeout(function () { draw(true); }, 260);
              return;
            }
            draw(false);
          } else {
            var test = board.slice(); test[i] = STAR;
            var why = G.reasonText(R.analyse(mini, test));
            prompt.textContent = (why ? why + ' ' : 'Not there. ') + 'Try another cell.';
            sfx.conflict(); buzz([10, 30, 10]);
            holder.classList.remove('nudge'); void holder.offsetWidth; holder.classList.add('nudge');
          }
        });
      }
      draw(false);
      wrap.innerHTML = '';
      wrap.appendChild(h('header', { class: 'card-head' }, [h('span', { class: 'chip' }), h('h2', { text: v.name }),
        card.steps.length > 1 ? h('span', { class: 'card-step', text: (stepI + 1) + ' of ' + card.steps.length }) : null]));
      wrap.appendChild(holder);
      wrap.appendChild(prompt);
      wrap.appendChild(h('p', { class: 'card-how', text: key === 'doubles' ? 'In play: tap to cross, again for a star, again for a double. Or hold a cell.' : 'In play: tap once to cross a cell out, twice for a star. Drag to cross several.' }));
      wrap.appendChild(h('div', { class: 'card-btns' }, [nextBtn]));
    }
    renderStep();
    openSheet(wrap, 'card', function () { store.seen[key] = true; save(); });
  }

  function openSettings() {
    var wrap = h('div', { class: 'settings-in', role: 'dialog', 'aria-label': 'Settings' });
    function sw(key, label, sub) {
      var b = h('button', { class: 'switch', role: 'switch', 'aria-checked': String(!!S()[key]), 'aria-label': label, on: { click: function () {
        S()[key] = !S()[key]; b.setAttribute('aria-checked', String(!!S()[key])); save();
        if (key === 'timer' && cur && cur.els) cur.els.time.classList.toggle('hidden', !S().timer);
        if (key === 'haptics' && S().haptics) buzz(15);
      } } }, [h('i')]);
      return h('div', { class: 'set-row' }, [h('div', null, [h('p', { class: 'set-k', text: label }), sub ? h('p', { class: 'set-sub', text: sub }) : null]), b]);
    }
    var seg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'First tap' });
    [['cross', 'Cross'], ['star', 'Star']].forEach(function (o) {
      var b = h('button', { role: 'radio', 'aria-checked': String(S().order === o[0]), text: o[1], on: { click: function () {
        S().order = o[0]; save(); seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      } } });
      seg.appendChild(b);
    });
    var armed = false, reset = h('button', { class: 'link danger', text: 'Reset all progress', on: { click: function () {
      if (!armed) { armed = true; reset.textContent = 'Tap again to erase every solve and streak'; return; }
      store = fresh(); store.started = true; save(); closeSheet(); go('#/'); toast('Progress cleared.');
    } } });
    wrap.appendChild(h('header', { class: 'set-head' }, [h('h2', { text: 'Settings' }), iconBtn('close', 'Close', closeSheet)]));
    wrap.appendChild(sw('sound', 'Sound'));
    wrap.appendChild(sw('haptics', 'Haptics', 'On phones that support it.'));
    wrap.appendChild(sw('autoCross', 'Auto-cross', 'A new star crosses out the cells it rules out.'));
    wrap.appendChild(sw('timer', 'Show timer', 'Best times are kept either way.'));
    wrap.appendChild(h('div', { class: 'set-row' }, [h('div', null, [h('p', { class: 'set-k', text: 'First tap places' }), h('p', { class: 'set-sub', text: 'The second tap places the other.' })]), seg]));
    wrap.appendChild(h('p', { class: 'set-keys', text: 'Keyboard: arrows move, space cycles, X cross, S star, D double, Z undo, Y redo, H hint.' }));
    wrap.appendChild(reset);
    openSheet(wrap, 'settings');
  }

  // ---------- router ----------
  function route() {
    if (!sheet.hidden) { sheet.hidden = true; scrim.hidden = true; sheet.classList.remove('open'); sheetClose = null; }
    var hs = location.hash.replace(/^#\/?/, '').split('/');
    if (hs[0] === 'v' && hs[1] && packs[hs[1]]) renderPack(hs[1]);
    else if (hs[0] === 'p' && hs[1] && byId[hs[1]]) openPuzzle(byId[hs[1]], false);
    else if (hs[0] === 'today') openPuzzle(todayPuzzle(), true);
    else renderHome();
    window.scrollTo(0, 0);
    if (params.get('sheet') === 'settings') { params.delete('sheet'); openSettings(); }
  }
  var rt, lastW = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { var w = document.documentElement.clientWidth; if (cur && cur.els && w !== lastW) { lastW = w; update({}); } }, 120);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function () { if (cur) { pauseClock(); persist(); } });

  Promise.all(VARIANTS.map(function (v) {
    return fetch('../../packs/' + v.key + '.json').then(function (r) { return r.json(); }).then(function (d) {
      packs[v.key] = d.puzzles; d.puzzles.forEach(function (p) { byId[p.id] = p; });
    });
  })).then(function () {
    if (params.get('demo')) {   // debug: mark solves, e.g. ?demo=5
      var k = +params.get('demo');
      VARIANTS.forEach(function (v, vi) { packs[v.key].slice(0, Math.max(0, k - vi)).forEach(function (p) { store.solved[p.id] = true; store.best[p.id] = store.best[p.id] || 90000 + p.size * 17000; }); });
    }
    if (params.get('streak')) {   // debug: N solved days before today
      var num = G.dayNumber(todayKey());
      for (var d = 1; d <= +params.get('streak'); d++) { var dk = G.keyOfDay(num - d), dd = G.dailyFor(dk); store.daily[dk] = { id: packs[dd.variant][dd.index].id, ms: 200000 }; }
    }
    if (params.get('dailydone')) {   // debug: today already solved
      var tp0 = todayPuzzle(), pat = []; for (var q = 0; q < tp0.size; q++) pat.push((q * 3 + 1) % tp0.size);
      store.daily[todayKey()] = { id: tp0.id, ms: 161000, hints: 0, pattern: pat };
    }
    if (params.get('demo') || params.get('streak') || params.get('dailydone')) store.started = true;
    if (!store.started && !location.hash && params.get('first') !== '0') { store.started = true; save(); location.hash = '#/p/tutorial-01'; return; }
    route();
  }).catch(function (e) { app.textContent = 'Could not load the puzzle packs. ' + e; });
})();
