/* Fixed Stars / Ink: board state, input layer, hints, daily + share helpers.
   No DOM. Works in the browser (window.InkGame) and in node (module.exports) for the replay test. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../../rules.js') : root.FSRules;
  var EMPTY = R.EMPTY, DOT = R.DOT, STAR = R.STAR, DOUBLE = R.DOUBLE;

  // ---------- state ----------
  function create(p, board) {
    var n = p.size;
    return { p: p, n: n, K: R.perUnit(p), blocks: R.blockMap(p),
      board: board && board.length === n * n ? board.slice() : new Array(n * n).fill(EMPTY),
      undo: [], redo: [], seq: 0, stampAt: {} };
  }
  function snapshot(g) { g.undo.push(g.board.slice()); if (g.undo.length > 300) g.undo.shift(); g.redo.length = 0; }
  function undo(g) { if (!g.undo.length) return false; g.redo.push(g.board.slice()); g.board = g.undo.pop(); return true; }
  function redo(g) { if (!g.redo.length) return false; g.undo.push(g.board.slice()); g.board = g.redo.pop(); return true; }
  function restart(g) { if (!g.board.some(function (x) { return x; })) return false; snapshot(g); g.board = g.board.map(function () { return EMPTY; }); return true; }

  // Tap cycle. order 'cross': empty > cross > star (> double) > empty. order 'star': empty > star (> double) > cross > empty.
  function cycleList(g, order) {
    var l = order === 'star' ? [EMPTY, STAR, DOT] : [EMPTY, DOT, STAR];
    if (g.K > 1) l.splice(l.indexOf(STAR) + 1, 0, DOUBLE);
    return l;
  }
  function nextValue(g, i, order) {
    var l = cycleList(g, order), k = l.indexOf(g.board[i]);
    return l[(k + 1) % l.length];
  }
  // Set one cell as a single undoable move. Returns the list of cells auto-crossed (or null if nothing happened).
  function setCell(g, i, v, autoCross) {
    if (i < 0 || g.blocks[i] !== undefined || g.board[i] === v) return null;
    snapshot(g);
    g.board[i] = v;
    var crossed = [];
    if (R.weight(v)) {
      g.stampAt[i] = ++g.seq;
      if (autoCross) crossed = applyAutoCross(g, i);
    }
    return crossed;
  }
  function tap(g, i, order, autoCross) { return setCell(g, i, nextValue(g, i, order), autoCross); }

  // Drag paint: crosses empty cells, or erases crosses when the drag started on a cross. Caller snapshots once.
  function paint(g, i, mode) {
    if (i < 0 || g.blocks[i] !== undefined) return false;
    if (mode === 'cross' && g.board[i] === EMPTY) { g.board[i] = DOT; return true; }
    if (mode === 'erase' && g.board[i] === DOT) { g.board[i] = EMPTY; return true; }
    return false;
  }

  // ---------- units and candidates ----------
  function units(p) {
    var n = p.size, out = [];
    for (var u = 0; u < n; u++) {
      var row = [], col = [];
      for (var v = 0; v < n; v++) { row.push(u * n + v); col.push(v * n + u); }
      out.push({ kind: 'row', cells: row }, { kind: 'column', cells: col });
    }
    if (p.regions) {
      var rg = {};
      for (var i = 0; i < n * n; i++) { var k = p.regions[Math.floor(i / n)][i % n]; (rg[k] = rg[k] || []).push(i); }
      Object.keys(rg).forEach(function (k) { out.push({ kind: 'region', cells: rg[k], id: +k }); });
    }
    return out;
  }
  function wsum(board, cells) { var t = 0; cells.forEach(function (x) { t += R.weight(board[x]); }); return t; }

  // Cells that the current stars (and Starlight dark sides) rule out.
  function ruledOut(p, board) {
    var n = p.size, K = R.perUnit(p), blocks = R.blockMap(p), out = {}, planets = R.planetMap(p);
    for (var i = 0; i < n * n; i++) {
      if (!R.weight(board[i])) continue;
      R.neighbours8(n, !!p.torus, Math.floor(i / n), i % n).forEach(function (j) { out[j] = true; });
    }
    units(p).forEach(function (u) { if (wsum(board, u.cells) >= K) u.cells.forEach(function (j) { out[j] = true; }); });
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      R.SIDES.forEach(function (side) {
        if (q.lit.indexOf(side) >= 0) return;
        R.segment(p, planets, q, side).forEach(function (j) { out[j] = true; });
      });
    });
    Object.keys(blocks).forEach(function (j) { out[j] = true; });
    for (var k = 0; k < n * n; k++) if (R.weight(board[k])) delete out[k];
    return out;
  }
  function applyAutoCross(g, i) {
    var out = ruledOut(g.p, g.board), done = [];
    // only cross what this star itself rules out: neighbours, and its full units
    var n = g.n, near = R.neighbours8(n, !!g.p.torus, Math.floor(i / n), i % n);
    units(g.p).forEach(function (u) {
      if (u.cells.indexOf(i) >= 0 && wsum(g.board, u.cells) >= g.K) near = near.concat(u.cells);
    });
    near.forEach(function (j) {
      if (out[j] && g.board[j] === EMPTY && g.blocks[j] === undefined) { g.board[j] = DOT; done.push(j); }
    });
    return done;
  }

  // ---------- hints (teach first, reveal last) ----------
  function reasonText(info) {
    var r = info.reasons, two = info.perUnit > 1;
    if (r.touch) return 'Two stars touch. Stars never touch, not even at a corner.';
    if (r.row) return two ? 'A row has more than two stars.' : 'Two stars share a row.';
    if (r.col) return two ? 'A column has more than two stars.' : 'Two stars share a column.';
    if (r.region) return two ? 'A region has more than two stars.' : 'Two stars share a region.';
    if (r.short) return 'A row, column or region can no longer reach two stars.';
    if (r.clue) return 'A star sits on a clue cell.';
    if (r.arrow) return 'An arrow disagrees with the stars in its row and column.';
    if (r.dot) return 'A dot can no longer sit halfway between two stars.';
    if (r.dark) return 'A star sits on a planet’s dark side.';
    if (r.lit) return 'A lit side has no cell left for its star.';
    if (r.grav) return 'A number’s pull doesn’t add up.';
    return null;
  }
  function hint(p, board) {
    var n = p.size, K = R.perUnit(p), info = R.analyse(p, board), sol = R.solutionBoard(p);
    var bad = Object.keys(info.conflicts).map(Number);
    Object.keys(info.badClues).forEach(function (k) { if (k[0] !== 'd') bad.push(+k); });
    if (bad.length || Object.keys(info.badClues).length) {
      var r = info.reasons, byMarks = !(r.touch || r.row || r.col || r.region || r.clue || r.arrow || r.dark || r.grav);
      return { kind: 'conflict', cells: bad, text: reasonText(info) + (byMarks ? ' One of your crosses is in the way.' : ' Undo, or take a star away.') };
    }
    var us = units(p);
    for (var i = 0; i < n * n; i++) {
      if (board[i] === DOT && R.weight(sol[i])) {
        var row = us[2 * Math.floor(i / n)];
        return { kind: 'mark', cells: row.cells, text: 'A cross in this row covers a star. Clear your crosses here and look again.' };
      }
    }
    for (var j = 0; j < n * n; j++) {
      if (R.weight(board[j]) && board[j] !== sol[j]) {
        return { kind: 'wrong', cells: [j], text: (K > 1 && R.weight(sol[j]) ? 'This cell holds a different count of stars.' : 'This star won’t work out. Take it away and look again.') };
      }
    }
    var out = ruledOut(p, board), blocks = R.blockMap(p);
    function open(c) { return !R.weight(board[c]) && board[c] !== DOT && !out[c] && blocks[c] === undefined; }
    var best = null;
    us.forEach(function (u) {
      var need = K - wsum(board, u.cells); if (need <= 0) return;
      var cand = u.cells.filter(open);
      if (cand.length === 1 && R.weight(sol[cand[0]]) && (!best || u.cells.length < best.u.cells.length)) best = { u: u, t: cand[0] };
    });
    if (best) {
      var double = sol[best.t] === DOUBLE && wsum(board, best.u.cells) === 0;
      return { kind: 'single', cells: best.u.cells, target: best.t,
        text: 'This ' + best.u.kind + ' has one cell left' + (double ? ', so it holds a double.' : K > 1 ? ' for its last star.' : ' for its star.') };
    }
    var tidy = [];
    for (var k = 0; k < n * n; k++) if (out[k] && board[k] === EMPTY && blocks[k] === undefined) tidy.push(k);
    if (tidy.length) return { kind: 'tidy', cells: tidy, text: 'These cells can’t hold a star. Cross them out and see what’s left.', action: 'Cross them' };
    for (var m = 0; m < n * n; m++) {
      if (R.weight(sol[m]) && board[m] !== sol[m]) return { kind: 'reveal', cells: [m], target: m, value: sol[m], text: 'No quick step left from here. Want one star?', action: 'Show one' };
    }
    return null;
  }
  function applyHint(g, h) {
    if (!h) return false;
    if (h.kind === 'tidy') { snapshot(g); h.cells.forEach(function (c) { if (g.board[c] === EMPTY) g.board[c] = DOT; }); return true; }
    if (h.kind === 'reveal') { setCell(g, h.target, h.value, false); return true; }
    return false;
  }

  // ---------- share pattern: per row, the order its star went down (no spoilers) ----------
  function sharePattern(g) {
    var n = g.n, rows = [];
    for (var r = 0; r < n; r++) {
      var last = 0;
      for (var c = 0; c < n; c++) { var i = r * n + c; if (R.weight(g.board[i])) last = Math.max(last, g.stampAt[i] || 0); }
      rows.push({ r: r, t: last });
    }
    var order = rows.slice().sort(function (a, b) { return a.t - b.t || a.r - b.r; });
    var rank = {}; order.forEach(function (o, k) { rank[o.r] = k; });
    return rows.map(function (o) { return rank[o.r]; });
  }
  function shareText(title, line2, pattern) {
    var n = pattern.length;
    var grid = pattern.map(function (k) { var s = ''; for (var c = 0; c < n; c++) s += c === k ? '■' : '□'; return s; });
    return [title, line2, ''].concat(grid).join('\n');
  }

  // ---------- daily ----------
  var WEEK = ['tutorial', 'nearsight', 'binary', 'wraparound', 'starlight', 'doubles', 'gravity'];   // Mon..Sun
  function dayNumber(dateKey) { var a = dateKey.split('-').map(Number); return Math.floor(Date.UTC(a[0], a[1] - 1, a[2]) / 864e5); }
  function keyOfDay(num) { var d = new Date(num * 864e5); return d.toISOString().slice(0, 10); }
  function dailyFor(dateKey) {
    var num = dayNumber(dateKey), wd = (num + 3) % 7;   // 1970-01-01 was a Thursday; 0 = Monday
    return { variant: WEEK[wd], index: Math.floor((num + 3) / 7) % 8, weekday: wd };
  }
  function streak(dailyDone, todayKey) {
    var num = dayNumber(todayKey), s = 0;
    if (!dailyDone[todayKey]) num -= 1;
    while (dailyDone[keyOfDay(num)]) { s++; num--; }
    return s;
  }

  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60);
    s = s % 60;
    if (h) return h + ':' + String(m % 60).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return m + ':' + String(s).padStart(2, '0');
  }

  var api = { create: create, snapshot: snapshot, undo: undo, redo: redo, restart: restart, nextValue: nextValue, cycleList: cycleList,
    setCell: setCell, tap: tap, paint: paint, units: units, ruledOut: ruledOut, hint: hint, applyHint: applyHint, reasonText: reasonText,
    sharePattern: sharePattern, shareText: shareText, dailyFor: dailyFor, dayNumber: dayNumber, keyOfDay: keyOfDay, streak: streak,
    fmtTime: fmtTime, WEEK: WEEK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.InkGame = api;
})(this);
