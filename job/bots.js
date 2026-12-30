// Bots for Where They Fall. node bots.js <job> <seeds>; prints one JSON line per row. Same engine file as the browser.
const G = require('./play/engine.js'), { W, H, N, X, Y, at, T, TOWERS, KINDS } = G;
if (process.env.TUNE) { const t = JSON.parse(process.env.TUNE); for (const k in t.waves || {}) require("./play/engine.js").WAVES[k - 1] = t.waves[k]; Object.assign(T, t.T || {}); for (const k in t.towers || {}) Object.assign(TOWERS[k], t.towers[k]); for (const k in t.kinds || {}) Object.assign(KINDS[k], t.kinds[k]); }
const hyp = (a, b) => Math.hypot(a, b);
function mulb(a) { return () => { let t = a = (a + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const inR = (line, x, y, r) => { let n = 0; for (const p of line) if (hyp(p[0] - x, p[1] - y) <= r) n++; return n; };
const xy = l => l.map(c => [X(c), Y(c)]);
function lanes(s, def) {           // what is coming, by route: hit points, seconds of stream, cells of the route
  const o = { w: { hp: 0, v: 1.1, dur: 3 }, m: { hp: 0, v: .95, dur: 3 }, f: { hp: 0, v: 1.15, dur: 3 } };
  for (const [k, n, t0, gap] of def) { const K = KINDS[k], l = K.fly ? o.f : K.under ? o.m : o.w; l.hp += n * G.hpAt(k, Math.max(1, s.wave + (s.phase === 'wave' ? 0 : 1)), s.opt.easy); l.dur = Math.max(l.dur, n * gap * T.gap); }
  o.w.line = xy(G.roadOf(s)); o.m.line = xy(G.road(s, s.fu)); o.f.line = []; for (let y = 0; y < H; y++) o.f.line.push([s.mothX + (5 - s.mothX) * (y + 1) / 15.6, y]);
  /* how much of a hit gets through at each step of the road */
  const n = Math.max(1, s.wave + (s.phase === 'wave' ? 0 : 1)); let a = 0, b = 0; for (const [k, m] of def) { const K = KINDS[k]; if (K.fly || K.under) continue; const h = m * G.hpAt(k, n, s.opt.easy); a += h; if (!K.bare) b += h; } const share = a ? b / a : 1, pl = G.platesOf('pebble', n); let d = 1;
  o.w.soft = o.w.line.map((p, i) => { if (i) d += hyp(p[0] - o.w.line[i - 1][0], p[1] - o.w.line[i - 1][1]); return share * T.guard[Math.max(0, pl - Math.floor(d / T.plate))] + 1 - share; });
  return o;
}
/* how many steps they would really walk (a dig is not a walk) if the ground were h */
function walked(s, h) { const f = G.field(s, 0, h); let c = G.GATE, n = 0, d = 0; while (c !== G.DOOR && n++ < N) { const q = f.next[c]; d += hyp(X(q) - X(c), Y(q) - Y(c)); c = q; } return d; }
function gainAt(s, k, memo) { if (memo[k] === undefined) { if (memo.base === undefined) memo.base = walked(s, s.heft); const h = s.heft.slice(); h[k] = 4; memo[k] = walked(s, h) - memo.base; } return memo[k]; }
const dps = t => { const B = TOWERS[t.type]; if (!B.dmg) return 0; const P = G.power(t); return B.dmg * P.dmg / (B.cd * P.cd) * (B.splash ? 1 + B.rim * .9 : 1) * (t.up.twin ? 1.5 : 1); };
const onRoad = (s, x, y) => { const c = G.cellOf(x, y); return c !== G.GATE && c !== G.DOOR && s.heft[c] < 4 && G.roadOf(s).includes(c); };
/* what piling earth at the flag does: shutting a short way is good, shutting the last way (so they dig) is bad, earth beside the road is harmless until it spills */
function shapeOf(s, x, y, memo, opt) { const c = G.cellOf(x, y); if (s.heft[c] >= 10) return .8; if (!onRoad(s, x, y)) return s.rock[c] === 2 ? .7 : 1; const g = gainAt(s, c, memo); return g >= 1.5 ? 1 + Math.min(10, g) * .05 * opt.shape : g > -.5 ? .5 : .12; }
function markScore(s, t, x, y, L, need, opt, memo) {
  const r = G.radiusOf(t); let v = 0;
  if (t.type === 'frost') { v = inR(L.w.line, x, y, r) * 1.5; for (const q of s.towers) if (q !== t && TOWERS[q.type].dmg) v += Math.max(0, 2 - hyp(q.mx - x, q.my - y)) * 2; return v; }
  for (const k of 'wmf') { const l = L[k]; if (l.hp <= 0) continue; const len = inR(l.line, x, y, r); let g = 1; if (len && l.soft) { g = 0; l.line.forEach((p, i) => { if (hyp(p[0] - x, p[1] - y) <= r) g += l.soft[i] / len; }); } if (len) v += Math.min(need[k], g * dps(t) * (l.dur + len / l.v)) / (L.tot || 1) * 10 * Math.min(1, len / 2.5) + len * .35 * l.hp / L.tot; }
  if (opt.shape && t.type !== 'kiln') v = v * shapeOf(s, x, y, memo, opt) + Math.max(0, Math.min(12, onRoad(s, x, y) ? gainAt(s, G.cellOf(x, y), memo) : 0)) * .12 * opt.shape;
  return v;
}
/* a flag on a ridge of bodies is buried and its tower slows. The page says so, so the bots know it */
const sunk = (s, t, x, y) => { const c = G.cellOf(x, y); return t.type !== 'frost' && !s.rock[c] && s.heft[c] >= 4 ? T.bury : 1; };
const OFF = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
function bestMark(s, t, L, need, opt, memo) {
  let b = null, bs = -1; const R = G.reachOf(s, t), tx = X(t.c), ty = Y(t.c), seen = new Set();
  for (const k of 'wmf') { if (L[k].hp <= 0 && k !== 'w') continue; for (const q of L[k].line) for (const o of OFF) { const p = [q[0] + o[0], q[1] + o[1]]; if (hyp(p[0] - tx, p[1] - ty) > R || p[1] < 1 || p[0] < 0 || p[0] > 10 || p[1] > 13) continue; const key = p.join(); if (seen.has(key)) continue; seen.add(key); const v = markScore(s, t, p[0], p[1], L, need, opt, memo) * sunk(s, t, p[0], p[1]); if (v > bs) { bs = v; b = p; } } }
  return b && { p: b, v: bs };
}
function aim(s, opt, def) {
  const L = lanes(s, def), need = { w: L.w.hp, m: L.m.hp, f: L.f.hp }, memo = {}; L.tot = need.w + need.m + need.f || 1;
  for (const t of s.towers.slice().sort((a, b) => dps(b) - dps(a))) { if (t.type === 'drum') continue; const b = bestMark(s, t, L, need, opt, memo); if (!b) continue; G.moveMark(s, t.id, b.p[0], b.p[1]);
    for (const k of 'wmf') if (inR(L[k].line, b.p[0], b.p[1], G.radiusOf(t))) need[k] = Math.max(0, need[k] - dps(t) * L[k].dur * .8); }
}
function touch(s, opt, r) {                                     // mid wave: one mark at a time, the way a thumb can. Looks at where the creatures are and will be over the next few seconds
  const TS = [.3, 1.2, 2.2, 3.4, 4.8], P = TS.map(() => []), memo = {};
  const ahead = (o, tau) => { const K = KINDS[o.kind]; let d = K.v * T.pace * o.slow * tau; if (K.fly) return [o.x + o.dx * d, o.y + o.dy * d]; const f = K.under ? s.fu : s.f; let c = o.n >= 0 ? o.n : o.c; if (c < 0) c = G.DOOR; let g = 0; d -= hyp(X(c) - o.x, Y(c) - o.y); if (d < 0) return [o.x + o.dx * (K.v * tau), o.y + o.dy * (K.v * tau)]; while (d > 0 && c !== G.DOOR && g++ < 9) { const n = f.next[c]; d -= hyp(X(n) - X(c), Y(n) - Y(c)) + (s.heft[n] >= 4 && !K.under ? 9 : 0); if (d < 0 && s.heft[n] >= 4) break; c = n; } return [X(c), Y(c), !K.under ? 0 : (s.heft[c] >= 4 || s.rock[c]) ? 1 : 0]; };
  for (const o of s.cr) TS.forEach((t, i) => { const p = ahead(o, t); if (!p[2] && p[1] < 14.5) P[i].push([p[0], p[1], o.hp, T.guard[Math.max(0, o.sh - Math.floor((o.gone + (o.dig ? 0 : KINDS[o.kind].v * T.pace * o.slow * t)) / T.plate))]]); });
  if (!s.cr.length) return;
  const busy = TS.map(() => ({})), val = (t, x, y) => { const R = G.radiusOf(t), D = dps(t) || 6; let v = 0; for (let i = 0; i < TS.length; i++) { let h = 0, g = 0; for (const p of P[i]) if (hyp(p[0] - x, p[1] - y) <= R - .1) { h += p[2]; g = Math.max(g, p[3] * (1 + p[1] * .03)); } v += Math.min(h, D * 1.3 * g) / 6; } v *= sunk(s, t, x, y);
    if (opt.shape && (!opt.until || s.wave <= opt.until) && t.type !== 'kiln' && t.type !== 'frost') v *= shapeOf(s, x, y, memo, opt);
    if (opt.jolt && t.type !== 'kiln' && t.type !== 'frost') { const c = G.cellOf(x, y); if (s.heft[c] < 4 && !s.rock[c]) { let n = 0; for (const p of P[1]) if (hyp(p[0] - x, p[1] - y) <= 1.6) n++; v *= 1 + opt.jolt * Math.min(1, n / 6) * (1 + s.heft[c]) / 4; } }      // a pile about to rise beside a crowd
    return v; };
  let best = null, gain = .6;
  for (const t of s.towers) { if (t.type === 'drum') continue; const now = val(t, t.mx, t.my), R = G.reachOf(s, t); const seen = new Set();
    for (const l of P) for (const p of l) for (const o of OFF) { const x = Math.round(p[0]) + o[0], y = Math.round(p[1]) + o[1], k = x + ',' + y; if (seen.has(k) || y < 0 || x < 0 || x > 10 || y > 13 || hyp(x - X(t.c), y - Y(t.c)) > R) continue; seen.add(k); const g = val(t, x, y) - now; if (g > gain) { gain = g; best = [t, x, y]; } } }
  if (best) G.moveMark(s, best[0].id, best[1], best[2]);
}
const free = s => { const o = []; for (let c = 0; c < N; c++) if (G.canStand(s, c)) o.push(c); return o; };
function siteScore(s, c, type) { const R = T.reach[G.level(s, c)], line = xy(G.roadOf(s)), n = inR(line, X(c), Y(c), R); if (type === 'drum') return s.towers.filter(t => hyp(X(t.c) - X(c), Y(t.c) - Y(c)) <= 2.3).length * 3; return n + G.level(s, c) * 2 - (Y(c) > 12 ? 2 : 0) - (G.roadOf(s).includes(c) ? 6 : 0); }
function cardScore(s, o, opt) {
  if (opt.love && o.type === opt.love) return 99;
  const n = s.towers.length + s.hand.filter(h => h.kind === 'tower').length, sites = free(s).length - s.hand.filter(h => h.kind === 'tower').length, has = k => s.towers.filter(t => t.type === k).length;
  if (o.kind === 'tower') { let v = { bow: 6, sling: 5.5, hook: 5.7, kiln: 5.5, frost: has('frost') ? 2.5 : 5.2, drum: has('drum') ? 1.5 : 3 + Math.min(3, n * .4) }[o.type]; if (sites <= 0) v -= 3; if (opt.kinds) v += has(o.type) || s.hand.some(h => h.type === o.type) ? 0 : opt.kinds; if (opt.reads && G.PREY && T.prey > 1) { let a = 0, b = 0; for (const [k, m] of G.waveDef(s.wave + 1)) { const h = m * KINDS[k].hp; a += h; if (G.PREY[k] === o.type) b += h; } v += opt.reads * b / a / (1 + has(o.type)); } return v - Math.max(0, n - 7) * .5; }
  if (o.kind === 'up') return { heavy: 4.6, quick: 4.6, twin: 4.6, wide: 3.8, earth: 3 }[o.type] + Math.min(1.5, n * .15);
  return o.type === 'lamp' ? 1 + (10 - s.lit) * .7 : o.type === 'cairn' ? (sites <= 0 ? 5 : 3) : opt.shape ? 1 + Math.min(5, spadeGain(s) * .5) : .5;
}
function spadeGain(s) { const b = walked(s, s.heft); let m = 0; for (let c = 0; c < N; c++) if (s.heft[c] >= 4 && !s.rock[c] && !s.tw[c]) { const h = s.heft.slice(); h[c] = 0; m = Math.max(m, walked(s, h) - b); } return m; }
function spend(s, opt) {
  for (let g = 0; g < 8; g++) { let did = false; for (let i = 0; i < s.hand.length && !did; i++) { const it = s.hand[i]; let best = -1, bv = -1e9;
      for (let c = 0; c < N; c++) { if (!G.canUse(s, it, c)) continue; let v = 0;
        if (it.kind === 'tower') v = siteScore(s, c, it.type); else if (it.kind === 'up') { const t = s.towers.find(t => t.c === c); v = dps(t) * (it.type === 'earth' && t.type === 'kiln' ? .3 : 1) + t.kills * .02 + (it.type === 'wide' && t.type === 'frost' ? 8 : 0); }
        else if (it.type === 'lamp') { v = -c; } else if (it.type === 'cairn') { if (s.heft[c] >= 4 || Y(c) < 2) continue; const h = s.heft.slice(); h[c] += 4; v = opt.shape ? walked(s, h) - Y(c) * .02 : G.roadOf(s).includes(c) ? -9 : siteScore(s, c); } else { const h = s.heft.slice(); h[c] = 0; v = (opt.shape && h[c] !== s.heft[c] && s.heft[c] >= 4 ? walked(s, h) : 0) - s.heft[c] * .1; }
        if (v > bv) { bv = v; best = c; } }
      if (best >= 0) did = G.use(s, i, best); } if (!did) return; }
}
/* modes: lazy, careful, still (careful, never moves a mark), and options vanish (bodies leave nothing), anywhere (vanish, but towers may stand on any open cell) */
function play(seed, mode, o) {
  o = Object.assign({ shape: 4, until: 0 }, o); const s = G.create(seed, { vanish: o.vanish ? 1 : 0, ban: o.ban || [], first: o.first ? 1 : 0, easy: o.easy ? 1 : 0 }), r = mulb(seed ^ 0x55aa), pr = mulb(seed ^ 0x9e11), log = { t: 0, old: 0, ridges: 0, third: [0, 0, 0] };
  if (o.plug) { for (const y of T.walls.slice(0, o.plug)) { const c = G.roadOf(s).find(c => Y(c) === y); s.heft[c] = 4; s.rock[c] = o.soft ? 0 : 2; } G.refresh(s); }
  const leak = log.leak = {}; let last = o.last || 15;
  if (mode === 'new') o = Object.assign({}, o, { shape: 0, every: 180 }); if (mode === 'careful' || mode === 'new') aim(s, o, G.waveDef(1));
  while (s.wave < last) {
    if (o.onWave) o.onWave(s); G.start(s); let k = 0; const lit = s.lit;
    while (s.phase === 'wave') { if (k % 6 === 0) { log.q = (log.q || 0) + (G.quiet(s) ? .2 : 0); const near = s.cr.some(o => s.towers.some(t => t.type !== 'drum' && hyp(o.x - t.mx, o.y - t.my) < G.radiusOf(t))); log.idle = (log.idle || 0) + (near ? 0 : .2); } G.step(s); for (const e of s.ev) { if (e.k === 'in') leak[e.kind] = (leak[e.kind] || 0) + e.n; if (e.k === 'die') log.third[e.y < 4.5 ? 0 : e.y < 9.5 ? 1 : 2]++; } s.ev.length = 0; k++; if ((mode === 'careful' || mode === 'new') && !(o.sit && s.wave > o.sit) && k % (o.every || 45) === 0) touch(s, o, r); if (k > 30 * 400) { log.stuck = s.cr.map(c => [c.kind, +c.x.toFixed(2), +c.y.toFixed(2), c.n, c.hid]); break; } }
    log.t += k / 30; (log.rd = log.rd || []).push(G.roadOf(s).length); (log.by = log.by || []).push(lit - s.lit); (log.out = log.out || []).push(s.lostHere); if (log.stuck || s.phase === 'lost') break;
    if (s.phase === 'won') { if (last <= 15) break; G.keepGoing(s); }
    if (o.anywhere) for (let c = 0; c < N; c++) if (!s.heft[c] && c !== G.GATE && c !== G.DOOR && !G.roadOf(s).includes(c) && s.hand.length + 1) { /* sites open below */ }
    if (o.hold && s.wave <= o.hold) G.choose(s, 0); else if (mode === 'new') { G.choose(s, Math.floor(r() * s.offer.length)); for (let i = s.hand.length - 1; i >= 0; i--) { const q = []; for (let c = 0; c < N; c++) if (G.canUse(s, s.hand[i], c)) q.push(c); if (q.length) G.use(s, i, q[Math.floor(r() * q.length)]); } aim(s, o, G.waveDef(s.wave + 1)); }
    else if (mode === 'lazy') { G.choose(s, 0); for (let i = s.hand.length - 1; i >= 0; i--) for (let c = 0; c < N; c++) if (G.use(s, i, c)) break; }
    else { let b = 0, bv = -99; s.offer.forEach((f, i) => { const v = o.pick && s.wave >= (o.after || 0) ? o.pick === 'worst' ? -cardScore(s, f, o) : pr() : cardScore(s, f, o); if (v > bv) { bv = v; b = i; } }); G.choose(s, b);
      if (o.anywhere) for (let i = s.hand.length - 1; i >= 0; i--) if (s.hand[i].kind === 'tower') { let bc = -1, bs = -99; const line = xy(G.roadOf(s)); for (let c = 0; c < N; c++) { if (s.tw[c] || s.rock[c] || G.roadOf(s).includes(c) || c === G.GATE || c === G.DOOR) continue; const v = inR(line, X(c), Y(c), 3.1); if (v > bs) { bs = v; bc = c; } } s.heft[bc] = 4; s.rock[bc] = 1; G.refresh(s); G.use(s, i, bc); }
      spend(s, o); if ((mode === 'careful' || mode === 'new') && !(o.sit && s.wave >= o.sit)) aim(s, o.until && s.wave >= o.until ? Object.assign({}, o, { shape: 0 }) : o, G.waveDef(s.wave + 1)); }
  }
  log.jolted = s.stat.jolted || 0; log.wave = s.wave; log.lit = s.lit; log.win = s.phase === 'won' || s.wave >= 15 && s.lit > 0 ? 1 : 0; log.road = G.roadOf(s).length; log.towers = s.towers.length; log.lost = s.stat.lost; log.got = s.stat.got; for (let c = 0; c < N; c++) if (s.heft[c] >= 4) log.ridges++; log.hand = s.hand.length; log.types = s.towers.map(t => t.type); return log;
}
module.exports = { play, touch, aim, spend, cardScore };
if (require.main === module) {
  const [, , job, nn] = process.argv, n = +nn || 100, mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f = x => +x.toFixed(2);
  const row = (name, mode, o, from) => { const t0 = Date.now(), R = []; for (let i = 0; i < n; i++) R.push(play((from || 1000) + i, mode, o)); const by = Array(15).fill(0); R.forEach(r => (r.by || []).forEach((v, i) => { if (i < 15) by[i] += v / R.length; })); const rd = Array.from({ length: 15 }, (_, i) => Math.round(mean(R.filter(r => r.rd[i]).map(r => r.rd[i])))); const died = {}; R.forEach(r => { if (!r.win) died[r.wave] = (died[r.wave] || 0) + 1; });
    console.log(JSON.stringify({ name, n, third: [0, 1, 2].map(i => Math.round(100 * mean(R.map(r => r.third[i] / (r.third[0] + r.third[1] + r.third[2] || 1))))), win: f(mean(R.map(r => r.win)) * 100), wave: f(mean(R.map(r => r.wave))), litWin: f(mean(R.filter(r => r.win).map(r => r.lit))), road: f(mean(R.map(r => r.road))), ridges: f(mean(R.map(r => r.ridges))), towers: f(mean(R.map(r => r.towers))), dugUp: f(mean(R.map(r => r.lost))), min: f(mean(R.filter(r => r.win).map(r => r.t / 60))), stuck: R.filter(r => r.stuck).length, eg: (R.find(r => r.stuck) || {}).stuck, idlePct: Math.round(100 * mean(R.map(r => r.idle / r.t))), quietPct: Math.round(100 * mean(R.map(r => r.q / r.t))), secPerWave: f(mean(R.map(r => r.t / r.wave))), jolted: f(mean(R.map(r => r.jolted / r.wave))), by: by.map(f), out: by.map((_, i) => f(mean(R.filter(r => r.out.length > i).map(r => r.out[i])))), rd, leak: ['pebble', 'boulder', 'slime', 'moth', 'seed', 'mole', 'giant'].map(k => k.slice(0, 2) + ' ' + f(mean(R.map(r => r.leak[k] || 0)))).join(' '), died, ms: Math.round((Date.now() - t0) / n) })); };
  if (job === 'main') { row('a lazy', 'lazy'); row('n newcomer who follows the hints', 'new'); row('b careful', 'careful'); row('c careful, bodies vanish', 'careful', { vanish: 1 }); row('c2 vanish, build anywhere', 'careful', { vanish: 1, anywhere: 1 }); row('b2 careful, one move every 3 s', 'careful', { every: 90 }); row('d careful, marks never move', 'still'); row('e careful, ignores shape', 'careful', { shape: 0 }); row('f shapes the road until wave 6 only', 'careful', { until: 6 }); }
  if (job === 'love') for (const k of ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum', 'heavy', 'quick', 'wide', 'twin', 'earth', 'spade', 'cairn', 'lamp']) row('always takes ' + k, 'careful', { love: k });
  if (job === 'ban') for (const k of ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum', 'heavy', 'quick', 'wide', 'twin', 'earth', 'spade', 'cairn', 'lamp']) row('never sees ' + k, 'careful', { ban: [k] });
  if (job === 'shape') { let a = [], z = [], y = []; for (let i = 0; i < 200; i++) { const s = G.create(1000 + i); a.push(G.roadOf(s).length); for (const r of T.walls) { const c = G.roadOf(s).find(c => Y(c) === r); s.heft[c] = 4; G.refresh(s); } z.push(G.roadOf(s).length); for (const r of T.walls) for (let x = 0; x < W; x++) if (s.heft[at(x, r)]) s.heft[at(x, r)] = 12; G.refresh(s); y.push(G.roadOf(s).length); } console.log(JSON.stringify({ name: 'road bare / gaps plugged / plugged 3 high', a: mean(a), z: mean(z), y: mean(y) }));
    for (const v of [0, 1, 3, 8]) row('shape weight ' + v, 'careful', { shape: v }); }
  if (job === 'plug') { row('nothing plugged', 'careful', { shape: 0 }); for (const p of [1, 2, 3]) row(p + ' gaps shut for good', 'careful', { shape: 0, plug: p }); row('3 gaps shut, can be dug', 'careful', { shape: 0, plug: 3, soft: 1 }); }
  if (job === 'quick') { row('a lazy', 'lazy'); row('n newcomer', 'new'); row('b careful', 'careful'); row('e ignores shape', 'careful', { shape: 0 });  row('c vanish', 'careful', { vanish: 1 }); row('d careful, marks never move', 'still'); }
  if (job === 'mid') { row('n newcomer', 'new'); row('b careful', 'careful'); for (const j of [.4, .8]) row('j times the jolts, weight ' + j, 'careful', { jolt: j }); row('p plans well, no moves mid-wave', 'careful', { every: 1e9 }); row('a lazy', 'lazy'); }
  if (job === 'early') {                                         // waves 1 to 5 only, by: lights lost per wave. idle: a tower goes up, its flag is never touched
    const L = { last: 5 }; row('i idle flag', 'still', L); row('s good wave 1, then flags left alone', 'careful', { last: 5, sit: 1 }); row('s1 the same, first-run field', 'careful', { last: 5, sit: 1, first: 1 }); row('b1 careful, first-run field', 'careful', { last: 5, first: 1 }); row('a lazy', 'lazy', L); row('p aims between waves only', 'careful', { last: 5, every: 1e9 }); row('n newcomer', 'new', L); row('t thinks, one move every 3 s', 'careful', { last: 5, every: 90 }); row('b careful', 'careful', L); row('N newcomer, whole game', 'new'); }
  if (job === 'two') { const L = { last: 4 }; row('h good wave 1, then flags left alone and card towers never built', 'careful', { last: 4, sit: 1, hold: 3 }); row('h1 the same, first-run field', 'careful', { last: 4, sit: 1, hold: 3, first: 1 }); row('s good wave 1, then flags left alone', 'careful', { last: 4, sit: 1 }); row('s1 the same, first-run field', 'careful', { last: 4, sit: 1, first: 1 }); row('i idle flag', 'still', L); row('p aims between waves only', 'careful', { last: 4, every: 1e9 }); row('n newcomer', 'new', L); row('N newcomer, whole game', 'new'); }
  if (job === 'mix') { const F = +process.env.FROM || 1000; row('newcomer', 'new', {}, F); row('mixed', 'careful', {}, F); row('mixed, prefers a kind it lacks', 'careful', { kinds: 2 }, F); for (const k of ['bow', 'sling', 'hook', 'kiln']) row('only ' + k, 'careful', { ban: ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum'].filter(x => x !== k) }, F); }
  if (job === 'picks') { const F = +process.env.FROM || 1000; for (const k of ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum']) { row('always takes ' + k, 'careful', { love: k }, F); row('never sees ' + k, 'careful', { ban: [k] }, F); } }
  if (job === 'choice') {                                        // same play, only the card pick differs. after: every pick before that wave is the good one
    const F = +process.env.FROM || 1000, K = { kinds: 2, reads: 4 }; row('newcomer', 'new', {}, F); row('good picks', 'careful', K, F); row('good picks, ignores what beats what', 'careful', { kinds: 2 }, F); for (const after of [0, 5]) for (const pick of ['random', 'worst']) row(pick + ' picks' + (after ? ' from the wave 5 cards on' : ''), 'careful', Object.assign({ pick, after }, K), F); }
  if (job === 'choice2') { const F = +process.env.FROM || 1000, K = { kinds: 2, reads: 4 }; row('newcomer', 'new', {}, F); row('good picks', 'careful', K, F); row('random picks', 'careful', Object.assign({ pick: 'random' }, K), F); row('random picks from the wave 5 cards on', 'careful', Object.assign({ pick: 'random', after: 5 }, K), F); }   // the short version of choice, for sweeps
  if (job.startsWith('late')) {                                  // only the picks from the wave 5 cards on differ, same seeds. late0..late3: shards. Prints lamps too
    const F = 20000 + 1000 * +job.slice(4), K = { kinds: 2, reads: 4 }; for (const [who, e] of [['quick thumb', 45], ['slow thumb', 120]]) { const all = {}; for (const [name, o] of [['good', {}], ['random', { pick: 'random', after: 5 }], ['worst', { pick: 'worst', after: 5 }]]) { all[name] = []; for (let i = 0; i < n; i++) { const r = play(F + i, 'careful', Object.assign({ every: e }, K, o)); all[name].push([r.win, r.wave, r.lit, r.towers, r.hand, r.by, r.stuck ? 1 : 0, r.ridges, r.lost]); } } console.log(JSON.stringify({ who, all })); } }
  if (job.startsWith('redo')) {                                  // a lost wave after wave 5, played again from its cards: does another card win it? redo0..redo3: shards
    const F = 20000 + 1000 * +job.slice(4), O = { shape: 4, until: 0, kinds: 2, reads: 4, every: 120 }, out = [];
    for (let i = 0; i < n; i++) { let snap = null; const s = G.create(F + i), r = mulb(F + i), run = (s, c) => { if (s.phase === 'cards') { G.choose(s, c); spend(s, O); } aim(s, O, G.waveDef(s.wave + 1)); G.start(s); let k = 0; while (s.phase === 'wave' && k++ < 12000) { G.step(s); s.ev.length = 0; if (k % O.every === 0) touch(s, O, r); } return s; };
      const good = s => s.offer.map((f, j) => [cardScore(s, f, O), j]).sort((a, b) => b[0] - a[0])[0][1]; run(s, 0); let c = 0;
      while (s.phase === 'cards' && s.wave < 15) { snap = JSON.stringify(Object.assign({}, s, { ev: [], f: 0, fu: 0, rd: 0 })); c = good(s); if (process.env.RND || s.wave >= 5 && i % 2) c = Math.floor(r() * 3); run(s, c); }
      if (s.phase === 'lost' && s.wave > 5 && snap) out.push({ wave: s.wave, had: JSON.parse(snap).lit, took: c, jig: [113, 127, 131].map(e => { const q = JSON.parse(snap), was = O.every; G.refresh(q); q.ev = []; O.every = e; run(q, c); O.every = was; return q.phase === 'lost' ? 0 : q.lit; }), lit: [0, 1, 2].map(j => { const q = JSON.parse(snap); G.refresh(q); q.ev = []; run(q, j); return q.phase === 'lost' ? 0 : q.lit; }) }); }
    console.log(JSON.stringify({ games: n, out })); }
  if (job === 'worth') for (const k of ['bow', 'hook', 'kiln', 'frost']) { row('always takes ' + k, 'careful', { love: k }); row('never sees ' + k, 'careful', { ban: [k] }); }
  if (job === 'warn') {                                          // are the warnings before a wave true? the wave is then played with flags untouched. seal: did a tower fall? idle: did that tower fire at all?
    for (const [name, high] of [['next ridge only', [1]]]) for (const [who, mode, o] of [['careful', 'careful', {}], ['newcomer', 'new', {}]]) { const r = { waves: 0, sealWarned: 0, sealTrue: 0, fell: 0, fellDrawn: 0, fellSaid: 0, drawn: 0, shut: 0, idleWarned: 0, idleTrue: 0, silent: 0 };
      for (let i = 0; i < Math.min(n, 60); i++) play(1000 + i, mode, Object.assign({ onWave: q => { const s = JSON.parse(JSON.stringify(q)); s.ev = []; G.refresh(s); const digs = G.roadOf(s).filter(c => s.heft[c] >= 4 && !s.rock[c]), shut = digs.some(c => s.tw[c]), w = G.risks(s, high), seal = w.some(x => x.k === 'seal'); r.waves++; let fell = 0; G.start(s); let k = 0; while (s.phase === 'wave' && k++ < 12000) { G.step(s); for (const e of s.ev) if (e.k === 'fell') fell = 1; s.ev.length = 0; }
        if (digs.length) r.shut++; if (shut) r.drawn++; if (seal) { r.sealWarned++; r.sealTrue += fell; } if (fell) { r.fell++; if (shut) r.fellDrawn++; else if (seal) r.fellSaid++; } for (const t of s.towers) if (TOWERS[t.type].dmg) { const none = !(s.log.tw[t.id] || [0])[0], said = w.some(x => x.k === 'idle' && x.id === t.id); if (said) { r.idleWarned++; if (none) r.idleTrue++; } else if (none) r.silent++; } } }, o)); console.log(JSON.stringify(Object.assign({ name: who + ', ' + name }, r))); } }
  if (job === 'cause') {                                         // is the named cause true? replay the same wave, flags untouched, with only that cause taken away
    const run = (q, fix) => { const s = JSON.parse(JSON.stringify(q)), was = T.bury; s.ev = []; G.refresh(s); if (fix === 'bury') T.bury = 1; if (fix === 'build') { const old = s.towers.map(t => [t, t.mx, t.my]); spend(s, { shape: 4 }); aim(s, { shape: 4 }, G.waveDef(s.wave + 1)); for (const [t, x, y] of old) { t.mx = x; t.my = y; } } G.start(s); let k = 0; while (s.phase === 'wave' && k++ < 12000) { G.step(s); s.ev.length = 0; } T.bury = was; return s; };
    for (const [name, hold] of [['flags left alone', 0], ['flags left alone, card towers never built', 3]]) { const seen = {}, fixed = { buried: [0, 0, 0], unbuilt: [0, 0, 0] }; for (let i = 0; i < n; i++) play(1000 + i, 'careful', { last: 5, sit: 1, hold, onWave: q => { if (!q.wave) return; const a = run(q); if (!a.lostHere) return; const w = G.cause(a), k = w ? w.k : 'none given'; seen[k] = (seen[k] || 0) + 1; if (fixed[k]) { const b = run(q, k === 'buried' ? 'bury' : 'build'); fixed[k][0]++; fixed[k][1] += a.lostHere; fixed[k][2] += b.lostHere; } } }); console.log(JSON.stringify({ name, wavesWithLoss: seen, 'waves, lamps lost, lamps lost with the cause removed': fixed })); } }
  if (job === 'mono' || job === 'quick') for (const k of ['bow', 'sling', 'hook', 'kiln']) { const others = ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum'].filter(x => x !== k); row('only ' + k, 'careful', { ban: others }); }
  if (job === 'road') {                                          // the drawn road is the road they take, on random ground; nobody stuck
    let bad = 0, runs = 0, far = 0, stuck = 0; for (let i = 0; i < n * 4; i++) { const r = mulb(i * 77 + 5), s = G.create(i, { bare: 1 }); for (let c = 0; c < N; c++) if (!s.rock[c] && c !== G.GATE && c !== G.DOOR) s.heft[c] = r() < (.15 + .5 * (i % 4) / 4) ? 4 + Math.floor(r() * 9) : Math.floor(r() * 4); G.refresh(s);
      const want = G.roadOf(s).slice(), dig = want.filter(c => s.heft[c] >= 4); s.lit = 1e6; s.phase = 'wave'; s.wave = 1; s.queue = [{ kind: 'pebble', t: 0 }]; const got = []; let k = 0; const dug = []; while (s.phase === 'wave' && k++ < 30 * 600) { G.step(s); for (const e of s.ev) if (e.k === 'crumble') dug.push(e.c); s.ev.length = 0; const o = s.cr[0]; if (o && o.c >= 0 && got[got.length - 1] !== o.c) got.push(o.c); }
      runs++; if (k >= 30 * 600) stuck++; if ('' + got !== '' + want) bad++; if ('' + dug !== '' + dig) far++; }
    console.log(JSON.stringify({ name: 'road drawn = road walked', runs, differ: bad, digsDiffer: far, stuck })); }
}

module.exports.lanes = lanes; module.exports.bestMark = bestMark;
