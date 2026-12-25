/* node test.js — replays every stored solution through the Toy input layer, then solves every puzzle
   from empty (and from a messy start) using hints only. */
'use strict';
var fs = require('fs'), path = require('path');
var T = require('./game.js'), R = T.R;
var PACKS = ['tutorial', 'nearsight', 'binary', 'wraparound', 'starlight', 'doubles', 'gravity'];
var fails = 0, total = 0, kinds = {};
function fail(msg) { fails++; console.log('FAIL ' + msg); }
var seed = 7;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

function hintSolve(g, label) {
  var steps = 0, limit = g.n * g.n * 4;
  while (!g.solved && steps < limit) {
    var h = g.hint();
    if (!h) { fail(label + ': no hint while unsolved'); return; }
    if (!h.apply) { fail(label + ': hint with nothing to apply (' + h.kind + ')'); return; }
    g.useHint();
    kinds[h.kind] = (kinds[h.kind] || 0) + 1;
    if (!g.applyHint(h)) { fail(label + ': hint apply did nothing ' + JSON.stringify(h.apply)); return; }
    steps++;
  }
  if (!g.solved) fail(label + ': hints did not finish in ' + limit);
  return steps;
}

PACKS.forEach(function (key) {
  var pack = JSON.parse(fs.readFileSync(path.join(__dirname, '../../packs', key + '.json'), 'utf8'));
  pack.puzzles.forEach(function (p) {
    total++;
    var sol = R.solutionBoard(p), n = p.size;
    // 1. taps
    var g = new T.Game(p), cells = [];
    sol.forEach(function (v, i) { if (v) cells.push(i); });
    cells.forEach(function (i, k) {
      if (g.solved) fail(p.id + ': solved early');
      var guard = 0;
      while (g.board[i] !== sol[i] && guard++ < 5) g.tap(i);
      if (g.board[i] !== sol[i]) fail(p.id + ': could not tap cell ' + i);
    });
    if (!g.solved) fail(p.id + ': taps did not register a win');
    if (g.rating() !== 3) fail(p.id + ': clean tap solve should rate 3');
    if (g.tap(cells[0])) fail(p.id + ': board accepts taps after the win');
    // 2. long-press doubles
    if (g.K > 1) {
      var g2 = new T.Game(p);
      cells.forEach(function (i) { if (sol[i] === R.DOUBLE) g2.longPress(i); else { g2.tap(i); g2.tap(i); } });
      if (!g2.solved) fail(p.id + ': long-press path did not win');
    }
    // 3. drag pegs + undo/redo
    var g3 = new T.Game(p), free = [];
    for (var c = 0; c < n; c++) if (!g3.isBlocked(c)) free.push(c);
    g3.strokeStart(free[0]); free.slice(1).forEach(function (i) { g3.paint(i); }); g3.strokeEnd();
    if (!free.every(function (i) { return g3.board[i] === R.DOT; })) fail(p.id + ': drag did not peg row 0');
    g3.undo();
    if (g3.board.some(function (x) { return x; })) fail(p.id + ': undo did not clear the stroke');
    g3.redo();
    if (!free.every(function (i) { return g3.board[i] === R.DOT; })) fail(p.id + ': redo did not restore');
    if (g3.rating() !== 2) fail(p.id + ': undo should cost one rating star');
    // 4. hints from empty
    var g4 = new T.Game(p), st = hintSolve(g4, p.id + ' from empty');
    if (g4.solved && g4.rating() !== 2) fail(p.id + ': hint solve should rate 2');
    // 5. hints from a messy board
    for (var t = 0; t < 3; t++) {
      var g5 = new T.Game(p);
      for (var m = 0; m < n * 2; m++) {
        var i5 = Math.floor(rnd() * n * n);
        if (g5.isBlocked(i5)) continue;
        g5.set(i5, rnd() < 0.5 ? R.DOT : (g5.K > 1 && rnd() < 0.3 ? R.DOUBLE : R.STAR));
        if (g5.solved) break;
      }
      hintSolve(g5, p.id + ' messy ' + t);
    }
    console.log(p.id + ' ok, ' + st + ' hint steps from empty');
  });
});
console.log('hint kinds used: ' + JSON.stringify(kinds));
console.log(fails ? 'FAILED ' + fails : 'ALL OK, ' + total + ' puzzles');
process.exit(fails ? 1 : 0);
