// bots.js [--tries=60] [--only=1,2] [--trace=1]: lazy habits and intended plans on play/world.js. Bots think in metres (50 px), as in idea-29/bus.py.
const W = require('./play/world.js');
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const N = +arg('tries', 60), only = arg('only', '1,2,3,4,5,6,7,8').split(',').map(Number);
const DT = .025, LAG = 10;                                  // 250 ms late eyes
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = (r, m, s) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const see = w => ({v: w.v / 50, pos: (w.level.road - w.left) / 50, t: w.t,
  b: w.bodies.map(b => b.kind === 'sleeper' ? [b.side, 0] : b.kind === 'man' || b.kind === 'balloon' ? [b.ang, b.angv] : [b.x / 50, b.v / 50]), hit: w.bodies.map(b => b.touched)});
function run(lv, pol, seed) {
  const w = W.create(lv), r = rng(seed * 7919 + 13), L = {road: lv.road / 50, bodies: lv.bodies}, m = {r}, hist = [];
  let pend = 0, want = 0, gain = 1, due = 0, off = 0, hold = 0, maxHold = 0, n = 0;
  while (w.state !== 'won' && w.state !== 'lost' && n++ < 4000) {
    hist.push(see(w));
    const u = Math.max(-5, Math.min(3, pol(hist[Math.max(0, hist.length - 1 - LAG)], m, L)));
    if (Math.abs(u - pend) > .25 || (u === 0) !== (pend === 0)) {
      if (Math.abs(u - pend) > .6 || (u === 0) !== (pend === 0)) { gain = Math.max(.5, gauss(r, 1, .12)); due = n * DT + Math.abs(gauss(r, 0, .06)); }
      hold = 0;
    }
    pend = u;
    if (n * DT >= due) want = pend * gain;
    w.lever(W.toLever(Math.max(-250, Math.min(150, want * 50)))); w.step(DT);
    if (Math.abs(want) < .05) off += DT;
    hold += DT; maxHold = Math.max(maxHold, hold);
  }
  return {win: w.state === 'won', why: w.why + (w.why === 'wrong' ? ' ' + w.bodies[w.who].kind : ''), t: w.t, off, maxHold};
}
// ---- habits
const stop = (o, L, s) => { const d = Math.max(.3, L.road - 3 - o.pos - o.v * .25), n = o.v * o.v / (2 * d); if (o.v < .4 && d > 3) return .6; return n >= s * .93 || d < 1 ? -Math.max(n, .3) : 0; };
const two = (a1, a2, vt = 99) => (o, m, L) => {
  if (!m.b) {
    const d = L.road - 3 - o.pos - o.v * .35;
    if (o.v * o.v / (2 * a2) >= d) m.b = 1; else if (o.v >= Math.min(vt, 7.9)) m.c = 1;
    if (!m.b) return m.c ? 0 : a1;
  }
  if (o.v < .3 && L.road - o.pos > 7) return .6;
  return a2 < 2 ? -Math.max(a2, Math.min(5, o.v * o.v / (2 * Math.max(.3, L.road - 1 - o.pos)))) : -a2;
};
const cyc = (g, t1, b, t2, s) => (o, m, L) => {
  if (m.s || o.v * o.v / (2 * Math.max(.3, L.road - 3 - o.pos - o.v * .25)) >= s * .93) { m.s = 1; return stop(o, L, s); }
  return o.t % (t1 + t2) < t1 ? g : -b;
};
const rnd = (o, m, L) => {
  const r = m.r, U = (a, b) => a + (b - a) * r();
  if (m.s || o.v * o.v / (2 * Math.max(.3, L.road - 3 - o.pos)) >= 1.8) { m.s = 1; return stop(o, L, 1.8); }
  if (o.t >= (m.n || 0)) { m.n = o.t + U(.3, 1.8); m.u = [U(0, 3), U(0, 3), -U(0, 5), 0][Math.floor(r() * 4)]; }
  return m.u;
};
const HAB = {'creep-slam': [two(.75, 5), two(.75, 2.6)], 'slam-soft': [two(3, .75), two(1.8, .75)], gentle: [two(.75, .75)],
  jiggle: [cyc(2, .4, 2, .3, .8), cyc(3, .8, 2, .7, 1.5)], 'one cycle': [cyc(1.6, 2, 1.6, 1.4, 1.5)], random: [rnd]};
// ---- intended plans, phases in m.p
const A = Math.abs, P = [
  two(.75, 2.6),
  (o, m, L) => { if (!m.p) { if (o.b[0][0] < .6 || o.v > 7.8) m.p = 1; else return 1.7; } return o.v < 2 && L.road - o.pos > 20 ? .7 : stop(o, L, .7); },
  (o, m, L) => { m.p = m.p || 0; if (m.p === 0) { if (o.b[1][0] === -1) m.p = 1; else return 2.4; } if (m.p === 1) { if (o.v > 7.7) m.p = 2; else return .7; } return stop(o, L, 1.6); },
  (o, m, L) => {
    const [x, w] = o.b[0]; m.p = m.p || 0;
    if (m.p === 0) { if (o.v > 6) m.p = 1; else return .75; }
    if (m.p === 1) { if (w > .9 || x > 2.2) m.p = 2; else return -1.7; }
    if (m.p === 2) {
      if (w === 0 && x > 2.6) m.p = 3;
      if (w > 0 && x + .3 * w + w * w / .7 > 3.7 + .3) return o.v < 7.6 ? 1.4 : 0;
      if (w === 0 && x < 2.6) m.p = 1;
      return 0;
    }
    return stop(o, L, .7);
  },
  (o, m, L) => {
    const [x, w] = o.b[0]; m.p = m.p || 0;
    if (m.p === 0) { if (x < .05 && w === 0) m.p = 1; else return .45; }
    if (m.p === 1) { if (o.v > 7.7) m.p = 2; else return 1.7; }
    if (m.p === 2) { if (L.road - 3 - o.pos < o.v * o.v / 3.2 + 60) m.p = 3; else return 0; }
    if (m.p === 3) { if (x > 6.9 && A(w) < .3) m.p = 4; else return w < .9 ? -.4 : 0; }
    return stop(o, L, 1.6);
  },
  (o, m, L) => {
    const [a, w] = o.b[0]; if (o.hit[0]) m.s = 1;
    if (m.s || o.v * o.v / (2 * Math.max(.3, L.road - 3 - o.pos)) > .9) {
      if (o.v < 6 && L.road - 3 - o.pos > o.v * o.v / 2 + 15 && !m.e) return .75;
      m.s = m.e = 1; return stop(o, L, 1);
    }
    return w - 6.85 * a * .3 >= -.02 ? 1.5 : o.v > 1 ? -1.2 : 0;
  },
  (o, m, L) => {
    const [x, w] = o.b[0], [y, q] = o.b[1]; m.p = m.p || 0;
    if (m.p === 0) { if (o.v > 7.7) m.p = 1; else return .75; }
    if (m.p === 1) { if (x > 6.6 && y > 6.6 && A(w) < .4 && A(q) < .4) m.p = 2; else if (o.v < 1) m.p = 0; else return -2.4; }
    if (m.p === 2) { if (Math.min(w, q) < -.9 || Math.max(x, y) < 4.5) m.p = 3; else return 1.7; }
    if (m.p === 3) { if (w === 0 && q === 0) m.p = 4; return w < 0 && x + .3 * w - w * w / .7 < 3.2 && o.v > .6 ? -1.3 : 0; }
    if (Math.max(x, y) > 4.8 && o.v < 6.5 && L.road - o.pos > 25) { m.p = 2; return 1.7; }
    return o.v < 5 && L.road - o.pos > 28 ? .75 : stop(o, L, .7);
  },
  (o, m, L) => {
    const [x, w] = o.b[0], c = o.b[1][0]; m.p = m.p || 0;
    if (m.p === 0) { if (o.v > 7.7) m.p = 1; else return .75; }
    if (m.p === 1) { if (c > 3.9) m.p = 2; else if (o.v < .6) m.p = 0; else return -3.2; }
    if (m.p === 2) { if (x < .6) m.p = 3; else if (o.v > 7.8) m.p = 4; else return 1.2; }
    if (m.p === 4) { if (w !== 0) return 0; if (x < .95) m.p = 3; else if (o.v < 3) m.p = 2; return -.7; }
    if (w !== 0 && L.road - 3 - o.pos > o.v * o.v / 1.5) return 0;
    return o.v < 2 && L.road - o.pos > 20 ? .7 : stop(o, L, .7);
  }];
// ---- table
function rate(lv, pol, n, seed0 = 1000) {
  let w = 0, t = 0, off = 0, hold = 0; const why = {};
  for (let i = 0; i < n; i++) { const r = run(lv, pol, seed0 + i); if (r.win) { w++; t += r.t; off += r.off; hold += r.maxHold; } else why[r.why] = (why[r.why] || 0) + 1; }
  return {p: Math.round(100 * w / n), t: t / w, off: off / w, hold: hold / w, why};
}
const best = (lv, ps, n, s) => ps.map(p => rate(lv, p, n, s)).reduce((a, b) => b.p > a.p ? b : a);
// Blind habits tuned to the level: search on other seeds, then a fresh 60 tries
function tuned(lv, cands) { let b = null, bp = -1; for (const c of cands) { const p = rate(lv, c, 10, 5000).p; if (p > bp) { bp = p; b = c; } } const r = rate(lv, b, N); r.q = b.q; return r; }
// --trace=1: one plan try per level with its events, plus the plan over 400 tries
if (arg('trace', 0)) {
  for (const i of only) {
    const lv = W.LEVELS[i - 1], w0 = W.create(i - 1); w0.step(2);
    const mk = W.create, all = []; W.create = l => { const w = mk(l), st = w.step; w.step = d => { st.call(w, d); for (const e of w.events) all.push(w.t.toFixed(1) + ' ' + e.e + (e.i >= 0 ? e.i : '') + (e.hit ? ' ' + Math.round(e.hit) : '')); w.events = []; }; return w; };
    run(lv, P[i - 1], 1003); W.create = mk;
    console.log(i, 'untouched 2 s:', w0.state, w0.t.toFixed(2), Math.round(w0.left), '| plan 400 tries:', rate(lv, P[i - 1], 400).p, '|', all.join(', '));
  }
  process.exit();
}
const twos = []; for (const a of [.75, 1.2, 1.6, 2.4, 3]) for (const b of [.75, 1.2, 1.6, 2.6, 4]) for (const v of [3, 5, 8]) twos.push(two(a, b, v));
const cr = rng(5), U = (a, b) => a + (b - a) * cr(), cycs = []; for (let i = 0; i < 150; i++) { const q = [U(.8, 3), U(.4, 2.5), U(.5, 4), U(.3, 2), cr() < .5 ? .75 : 1.6], f = cyc(...q); f.q = q.map(z => +z.toFixed(1)).join('/'); cycs.push(f); }
if (only.includes(1)) console.log('| Level | ' + Object.keys(HAB).join(' | ') + ' | tuned two-part | tuned cycle | PLAN | plan s | lever let go s | longest unchanged s | plan fails |\n|' + '---|'.repeat(14));
for (const i of only) {
  const lv = W.LEVELS[i - 1], row = Object.values(HAB).map(ps => best(lv, ps, N).p), p = rate(lv, P[i - 1], N), tc = tuned(lv, cycs);
  console.log('| ' + [i + ' ' + lv.name, ...row, tuned(lv, twos).p, tc.p + ' (' + tc.q + ')', p.p, p.t.toFixed(1), p.off.toFixed(1), p.hold.toFixed(1), Object.entries(p.why).map(e => e.join(' ')).join(', ')].join(' | ') + ' |');
}
