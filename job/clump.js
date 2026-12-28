// clump.js cause <n> <from> | games <n> <from>
const G = require('./play/engine.js'), B = require('./bots.js'), { T, KINDS, TOWERS, X, Y } = G, [, , job, nn, ff] = process.argv, n = +nn, F = +ff || 1000;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f = x => +x.toFixed(2);
const peak = (t, w) => { let m = 0; for (let i = 0, j = 0; i < t.length; i++) { while (t[i] - t[j] > w) j++; m = Math.max(m, i - j + 1); } return m; };
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
if (job === 'cause') {
  const V = { base: {}, noDigWait: { T: { xDig: 1000 } }, noJolt: { T: { joltR: 0 } }, noPull: { T: { noPull: 1 } }, noPush: { tw: { sling: { push: 0 } } }, noFrost: { tw: { frost: { slow: 1 } } }, noSlick: { T: { slick: 1 } }, sameSpeed: { v: 1 }, spawnGapX2: { T: { gap: 1.2 } }, noTowers: { bare: 1 }, noTowersNoDigWait: { bare: 1, T: { xDig: 1000 } }, noTowersSameSpeed: { bare: 1, v: 1 } };
  const R = {}; const run = (q, v, name) => {
    const s = JSON.parse(JSON.stringify(q)); s.ev = []; s.lit = 1e6; if (v.bare) s.towers = []; const save = [Object.assign({}, T), {}, {}]; for (const k in TOWERS) save[1][k] = Object.assign({}, TOWERS[k]); for (const k in KINDS) save[2][k] = KINDS[k].v;
    Object.assign(T, v.T || {}); for (const k in v.tw || {}) Object.assign(TOWERS[k], v.tw[k]); if (v.v) for (const k in KINDS) KINDS[k].v = 1;
    G.refresh(s); G.start(s); const sp = [], at = [], who = {}, wait = {}; let k = 0, dug = 0;
    while (s.phase === 'wave' && k++ < 12000) { G.step(s); for (const o of s.cr) if (o.dig) wait[o.id] = (wait[o.id] || 0) + G.DT; for (const e of s.ev) { if (e.k === 'spawn' && !KINDS[e.kind].fly && !KINDS[e.kind].under) { sp.push(s.t); who[e.id] = s.t; } if (e.k === 'crumble') dug++; if (e.k === 'in' && who[e.id] !== undefined) at.push([s.t, e.id]); } s.ev.length = 0; }
    Object.assign(T, save[0]); for (const k in TOWERS) Object.assign(TOWERS[k], save[1][k]); for (const k in KINDS) KINDS[k].v = save[2][k];
    const ts = at.map(a => a[0]); const r = R[name] = R[name] || { waves: 0, leaky: 0, got: [], pk: [], sdr: [], pkSpawn: [], wait: [], dug: 0, byDug: { d: [], n: [] } }; r.waves++; r.dug += dug > 0; r.got.push(ts.length); if (ts.length < 5) return; r.leaky++;
    const p = peak(ts, .5) / ts.length; r.pk.push(p); r.byDug[dug ? 'd' : 'n'].push(p); r.sdr.push(sd(ts) / (sd(at.map(a => who[a[1]])) || 1)); r.pkSpawn.push(peak(at.map(a => who[a[1]]).sort((a, b) => a - b), .5) / ts.length); r.wait.push(mean(at.map(a => wait[a[1]] || 0))); };
  for (let i = 0; i < n; i++) B.play(F + i, 'careful', { onWave: q => { if (q.wave < 6) return; for (const k in V) run(q, V[k], k); } });
  for (const k in R) { const r = R[k]; console.log(JSON.stringify({ v: k, waves: r.waves, leaky5: r.leaky, dugPct: Math.round(100 * r.dug / r.waves), arrivals: f(mean(r.got)), peakHalfSec: f(mean(r.pk)), samePeakAtSpawn: f(mean(r.pkSpawn)), sdArriveOverSpawn: f(mean(r.sdr)), digWaitSec: f(mean(r.wait)), peakIfDug: [f(mean(r.byDug.d)), r.byDug.d.length], peakIfNot: [f(mean(r.byDug.n)), r.byDug.n.length] })); }
}
if (job === 'games') {                 // whole games, real play. Lamps lost per wave from wave 7, and how the fatal wave ended
  const step = G.step; let cur; G.step = s => { step(s); if (!s.t2 || s.wave !== s.t2.w) s.t2 = cur = { w: s.wave, in: [], cr: [], had: s.lit + s.lostHere }; for (const e of s.ev) { if (e.k === 'in') cur.in.push([s.t, e.n, e.id]); if (e.k === 'crumble') for (const o of s.cr) if (Math.hypot(o.x - X(e.c), o.y - Y(e.c)) < 1.3) (cur.near = cur.near || {})[o.id] = 1; } cur.end = s.t; cur.lost = s.phase === 'lost'; };
  for (const [name, mode, o] of [['newcomer', 'new', {}], ['careful', 'careful', {}], ['good picks', 'careful', { kinds: 2, reads: 4 }], ['good picks, slow', 'careful', { kinds: 2, reads: 4, every: 120 }]]) {
    const h = [0, 0, 0, 0], early = [0, 0, 0, 0]; let win = 0, wv = 0, L = 0, half8 = 0, full = 0, dugBurst = [], warn = [], stuck = 0, min = [], died = {};
    for (let i = 0; i < n; i++) { const W0 = []; let last = null; const g = G.step; G.step = s => { g(s); if (cur !== last) { last = cur; W0.push(cur); } }; const r = B.play(F + i, mode, o); G.step = g; win += r.win; wv += r.wave; if (r.win) min.push(r.t / 60); if (r.stuck) stuck++; else if (!r.win) died[r.wave] = (died[r.wave] || 0) + 1;
      for (const c of W0) { const lost = c.in.reduce((a, b) => a + b[1], 0); (c.w >= 7 ? h : early)[lost === 0 ? 0 : lost <= 3 ? 1 : lost <= 7 ? 2 : 3]++; if (c.lost && c.w >= 7) { L++; const b = c.in.filter(e => e[0] >= c.end - .5); if (b.reduce((a, e) => a + e[1], 0) >= 8) half8++; if (c.had >= 10) full++; dugBurst.push(b.filter(e => (c.near || {})[e[2]]).length / b.length); warn.push(c.end - c.in[0][0]); } } }
    console.log(JSON.stringify({ name, n, win: f(100 * win / n), wave: f(wv / n), min: f(mean(min)), stuck, 'late waves losing 0/1-3/4-7/8+': h, 'waves 1-6': early, lateLosses: L, 'last half sec 8+': half8, fromFull: full, burstThatDugTogether: f(mean(dugBurst)), firstLampToLossSec: [f(mean(warn)), f(warn.sort((a, b) => a - b)[warn.length >> 1] || 0)], died })); }
}
