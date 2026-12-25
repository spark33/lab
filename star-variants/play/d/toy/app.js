/* Fixed Stars, direction "Toy". Plain JS, no build. Rules: ../../rules.js. State + hints: game.js. */
(function () {
  'use strict';
  var R = window.FSRules, Game = window.ToyGame.Game;
  var EMPTY = R.EMPTY, DOT = R.DOT, STAR = R.STAR, DOUBLE = R.DOUBLE;
  var params = new URLSearchParams(location.search);
  var unlockAll = params.get('unlock') === 'all';
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // ---------- variants ----------
  var VARIANTS = [
    { key: 'tutorial', name: 'First Light', face: '#ffd35a', edge: '#d6a51f',
      line: 'One star in every row, column and colour.', blurb: 'The base rule' },
    { key: 'nearsight', name: 'Nearsight', face: '#7cc4f2', edge: '#4a93c4',
      line: 'Arrows point at the nearest star in their row or column.', blurb: 'Arrows point the way' },
    { key: 'binary', name: 'Binary', face: '#5fd0a8', edge: '#2f9c77', key2: ['#d6f2e6', '#9ccdb8'],
      line: 'No colours. Each bead sits halfway between two stars.', blurb: 'Beads between stars' },
    { key: 'wraparound', name: 'Wraparound', face: '#ff8f7a', edge: '#d45d49',
      line: 'The edges join up. Stars across an edge touch.', blurb: 'The edges join up' },
    { key: 'starlight', name: 'Starlight', face: '#b9a3f5', edge: '#8670cc', key2: ['#e7defc', '#b4a3e0'],
      line: 'No colours. A planet\'s lit side faces a star, its dark side none.', blurb: 'Planets light the way' },
    { key: 'doubles', name: 'Doubles', face: '#ff9fca', edge: '#d16c99',
      line: 'Two stars per row, column and colour. Hold a tile for a double.', blurb: 'Two of everything' },
    { key: 'gravity', name: 'Gravity', face: '#b9df63', edge: '#86ad31',
      line: 'Numbers add up pull: 4 next door, 2 two away, 1 three away.', blurb: 'Numbers feel the pull' }
  ];
  function variantOf(key) { for (var i = 0; i < VARIANTS.length; i++) if (VARIANTS[i].key === key) return VARIANTS[i]; }

  // Rule cards: a tiny board with one star missing. Placing it is the lesson.
  var RULES = {
    tutorial: { rules: ['One star in every row, every column and every colour.', 'Stars never touch, not even at a corner.', 'Tap once for a peg (no star), twice for a star. Drag to peg lots.'],
      task: 'Place the last star. Tap its tile twice.',
      mini: { size: 4, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14], missing: 14, clues: {} } },
    nearsight: { rules: ['Same rules, plus arrows.', 'An arrow points at the nearest star in its row or column. Equal distance shows both arrows.', 'Arrow tiles never hold a star.'],
      task: 'The arrow points down. Place the star it sees.',
      mini: { size: 4, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14], missing: 14, clues: { arrows: [{ r: 2, c: 2, dirs: ['down'] }] } } },
    binary: { rules: ['No colours: one star in every row and column. Stars never touch.', 'Each bead sits exactly halfway between two stars: on a tile, an edge or a corner.', 'A bead on a tile doesn\'t block it.'],
      task: 'Put a star where the bead is halfway.',
      mini: { size: 4, regions: null, stars: [1,7,8,14], missing: 8, clues: { dots: [{ R: 3, C: 3 }] } } },
    wraparound: { rules: ['The left edge joins the right, the top joins the bottom.', 'A colour can carry on across an edge.', 'Stars on opposite edges of a row or column touch.'],
      task: 'The colour on both sides is one piece. Give it its star.',
      mini: { size: 5, torus: true, regions: [[0,1,1,1,0],[0,1,1,1,0],[2,3,3,2,2],[2,3,3,3,2],[4,4,4,4,4]], stars: [0,7,14,16,23], missing: 0, clues: {} } },
    starlight: { rules: ['No colours: one star in every row and column. Stars never touch.', 'A planet\'s lit side faces a star in its row or column. A dark side faces none.', 'Planets block the light and never hold a star.'],
      task: 'The top planet is lit on its left. Place that star.',
      mini: { size: 5, regions: null, stars: [0,7,14,16,23], missing: 0, clues: { planets: [{ r: 0, c: 3, lit: ['left'] }, { r: 1, c: 3, lit: ['down', 'left'] }] } } },
    doubles: { rules: ['Two stars in every row, column and colour.', 'A tile can hold a double star, which counts as two.', 'Hold a tile (or tap three times) for a double.'],
      task: 'This row needs a double. Hold the empty tile.',
      mini: { size: 6, variant: 'doubles', regions: [[0,0,1,1,2,2],[0,0,1,2,2,2],[0,0,1,1,2,2],[4,4,4,3,3,3],[4,4,4,5,3,3],[4,4,5,5,5,5]],
        stars: [0,2,12,14], doubles: [10,23,25,33], missing: 33, clues: {} } },
    gravity: { rules: ['One star in every row, column and colour.', 'A number adds up the first star it sees in each of 8 directions: 4 next door, 2 two away, 1 three away.', 'Number tiles never hold a star.'],
      task: 'The 6 has 2 from above. Place the star worth 4.',
      mini: { size: 4, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14], missing: 14, clues: { gravity: [{ r: 3, c: 3, v: 6 }] } } }
  };

  // ---------- storage ----------
  var LS = 'fixedstars.toy.v1';
  var store;
  try { store = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { store = {}; }
  if (params.get('reset') === '1') store = {};
  function fill() {
    store.games = store.games || {}; store.best = store.best || {}; store.solved = store.solved || {}; store.seen = store.seen || {};
    store.settings = store.settings || { sound: true, haptics: true, autopeg: false, timer: true, calm: false };
  }
  fill();
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }
  var settings = store.settings;
  function calm() { return settings.calm || reduceMQ.matches; }

  // ---------- packs ----------
  var packs = {}, byId = {};
  function solvedCount(key) { return (packs[key] || []).filter(function (p) { return store.solved[p.id]; }).length; }
  function unlocked(vi) { return vi === 0 || unlockAll || solvedCount(VARIANTS[vi - 1].key) >= 4; }
  function nodeOpen(vi, k) {
    if (!unlocked(vi)) return false;
    var list = packs[VARIANTS[vi].key];
    return unlockAll || k === 0 || store.solved[list[k].id] || store.solved[list[k - 1].id] || !!store.games[list[k].id];
  }
  function totalRating() { var t = 0; Object.keys(store.best).forEach(function (id) { t += store.best[id].r || 0; }); return t; }

  // ---------- dom helpers ----------
  var app = document.getElementById('app'), sheet = document.getElementById('sheet');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'on') Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (q) { el.style.setProperty(q, v[q]); });
      else if (v !== false && v != null) el.setAttribute(k, v);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function go(hash) { location.hash = hash; }
  function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  // ---------- drawing: icons, stars, emblems ----------
  function starD(cx, cy, r, inner) {
    var pts = [], r2 = r * (inner || 0.5);
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : r;
      pts.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  var I = {
    back: '<path d="M15 5 8 12l7 7"/>',
    help: '<path d="M9 9.2a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1.1-1.4 2.1v.5"/><circle cx="12" cy="18.3" r="1.4" fill="currentColor" stroke="none"/>',
    sliders: '<path d="M4 7.5h16M4 16.5h16"/><circle cx="9" cy="7.5" r="2.6" fill="var(--paper)"/><circle cx="15" cy="16.5" r="2.6" fill="var(--paper)"/>',
    undo: '<path d="M8.5 5.5 4 10l4.5 4.5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="M15.5 5.5 20 10l-4.5 4.5"/><path d="M20 10H10a5 5 0 0 0 0 10h3"/>',
    bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    restart: '<path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M6.5 3.5V7.5h4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" stroke="none"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
    cross: '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>',
    map: '<path d="M4 6.5 9 4.5l6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>'
  };
  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + I[name] + '</svg>';
  }
  function starSvg(fill, stroke, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '><path d="' + starD(12, 13, 10, 0.5) + '" fill="' + fill + '" stroke="' + (stroke || fill) + '" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  }
  var INK = '#22304a';
  var EMBLEM = {
    tutorial: '<rect x="8" y="8" width="32" height="32" rx="7" fill="none" stroke="' + INK + '" stroke-width="3.5"/><path d="' + starD(24, 25, 10, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>',
    nearsight: '<path d="M6 24h16M16 17l7 7-7 7" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="' + starD(34, 25, 9, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>',
    binary: '<path d="' + starD(12, 36, 7.5, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><path d="' + starD(36, 13, 7.5, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="24.5" r="5" fill="#fff" stroke="' + INK + '" stroke-width="3"/>',
    wraparound: '<path d="M38 18a15 15 0 1 0 1.5 10" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M33 17.5h6v-6" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="' + starD(24, 25, 7.5, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>',
    starlight: '<circle cx="24" cy="24" r="9" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/><path d="M6 24h7M24 35v7M30 13l4.5-4.5" stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"/>',
    doubles: '<path d="' + starD(29, 19, 11, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><path d="' + starD(19, 30, 11, 0.5) + '" fill="' + INK + '" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"/>',
    gravity: '<circle cx="24" cy="24" r="19" fill="none" stroke="' + INK + '" stroke-width="2" stroke-dasharray="3 4"/><circle cx="24" cy="24" r="12.5" fill="none" stroke="' + INK + '" stroke-width="3"/><path d="' + starD(24, 25, 6.5, 0.5) + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>'
  };
  function emblem(v, cls) {
    return h('div', { class: 'emblem k ' + (cls || ''), style: { '--face': v.face, '--edge': v.edge }, html: '<svg viewBox="0 0 48 48" aria-hidden="true">' + EMBLEM[v.key] + '</svg>' });
  }

  // ---------- region colours: 8 tiles, each with its own pattern so colour is never the only cue ----------
  var PAL = [
    { face: '#7cc4f2', edge: '#4a93c4', pat: 'dots' },
    { face: '#ffd35a', edge: '#d1a21c', pat: 'diag' },
    { face: '#5fd0a8', edge: '#2e9a75', pat: 'plus' },
    { face: '#ff8f7a', edge: '#d05a46', pat: 'wave' },
    { face: '#b9a3f5', edge: '#846dcb', pat: 'grid' },
    { face: '#b9df63', edge: '#84ab2f', pat: 'chev' },
    { face: '#ff9fca', edge: '#cf6a98', pat: 'bars' },
    { face: '#f7f9fc', edge: '#b3c1d2', pat: 'tri' }
  ];
  // Pairs that look alike with red-green colour blindness: keep them apart where we can.
  var CLOSE = { '1-5': 1, '0-4': 1, '4-6': 1, '3-5': 1, '2-7': 1, '0-7': 1, '3-6': 1, '2-0': 1 };
  function close(a, b) { return CLOSE[a + '-' + b] || CLOSE[b + '-' + a]; }
  var PATS = {
    dots: '<circle cx="7" cy="7" r="1.7" fill="C"/>',
    diag: '<path d="M-2 4 4-2M-2 16 16-2M10 16l6-6" stroke="C" stroke-width="1.8"/>',
    plus: '<path d="M7 4v6M4 7h6" stroke="C" stroke-width="1.8" stroke-linecap="round"/>',
    wave: '<path d="M0 7c2.3-3 4.7-3 7 0s4.7 3 7 0" fill="none" stroke="C" stroke-width="1.6"/>',
    grid: '<path d="M0 .75h14M.75 0v14" stroke="C" stroke-width="1.5"/>',
    chev: '<path d="M1 9l6-4 6 4" fill="none" stroke="C" stroke-width="1.7" stroke-linejoin="round"/>',
    bars: '<path d="M0 3h14M0 10h14" stroke="C" stroke-width="1.6"/>',
    tri: '<path d="M7 4.2l3 5.2H4z" fill="none" stroke="C" stroke-width="1.4" stroke-linejoin="round"/>',
    none: ''
  };
  function patUrl(kind) {
    if (!PATS[kind]) return 'none';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14">' + PATS[kind].replace(/C/g, 'rgba(34,48,74,.2)') + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  function colourRegions(p) {
    var n = p.size, reg = p.regions, adj = {}, ids = [];
    for (var i = 0; i < n * n; i++) {
      var r = Math.floor(i / n), c = i % n, a = reg[r][c];
      if (ids.indexOf(a) < 0) ids.push(a);
      adj[a] = adj[a] || {};
      [[0, 1], [1, 0]].forEach(function (d) {
        var rr = r + d[0], cc = c + d[1];
        if (p.torus) { rr %= n; cc %= n; } else if (rr >= n || cc >= n) return;
        var b = reg[rr][cc];
        if (b !== a) { adj[a][b] = true; adj[b] = adj[b] || {}; adj[b][a] = true; }
      });
    }
    ids.sort(function (x, y) { return Object.keys(adj[y]).length - Object.keys(adj[x]).length; });
    var col = {}, used = {};
    ids.forEach(function (a) {
      var best = -1, bestScore = 1e9;
      for (var k = 0; k < PAL.length; k++) {
        if (used[k]) continue;
        var score = 0;
        Object.keys(adj[a]).forEach(function (b) { if (col[b] !== undefined && close(k, col[b])) score++; });
        if (score < bestScore) { bestScore = score; best = k; }
      }
      col[a] = best; used[best] = true;
    });
    return col;
  }

  // ---------- sound: woody, pitched clicks ----------
  var ac = null, master = null, noise = null;
  function audio() {
    if (!settings.sound) return null;
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
        var len = Math.floor(ac.sampleRate * 0.04), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        noise = buf;
      } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function wood(freq, vol, when) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (when || 0);
    [[1, vol, 0.12], [2.76, vol * 0.35, 0.05]].forEach(function (part) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = part[0] === 1 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(freq * part[0] * 1.06, t);
      o.frequency.exponentialRampToValueAtTime(freq * part[0], t + 0.015);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(part[1], t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + part[2]);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + part[2] + 0.02);
    });
    var s = a.createBufferSource(), f = a.createBiquadFilter(), ng = a.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = Math.min(6000, freq * 3); f.Q.value = 2;
    ng.gain.value = vol * 0.5; s.connect(f); f.connect(ng); ng.connect(master); s.start(t);
  }
  var SCALE = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
  var sfx = {
    peg: function () { wood(392, 0.22); },
    star: function (k) { wood(SCALE[Math.min(SCALE.length - 1, k)], 0.32); },
    off: function () { wood(294, 0.16); },
    bonk: function () { wood(233, 0.22); wood(220, 0.2, 0.09); },
    hint: function () { wood(784, 0.18); wood(1046.5, 0.16, 0.08); },
    win: function (delays) { delays.forEach(function (d, k) { wood(SCALE[Math.min(SCALE.length - 1, k + 2)], 0.26, d / 1000); }); }
  };
  function buzz(p) { if (settings.haptics && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }

  // ---------- the board: a tray of keys ----------
  function Board(p, game, c, opts) {
    var self = this, n = p.size;
    this.p = p; this.game = game; this.c = c; this.opts = opts || {};
    var g = Math.max(3, Math.round(c * 0.08)), d = Math.max(3, Math.round(c * 0.085)), P = Math.round(c * 0.16) + (p.torus ? Math.round(c * 0.12) : 0);
    this.g = g; this.d = d; this.P = P;
    var W = n * c + P * 2;
    var el = this.el = h('div', { class: 'tray' + (p.torus ? ' torus' : ''), style: { width: W + 'px', height: (W + 0) + 'px' }, role: 'grid', 'aria-label': 'Puzzle board, ' + n + ' by ' + n });
    var v = variantOf(p.variant) || VARIANTS[0];
    var cols = p.regions ? colourRegions(p) : null, blocks = R.blockMap(p);
    this.keys = []; this.plates = {}; this.shown = [];
    var clues = R.clueMap(p);
    for (var i = 0; i < n * n; i++) {
      var r = Math.floor(i / n), cc = i % n;
      var cell = h('div', { class: 'cell', style: { left: (P + cc * c + g / 2) + 'px', top: (P + r * c + g / 2) + 'px', width: (c - g) + 'px', height: (c - g) + 'px', '--d': d + 'px' } });
      if (blocks[i]) {
        var plate = h('div', { class: 'plate' });
        plate.innerHTML = plateSvg(p, i, clues, c);
        cell.appendChild(plate); this.plates[i] = plate; this.keys.push(null);
      } else {
        var pal = cols ? PAL[cols[p.regions[r][cc]]] : { face: (v.key2 || ['#f3f6fa', '#b8c5d6'])[0], edge: (v.key2 || ['#f3f6fa', '#b8c5d6'])[1], pat: 'none' };
        var key = h('div', { class: 'key', style: { '--face': pal.face, '--edge': pal.edge, '--pat': patUrl(pal.pat), '--ps': Math.max(10, Math.round(c * 0.3)) + 'px' } });
        cell.appendChild(key); this.keys.push(key);
      }
      el.appendChild(cell);
    }
    this.over = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.over.setAttribute('class', 'overlay');
    this.over.setAttribute('width', W); this.over.setAttribute('height', W);
    el.appendChild(this.over);
    this.hintData = null; this.cursor = -1; this.forceGhost = false;
    if (this.opts.input !== false) this.attach();
    this.refresh(-1);
  }

  function plateSvg(p, i, clues, c) {
    var n = p.size, r = Math.floor(i / n), cc = i % n;
    if (clues[i]) {
      var dirs = clues[i], out = '';
      dirs.forEach(function (dname) {
        var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dname], cx = 50, cy = 50, sx, sy, ex, ey;
        if (dirs.length === 1) { sx = cx - v[0] * 26; sy = cy - v[1] * 26; ex = cx + v[0] * 26; ey = cy + v[1] * 26; }
        else {
          var o = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dirs[0] === dname ? dirs[1] : dirs[0]];
          var ox = cx - o[0] * 16, oy = cy - o[1] * 16;
          sx = ox - v[0] * 8; sy = oy - v[1] * 8; ex = ox + v[0] * 28; ey = oy + v[1] * 28;
        }
        var px = -v[1], py = v[0], hd = 12;
        out += '<path d="M' + sx + ',' + sy + 'L' + ex + ',' + ey + 'M' + (ex - v[0] * hd + px * hd) + ',' + (ey - v[1] * hd + py * hd) + 'L' + ex + ',' + ey + 'L' + (ex - v[0] * hd - px * hd) + ',' + (ey - v[1] * hd - py * hd) + '" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>';
      });
      return '<svg viewBox="0 0 100 100" aria-label="arrow ' + dirs.join(' and ') + '">' + out + '</svg>';
    }
    var pl = ((p.clues && p.clues.planets) || []).filter(function (q) { return q.r === r && q.c === cc; })[0];
    if (pl) {
      var rays = '';
      pl.lit.forEach(function (side) {
        var v = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }[side];
        rays += '<path d="M' + (50 + v[0] * 30) + ',' + (50 + v[1] * 30) + 'L' + (50 + v[0] * 44) + ',' + (50 + v[1] * 44) + '" stroke="#ffc53d" stroke-width="12" stroke-linecap="round"/>';
      });
      return '<svg viewBox="0 0 100 100" aria-label="planet lit ' + (pl.lit.join(' and ') || 'nowhere') + '">' + rays + '<circle cx="50" cy="50" r="19" fill="#fff"/><path d="M38 56a14 14 0 0 0 24 0" fill="none" stroke="#c9d3e0" stroke-width="5" stroke-linecap="round"/></svg>';
    }
    var gv = ((p.clues && p.clues.gravity) || []).filter(function (q) { return q.r === r && q.c === cc; })[0];
    if (gv) return '<span class="num" style="font-size:' + Math.round(c * 0.46) + 'px">' + gv.v + '</span>';
    return '';
  }

  var B = Board.prototype;
  B.contentFor = function (x, ghost) {
    if (x === STAR) return '<svg viewBox="0 0 100 100"><g class="starg"><path class="star-ink" d="' + starD(50, 53, 34, 0.5) + '" stroke-width="9" stroke-linejoin="round"/></g></svg>';
    if (x === DOUBLE) return '<svg viewBox="0 0 100 100"><g class="starg"><path class="star-ink" d="' + starD(61, 39, 31, 0.5) + '" stroke-width="8" stroke-linejoin="round"/>' +
      '<path class="star-ink" d="' + starD(39, 62, 31, 0.5) + '" style="stroke:var(--face)" stroke-width="14" stroke-linejoin="round" paint-order="stroke"/></g></svg>';
    if (x === DOT) return '<svg viewBox="0 0 100 100"><circle class="peg-edge" cx="50" cy="57" r="15"/><circle class="peg-top" cx="50" cy="50" r="15"/><circle cx="45" cy="44.5" r="4.5" fill="#fff" opacity=".5"/></svg>';
    if (ghost) return '<svg viewBox="0 0 100 100"><circle class="ghost" cx="50" cy="50" r="11"/></svg>';
    return '';
  };
  B.refresh = function (changed, kind) {
    var game = this.game, p = this.p, n = p.size, info = game.analyse(), self = this;
    var showGhost = (settings.autopeg || this.forceGhost) && game.weightSum() > 0 && !game.solved;
    var open = showGhost ? game.openCells(true) : null;
    for (var i = 0; i < n * n; i++) {
      var key = this.keys[i];
      if (!key) { this.plates[i].classList.toggle('bad', !!info.badClues[i]); continue; }
      var x = game.board[i], ghost = !!(open && x === EMPTY && !open[i]), sig = x + (ghost ? 'g' : '');
      if (this.shown[i] !== sig) {
        key.innerHTML = this.contentFor(x, ghost);
        this.shown[i] = sig;
        if (i === changed && key.firstChild) {
          if (x === STAR || x === DOUBLE) key.firstChild.classList.add('pop');
          else if (x === DOT && kind !== 'paint') key.firstChild.classList.add('drop');
        }
      }
      var bad = !!info.conflicts[i], was = key.classList.contains('bad');
      key.classList.toggle('bad', bad);
      if (bad && !was && key.firstChild && R.weight(x)) { key.firstChild.classList.remove('pop'); void key.firstChild.getBoundingClientRect(); key.firstChild.classList.add('wiggle'); }
    }
    this.info = info;
    this.drawOverlay();
    return info;
  };
  B.drawOverlay = function () {
    var p = this.p, n = p.size, c = this.c, P = this.P, g = this.g, d = this.d, info = this.info, out = '';
    var W = n * c + P * 2;
    if (p.torus) {
      // little tunnels on the rim: the edges join up
      for (var k = 0; k < n; k++) {
        var m = P + (k + 0.5) * c, t = Math.max(6, c * 0.22), w = P * 0.42;
        out += '<rect x="' + (m - t / 2) + '" y="' + (P * 0.18) + '" width="' + t + '" height="' + w + '" rx="' + w / 2 + '" fill="#4f6690"/>';
        out += '<rect x="' + (m - t / 2) + '" y="' + (W - P * 0.18 - w) + '" width="' + t + '" height="' + w + '" rx="' + w / 2 + '" fill="#4f6690"/>';
        out += '<rect y="' + (m - t / 2) + '" x="' + (P * 0.18) + '" height="' + t + '" width="' + w + '" rx="' + w / 2 + '" fill="#4f6690"/>';
        out += '<rect y="' + (m - t / 2) + '" x="' + (W - P * 0.18 - w) + '" height="' + t + '" width="' + w + '" rx="' + w / 2 + '" fill="#4f6690"/>';
      }
    }
    var hd = this.hintData;
    function box(i, cls) {
      var r = Math.floor(i / n), cc = i % n;
      return '<rect class="' + cls + '" x="' + (P + cc * c + g / 2 - 3) + '" y="' + (P + r * c + g / 2 - 3) + '" width="' + (c - g + 6) + '" height="' + (c - g + 6) + '" rx="' + (c * 0.26) + '"/>';
    }
    if (hd && hd.cells && hd.cells.length > 1) hd.cells.forEach(function (i) { out += box(i, 'unit'); });
    // Binary beads
    var game = this.game;
    ((p.clues && p.clues.dots) || []).forEach(function (dt, k) {
      var x = P + (dt.C / 2 + 0.5) * c, y = P + (dt.R / 2 + 0.5) * c - d / 2;
      var bad = info && info.badClues['d' + k], rr = Math.max(5, c * 0.14);
      var onCell = dt.R % 2 === 0 && dt.C % 2 === 0, under = onCell ? game.board[(dt.R / 2) * n + dt.C / 2] : EMPTY;
      if (onCell && R.weight(under)) { rr *= 0.62; }
      if (onCell && under === DOT) { rr *= 1.25; }
      out += '<circle cx="' + x + '" cy="' + (y + 2.5) + '" r="' + rr + '" fill="' + (bad ? '#9f2a15' : '#22304a') + '"/>';
      out += '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + (bad ? '#e2462b' : '#fff') + '" stroke="' + (bad ? '#9f2a15' : '#22304a') + '" stroke-width="' + Math.max(2.5, c * 0.055) + '"/>';
      if (onCell && under === DOT) out += '<circle cx="' + x + '" cy="' + y + '" r="' + rr * 0.42 + '" fill="#22304a"/>';
    });
    var rings = hd && hd.apply && hd.apply.cells ? hd.apply.cells : hd && hd.focus >= 0 ? [hd.focus] : [];
    rings.forEach(function (i) { out += '<g class="ring-in">' + box(i, 'ring-edge') + box(i, 'ring') + '</g>'; });
    if (this.cursor >= 0) out += box(this.cursor, 'cursor');
    this.over.innerHTML = out;
  };
  B.showHint = function (hd) { this.hintData = hd; this.drawOverlay(); };
  B.cellAt = function (e) {
    var rect = this.el.getBoundingClientRect(), n = this.p.size;
    var x = e.clientX - rect.left - this.P, y = e.clientY - rect.top - this.P;
    var c = Math.floor(x / this.c), r = Math.floor(y / this.c);
    if (r < 0 || c < 0 || r >= n || c >= n) return -1;
    return r * n + c;
  };
  B.press = function (i, on) { var k = this.keys[i]; if (k) k.classList.toggle('down', on); };
  B.flash = function (i) { var self = this; this.press(i, true); setTimeout(function () { self.press(i, false); }, 90); };
  B.attach = function () {
    var self = this, el = this.el, game = this.game, n = this.p.size, drag = null;
    function emit(ch, kind) { if (self.opts.onChange) self.opts.onChange(ch, kind); }
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      audio();
      if (game.solved) { if (self.opts.onSolvedTap) self.opts.onSolvedTap(); return; }
      var i = self.cellAt(e);
      if (i < 0 || game.isBlocked(i)) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      self.press(i, true);
      drag = { start: i, last: i, moved: false, used: false };
      if (game.K > 1) drag.lp = setTimeout(function () {
        if (!drag || drag.moved) return;
        drag.used = true; self.press(i, false);
        emit(game.longPress(i), 'long');
      }, 430);
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || drag.used) return;
      var i = self.cellAt(e);
      if (i < 0 || i === drag.last) return;
      var changes = [];
      if (!drag.moved) {
        drag.moved = true; clearTimeout(drag.lp); self.press(drag.start, false);
        var c0 = game.strokeStart(drag.start); if (c0) changes.push(c0);
      }
      var a = drag.last, ar = Math.floor(a / n), acn = a % n, br = Math.floor(i / n), bc = i % n;
      var steps = Math.max(Math.abs(br - ar), Math.abs(bc - acn));
      for (var t = 1; t <= steps; t++) {
        var j = Math.round(ar + (br - ar) * t / steps) * n + Math.round(acn + (bc - acn) * t / steps);
        var ch = game.paint(j); if (ch) { changes.push(ch); self.flash(j); }
      }
      drag.last = i;
      if (changes.length) emit(changes, 'paint');
    });
    function end(e) {
      if (!drag) return;
      var d = drag; drag = null; clearTimeout(d.lp); self.press(d.start, false);
      if (d.moved) { game.strokeEnd(); emit(null, 'strokeEnd'); }
      else if (!d.used && e.type === 'pointerup') emit(game.tap(d.start), 'tap');
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };
  B.celebrate = function (from, done) {
    var n = this.p.size, fr = Math.floor(from / n), fc = from % n, self = this, delays = [];
    var step = calm() ? 0 : 62;
    this.keys.forEach(function (k, i) {
      if (!k) return;
      var r = Math.floor(i / n), c = i % n, dist = Math.sqrt((r - fr) * (r - fr) + (c - fc) * (c - fc));
      var w = Math.round(dist * step);
      k.style.setProperty('--w', w + 'ms');
      if (R.weight(self.game.board[i])) delays.push(w + 300);
    });
    delays.sort(function (a, b) { return a - b; });
    this.el.classList.add('won');
    this.hintData = null; this.cursor = -1; this.drawOverlay();
    var maxD = 0; this.keys.forEach(function (k) { if (k) maxD = Math.max(maxD, parseInt(k.style.getPropertyValue('--w'), 10) || 0); });
    return { delays: delays, total: calm() ? 200 : maxD + 1000 };
  };

  // ---------- home: the track ----------
  function renderHome() {
    stopPlay();
    app.innerHTML = '';
    var wrap = h('div', { class: 'home' });
    var rated = totalRating();
    wrap.appendChild(h('div', { class: 'home-top' }, [
      h('h1', { class: 'wordmark', html: '<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="1" width="28" height="26" rx="8" fill="#2c3b58"/><rect x="1" y="25" width="28" height="4" rx="2" fill="#182238"/><path d="' + starD(15, 14.5, 8.5, 0.5) + '" fill="#ffc53d" stroke="#ffc53d" stroke-width="2" stroke-linejoin="round"/></svg>Fixed Stars' }),
      h('div', { class: 'tally k', 'aria-label': rated + ' stars earned', html: starSvg('#ffc53d', INK) + rated }),
      h('button', { class: 'k round', 'aria-label': 'Settings', html: icon('sliders'), on: { click: showSettings } })
    ]));
    var wide = window.innerWidth >= 900, nav = null, worldY = {};
    if (wide) { wrap.classList.add('wide'); nav = h('nav', { class: 'worlds', 'aria-label': 'Worlds' }); wrap.appendChild(nav); }
    var track = h('div', { class: 'track' });
    wrap.appendChild(track);
    app.appendChild(wrap);
    var Wd = track.clientWidth || 358, cx = Wd / 2, A = Math.min(wide ? 190 : 118, Wd * 0.3);
    var y = 48, pts = [], firstNext = null, nodeY = {};
    VARIANTS.forEach(function (v, vi) {
      var open = unlocked(vi), list = packs[v.key];
      if (vi > 0 && !open) {
        y += 64;
        var prev = VARIANTS[vi - 1], have = solvedCount(prev.key);
        var gate = h('div', { class: 'gate k', style: { top: y + 'px' } }, [h('span', { class: 'lock', html: icon('lock', ' style="color:#fff"') }),
          h('span', { html: 'Solve <b>' + (4 - have) + ' more</b> in ' + prev.name })]);
        track.appendChild(gate);
        pts.push([cx, y]);
        y += 76;
      } else if (vi > 0) y += 48;
      // world head: emblem on the road, name to the right
      pts.push([cx, y]); worldY[v.key] = y;
      if (nav) {
        var cnt = solvedCount(v.key);
        nav.appendChild(h('button', { class: 'world-btn' + (open ? '' : ' locked'), on: { click: function () { window.scrollTo({ top: track.offsetTop + worldY[v.key] - 120, behavior: calm() ? 'auto' : 'smooth' }); } } }, [
          emblem(v), h('span', { class: 'wb-text' }, [h('b', { text: v.name }), h('span', { class: 'bar' }, [h('i', { style: { width: (cnt / 8 * 100) + '%', background: v.edge } })]), h('small', { text: open ? cnt + ' of 8 solved' : 'Locked' })])
        ]));
      }
      var head = h('div', { class: 'world-head' + (open ? '' : ' locked'), style: { top: (y - 32) + 'px', left: (cx - 32) + 'px' } }, [
        emblem(v),
        h('div', null, [h('h2', { text: v.name }), h('p', null, [h('span', { class: 'count', text: solvedCount(v.key) + ' of 8' }), ' · ' + v.blurb])])
      ]);
      head.addEventListener('click', function () { if (open) showRules(v.key, false); });
      track.appendChild(head);
      y += 108;
      var dir = vi % 2 ? -1 : 1;
      list.forEach(function (p, k) {
        var x = cx + dir * A * Math.sin(k * 0.95), isOpen = nodeOpen(vi, k), best = store.best[p.id], solved = !!store.solved[p.id];
        pts.push([x, y]); nodeY[p.id] = y;
        var isNext = isOpen && !solved && !firstNext;
        if (isNext) firstNext = { x: x, y: y, p: p };
        var node = h('button', { class: 'node k' + (isOpen ? '' : ' locked') + (solved ? ' solved' : '') + (isNext ? ' next' : ''),
          style: { left: x + 'px', top: y + 'px', '--face': isOpen ? v.face : '', '--edge': isOpen ? v.edge : '' },
          'aria-label': v.name + ' ' + (k + 1) + (solved ? ', solved' : isOpen ? '' : ', locked'), disabled: isOpen ? false : 'disabled',
          on: { click: function () { go('#/p/' + p.id); } } });
        if (isOpen) node.appendChild(document.createTextNode(String(k + 1)));
        else node.innerHTML = icon('lock');
        if (solved) {
          var rt = h('span', { class: 'rate' }); var rr = best ? best.r : 1;
          for (var q = 0; q < 3; q++) rt.insertAdjacentHTML('beforeend', q < rr ? starSvg('#ffc53d', INK) : starSvg('#c9d4e1', '#9eadbf'));
          node.appendChild(rt);
        }
        track.appendChild(node);
        if (isNext) {
          var right = x < cx + 10;
          track.appendChild(h('span', { class: 'node-label', style: right ? { left: (x + 48) + 'px', top: y + 'px' } : { right: (Wd - x + 48) + 'px', top: y + 'px' },
            text: (store.games[p.id] ? 'Carry on' : 'Play') + ' · ' + p.size + '×' + p.size }));
        }
        y += 90;
      });
    });
    var H = y + 20;
    track.style.height = H + 'px';
    // road: smooth curve through every stop
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    var road = '<svg class="road" width="' + Wd + '" height="' + H + '" viewBox="0 0 ' + Wd + ' ' + H + '" aria-hidden="true">' +
      '<path d="' + d + '" transform="translate(0 5)" fill="none" stroke="#b3c2d3" stroke-width="22" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#c8d5e3" stroke-width="22" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#f3f6fa" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 13"/></svg>';
    track.insertAdjacentHTML('afterbegin', road);
    wrap.appendChild(h('p', { class: 'home-foot', text: 'Prototype. Progress is saved in this browser.' }));
    var focusY = lastHomeFocus && nodeY[lastHomeFocus] != null ? nodeY[lastHomeFocus] : firstNext ? firstNext.y : null;
    requestAnimationFrame(function () {
      if (focusY != null) window.scrollTo(0, Math.max(0, track.offsetTop + focusY - window.innerHeight * 0.55));
    });
  }
  var lastHomeFocus = null;

  // ---------- play ----------
  var cur = null;
  function stopPlay() { if (cur) { clearInterval(cur.tick); clearTimeout(cur.cardT); document.removeEventListener('keydown', cur.keys); } cur = null; }
  function parseCells(str, n) { return (str || '').split(',').filter(Boolean).map(function (t) { var a = t.split('.'); return (+a[0]) * n + (+a[1]); }); }

  function openPuzzle(id) {
    var p = byId[id]; if (!p) return go('#/');
    stopPlay();
    var game = new Game(p, store.games[id]);
    if (params.get('stars') || params.get('dots') || params.get('doubles')) {
      var n = p.size; game.board = new Array(n * n).fill(EMPTY);
      parseCells(params.get('dots'), n).forEach(function (i) { game.board[i] = DOT; });
      parseCells(params.get('stars'), n).forEach(function (i) { game.board[i] = STAR; });
      parseCells(params.get('doubles'), n).forEach(function (i) { game.board[i] = DOUBLE; });
      game.solved = R.isSolved(p, game.board);
    }
    var autoWin = -1;
    if (params.get('solve') === '1' || params.get('solve') === 'done') {
      var sb = R.solutionBoard(p); game.board = sb.slice();
      if (params.get('solve') === '1') {
        var starsAt = []; sb.forEach(function (x, i) { if (x) starsAt.push(i); });
        autoWin = starsAt[Math.floor(starsAt.length / 2)]; game.board[autoWin] = EMPTY;
      }
      game.solved = R.isSolved(p, game.board);
    }
    var coach = (p.id === 'tutorial-01' && !store.coached && params.get('nocoach') !== '1') ? { step: 0 } : null;
    if (coach && game.weightSum() === 0) game.board = game.board.map(function () { return EMPTY; });
    else coach = null;
    prevConflicts = 0;
    cur = { p: p, v: variantOf(p.variant), game: game, hint: null, coach: coach, solvedAtOpen: game.solved, last: performance.now() };
    renderPlay();
    if (!game.solved && !coach && !store.seen[p.variant] && params.get('norule') !== '1') showRules(p.variant, true);
    if (coach) { store.seen.tutorial = true; save(); }
    if (autoWin >= 0) setTimeout(function () { if (cur && cur.game === game) { var ch = game.set(autoWin, R.solutionBoard(p)[autoWin]); onChange(ch, 'tap'); } }, +(params.get('delay') || 500));
    if (params.get('hint') === '1') setTimeout(askHint, 300);
    if (params.get('rules') === '1') showRules(p.variant, false);
  }

  function boardCell(stage, n, torus) {
    var W = stage.clientWidth, H = stage.clientHeight - 84 - 38 - 24 - window.innerHeight * 0.05;
    var units = n + 0.32 + (torus ? 0.24 : 0);
    return Math.max(30, Math.min(Math.floor(Math.min(W, H) / units), 68));
  }

  function renderPlay() {
    var p = cur.p, v = cur.v, game = cur.game, list = packs[p.variant], idx = list.indexOf(p);
    app.innerHTML = '';
    var root = h('div', { class: 'play' + (calm() ? ' calm' : '') + (game.solved ? ' done' : '') });
    cur.timeEl = h('span', { class: 'time' });
    root.appendChild(h('div', { class: 'topbar' }, [
      h('button', { class: 'k round', 'aria-label': 'Back to the map', html: icon('back'), on: { click: function () { go('#/'); } } }),
      h('div', { class: 'title' }, [h('b', { text: v.name + ' ' + (idx + 1) }), cur.timeEl]),
      h('button', { class: 'k round', 'aria-label': 'How to play ' + v.name, html: icon('help'), on: { click: function () { showRules(p.variant, false); } } }),
      h('button', { class: 'k round', 'aria-label': 'Settings', html: icon('sliders'), on: { click: showSettings } })
    ]));
    var stage = h('div', { class: 'stage' });
    cur.say = h('div', { class: 'say', 'aria-live': 'polite' });
    cur.slots = h('div', { class: 'slots', 'aria-hidden': 'true' });
    var hold = h('div', { class: 'hold' });
    stage.appendChild(cur.say); stage.appendChild(hold); stage.appendChild(cur.slots);
    root.appendChild(stage);
    cur.tools = h('div', { class: 'tools' });
    root.appendChild(cur.tools);
    app.appendChild(root);
    cur.root = root;
    var c = boardCell(stage, p.size, p.torus);
    cur.board = new Board(p, game, c, { onChange: onChange, onSolvedTap: skipCelebration });
    hold.appendChild(cur.board.el);
    buildTools();
    update(-1);
    clearInterval(cur.tick);
    cur.last = performance.now();
    cur.tick = setInterval(tick, 500);
    cur.keys = onKey;
    document.addEventListener('keydown', onKey);
    tick();
  }

  function buildTools() {
    var game = cur.game, t = cur.tools;
    t.innerHTML = '';
    if (game.solved) {
      t.style.gridTemplateColumns = '1fr 1fr';
      var list = packs[cur.p.variant], next = list[list.indexOf(cur.p) + 1];
      t.appendChild(h('button', { class: 'tool k', html: icon('restart') + 'Play again', on: { click: replay } }));
      t.appendChild(h('button', { class: 'tool k gold', html: icon(next ? 'redo' : 'map') + (next ? 'Next level' : 'Map'), on: { click: function () { go(next ? '#/p/' + next.id : '#/'); } } }));
      return;
    }
    t.style.gridTemplateColumns = '';
    cur.btn = {
      undo: h('button', { class: 'tool k', html: icon('undo') + 'Undo', on: { click: function () { if (game.undo()) { clearHint(); sfx.off(); update(-1); persist(); } } } }),
      redo: h('button', { class: 'tool k', html: icon('redo') + 'Redo', on: { click: function () { if (game.redo()) { clearHint(); sfx.off(); update(-1); persist(); } } } }),
      hint: h('button', { class: 'tool k', html: icon('bulb') + 'Hint', on: { click: askHint } }),
      restart: h('button', { class: 'tool k', html: icon('restart') + 'Restart', on: { click: restartAsk } })
    };
    ['undo', 'redo', 'hint', 'restart'].forEach(function (k) { t.appendChild(cur.btn[k]); });
  }
  var restartArmed = null;
  function restartAsk() {
    var b = cur.btn.restart;
    if (restartArmed) { clearTimeout(restartArmed); restartArmed = null; b.innerHTML = icon('restart') + 'Restart'; if (cur.game.restart()) { clearHint(); sfx.off(); update(-1); persist(); } return; }
    b.innerHTML = icon('restart') + 'Sure?';
    restartArmed = setTimeout(function () { restartArmed = null; if (cur && cur.btn) cur.btn.restart.innerHTML = icon('restart') + 'Restart'; }, 2200);
  }
  function replay() {
    var p = cur.p; delete store.games[p.id]; save();
    cur.game = new Game(p); cur.solvedAtOpen = false; renderPlay();
  }
  function persist() { store.games[cur.p.id] = cur.game.toJSON(); save(); }
  function tick() {
    if (!cur) return;
    var now = performance.now(), game = cur.game;
    if (!game.solved && document.visibilityState !== 'hidden' && sheet.hidden) game.elapsed += Math.min(2000, now - cur.last);
    cur.last = now;
    cur.timeEl.textContent = settings.timer ? fmt(game.elapsed) + (cur.p.size ? ' · ' + cur.p.size + '×' + cur.p.size : '') : cur.p.size + '×' + cur.p.size;
  }

  var prevConflicts = 0;
  function onChange(ch, kind) {
    if (!cur) return;
    var game = cur.game, list = ch && ch.length !== undefined ? ch : (ch ? [ch] : []);
    var changed = list.length === 1 ? list[0].i : -1;
    if (kind !== 'strokeEnd' && !list.length) return;
    clearHint();
    list.forEach(function (c) { if (c.to === STAR || c.to === DOUBLE) cur.board.lastStar = c.i; });
    var last = list[list.length - 1];
    if (last) {
      if (last.to === STAR || last.to === DOUBLE) { sfx.star(game.weightSum() - 1); buzz(last.to === DOUBLE ? [10, 30, 14] : 14); }
      else if (last.to === DOT) { sfx.peg(); buzz(6); }
      else { sfx.off(); buzz(5); }
    }
    var info = update(changed, kind);
    var nc = Object.keys(info.conflicts).length + Object.keys(info.badClues).length;
    if (nc > prevConflicts && !game.solved) { setTimeout(sfx.bonk, 90); buzz([12, 40, 12]); }
    prevConflicts = nc;
    persist();
    if (game.solved) win();
  }

  function update(changed, kind) {
    var game = cur.game, v = cur.v, p = cur.p;
    if (cur.coach) coachStep();
    cur.board.forceGhost = !!(cur.coach && cur.coach.step === 1);
    var info = cur.board.refresh(changed, kind);
    // the line above the board
    var say = cur.say; say.className = 'say'; say.innerHTML = '';
    var msg = conflictText(info);
    if (game.solved) say.textContent = cur.solvedAtOpen ? 'Solved. Best ' + fmt((store.best[p.id] || {}).t || game.elapsed) + '.' : 'Solved!';
    else if (cur.hint) {
      say.classList.add('hint'); say.appendChild(h('span', { text: cur.hint.text }));
      if (cur.hint.apply) say.appendChild(h('button', { class: 'act k gold', text: 'Show me', on: { click: applyHint } }));
    } else if (msg) { say.classList.add('bad'); say.appendChild(h('span', { text: msg })); }
    else if (cur.coach && cur.coach.text) { say.classList.add('coach'); say.appendChild(h('span', { text: cur.coach.text })); }
    else say.appendChild(h('span', { text: v.line }));
    // star slots
    var target = game.target(), have = game.weightSum(), html = '';
    for (var k = 0; k < target; k++) html += k < have ? starSvg(game.solved ? '#ffc53d' : INK, INK, 'on') : starSvg('none', '#9eadbf');
    cur.slots.innerHTML = html;
    cur.slots.setAttribute('aria-label', have + ' of ' + target + ' stars');
    if (cur.btn && !game.solved) {
      cur.btn.undo.disabled = !game.undoStack.length;
      cur.btn.redo.disabled = !game.redoStack.length;
      cur.btn.restart.disabled = !game.board.some(function (x) { return x; });
      cur.btn.hint.classList.toggle('lit', !!cur.hint);
    }
    return info;
  }

  function conflictText(info) {
    var r = info.reasons, two = info.perUnit > 1;
    if (r.touch) return 'Two stars are touching. Give them a tile of space.';
    if (r.row) return two ? 'A row has more than two stars.' : 'Two stars share a row.';
    if (r.col) return two ? 'A column has more than two stars.' : 'Two stars share a column.';
    if (r.region) return two ? 'A colour has more than two stars.' : 'Two stars share a colour.';
    if (r.short) return 'A row, column or colour can\'t reach two stars now.';
    if (r.arrow) return 'An arrow isn\'t pointing at the nearest star.';
    if (r.dot) return 'A bead can\'t sit halfway between two stars now.';
    if (r.dark) return 'A star is on a planet\'s dark side.';
    if (r.lit) return 'A lit side has no tile left for its star.';
    if (r.grav) return 'A number\'s pull doesn\'t add up.';
    return null;
  }

  // first-run coach on First Light 1: the one-tile colour first
  function coachStep() {
    var co = cur.coach, game = cur.game, p = cur.p, n = p.size;
    var lone = -1, sizes = {};
    for (var i = 0; i < n * n; i++) { var g = p.regions[Math.floor(i / n)][i % n]; sizes[g] = (sizes[g] || 0) + 1; }
    for (var j = 0; j < n * n; j++) if (sizes[p.regions[Math.floor(j / n)][j % n]] === 1) { lone = j; break; }
    var stars = game.weightSum();
    if (stars === 0) {
      co.step = 0;
      co.text = game.board[lone] === DOT ? 'That\'s a peg: it means "no star here". Tap again for a star.' : 'Every colour gets one star. This colour is one tile big, so its star goes here. Tap it twice.';
      cur.board.hintData = { cells: [lone], focus: lone };
    } else if (stars === 1 && game.board[lone] === STAR) {
      co.step = 1; co.text = 'Stars never touch, and each row, column and colour holds one. The faint dots show tiles that are now out.';
      cur.board.hintData = null;
    } else {
      co.step = 2; co.text = stars >= 4 ? 'One to go.' : (5 - stars) + ' more stars to find. Drag across tiles to peg the ones you\'ve ruled out.';
      cur.board.hintData = null;
    }
    if (game.solved) { store.coached = true; save(); cur.coach = null; }
  }

  function clearHint() { if (cur && cur.hint) { cur.hint = null; cur.board.showHint(null); } }
  function askHint() {
    if (!cur || cur.game.solved) return;
    if (cur.hint) return applyHint();
    var hd = cur.game.hint(); if (!hd) return;
    cur.game.useHint(); persist();
    cur.hint = hd; cur.board.showHint(hd); sfx.hint(); buzz(8);
    update(-1);
  }
  function applyHint() {
    var hd = cur.hint; if (!hd) return;
    var ch = cur.game.applyHint(hd);
    cur.hint = null; cur.board.showHint(null);
    onChange(ch, 'tap');
  }

  function onKey(e) {
    if (!cur || !sheet.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    var b = cur.board, game = cur.game, n = cur.p.size, k = e.key;
    if (!cur.btn || game.solved) return;
    if (k === 'z' || k === 'Z') { e.preventDefault(); (e.shiftKey ? cur.btn.redo : cur.btn.undo).click(); return; }
    if (k === 'y') { cur.btn.redo.click(); return; }
    if (k === 'h') { askHint(); return; }
    var mv = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[k];
    if (mv !== undefined) {
      e.preventDefault();
      if (b.cursor < 0) b.cursor = 0;
      else {
        var r = Math.floor(b.cursor / n), c = b.cursor % n;
        if (k === 'ArrowUp') r = (r + n - 1) % n; if (k === 'ArrowDown') r = (r + 1) % n;
        if (k === 'ArrowLeft') c = (c + n - 1) % n; if (k === 'ArrowRight') c = (c + 1) % n;
        b.cursor = r * n + c;
      }
      b.drawOverlay(); return;
    }
    if (b.cursor < 0 || game.solved) return;
    var i = b.cursor, ch = null;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); ch = game.tap(i); }
    else if (k === 'x' || k === '.') ch = game.set(i, game.board[i] === DOT ? EMPTY : DOT);
    else if (k === 's' || k === '*') ch = game.set(i, game.board[i] === STAR ? EMPTY : STAR);
    else if (k === 'd' && game.K > 1) ch = game.longPress(i);
    else if (k === 'Backspace' || k === 'Delete') ch = game.set(i, EMPTY);
    else return;
    if (ch) { b.flash(i); onChange(ch, 'tap'); }
  }

  // ---------- the solve ----------
  function win() {
    var p = cur.p, game = cur.game, vi = VARIANTS.indexOf(cur.v);
    var before = vi < VARIANTS.length - 1 ? unlocked(vi + 1) : true;
    var wasSolved = !!store.solved[p.id];
    store.solved[p.id] = true;
    var best = store.best[p.id] || {}, rating = game.rating(), t = game.elapsed;
    cur.result = { rating: rating, time: t, prevBest: best.t, newBest: !best.t || t < best.t, unlocked: !before && unlocked(vi + 1) ? VARIANTS[vi + 1] : null, first: !wasSolved };
    store.best[p.id] = { t: best.t ? Math.min(best.t, t) : t, r: Math.max(best.r || 0, rating) };
    delete store.games[p.id];
    if (p.id === 'tutorial-01') store.coached = true;
    save();
    tick();
    var from = cur.board.lastStar >= 0 ? cur.board.lastStar : Math.max(0, game.lastStar);
    var cel = cur.board.celebrate(from);
    sfx.win(cel.delays.slice(0, 9));
    buzz([16, 60, 16, 60, 30]);
    update(-1);
    buildTools();
    cur.cardT = setTimeout(showResult, cel.total);
  }
  function skipCelebration() {
    if (!cur || !cur.result || cur.resultShown) return;
    clearTimeout(cur.cardT);
    showResult();
  }
  function showResult() {
    if (!cur || !cur.result) return;
    cur.resultShown = true;
    cur.board.el.classList.remove('won'); cur.root.classList.add('done'); cur.root.classList.add('resulting');
    var res = cur.result, p = cur.p, v = cur.v, list = packs[p.variant], idx = list.indexOf(p), next = list[idx + 1];
    var head = ['Solved!', 'Nicely done!', 'Spotless!'][res.rating - 1];
    var panel = h('div', { class: 'panel result', role: 'dialog', 'aria-label': 'Puzzle solved' }, [h('div', { class: 'grab' })]);
    var rs = h('div', { class: 'result-stars', 'aria-label': res.rating + ' of 3 stars' });
    panel.appendChild(h('div', { class: 'res-top' }, [h('div', null, [h('h2', { text: head }), h('p', { text: v.name + ' ' + (idx + 1) + ' · ' + p.size + '×' + p.size })]), rs]));
    for (var k = 0; k < 3; k++) {
      var earned = k < res.rating;
      rs.insertAdjacentHTML('beforeend', starSvg(earned ? '#ffc53d' : '#e3e9f0', earned ? INK : '#c3cfdc', (k === 1 ? 'mid ' : '') + (earned && !calm() ? 'pop' : '')));
      var el = rs.lastChild; if (earned) el.style.animationDelay = (120 + k * 140) + 'ms';
    }
    panel.appendChild(h('div', { class: 'checks' }, [
      h('span', { class: 'time', html: '<small>Time</small> ' + fmt(res.time) }),
      h('span', { class: 'time', html: '<small>' + (res.newBest && res.prevBest ? 'New best' : 'Best') + '</small> ' + fmt(res.newBest ? res.time : res.prevBest) }),
      h('span', { class: cur.game.hints ? 'miss' : '', html: icon(cur.game.hints ? 'cross' : 'check') + (cur.game.hints ? 'Used a hint' : 'No hints') }),
      h('span', { class: cur.game.undos ? 'miss' : '', html: icon(cur.game.undos ? 'cross' : 'check') + (cur.game.undos ? 'Used undo' : 'No undo') })
    ]));
    if (res.unlocked) panel.appendChild(h('div', { class: 'unlock' }, [emblem(res.unlocked), h('div', null, [h('b', { text: res.unlocked.name + ' is open' }), h('span', { text: res.unlocked.blurb + '.' })])]));
    panel.appendChild(h('div', { class: 'btn-row' }, [
      h('button', { class: 'btn k', html: icon('map') + 'Map', on: { click: function () { go('#/'); } } }),
      h('button', { class: 'btn k gold', text: next ? 'Next level' : (res.unlocked ? 'Try ' + res.unlocked.name : 'Back to map'),
        on: { click: function () { closeSheet(); go(next ? '#/p/' + next.id : res.unlocked ? '#/p/' + packs[res.unlocked.key][0].id : '#/'); } } })
    ]));
    openSheet(panel, true);
  }

  // ---------- sheets ----------
  function openSheet(panel, clear) {
    sheet.innerHTML = ''; sheet.className = 'sheet' + (clear ? ' clear' : '') + (calm() ? ' calm' : '');
    sheet.appendChild(panel); sheet.hidden = false;
    panel.setAttribute('tabindex', '-1');
    if (lastKey) setTimeout(function () { try { panel.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  var lastKey = false;
  document.addEventListener('keydown', function () { lastKey = true; }, true);
  document.addEventListener('pointerdown', function () { lastKey = false; }, true);
  function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; if (cur) cur.last = performance.now(); }
  sheet.addEventListener('click', function (e) { if (e.target === sheet && !sheet.classList.contains('clear')) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  function showRules(key, first) {
    var v = variantOf(key), rule = RULES[key], m = rule.mini;
    var mp = { id: 'mini-' + key, variant: m.variant || key, size: m.size, torus: !!m.torus, regions: m.regions, clues: m.clues, solution: [] };
    var mg = new Game(mp);
    m.stars.forEach(function (i) { mg.board[i] = STAR; });
    (m.doubles || []).forEach(function (i) { mg.board[i] = DOUBLE; });
    mg.board[m.missing] = EMPTY; mg.solved = false;
    var panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': v.name + ', how to play' }, [h('div', { class: 'grab' })]);
    panel.appendChild(h('div', { class: 'row-head' }, [emblem(v), h('div', null, [h('h2', { text: v.name }), h('p', { text: first ? 'New rule' : 'How to play' })])]));
    var ul = h('ul', { class: 'rules-list' });
    rule.rules.forEach(function (t) { ul.appendChild(h('li', { html: starSvg(v.face, INK) + '<span></span>' })); ul.lastChild.lastChild.textContent = t; });
    panel.appendChild(ul);
    var task = h('div', { class: 'rule-task', text: rule.task });
    var mini = h('div', { class: 'rule-mini' });
    var cellPx = m.size > 5 ? 34 : m.size > 4 ? 40 : 46;
    var mb = new Board(mp, mg, cellPx, { onChange: function (ch, kind) {
      if (!ch) return;
      if (ch.to === STAR || ch.to === DOUBLE) { sfx.star(4); buzz(14); } else if (ch.to === DOT) { sfx.peg(); buzz(6); } else sfx.off();
      var info = mb.refresh(ch.i, kind);
      if (mg.solved) {
        var cel = mb.celebrate(ch.i); sfx.win(cel.delays.slice(0, 6));
        task.className = 'rule-task yay'; task.textContent = 'That\'s it. You\'ve got the rule.';
      } else {
        var msg = conflictText(info);
        task.className = 'rule-task'; task.textContent = msg || rule.task;
      }
    } });
    mini.appendChild(h('div', { style: { position: 'relative' } }, [mb.el]));
    panel.appendChild(mini);
    panel.appendChild(task);
    panel.appendChild(h('button', { class: 'btn k gold', text: first ? 'Let\'s play' : 'Back to the puzzle', on: { click: function () { store.seen[key] = true; save(); closeSheet(); } } }));
    if (!cur) panel.lastChild.textContent = 'Close';
    openSheet(panel, false);
  }

  function showSettings() {
    var panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Settings' }, [h('div', { class: 'grab' }), h('h2', { text: 'Settings' })]);
    function row(key, title, sub, after) {
      var sw = h('button', { class: 'switch', role: 'switch', 'aria-checked': String(!!settings[key]), 'aria-label': title, on: { click: function () {
        settings[key] = !settings[key]; sw.setAttribute('aria-checked', String(settings[key])); save();
        if (settings[key] && key === 'sound') sfx.star(3);
        if (settings[key] && key === 'haptics') buzz(14);
        if (after) after();
      } } });
      panel.appendChild(h('div', { class: 'setting' }, [h('div', null, [h('b', { text: title }), h('small', { text: sub })]), sw]));
    }
    row('sound', 'Sound', 'Woody clicks as you play.');
    row('haptics', 'Haptics', 'A tap you can feel, where your phone supports it.');
    row('autopeg', 'Show ruled-out tiles', 'Faint dots mark tiles a star already rules out.', function () { if (cur) update(-1); });
    row('timer', 'Timer', 'Show the clock while you play.', function () { if (cur) tick(); });
    row('calm', 'Calm motion', 'Fewer bounces and flips.', function () { if (cur) cur.root.classList.toggle('calm', calm()); });
    var armed = false;
    var reset = h('button', { class: 'link danger', text: 'Reset all progress', on: { click: function () {
      if (!armed) { armed = true; reset.textContent = 'Tap again to erase every solve and best time'; return; }
      store = {}; fill(); settings = store.settings; save(); closeSheet(); go('#/'); route();
    } } });
    panel.appendChild(h('button', { class: 'link', text: 'Replay the first lesson', on: { click: function () {
      store.coached = false; delete store.games['tutorial-01']; save(); closeSheet(); if (location.hash === '#/p/tutorial-01') route(); else go('#/p/tutorial-01');
    } } }));
    panel.appendChild(reset);
    panel.appendChild(h('button', { class: 'btn k ink small', text: 'Done', on: { click: closeSheet } }));
    openSheet(panel, false);
  }

  // ---------- router ----------
  function route() {
    closeSheet();
    var hs = location.hash.replace(/^#\/?/, '').split('/');
    if (hs[0] === 'p' && hs[1]) { lastHomeFocus = hs[1]; openPuzzle(hs[1]); }
    else renderHome();
    if (params.get('settings') === '1') showSettings();
  }
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (cur && !cur.result) renderPlay(); else if (!cur) renderHome(); }, 150); });
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () { if (cur) { cur.last = performance.now(); persist(); } });

  save();
  Promise.all(VARIANTS.map(function (v) {
    return fetch('../../packs/' + v.key + '.json').then(function (r) { return r.json(); }).then(function (d) {
      packs[v.key] = d.puzzles; d.puzzles.forEach(function (p) { byId[p.id] = p; });
    });
  })).then(function () {
    if (params.get('demo')) {
      var k = +params.get('demo');
      VARIANTS.forEach(function (v, vi) { packs[v.key].slice(0, Math.max(0, k - vi * 2)).forEach(function (p, j) { store.solved[p.id] = true; store.best[p.id] = store.best[p.id] || { t: 60000 + j * 17000, r: 3 - (j % 3) }; }); });
      store.coached = true; save();
    }
    // first run: straight into the first puzzle, coached
    if (!location.hash && !store.coached && !Object.keys(store.solved).length && params.get('nocoach') !== '1') { location.replace('#/p/tutorial-01'); return; }
    route();
  }).catch(function (e) { app.textContent = 'Could not load the puzzle packs.'; console.error(e); });
})();
