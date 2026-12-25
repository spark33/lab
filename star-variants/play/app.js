/* Fixed Stars v3 prototype. Plain JS, no build. Rules live in rules.js. */
(function () {
  'use strict';
  var R = window.FSRules, EMPTY = R.EMPTY, DOT = R.DOT, STAR = R.STAR, DOUBLE = R.DOUBLE;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var params = new URLSearchParams(location.search);

  var VARIANTS = [
    { key: 'tutorial', name: 'Tutorial', blurb: 'The base rule. One star in every row, column and region.',
      hint: 'One star in every row, column and region.' },
    { key: 'nearsight', name: 'Nearsight', blurb: 'Arrows point to the nearest star in their row or column.',
      hint: 'Arrows point to the nearest star in their row or column.' },
    { key: 'binary', name: 'Binary', blurb: 'No regions. Each dot sits halfway between two stars.',
      hint: 'No regions. Each dot sits halfway between two stars.' },
    { key: 'wraparound', name: 'Wraparound', blurb: 'The edges connect. Regions and stars cross them.',
      hint: 'The edges connect. Stars across an edge touch.' },
    { key: 'starlight', name: 'Starlight', blurb: 'No regions. Planets show which sides face a star.',
      hint: 'No regions. A lit side faces a star, a dark side none.' },
    { key: 'doubles', name: 'Doubles', blurb: 'Two stars in every row, column and region. A cell may hold two.',
      hint: 'Two stars per row, column and region. Tap a star again for a double.' },
    { key: 'gravity', name: 'Gravity', blurb: 'Numbers add up the pull of the nearest stars around them.',
      hint: 'Each number: 4 per star next to it, 2 two away, 1 three away.' }
  ];
  var RULES = {
    tutorial: {
      text: ['Place one star in every row, every column and every outlined region.',
        'Stars never touch, not even at a corner.',
        'Tap a cell once for a dot (no star here), twice for a star. Drag to dot several cells.'],
      caption: 'A solved 4×4: one star per row, column and region.',
      mini: { size: 4, torus: false, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14], clues: {} }
    },
    nearsight: {
      text: ['Same rules, plus arrows.',
        'An arrow points to the nearest star in its row or its column. If both are equally near, the cell shows both arrows.',
        'Arrow cells never hold a star.'],
      caption: 'Row star is 2 away, column star 1 away, so the arrow points down.',
      mini: { size: 4, torus: false, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14],
        clues: { arrows: [{ r: 2, c: 2, dirs: ['down'] }] } }
    },
    wraparound: {
      text: ['Same rules, but the edges connect: left touches right, top touches bottom.',
        'A region can continue on the other side. Its edge is dashed and notched where it wraps.',
        'Stars on opposite edges of the same row or column count as touching.'],
      caption: 'The outer columns are one region: it wraps around the side.',
      mini: { size: 4, torus: true, regions: [[0,1,1,0],[0,1,1,0],[2,2,3,3],[2,2,3,3]], stars: [], clues: {} }
    },
    binary: {
      text: ['No regions. One star in every row and column. Stars never touch.',
        'Each dot sits exactly halfway between two stars: on a cell, an edge or a corner. Not every halfway point is marked.',
        'A dot on a cell does not block it. That cell can still hold a star.'],
      caption: 'The dot is halfway between the stars in rows 2 and 3.',
      mini: { size: 4, torus: false, regions: null, stars: [1,7,8,14], clues: { dots: [{ R: 3, C: 3 }] } }
    },
    starlight: {
      text: ['No regions. One star in every row and column. Stars never touch.',
        'A planet\'s lit side faces a star in its row or column. A dark side faces none.',
        'Planets block the light and never hold a star.'],
      caption: 'The top planet is lit on the left: that row\'s star is to its left. The planet below blocks its column.',
      mini: { size: 5, torus: false, regions: null, stars: [0,7,14,16,23],
        clues: { planets: [{ r: 0, c: 3, lit: ['left'] }, { r: 1, c: 3, lit: ['down', 'left'] }] } }
    },
    doubles: {
      text: ['Two stars in every row, column and region.',
        'A cell may hold a double star, which counts as two. Stars never touch, not even at a corner.',
        'Tap a cell for a dot, again for a star, again for a double.'],
      caption: 'Each row, column and region holds two: two single stars, or one double.',
      mini: { size: 6, torus: false, variant: 'doubles',
        regions: [[0,0,1,1,2,2],[0,0,1,2,2,2],[0,0,1,1,2,2],[4,4,4,3,3,3],[4,4,4,5,3,3],[4,4,5,5,5,5]],
        stars: [0,2,12,14], doubles: [10,23,25,33], clues: {} }
    },
    gravity: {
      text: ['One star in every row, column and region. Stars never touch.',
        'Each number adds up the pull of the first star in each of the 8 directions: 4 next to it, 2 two cells away, 1 three away.',
        'Number cells are never stars and don\'t block.'],
      caption: '6: a star next to it on the left (4) and one two cells up (2).',
      mini: { size: 4, torus: false, regions: [[0,0,1,1],[0,0,1,1],[2,2,3,3],[2,2,3,3]], stars: [1,7,8,14],
        clues: { gravity: [{ r: 3, c: 3, v: 6 }] } }
    }
  };

  // ---------- storage ----------
  var LS = 'fixedstars.v1';
  var store;
  try { store = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { store = {}; }
  store.solved = store.solved || {}; store.boards = store.boards || {}; store.seen = store.seen || {};
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }

  // ---------- data ----------
  var packs = {}, byId = {};
  function solvedCount(key) { return (packs[key] || []).filter(function (p) { return store.solved[p.id]; }).length; }
  function unlocked(vi) {
    if (vi === 0 || params.get('unlock') === 'all') return true;
    return solvedCount(VARIANTS[vi - 1].key) >= 4;
  }
  function variantOf(key) { for (var i = 0; i < VARIANTS.length; i++) if (VARIANTS[i].key === key) return VARIANTS[i]; }

  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { el.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (k) { if (k) el.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return el;
  }
  function s(tag, attrs) {
    var el = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }
  function go(hash) { location.hash = hash; }

  // ---------- home ----------
  function renderHome() {
    cur = null;
    app.innerHTML = '';
    app.appendChild(h('header', { class: 'home-head' }, [
      h('h1', { text: 'Fixed Stars' }),
      h('p', { text: 'Star Battle, with the rules bent a little further in each set. One star in every row and column, and stars never touch.' })
    ]));
    var list = h('ul', { class: 'variants' });
    VARIANTS.forEach(function (v, vi) {
      var open = unlocked(vi);
      var blurb = open ? v.blurb : 'Solve 4 ' + VARIANTS[vi - 1].name + ' puzzles to open.';
      list.appendChild(h('li', null, [h('button', { class: 'variant-row', disabled: open ? false : 'disabled',
        on: { click: function () { if (open) go('#/v/' + v.key); } } }, [
        h('span', { class: 'name', text: v.name }),
        h('span', { class: 'count', text: open ? solvedCount(v.key) + '/8' : 'Locked' }),
        h('span', { class: 'blurb', text: blurb })
      ])]));
    });
    app.appendChild(list);
    app.appendChild(h('p', { class: 'home-foot', text: 'Prototype. Progress is saved in this browser.' }));
  }

  // ---------- level select ----------
  function starPath(cx, cy, R1) {
    var pts = [], r2 = R1 * 0.45;
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : R1;
      pts.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function renderLevels(key) {
    cur = null;
    var v = variantOf(key); if (!v) return go('#/');
    app.innerHTML = '';
    app.appendChild(h('div', { class: 'bar' }, [
      h('button', { class: 'link', text: 'Back', on: { click: function () { go('#/'); } } }), h('span'), h('span', { style: 'width:44px' })
    ]));
    app.appendChild(h('header', { class: 'levels-head' }, [
      h('h2', { text: v.name }), h('p', { text: solvedCount(key) + ' of 8 solved' })
    ]));
    var grid = h('div', { class: 'levels' });
    packs[key].forEach(function (p, i) {
      var solved = !!store.solved[p.id], started = !solved && store.boards[p.id] && store.boards[p.id].some(function (x) { return x; });
      var b = h('button', { class: 'level' + (solved ? ' solved' : '') + (started ? ' started' : ''), 'aria-label': v.name + ' ' + (i + 1) + (solved ? ', solved' : ''),
        on: { click: function () { go('#/p/' + p.id); } } }, [
        h('span', { class: 'num', text: String(i + 1) }), h('span', { class: 'size', text: p.size + '×' + p.size })
      ]);
      if (solved) {
        var m = s('svg', { class: 'mark', viewBox: '0 0 12 12' }); m.appendChild(s('path', { d: starPath(6, 6.4, 5.8), fill: '#1d1d1b' }));
        b.appendChild(m);
      }
      grid.appendChild(b);
    });
    app.appendChild(grid);
  }

  // ---------- board drawing (shared by puzzle and rule diagrams) ----------
  function drawBoard(p, board, size, opts) {
    opts = opts || {};
    var n = p.size, cell = size / n, pad = p.torus ? 9 : 2;
    var svg = s('svg', { width: size + pad * 2, height: size + pad * 2, viewBox: (-pad) + ' ' + (-pad) + ' ' + (size + pad * 2) + ' ' + (size + pad * 2), role: 'img' });
    var clues = R.clueMap(p), blocks = R.blockMap(p), info = opts.info || { conflicts: {}, badClues: {} };
    var thick = Math.max(2.5, Math.round(cell * 0.06 * 2) / 2), thin = 1;
    svg.appendChild(s('rect', { x: 0, y: 0, width: size, height: size, fill: '#fcfcfa' }));
    for (var i = 0; i < n * n; i++) {
      var r = Math.floor(i / n), c = i % n;
      if (blocks[i]) svg.appendChild(s('rect', { x: c * cell, y: r * cell, width: cell, height: cell, fill: '#e8e7e1' }));
      else if (info.conflicts[i]) svg.appendChild(s('rect', { x: c * cell, y: r * cell, width: cell, height: cell, fill: '#c2402a', 'fill-opacity': '0.13' }));
    }
    for (var k = 1; k < n; k++) {
      svg.appendChild(s('line', { x1: k * cell, y1: 0, x2: k * cell, y2: size, stroke: '#d9d8d2', 'stroke-width': thin }));
      svg.appendChild(s('line', { x1: 0, y1: k * cell, x2: size, y2: k * cell, stroke: '#d9d8d2', 'stroke-width': thin }));
    }
    var reg = p.regions, ink = '#1d1d1b';
    function seg(x1, y1, x2, y2, extra) {
      var a = { x1: x1, y1: y1, x2: x2, y2: y2, stroke: ink, 'stroke-width': thick, 'stroke-linecap': 'square' };
      Object.keys(extra || {}).forEach(function (q) { a[q] = extra[q]; });
      svg.appendChild(s('line', a));
    }
    if (reg) {
      for (var r2 = 0; r2 < n; r2++) for (var c2 = 0; c2 < n; c2++) {
        if (c2 < n - 1 && reg[r2][c2] !== reg[r2][c2 + 1]) seg((c2 + 1) * cell, r2 * cell, (c2 + 1) * cell, (r2 + 1) * cell);
        if (r2 < n - 1 && reg[r2][c2] !== reg[r2 + 1][c2]) seg(c2 * cell, (r2 + 1) * cell, (c2 + 1) * cell, (r2 + 1) * cell);
      }
    }
    // frame
    if (!p.torus || !reg) {
      svg.appendChild(s('rect', { x: 0, y: 0, width: size, height: size, fill: 'none', stroke: ink, 'stroke-width': thick }));
    } else {
      var open = { 'stroke-width': 1.5, 'stroke-dasharray': '4 4', 'stroke-linecap': 'butt' };
      var notch = 8;
      for (var j = 0; j < n; j++) {
        var wrapV = reg[0][j] === reg[n - 1][j];   // column j wraps top-bottom
        var wrapH = reg[j][0] === reg[j][n - 1];   // row j wraps left-right
        var x0 = j * cell, x1 = (j + 1) * cell, mid = (j + 0.5) * cell;
        if (wrapV) {
          seg(x0, 0, x1, 0, open); seg(x0, size, x1, size, open);
          seg(mid, 0, mid, -notch, { 'stroke-linecap': 'butt' }); seg(mid, size, mid, size + notch, { 'stroke-linecap': 'butt' });
        } else { seg(x0, 0, x1, 0); seg(x0, size, x1, size); }
        if (wrapH) {
          seg(0, x0, 0, x1, open); seg(size, x0, size, x1, open);
          seg(0, mid, -notch, mid, { 'stroke-linecap': 'butt' }); seg(size, mid, size + notch, mid, { 'stroke-linecap': 'butt' });
        } else { seg(0, x0, 0, x1); seg(size, x0, size, x1); }
      }
    }
    // clues
    Object.keys(clues).forEach(function (key) {
      var ci = +key, r = Math.floor(ci / n), c = ci % n, cx = (c + 0.5) * cell, cy = (r + 0.5) * cell;
      var col = info.badClues[ci] ? '#c2402a' : ink, dirs = clues[ci], L = cell * 0.3, hd = cell * 0.12;
      dirs.forEach(function (d) {
        var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
        var sx, sy, ex, ey;
        if (dirs.length === 1) { sx = cx - v[0] * L; sy = cy - v[1] * L; ex = cx + v[0] * L; ey = cy + v[1] * L; }
        else {
          // two arrows: shift each one away from the other so they read as two marks
          var other = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dirs[0] === d ? dirs[1] : dirs[0]];
          var ox = cx - other[0] * cell * 0.2, oy = cy - other[1] * cell * 0.2;
          sx = ox - v[0] * cell * 0.1; sy = oy - v[1] * cell * 0.1; ex = ox + v[0] * cell * 0.3; ey = oy + v[1] * cell * 0.3;
        }
        var px = -v[1], py = v[0];
        svg.appendChild(s('path', { d: 'M' + sx + ',' + sy + 'L' + ex + ',' + ey + 'M' + (ex - v[0] * hd + px * hd) + ',' + (ey - v[1] * hd + py * hd) + 'L' + ex + ',' + ey + 'L' + (ex - v[0] * hd - px * hd) + ',' + (ey - v[1] * hd - py * hd),
          fill: 'none', stroke: col, 'stroke-width': Math.max(2, cell * 0.055), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      });
    });
    // planets (Starlight): an ink ring; each lit side gets a short heavy ray toward that side. Dark planet = plain ring.
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      var cx = (q.c + 0.5) * cell, cy = (q.r + 0.5) * cell, col = info.badClues[q.r * n + q.c] ? '#c2402a' : ink;
      var rp = cell * 0.2;
      svg.appendChild(s('circle', { cx: cx, cy: cy, r: rp, fill: '#fcfcfa', stroke: col, 'stroke-width': Math.max(1.75, cell * 0.045) }));
      q.lit.forEach(function (side) {
        var v = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }[side], r0 = cell * 0.29, r1 = cell * 0.47;
        svg.appendChild(s('line', { x1: cx + r0 * v[0], y1: cy + r0 * v[1], x2: cx + r1 * v[0], y2: cy + r1 * v[1],
          stroke: col, 'stroke-width': Math.max(3, cell * 0.075), 'stroke-linecap': 'butt' }));
      });
    });
    // Gravity numbers: on a shaded cell, red when the pull can't add up.
    ((p.clues && p.clues.gravity) || []).forEach(function (g) {
      var t = s('text', { x: (g.c + 0.5) * cell, y: (g.r + 0.5) * cell, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': Math.round(cell * 0.5), class: 'num', fill: info.badClues[g.r * n + g.c] ? '#c2402a' : ink });
      t.textContent = String(g.v);
      svg.appendChild(t);
    });
    // marks
    var centreDot = {};
    ((p.clues && p.clues.dots) || []).forEach(function (d) { if (d.R % 2 === 0 && d.C % 2 === 0) centreDot[(d.R / 2) * n + d.C / 2] = true; });
    for (var m = 0; m < n * n; m++) {
      var rr = Math.floor(m / n), cc = m % n, x = (cc + 0.5) * cell, y = (rr + 0.5) * cell;
      if (board[m] === DOT) {
        if (centreDot[m]) svg.appendChild(s('circle', { cx: x, cy: y, r: cell * 0.24, fill: 'none', stroke: '#8b8a84', 'stroke-width': Math.max(1.5, cell * 0.04) }));
        else svg.appendChild(s('circle', { cx: x, cy: y, r: Math.max(2.5, cell * 0.07), fill: '#8b8a84' }));
      } else if (board[m] === STAR) {
        svg.appendChild(s('path', { d: starPath(x, y + cell * 0.02, cell * 0.33), class: 'star' + (opts.newStar === m ? ' star-new' : ''),
          fill: info.conflicts[m] ? '#c2402a' : ink }));
      } else if (board[m] === DOUBLE) {
        // A double: two overlapping stars, the front one cut out of the back one by a paper outline.
        var dcol = info.conflicts[m] ? '#c2402a' : ink, grp = s('g', { class: 'star' + (opts.newStar === m ? ' star-new' : ''), fill: dcol });
        grp.appendChild(s('path', { d: starPath(x + cell * 0.13, y - cell * 0.11, cell * 0.28) }));
        grp.appendChild(s('path', { d: starPath(x - cell * 0.11, y + cell * 0.12, cell * 0.28), stroke: '#fcfcfa',
          'stroke-width': Math.max(1.5, cell * 0.05), 'paint-order': 'stroke', 'stroke-linejoin': 'round' }));
        svg.appendChild(grp);
      }
    }
    // Binary dots, drawn last. Doubled coords: (R, C) sits at (C/2 + .5, R/2 + .5) cells. Solid ink, larger
    // than the grey "no star" mark; over a star it shows as a ring so the star still reads.
    ((p.clues && p.clues.dots) || []).forEach(function (d, k) {
      var x = (d.C / 2 + 0.5) * cell, y = (d.R / 2 + 0.5) * cell, col = info.badClues['d' + k] ? '#c2402a' : ink;
      var rd = Math.max(4, cell * 0.13), onStar = d.R % 2 === 0 && d.C % 2 === 0 && board[(d.R / 2) * n + d.C / 2] === STAR;
      if (onStar) svg.appendChild(s('circle', { cx: x, cy: y, r: rd * 0.8, fill: '#fcfcfa', stroke: col, 'stroke-width': Math.max(1.5, rd * 0.4) }));
      else svg.appendChild(s('circle', { cx: x, cy: y, r: rd, fill: col, stroke: '#fcfcfa', 'stroke-width': Math.max(1, cell * 0.025) }));
    });
    return { svg: svg, pad: pad, cell: cell };
  }

  // ---------- puzzle ----------
  var cur = null;
  function boardSize(n, torus) {
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var w = Math.min(vw - 20 - (torus ? 18 : 4), 560);
    var hgt = (document.documentElement.clientHeight || window.innerHeight) - 200;
    var px = Math.floor(Math.min(w, Math.max(hgt, n * 44)));
    return px - (px % n);
  }
  function parseCells(str, n) {
    return (str || '').split(',').filter(Boolean).map(function (t) { var a = t.split('.'); return (+a[0]) * n + (+a[1]); });
  }
  function openPuzzle(id) {
    var p = byId[id]; if (!p) return go('#/');
    var n = p.size, saved = store.boards[id];
    var board = saved && saved.length === n * n ? saved.slice() : new Array(n * n).fill(EMPTY);
    if (params.get('stars') || params.get('dots') || params.get('doubles')) {
      board = new Array(n * n).fill(EMPTY);
      parseCells(params.get('dots'), n).forEach(function (i) { board[i] = DOT; });
      parseCells(params.get('stars'), n).forEach(function (i) { board[i] = STAR; });
      parseCells(params.get('doubles'), n).forEach(function (i) { board[i] = DOUBLE; });
    }
    if (params.get('solve') === '1') board = R.solutionBoard(p);
    cur = { p: p, board: board, undo: [], newStar: -1, solved: !!store.solved[id] && R.isSolved(p, board) };
    renderPuzzle();
    if (!store.seen[p.variant] && params.get('norule') !== '1') showRules(p.variant, true);
  }
  function persist() { store.boards[cur.p.id] = cur.board.slice(); save(); }
  function pushUndo() { cur.undo.push(cur.board.slice()); if (cur.undo.length > 200) cur.undo.shift(); }

  function statusText(info) {
    var r = info.reasons;
    if (r.touch) return 'Two stars touch.';
    if (info.perUnit > 1) {
      if (r.row) return 'A row has more than two stars.';
      if (r.col) return 'A column has more than two stars.';
      if (r.region) return 'A region has more than two stars.';
      if (r.short) return 'A row, column or region can no longer reach two stars.';
    }
    if (r.row) return 'Two stars share a row.';
    if (r.col) return 'Two stars share a column.';
    if (r.region) return 'Two stars share a region.';
    if (r.clue) return 'A star sits on a clue cell.';
    if (r.arrow) return 'An arrow disagrees with the stars in its row and column.';
    if (r.dot) return 'A dot can no longer sit halfway between two stars.';
    if (r.dark) return 'A star sits on a planet\'s dark side.';
    if (r.lit) return 'A lit side has no cell left for its star.';
    if (r.grav) return 'A number\'s pull doesn\'t add up.';
    return null;
  }

  function renderPuzzle() {
    var p = cur.p, v = variantOf(p.variant), list = packs[p.variant], idx = list.indexOf(p);
    var info = R.analyse(p, cur.board);
    var wasSolved = cur.solved;
    cur.solved = R.isSolved(p, cur.board);
    if (cur.solved && !store.solved[p.id]) { store.solved[p.id] = true; save(); }
    app.innerHTML = '';
    app.appendChild(h('div', { class: 'bar' }, [
      h('button', { class: 'link', text: 'Back', on: { click: function () { go('#/v/' + p.variant); } } }),
      h('div', { class: 'title' }, [v.name + ' ' + (idx + 1), h('small', { text: p.size + '×' + p.size })]),
      h('button', { class: 'link', text: 'Rules', on: { click: function () { showRules(p.variant, false); } } })
    ]));
    var wrap = h('div', { class: 'puzzle' });
    var size = boardSize(p.size, p.torus);
    var drawn = drawBoard(p, cur.board, size, { info: info, newStar: cur.newStar });
    cur.newStar = -1;
    var bw = h('div', { class: 'board-wrap' + (cur.solved ? ' solved-board' : '') });
    bw.appendChild(drawn.svg);
    wrap.appendChild(bw);
    if (!cur.solved) attachInput(drawn.svg, drawn, p);

    var msg = statusText(info), st;
    if (cur.solved) {
      var unlockNote = '';
      var vi = VARIANTS.indexOf(v);
      if (!wasSolved && vi < VARIANTS.length - 1 && solvedCount(p.variant) === 4) unlockNote = ' ' + VARIANTS[vi + 1].name + ' is open.';
      st = h('div', { class: 'status', text: 'Solved.' + unlockNote });
    } else if (msg) st = h('div', { class: 'status bad', text: msg });
    else {
      var placed = info.starCount;
      st = h('div', { class: 'status' }, [h('span', { text: v.hint }),
        placed ? h('small', { text: placed + ' of ' + p.size * info.perUnit + ' stars placed' }) : null]);
    }
    wrap.appendChild(st);
    var ctr = h('div', { class: 'controls' });
    if (cur.solved) {
      var next = list[idx + 1];
      ctr.appendChild(h('button', { class: 'btn', text: 'Levels', on: { click: function () { go('#/v/' + p.variant); } } }));
      ctr.appendChild(h('button', { class: 'btn primary', text: next ? 'Next' : 'Done',
        on: { click: function () { go(next ? '#/p/' + next.id : '#/'); } } }));
    } else {
      ctr.appendChild(h('button', { class: 'btn', text: 'Undo', disabled: cur.undo.length ? false : 'disabled',
        on: { click: function () { if (!cur.undo.length) return; cur.board = cur.undo.pop(); persist(); renderPuzzle(); } } }));
      ctr.appendChild(h('button', { class: 'btn', text: 'Restart', disabled: cur.board.some(function (x) { return x; }) ? false : 'disabled',
        on: { click: function () { pushUndo(); cur.board = cur.board.map(function () { return EMPTY; }); persist(); renderPuzzle(); } } }));
    }
    wrap.appendChild(ctr);
    app.appendChild(wrap);
  }

  function attachInput(svg, drawn, p) {
    var n = p.size, clues = R.blockMap(p), drag = null;
    function cellAt(e) {
      var rect = svg.getBoundingClientRect(), scale = rect.width / (n * drawn.cell + drawn.pad * 2);
      var x = (e.clientX - rect.left) / scale - drawn.pad, y = (e.clientY - rect.top) / scale - drawn.pad;
      var c = Math.floor(x / drawn.cell), r = Math.floor(y / drawn.cell);
      if (r < 0 || c < 0 || r >= n || c >= n) return -1;
      return r * n + c;
    }
    function paint(i) {
      if (i < 0 || clues[i] || drag.done[i]) return;
      drag.done[i] = true;
      if (drag.mode === 'dot' && cur.board[i] === EMPTY) cur.board[i] = DOT;
      if (drag.mode === 'erase' && cur.board[i] === DOT) cur.board[i] = EMPTY;
    }
    function paintLine(a, b) {
      var ar = Math.floor(a / n), ac = a % n, br = Math.floor(b / n), bc = b % n;
      var steps = Math.max(Math.abs(br - ar), Math.abs(bc - ac));
      for (var t = 1; t <= steps; t++) paint(Math.round(ar + (br - ar) * t / steps) * n + Math.round(ac + (bc - ac) * t / steps));
    }
    svg.addEventListener('pointerdown', function (e) {
      var i = cellAt(e); if (i < 0 || clues[i]) return;
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { start: i, last: i, moved: false, mode: null, done: {} };
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var i = cellAt(e); if (i < 0 || i === drag.last) return;
      if (!drag.moved) {
        drag.moved = true; pushUndo();
        drag.mode = cur.board[drag.start] === DOT ? 'erase' : 'dot';
        paint(drag.start);
      }
      paintLine(drag.last, i); drag.last = i;
      persist(); renderPuzzleKeepDrag();
    });
    function end(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved && e.type === 'pointerup') {
        pushUndo();
        var i = d.start; cur.board[i] = (cur.board[i] + 1) % (R.perUnit(p) > 1 ? 4 : 3);   // Doubles: ... star, double, empty
        if (cur.board[i] === STAR || cur.board[i] === DOUBLE) cur.newStar = i;
        persist();
      }
      renderPuzzle();
    }
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    // During a drag, redraw only the board in place so pointer capture survives.
    function renderPuzzleKeepDrag() {
      var info = R.analyse(p, cur.board);
      var fresh = drawBoard(p, cur.board, n * drawn.cell, { info: info });
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      while (fresh.svg.firstChild) svg.appendChild(fresh.svg.firstChild);
    }
  }

  // ---------- rule sheet ----------
  function showRules(key, first) {
    var v = variantOf(key), rule = RULES[key];
    var mini = rule.mini, board = new Array(mini.size * mini.size).fill(EMPTY);
    mini.stars.forEach(function (i) { board[i] = STAR; });
    (mini.doubles || []).forEach(function (i) { board[i] = DOUBLE; });
    var dia = drawBoard(mini, board, mini.size > 4 ? 170 : 152, {}).svg;
    sheet.innerHTML = '';
    var inner = h('div', { class: 'sheet-inner', role: 'dialog', 'aria-label': v.name + ' rules' }, [h('h2', { text: v.name })]);
    rule.text.forEach(function (t) { inner.appendChild(h('p', { text: t })); });
    inner.appendChild(h('div', { class: 'diagram' }, [dia]));
    inner.appendChild(h('div', { class: 'caption', text: rule.caption }));
    inner.appendChild(h('button', { class: 'btn primary', text: first ? 'Start' : 'Back to the puzzle',
      on: { click: function () { store.seen[key] = true; save(); sheet.hidden = true; } } }));
    sheet.appendChild(inner);
    sheet.hidden = false;
  }

  // ---------- router ----------
  function route() {
    sheet.hidden = true;
    var hs = location.hash.replace(/^#\/?/, '').split('/');
    if (hs[0] === 'v' && hs[1]) renderLevels(hs[1]);
    else if (hs[0] === 'p' && hs[1]) openPuzzle(hs[1]);
    else renderHome();
    window.scrollTo(0, 0);
  }
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (cur) renderPuzzle(); }, 120); });
  window.addEventListener('hashchange', route);

  if (params.get('reset') === '1') { store = { solved: {}, boards: {}, seen: {} }; save(); }
  Promise.all(VARIANTS.map(function (v) {
    return fetch('packs/' + v.key + '.json').then(function (r) { return r.json(); }).then(function (d) {
      packs[v.key] = d.puzzles; d.puzzles.forEach(function (p) { byId[p.id] = p; });
    });
  })).then(function () {
    if (params.get('demo')) {   // debug: mark N puzzles solved per variant, e.g. ?demo=5
      var k = +params.get('demo');
      VARIANTS.forEach(function (v, vi) { packs[v.key].slice(0, Math.max(0, k - vi * 2)).forEach(function (p) { store.solved[p.id] = true; }); });
    }
    route();
  }).catch(function () { app.textContent = 'Could not load the puzzle packs.'; });
})();
