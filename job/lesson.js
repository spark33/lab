// lesson.js base|grid|list <shard> <seeds> [json file of variants]: wave 1 only. Leaves the buried flag, or drags it where the game's pale flag stands (button.js press)
const G = require('./play/engine.js'), { hands } = require('./button.js'), fs = require('fs');
const W0 = JSON.stringify(G.WAVES[0]);
function play(seed, first, easy, pol, v) {
  G.WAVES[0] = v.w || JSON.parse(W0); G.T.bury = v.b || .5; if (v.t) Object.assign(G.T, v.t);
  const s = G.create(seed, { first, easy, ban: [] }), h = hands(s), t = s.towers[0]; let q = seed * 7919 % 2147483647; const r = () => (q = q * 48271 % 2147483647) / 2147483647;
  G.start(s); let k = 0, since = -1, drags = 0, at = -1, leftAt = 0;
  while (s.phase === 'wave' && k++ < 9000) { G.step(s); s.ev.length = 0; const b = G.buried(s, t); if (b && at < 0) { at = k / 30; leftAt = s.cr.length + s.queue.length; } if (!b) { since = -1; continue; } since++;
    if (pol.wait === undefined || (pol.once && drags) || since < pol.wait * 30) continue; const was = t.mx + ',' + t.my;
    if (pol.rough) { const c = h.cells(t); if (c.length) { const d = c[Math.floor(r() * c.length)]; G.moveMark(s, t.id, G.X(d), G.Y(d)); } } else h.press(); if (was !== t.mx + ',' + t.my) { drags++; since = -1; } }
  return { lost: 10 - s.lit, at, leftAt, drags, end: G.buried(s, t) ? 1 : 0, sec: k / 30, ridges: s.heft.filter((x, c) => x >= 4 && !s.rock[c]).length };
}
const POL = { leave: {}, d1: { wait: 1.5, once: 1 }, d4: { wait: 4, once: 1 }, keep3: { wait: 3 }, rough3: { wait: 3, once: 1, rough: 1 } };
function row(v, first, easy, n, pols) { const o = {}; for (const p of pols || Object.keys(POL)) { const g = []; for (let i = 0; i < n; i++) g.push(play(700000 + i, first, easy, POL[p], v)); const m = f => +(g.reduce((a, x) => a + f(x), 0) / n).toFixed(2); o[p] = { mean: m(x => x.lost), any: m(x => x.lost > 0), one2: m(x => x.lost === 1 || x.lost === 2), max: Math.max(...g.map(x => x.lost)), at: m(x => x.at), never: m(x => x.at < 0), rest: m(x => x.leftAt), drags: m(x => x.drags), end: m(x => x.end), sec: m(x => x.sec), ridges: m(x => x.ridges) }; } return o; }
module.exports = { play, POL, row };
if (require.main === module) { const [, , job, shard, n, file] = process.argv, first = shard & 1, easy = shard >> 1 & 1;
  let L = [{}]; if (job === 'list') L = JSON.parse(fs.readFileSync(file)); if (job === 'grid') { L = []; for (const a of [4, 5]) for (const c of [4, 6, 8, 10]) for (const t of [6, 10, 14]) for (const g of [.1, .25, .5]) for (const b of [.5, .3, .15]) L.push({ w: [['pebble', a, 0, 1], ['pebble', c, t, g]], b }); for (const b of [.3, .15, .05]) L.push({ b }); }
  for (const v of L) console.log(JSON.stringify({ first, easy, v, r: row(v, first, easy, +n, job === 'grid' ? ['leave', 'd1', 'd4'] : null) })); }
