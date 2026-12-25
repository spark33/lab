/* Fixed Stars "Toy": board state, input actions, hints, clean-solve rating.
   No DOM. Works in the browser (window.ToyGame) and in node (module.exports). Rules come from ../../rules.js. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../../rules.js') : root.FSRules;
  var EMPTY = R.EMPTY, DOT = R.DOT, STAR = R.STAR, DOUBLE = R.DOUBLE;

  function units(p) {
    var n = p.size, out = [];
    for (var u = 0; u < n; u++) {
      var row = [], col = [];
      for (var v = 0; v < n; v++) { row.push(u * n + v); col.push(v * n + u); }
      out.push({ kind: 'row', cells: row }, { kind: 'column', cells: col });
    }
    if (p.regions) {
      var g = {};
      for (var i = 0; i < n * n; i++) { var k = p.regions[Math.floor(i / n)][i % n]; (g[k] = g[k] || []).push(i); }
      Object.keys(g).forEach(function (k) { out.push({ kind: 'region', cells: g[k], region: +k }); });
    }
    return out;
  }

  function Game(p, saved) {
    this.p = p;
    this.n = p.size;
    this.K = R.perUnit(p);
    this.blocks = R.blockMap(p);
    this.units = units(p);
    saved = saved || {};
    var b = saved.board;
    this.board = b && b.length === p.size * p.size ? b.slice() : new Array(p.size * p.size).fill(EMPTY);
    this.undoStack = [];
    this.redoStack = [];
    this.hints = saved.hints || 0;
    this.undos = saved.undos || 0;
    this.elapsed = saved.elapsed || 0;
    this.lastStar = -1;
    this.stroke = null;
    this.solved = R.isSolved(p, this.board);
  }
  var G = Game.prototype;

  G.toJSON = function () { return { board: this.board.slice(), hints: this.hints, undos: this.undos, elapsed: Math.round(this.elapsed) }; };
  G.isBlocked = function (i) { return this.blocks[i] !== undefined; };
  G.cycleNext = function (x) { return (x + 1) % (this.K > 1 ? 4 : 3); };   // empty, peg, star, (double)
  G.snapshot = function () {
    this.undoStack.push(this.board.slice());
    if (this.undoStack.length > 300) this.undoStack.shift();
    this.redoStack = [];
  };
  G.after = function (i) {
    if (i >= 0 && R.weight(this.board[i])) this.lastStar = i;
    this.solved = R.isSolved(this.p, this.board);
    return this.solved;
  };
  // A tap cycles the cell. Returns {i, from, to} or null.
  G.tap = function (i) {
    if (this.solved || i < 0 || i >= this.board.length || this.isBlocked(i)) return null;
    this.snapshot();
    var from = this.board[i], to = this.cycleNext(from);
    this.board[i] = to;
    this.after(i);
    return { i: i, from: from, to: to };
  };
  // Set a cell directly (long-press double, keyboard shortcuts, hints).
  G.set = function (i, v, noSnap) {
    if (this.solved || i < 0 || this.isBlocked(i) || this.board[i] === v) return null;
    if (!noSnap) this.snapshot();
    var from = this.board[i];
    this.board[i] = v;
    this.after(i);
    return { i: i, from: from, to: v };
  };
  G.longPress = function (i) {
    if (this.K < 2) return null;
    return this.set(i, this.board[i] === DOUBLE ? EMPTY : DOUBLE);
  };
  // Drag painting: the first cell decides peg or erase.
  G.strokeStart = function (i) {
    if (this.solved || this.isBlocked(i)) { this.stroke = null; return; }
    this.snapshot();
    this.stroke = { mode: this.board[i] === DOT ? 'erase' : 'peg', done: {} };
    return this.paint(i);
  };
  G.paint = function (i) {
    var s = this.stroke;
    if (!s || i < 0 || this.isBlocked(i) || s.done[i]) return null;
    s.done[i] = true;
    var from = this.board[i];
    if (s.mode === 'peg' && from === EMPTY) this.board[i] = DOT;
    else if (s.mode === 'erase' && from === DOT) this.board[i] = EMPTY;
    else return null;
    return { i: i, from: from, to: this.board[i] };
  };
  G.strokeEnd = function () {
    var s = this.stroke; this.stroke = null;
    if (s && !Object.keys(s.done).some(function () { return true; })) this.undoStack.pop();
    this.after(-1);
  };
  G.undo = function () {
    if (!this.undoStack.length || this.solved) return false;
    this.redoStack.push(this.board.slice());
    this.board = this.undoStack.pop();
    this.undos++;
    this.after(-1);
    return true;
  };
  G.redo = function () {
    if (!this.redoStack.length || this.solved) return false;
    this.undoStack.push(this.board.slice());
    this.board = this.redoStack.pop();
    this.after(-1);
    return true;
  };
  G.restart = function () {
    if (!this.board.some(function (x) { return x; })) return false;
    this.snapshot();
    this.board = this.board.map(function () { return EMPTY; });
    this.undos++;
    this.after(-1);
    return true;
  };
  G.analyse = function () { return R.analyse(this.p, this.board); };
  G.weightSum = function () { var t = 0; this.board.forEach(function (x) { t += R.weight(x); }); return t; };
  G.target = function () { return this.n * this.K; };
  // 3 = no hints and no undo; lose one for each.
  G.rating = function () { return 3 - (this.hints ? 1 : 0) - (this.undos ? 1 : 0); };

  // Which cells can still take a star. ignorePegs: for showing auto-pegs (the player's own pegs don't count).
  G.openCells = function (ignorePegs) {
    var p = this.p, n = this.n, K = this.K, b = this.board, self = this;
    var near = {}, rowW = [], colW = [], regW = {}, dark = {};
    for (var k = 0; k < n; k++) { rowW.push(0); colW.push(0); }
    for (var i = 0; i < n * n; i++) {
      var w = R.weight(b[i]); if (!w) continue;
      var r = Math.floor(i / n), c = i % n;
      rowW[r] += w; colW[c] += w;
      if (p.regions) regW[p.regions[r][c]] = (regW[p.regions[r][c]] || 0) + w;
      R.neighbours8(n, !!p.torus, r, c).forEach(function (j) { near[j] = true; });
    }
    var planets = R.planetMap(p);
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      R.SIDES.forEach(function (side) {
        if (q.lit.indexOf(side) >= 0) return;
        R.segment(p, planets, q, side).forEach(function (j) { dark[j] = true; });
      });
    });
    var open = [];
    for (var j = 0; j < n * n; j++) {
      var rr = Math.floor(j / n), cc = j % n, ok = true;
      if (R.weight(b[j]) || self.isBlocked(j) || near[j] || dark[j]) ok = false;
      else if (!ignorePegs && b[j] === DOT) ok = false;
      else if (rowW[rr] >= K || colW[cc] >= K) ok = false;
      else if (p.regions && (regW[p.regions[rr][cc]] || 0) >= K) ok = false;
      open.push(ok);
    }
    return open;
  };

  var WHY = {
    touch: 'These two stars touch. Stars need a tile of space all round.',
    row: 'This row has too many stars.', col: 'This column has too many stars.', region: 'This colour has too many stars.',
    short: 'This line can\'t reach two stars any more.', clue: 'A star sits on a clue.',
    arrow: 'This arrow doesn\'t point at the nearest star.', dot: 'This dot can\'t sit halfway between two stars any more.',
    dark: 'A star sits on a planet\'s dark side.', lit: 'This planet\'s lit side has no tile left for its star.',
    grav: 'This number\'s pull doesn\'t add up.'
  };
  var ORDER = ['touch', 'row', 'col', 'region', 'short', 'clue', 'arrow', 'dot', 'dark', 'lit', 'grav'];

  // A hint teaches first and gives away last. Returns {kind, text, cells, focus, apply:{i,v}|null}.
  G.hint = function () {
    var p = this.p, n = this.n, K = this.K, b = this.board, sol = R.solutionBoard(p), self = this;
    if (this.solved) return null;
    var a = this.analyse();
    var conf = Object.keys(a.conflicts).map(Number);
    var bad = Object.keys(a.badClues);
    if (conf.length || bad.length) {
      var why = null;
      ORDER.some(function (k) { if (a.reasons[k]) { why = k; return true; } return false; });
      var cells = conf.slice();
      bad.forEach(function (k) {
        if (k[0] === 'd') { var d = p.clues.dots[+k.slice(1)]; cells.push(Math.floor(d.R / 2) * n + Math.floor(d.C / 2)); }
        else cells.push(+k);
      });
      var wrong = conf.filter(function (i) { return R.weight(b[i]) && b[i] !== sol[i]; });
      if (!wrong.length) wrong = cells.filter(function (i) { return R.weight(b[i]) && b[i] !== sol[i]; });
      if (!wrong.length) for (var w = 0; w < b.length; w++) if (R.weight(b[w]) && b[w] !== sol[w]) { wrong.push(w); break; }
      var fix = wrong.length ? wrong[wrong.length - 1] : -1, text = WHY[why] || 'Something here doesn\'t fit.';
      if (fix < 0) {
        // Every star is right, so a peg is blocking a tile the clue needs.
        for (var pg = 0; pg < b.length; pg++) if (b[pg] === DOT && R.weight(sol[pg])) { fix = pg; break; }
        if (fix >= 0) { text += ' A peg is covering the tile it needs.'; cells = cells.concat([fix]); }
      }
      return { kind: 'conflict', text: text, cells: cells, focus: fix,
        apply: fix >= 0 ? { i: fix, v: R.weight(sol[fix]) && b[fix] !== DOT ? sol[fix] : EMPTY } : null };
    }
    for (var i = 0; i < b.length; i++) {
      if (R.weight(b[i]) && b[i] !== sol[i]) {
        var isDbl = b[i] === DOUBLE && sol[i] === STAR, single = b[i] === STAR && sol[i] === DOUBLE;
        return { kind: 'wrong', text: isDbl ? 'This one is a single star, not a double.' : single ? 'This star should be a double.' : 'This star can\'t be right. Try it somewhere else.',
          cells: [i], focus: i, apply: { i: i, v: R.weight(sol[i]) ? sol[i] : EMPTY } };
      }
    }
    for (var j = 0; j < b.length; j++) {
      if (b[j] === DOT && R.weight(sol[j])) return { kind: 'peg', text: 'There\'s a star under this peg.', cells: [j], focus: j, apply: { i: j, v: EMPTY } };
    }
    var open = this.openCells(false), best = null;
    this.units.forEach(function (u) {
      var have = 0; u.cells.forEach(function (c) { have += R.weight(b[c]); });
      var need = K - have; if (need <= 0) return;
      var cand = u.cells.filter(function (c) { return open[c]; });
      if (cand.length === 1 && (!best || u.cells.length < best.u.cells.length)) best = { u: u, c: cand[0], need: need };
    });
    // Starlight: a lit side with one tile left.
    var planets = R.planetMap(p);
    ((p.clues && p.clues.planets) || []).forEach(function (q) {
      q.lit.forEach(function (side) {
        var seg = R.segment(p, planets, q, side);
        if (seg.some(function (c) { return R.weight(b[c]); })) return;
        var cand = seg.filter(function (c) { return open[c]; });
        if (cand.length === 1 && !best) best = { u: { kind: 'lit', cells: seg.concat([q.r * n + q.c]) }, c: cand[0], need: 1 };
      });
    });
    if (best) {
      var v = best.need >= 2 ? DOUBLE : STAR;
      var where = { row: 'row', column: 'column', region: 'colour', lit: 'lit side' }[best.u.kind];
      return { kind: 'forced', text: 'Only one tile in this ' + where + ' can still take ' + (v === DOUBLE ? 'its two stars.' : 'a star.'),
        cells: best.u.cells, focus: best.c, apply: { i: best.c, v: sol[best.c] || v } };
    }
    // Squeeze: a unit whose open tiles all sit in one row, column or colour rules out the rest of that line.
    if (K === 1) {
      var sq = null, unitOf = function (kind, i) {
        var r = Math.floor(i / n), c = i % n;
        return kind === 'row' ? self.units[2 * r] : kind === 'column' ? self.units[2 * c + 1] : self.units.filter(function (u) { return u.kind === 'region' && u.cells.indexOf(i) >= 0; })[0];
      };
      this.units.some(function (u) {
        if (u.cells.some(function (c) { return R.weight(b[c]); })) return false;
        var cand = u.cells.filter(function (c) { return open[c]; });
        if (cand.length < 2) return false;
        return ['row', 'column', 'region'].some(function (kind) {
          if (kind === u.kind || (kind === 'region' && !p.regions)) return false;
          var line = unitOf(kind, cand[0]);
          if (!cand.every(function (c) { return line.cells.indexOf(c) >= 0; })) return false;
          var others = line.cells.filter(function (c) { return open[c] && u.cells.indexOf(c) < 0; });
          if (!others.length) return false;
          sq = { u: u, kind: kind, others: others };
          return true;
        });
      });
      if (sq) {
        var nm = { row: 'row', column: 'column', region: 'colour' };
        return { kind: 'squeeze', text: 'This ' + nm[sq.u.kind] + '\'s star has to sit in one ' + nm[sq.kind] + ', so the rest of that ' + nm[sq.kind] + ' is out.',
          cells: sq.u.cells, focus: sq.others[0], apply: { cells: sq.others, v: DOT } };
      }
    }
    // Last resort: give one star, in the unit with the fewest open tiles.
    var pick = -1, fewest = 1e9;
    this.units.forEach(function (u) {
      var cand = u.cells.filter(function (c) { return open[c]; }).length;
      u.cells.forEach(function (c) { if (R.weight(sol[c]) && b[c] !== sol[c] && cand < fewest) { fewest = cand; pick = c; } });
    });
    if (pick < 0) for (var q2 = 0; q2 < b.length; q2++) if (R.weight(sol[q2]) && b[q2] !== sol[q2]) { pick = q2; break; }
    if (pick < 0) return null;
    return { kind: 'reveal', text: 'This one takes some looking ahead. Here\'s a star on the house.', cells: [pick], focus: pick, apply: { i: pick, v: sol[pick] } };
  };
  G.useHint = function () { this.hints++; };
  G.applyHint = function (h) {
    if (!h || !h.apply) return null;
    if (h.apply.cells) {
      var self = this, out = [];
      this.snapshot();
      h.apply.cells.forEach(function (i) { var ch = self.set(i, h.apply.v, true); if (ch) out.push(ch); });
      if (!out.length) this.undoStack.pop();
      return out.length ? out : null;
    }
    return this.set(h.apply.i, h.apply.v);
  };

  var api = { Game: Game, units: units, R: R };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ToyGame = api;
})(this);
