/* Fixed Stars: pure rule logic. Usable in the browser (window.FSRules) and in node (module.exports). */
(function (root) {
  'use strict';
  var EMPTY = 0, DOT = 1, STAR = 2, DOUBLE = 3;
  var DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  // Stars per row/column/region (Doubles: 2). weight(): how many stars a cell holds.
  function perUnit(p) { return p.perUnit || (p.variant === 'doubles' ? 2 : 1); }
  function weight(x) { return x === STAR ? 1 : x === DOUBLE ? 2 : 0; }
  var DIRS = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };
  var SIDES = ['up', 'right', 'down', 'left'];

  function neighbours8(n, torus, r, c) {
    var out = [];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var rr = r + dr, cc = c + dc;
        if (torus) { rr = (rr + n) % n; cc = (cc + n) % n; }
        else if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        var i = rr * n + cc;
        if (out.indexOf(i) < 0) out.push(i);
      }
    }
    return out;
  }

  // Arrow cells: index -> dirs.
  function clueMap(p) {
    var m = {};
    var arrows = (p.clues && p.clues.arrows) || [];
    arrows.forEach(function (a) { m[a.r * p.size + a.c] = a.dirs.slice(); });
    return m;
  }
  function planetMap(p) {
    var m = {};
    var planets = (p.clues && p.clues.planets) || [];
    planets.forEach(function (q, k) { m[q.r * p.size + q.c] = k; });
    return m;
  }
  // Cells that never hold a star and can't be tapped (arrow cells, planets). Binary dots don't block.
  function blockMap(p) {
    var m = {}, n = p.size;
    ((p.clues && p.clues.arrows) || []).forEach(function (a) { m[a.r * n + a.c] = 'arrow'; });
    ((p.clues && p.clues.planets) || []).forEach(function (q) { m[q.r * n + q.c] = 'planet'; });
    ((p.clues && p.clues.gravity) || []).forEach(function (g) { m[g.r * n + g.c] = 'num'; });
    return m;
  }

  // Gravity: sum over 8 directions of the first star seen: 4 adjacent, 2 two away, 1 three away.
  // Number cells never hold stars and don't block, so they are simply looked past.
  function gravityPull(p, board, g) {
    var n = p.size, tot = 0;
    DIRS8.forEach(function (d) {
      for (var k = 1; k <= 3; k++) {
        var r = g.r + d[0] * k, c = g.c + d[1] * k;
        if (r < 0 || c < 0 || r >= n || c >= n) return;
        if (weight(board[r * n + c])) { tot += k === 1 ? 4 : k === 2 ? 2 : 1; return; }
      }
    });
    return tot;
  }

  // The cells a planet's side looks along, up to the next planet or the edge.
  function segment(p, planets, q, side) {
    var n = p.size, d = DIRS[side], out = [], r = q.r + d[0], c = q.c + d[1];
    while (r >= 0 && c >= 0 && r < n && c < n && planets[r * n + c] === undefined) {
      out.push(r * n + c); r += d[0]; c += d[1];
    }
    return out;
  }

  // Which way(s) an arrow at (r,c) must point, given the row's star column and the column's star row.
  function expectedArrow(r, c, rowStarCol, colStarRow) {
    var h = Math.abs(rowStarCol - c), v = Math.abs(colStarRow - r), dirs = [];
    if (h <= v) dirs.push(rowStarCol > c ? 'right' : 'left');
    if (v <= h) dirs.push(colStarRow > r ? 'down' : 'up');
    return dirs;
  }

  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) < 0) return false;
    return true;
  }

  // Rule-based feedback only: never consults the stored solution.
  // badClues keys: arrow/planet cell index, or 'd<k>' for Binary dot k.
  function analyse(p, board) {
    var n = p.size, torus = !!p.torus, clues = clueMap(p), blocks = blockMap(p), planets = planetMap(p);
    var K = perUnit(p), conflicts = {}, badClues = {}, reasons = {}, weightSum = 0;
    var rows = [], cols = [], regs = {};
    for (var k = 0; k < n; k++) { rows.push([]); cols.push([]); }
    var stars = [], nearStar = {};
    for (var i = 0; i < n * n; i++) {
      if (!weight(board[i])) continue;
      var r = Math.floor(i / n), c = i % n;
      weightSum += weight(board[i]);
      stars.push(i); rows[r].push(i); cols[c].push(i);
      if (p.regions) { var g = p.regions[r][c]; (regs[g] = regs[g] || []).push(i); }
      if (blocks[i] !== undefined) { conflicts[i] = true; reasons.clue = true; }
    }
    function wsum(list) { var t = 0; list.forEach(function (x) { t += weight(board[x]); }); return t; }
    function mark(list, why) {
      if (wsum(list) > K) { list.forEach(function (x) { conflicts[x] = true; }); reasons[why] = true; }
    }
    rows.forEach(function (l) { mark(l, 'row'); });
    cols.forEach(function (l) { mark(l, 'col'); });
    Object.keys(regs).forEach(function (g) { mark(regs[g], 'region'); });
    stars.forEach(function (s) {
      var r = Math.floor(s / n), c = s % n;
      neighbours8(n, torus, r, c).forEach(function (j) {
        nearStar[j] = true;
        if (weight(board[j])) { conflicts[s] = true; conflicts[j] = true; reasons.touch = true; }
      });
    });
    Object.keys(clues).forEach(function (key) {
      var ci = +key, r = Math.floor(ci / n), c = ci % n;
      if (rows[r].length !== 1 || cols[c].length !== 1 || K !== 1) return;
      var exp = expectedArrow(r, c, rows[r][0] % n, Math.floor(cols[c][0] / n));
      if (!sameSet(exp, clues[ci])) { badClues[ci] = true; reasons.arrow = true; }
    });

    // Starlight: a star in a dark side's segment is wrong; those cells are also ruled out.
    var plist = (p.clues && p.clues.planets) || [], darkCell = {}, segs = [];
    plist.forEach(function (q) {
      var qi = q.r * n + q.c;
      SIDES.forEach(function (side) {
        var seg = segment(p, planets, q, side), lit = q.lit.indexOf(side) >= 0;
        segs.push({ qi: qi, seg: seg, lit: lit });
        if (lit) return;
        seg.forEach(function (j) {
          darkCell[j] = true;
          if (board[j] === STAR) { conflicts[j] = true; badClues[qi] = true; reasons.dark = true; }
        });
      });
    });

    // Can cell j still hold a star, given the marks and the stars already placed?
    function canStar(j) {
      if (weight(board[j])) return true;
      if (board[j] === DOT || blocks[j] !== undefined || nearStar[j] || darkCell[j]) return false;
      var r = Math.floor(j / n), c = j % n;
      if (wsum(rows[r]) >= K || wsum(cols[c]) >= K) return false;
      return !p.regions || wsum(regs[p.regions[r][c]] || []) < K;
    }

    // Doubles: a row, column or region short of K stars needs an open cell left (one open cell can take a double).
    if (K > 1) {
      var units = [];
      for (var u = 0; u < n; u++) {
        var ru = [], cu = [];
        for (var v = 0; v < n; v++) { ru.push(u * n + v); cu.push(v * n + u); }
        units.push(ru, cu);
      }
      if (p.regions) {
        var rg = {};
        for (var q2 = 0; q2 < n * n; q2++) { var g2 = p.regions[Math.floor(q2 / n)][q2 % n]; (rg[g2] = rg[g2] || []).push(q2); }
        Object.keys(rg).forEach(function (g) { units.push(rg[g]); });
      }
      units.forEach(function (cellsU) {
        var have = wsum(cellsU);
        if (have >= K) return;
        if (cellsU.some(function (j) { return !weight(board[j]) && canStar(j); })) return;
        cellsU.forEach(function (j) { conflicts[j] = true; });
        reasons.short = true;
      });
    }

    // Gravity: a number whose pull is already too big, or wrong once every star is down.
    var gl = (p.clues && p.clues.gravity) || [];
    gl.forEach(function (g) {
      var t = gravityPull(p, board, g);
      if (t > g.v || (weightSum === n * K && t !== g.v)) { badClues[g.r * n + g.c] = true; reasons.grav = true; }
    });

    // Starlight: a lit side needs a star somewhere along its segment.
    segs.forEach(function (sg) {
      if (!sg.lit) return;
      var has = sg.seg.some(function (j) { return board[j] === STAR; });
      if (!has && !sg.seg.some(canStar)) { badClues[sg.qi] = true; reasons.lit = true; }
    });

    // Binary: every dot needs a pair of stars it can still be the midpoint of.
    var dots = (p.clues && p.clues.dots) || [];
    dots.forEach(function (d, k) {
      var ok = false;
      for (var r1 = Math.max(0, d.R - (n - 1)); 2 * r1 < d.R && !ok; r1++) {
        var r2 = d.R - r1;
        for (var c1 = Math.max(0, d.C - (n - 1)); c1 <= Math.min(n - 1, d.C) && !ok; c1++) {
          var c2 = d.C - c1;
          if (c1 === c2) continue;
          if (!torus && r2 - r1 <= 1 && Math.abs(c2 - c1) <= 1) continue;   // the pair would touch
          var a = r1 * n + c1, b = r2 * n + c2;
          if (canStar(a) && canStar(b)) ok = true;
        }
      }
      if (!ok) { badClues['d' + k] = true; reasons.dot = true; }
    });

    return { conflicts: conflicts, badClues: badClues, reasons: reasons, starCount: weightSum, perUnit: K };
  }

  // Exact checks for a full board (used by isSolved; analyse already implies them).
  function dotsHold(p, board) {
    var n = p.size, stars = [];
    for (var i = 0; i < n * n; i++) if (weight(board[i])) stars.push([Math.floor(i / n), i % n]);
    return ((p.clues && p.clues.dots) || []).every(function (d) {
      for (var a = 0; a < stars.length; a++) for (var b = a + 1; b < stars.length; b++)
        if (stars[a][0] + stars[b][0] === d.R && stars[a][1] + stars[b][1] === d.C) return true;
      return false;
    });
  }
  function planetsHold(p, board) {
    var planets = planetMap(p);
    return ((p.clues && p.clues.planets) || []).every(function (q) {
      return SIDES.every(function (side) {
        var has = segment(p, planets, q, side).some(function (j) { return weight(board[j]) > 0; });
        return has === (q.lit.indexOf(side) >= 0);
      });
    });
  }

  function isSolved(p, board) {
    var n = p.size, K = perUnit(p), a = analyse(p, board);
    if (a.starCount !== n * K) return false;
    if (Object.keys(a.conflicts).length || Object.keys(a.badClues).length) return false;
    var rowW = {}, colW = {}, regW = {};
    for (var i = 0; i < n * n; i++) {
      var w = weight(board[i]); if (!w) continue;
      if (w > K) return false;
      var r = Math.floor(i / n), c = i % n;
      rowW[r] = (rowW[r] || 0) + w; colW[c] = (colW[c] || 0) + w;
      if (p.regions) regW[p.regions[r][c]] = (regW[p.regions[r][c]] || 0) + w;
    }
    for (var u = 0; u < n; u++) if (rowW[u] !== K || colW[u] !== K) return false;
    if (p.regions && (Object.keys(regW).length !== n || Object.keys(regW).some(function (g) { return regW[g] !== K; }))) return false;
    var gOK = ((p.clues && p.clues.gravity) || []).every(function (g) { return gravityPull(p, board, g) === g.v; });
    return gOK && dotsHold(p, board) && planetsHold(p, board);
  }

  function solutionBoard(p) {
    var n = p.size, b = new Array(n * n).fill(EMPTY);
    p.solution.forEach(function (c, r) {
      if (Array.isArray(c)) b[c[0] * n + c[1]] = c[2] === 2 ? DOUBLE : STAR;   // Doubles: [r, c, w]
      else b[r * n + c] = STAR;
    });
    return b;
  }

  var api = { EMPTY: EMPTY, DOT: DOT, STAR: STAR, DOUBLE: DOUBLE, perUnit: perUnit, weight: weight, gravityPull: gravityPull, SIDES: SIDES, neighbours8: neighbours8, clueMap: clueMap,
    planetMap: planetMap, blockMap: blockMap, segment: segment, expectedArrow: expectedArrow,
    analyse: analyse, isSolved: isSolved, dotsHold: dotsHold, planetsHold: planetsHold, solutionBoard: solutionBoard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FSRules = api;
})(this);
