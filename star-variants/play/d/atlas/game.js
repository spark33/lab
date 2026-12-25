/* Atlas direction: board state, input actions, auto-mark, undo/redo and the teaching hint engine.
   Pure logic (no DOM). Browser: window.FSGame. Node: require('./game.js'). Win checks go through rules.js. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../../rules.js') : root.FSRules;
  var EMPTY = 0, DOT = 1, STAR = 2, DOUBLE = 3;
  var w = R.weight;

  function Game(p, opts) {
    opts = opts || {};
    var n = p.size, self = this;
    this.p = p; this.n = n; this.K = R.perUnit(p);
    this.blocks = R.blockMap(p);
    this.board = opts.board && opts.board.length === n * n ? opts.board.slice() : new Array(n * n).fill(EMPTY);
    this.auto = opts.auto && opts.auto.length === n * n ? opts.auto.slice() : new Array(n * n).fill(0);
    this.autoMark = !!opts.autoMark;
    this.undoStack = []; this.redoStack = []; this.hintsUsed = opts.hintsUsed || 0;
    // units: rows, columns, regions
    this.units = []; this.cellUnits = [];
    for (var i = 0; i < n * n; i++) this.cellUnits.push([]);
    function addUnit(kind, idx, cells) {
      var u = { kind: kind, idx: idx, cells: cells, id: self.units.length };
      self.units.push(u); cells.forEach(function (c) { self.cellUnits[c].push(u); });
    }
    if (p.regions) {
      var rg = {};
      for (var q = 0; q < n * n; q++) { var g = p.regions[Math.floor(q / n)][q % n]; (rg[g] = rg[g] || []).push(q); }
      Object.keys(rg).forEach(function (g) { addUnit('region', +g, rg[g]); });
    }
    for (var r = 0; r < n; r++) {
      var row = [], col = [];
      for (var c = 0; c < n; c++) { row.push(r * n + c); col.push(c * n + r); }
      addUnit('row', r, row); addUnit('column', r, col);
    }
    this.nbrs = [];
    for (var k = 0; k < n * n; k++) this.nbrs.push(R.neighbours8(n, !!p.torus, Math.floor(k / n), k % n));
    // Starlight: cells along a dark side never hold a star.
    this.dark = {};
    var planets = R.planetMap(p);
    ((p.clues && p.clues.planets) || []).forEach(function (pl) {
      R.SIDES.forEach(function (side) {
        if (pl.lit.indexOf(side) >= 0) return;
        R.segment(p, planets, pl, side).forEach(function (j) { self.dark[j] = true; });
      });
    });
    this.sol = R.solutionBoard(p);
    if (this.autoMark) this.refreshAuto();
  }

  Game.prototype.snap = function () { return { b: this.board.slice(), a: this.auto.slice() }; };
  Game.prototype.restore = function (s) { this.board = s.b.slice(); this.auto = s.a.slice(); };
  Game.prototype.begin = function () { this._before = this.snap(); };
  Game.prototype.commit = function () {
    if (!this._before) return false;
    var b = this._before; this._before = null;
    if (b.b.join() === this.board.join()) return false;
    this.undoStack.push(b); if (this.undoStack.length > 300) this.undoStack.shift();
    this.redoStack = [];
    return true;
  };
  Game.prototype.undo = function () {
    if (!this.undoStack.length) return false;
    this.redoStack.push(this.snap()); this.restore(this.undoStack.pop()); return true;
  };
  Game.prototype.redo = function () {
    if (!this.redoStack.length) return false;
    this.undoStack.push(this.snap()); this.restore(this.redoStack.pop()); return true;
  };

  Game.prototype.unitSum = function (u) { var b = this.board, t = 0; u.cells.forEach(function (c) { t += w(b[c]); }); return t; };
  // Is cell j ruled out by the stars already placed (touching, or one of its units is full)?
  Game.prototype.ruledOut = function (j) {
    var b = this.board, self = this;
    if (this.nbrs[j].some(function (x) { return w(b[x]) > 0; })) return true;
    return this.cellUnits[j].some(function (u) { return self.unitSum(u) >= self.K; });
  };
  // Auto-mark invariant: every empty cell a star rules out carries an automatic mark; automatic marks
  // that nothing justifies any more are cleared. Player marks are never touched.
  Game.prototype.refreshAuto = function () {
    var b = this.board, n = this.n;
    for (var j = 0; j < n * n; j++) {
      if (this.blocks[j] !== undefined) continue;
      if (b[j] === EMPTY && this.autoMark && this.ruledOut(j)) { b[j] = DOT; this.auto[j] = 1; }
      else if (b[j] === DOT && this.auto[j] && (!this.autoMark || !this.ruledOut(j))) { b[j] = EMPTY; this.auto[j] = 0; }
      else if (b[j] !== DOT) this.auto[j] = 0;
    }
  };
  Game.prototype.setAutoMark = function (on) { this.autoMark = !!on; this.refreshAuto(); };
  Game.prototype.tappable = function (i) { return i >= 0 && i < this.n * this.n && this.blocks[i] === undefined; };

  // Tap: empty -> mark -> star -> (Doubles: double) -> empty. Returns the new state, or -1 if ignored.
  Game.prototype.cycle = function (i) {
    if (!this.tappable(i)) return -1;
    this.begin();
    var v = this.board[i], next = v === EMPTY ? DOT : v === DOT ? STAR : v === STAR ? (this.K > 1 ? DOUBLE : EMPTY) : EMPTY;
    this.board[i] = next; this.auto[i] = 0;
    this.refreshAuto();
    this.commit();
    return this.board[i];
  };
  Game.prototype.set = function (i, v) {
    if (!this.tappable(i)) return -1;
    this.begin(); this.board[i] = v; this.auto[i] = 0; this.refreshAuto(); this.commit();
    return this.board[i];
  };
  // Long-press on Doubles: straight to a double (or back to empty).
  Game.prototype.toggleDouble = function (i) {
    if (!this.tappable(i) || this.K < 2) return -1;
    return this.set(i, this.board[i] === DOUBLE ? EMPTY : DOUBLE);
  };
  // Drag painting: mode decided by the first cell. One undo step for the whole stroke.
  Game.prototype.dragStart = function (i) {
    if (!this.tappable(i)) return null;
    this.begin();
    this._drag = { mode: this.board[i] === DOT ? 'erase' : 'mark', done: {} };
    this.paint(i);
    return this._drag.mode;
  };
  Game.prototype.paint = function (i) {
    var d = this._drag; if (!d || !this.tappable(i) || d.done[i]) return;
    d.done[i] = true;
    if (d.mode === 'mark' && this.board[i] === EMPTY) { this.board[i] = DOT; this.auto[i] = 0; }
    if (d.mode === 'erase' && this.board[i] === DOT) { this.board[i] = EMPTY; this.auto[i] = 0; }
  };
  Game.prototype.paintLine = function (a, b) {
    var n = this.n, ar = Math.floor(a / n), ac = a % n, br = Math.floor(b / n), bc = b % n;
    var steps = Math.max(Math.abs(br - ar), Math.abs(bc - ac));
    for (var t = 1; t <= steps; t++) this.paint(Math.round(ar + (br - ar) * t / steps) * n + Math.round(ac + (bc - ac) * t / steps));
  };
  Game.prototype.dragEnd = function () { this._drag = null; this.refreshAuto(); return this.commit(); };
  Game.prototype.restart = function () {
    this.begin(); this.board = this.board.map(function () { return EMPTY; }); this.auto = this.auto.map(function () { return 0; });
    return this.commit();
  };
  Game.prototype.info = function () { return R.analyse(this.p, this.board); };
  Game.prototype.solved = function () { return R.isSolved(this.p, this.board); };
  Game.prototype.target = function () { return this.n * this.K; };

  // ---------- hints ----------
  // Could cell j still take a star (or, on Doubles, part of the unit's remaining weight)?
  Game.prototype.canStar = function (j) {
    var b = this.board;
    if (w(b[j])) return false;
    if (b[j] !== EMPTY || this.blocks[j] !== undefined || this.dark[j]) return false;
    return !this.ruledOut(j);
  };
  function unitLabel(u) { return u.kind === 'region' ? 'outlined region' : u.kind; }
  var REASON = {
    touch: 'These stars touch. Stars never touch, not even at a corner.',
    row: 'This row holds too many stars.', col: 'This column holds too many stars.',
    region: 'This region holds too many stars.', clue: 'A star sits on a clue cell.',
    short: 'This line or region can no longer reach two stars.',
    arrow: 'This arrow disagrees: it should point to the nearest star in its row or column.',
    dot: 'This dot can no longer sit halfway between two stars.',
    dark: 'A star sits on a planet\'s dark side.', lit: 'This lit side has no cell left for its star.',
    grav: 'This number\'s pull does not add up.'
  };
  Game.prototype.hint = function () {
    var p = this.p, n = this.n, b = this.board, sol = this.sol, self = this, i;
    var a = this.info();
    var conf = Object.keys(a.conflicts).map(Number);
    var bad = Object.keys(a.badClues);
    if (conf.length || bad.length) {
      var why = ['touch', 'row', 'col', 'region', 'short', 'clue', 'arrow', 'dot', 'dark', 'lit', 'grav'].filter(function (k) { return a.reasons[k]; })[0];
      return { kind: 'conflict', text: REASON[why] || 'Something here breaks a rule.', cells: conf.concat(bad.filter(function (k) { return k[0] !== 'd'; }).map(Number)),
        dots: bad.filter(function (k) { return k[0] === 'd'; }).map(function (k) { return +k.slice(1); }), action: null };
    }
    for (i = 0; i < n * n; i++) if (w(b[i]) && b[i] !== sol[i]) {
      if (sol[i] === DOUBLE) return { kind: 'fix', text: 'This one needs to be a double star.', cells: [i], action: { set: [[i, DOUBLE]] }, verb: 'Make it double' };
      if (sol[i] === STAR) return { kind: 'fix', text: 'This should be a single star, not a double.', cells: [i], action: { set: [[i, STAR]] }, verb: 'Make it single' };
      return { kind: 'fix', text: 'This star leads to a dead end. Clear it and look again.', cells: [i], action: { set: [[i, EMPTY]] }, verb: 'Clear it' };
    }
    for (i = 0; i < n * n; i++) if (b[i] === DOT && w(sol[i])) {
      return { kind: 'fix', text: 'This cell is marked empty, but a star belongs here.', cells: [i], action: { set: [[i, EMPTY]] }, verb: 'Unmark it' };
    }
    // Plain eliminations: empty cells a star (or a dark side) already rules out.
    var elim = [], darkOnly = true;
    for (i = 0; i < n * n; i++) if (b[i] === EMPTY && this.blocks[i] === undefined && !this.canStar(i)) {
      elim.push(i); if (!this.dark[i] || this.ruledOut(i)) darkOnly = false;
    }
    if (elim.length) {
      return { kind: 'elim', cells: elim, action: { mark: elim }, verb: 'Mark them',
        text: darkOnly ? 'A dark side faces no star, so every cell it looks along is empty.'
          : 'Stars rule out every cell they touch, and the rest of any row, column or region that is already full.' };
    }
    // A unit with one place left for its star.
    var open = this.units.filter(function (u) { return self.unitSum(u) < self.K; });
    var cand = {};
    open.forEach(function (u) { cand[u.id] = u.cells.filter(function (c) { return self.canStar(c); }); });
    for (var k = 0; k < open.length; k++) {
      var u = open[k], cs = cand[u.id];
      if (cs.length === 1 && w(sol[cs[0]])) {
        var need = this.K - this.unitSum(u);
        return { kind: 'single', unit: u.cells, cells: cs, action: { set: [[cs[0], sol[cs[0]]]] }, verb: 'Place it',
          text: 'This ' + unitLabel(u) + ' has one cell left that can hold ' + (need > 1 ? 'its two stars' : 'its star') + '.' };
      }
    }
    if (this.K === 1) {
      // Confinement: a region's candidates all in one row/column, or a line's candidates all in one region.
      for (k = 0; k < open.length; k++) {
        var U = open[k], C = cand[U.id];
        if (!C.length) continue;
        var other = this.units.filter(function (v) {
          return v !== U && v.kind !== U.kind && C.every(function (c) { return v.cells.indexOf(c) >= 0; });
        });
        for (var m = 0; m < other.length; m++) {
          var V = other[m];
          var ex = V.cells.filter(function (c) { return U.cells.indexOf(c) < 0 && self.canStar(c); });
          if (ex.length) {
            return { kind: 'confine', unit: U.cells, cells: ex, action: { mark: ex }, verb: 'Mark them',
              text: 'Every open cell in this ' + unitLabel(U) + ' lies in one ' + unitLabel(V) + '. Its star has to be there, so the rest of that ' + unitLabel(V) + ' is empty.' };
          }
        }
      }
      // Squeeze: a star here would leave some unit no room at all.
      for (i = 0; i < n * n; i++) {
        if (!this.canStar(i)) continue;
        var hit = {}; hit[i] = true;
        this.nbrs[i].forEach(function (x) { hit[x] = true; });
        this.cellUnits[i].forEach(function (v) { v.cells.forEach(function (x) { hit[x] = true; }); });
        for (k = 0; k < open.length; k++) {
          var W = open[k];
          if (W.cells.indexOf(i) >= 0) continue;
          if (cand[W.id].length && cand[W.id].every(function (c) { return hit[c]; })) {
            return { kind: 'squeeze', unit: W.cells, cells: [i], action: { mark: [i] }, verb: 'Mark it',
              text: 'A star in the ringed cell would leave this ' + unitLabel(W) + ' with nowhere to put its star.' };
          }
        }
      }
    }
    // Last resort: reveal a star in the tightest unit.
    var best = null;
    open.forEach(function (u) {
      var miss = u.cells.filter(function (c) { return w(sol[c]) && b[c] !== sol[c]; });
      if (miss.length && (!best || cand[u.id].length < best.n)) best = { n: cand[u.id].length, c: miss[0], u: u };
    });
    if (!best) return null;
    return { kind: 'reveal', unit: best.u.cells, cells: [best.c], action: { set: [[best.c, sol[best.c]]] }, verb: 'Reveal it',
      text: 'The clues settle this ' + unitLabel(best.u) + ' next. Reveal its star if you want it.' };
  };
  Game.prototype.applyHint = function (h) {
    if (!h || !h.action) return false;
    var self = this;
    this.begin();
    (h.action.set || []).forEach(function (s) { self.board[s[0]] = s[1]; self.auto[s[0]] = 0; });
    (h.action.mark || []).forEach(function (c) { if (self.board[c] === EMPTY) { self.board[c] = DOT; self.auto[c] = 0; } });
    this.refreshAuto();
    this.hintsUsed++;
    return this.commit();
  };

  var api = { Game: Game, EMPTY: EMPTY, DOT: DOT, STAR: STAR, DOUBLE: DOUBLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FSGame = api;
})(this);
