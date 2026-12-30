// One land choice before waves 7..10: move one tower to a free hill, or clear one hill. node land.js <base|full> <bot> <from> <n> [seconds]
// Every policy starts from the same state (same bot, same seed, no land choice before wave 7). After wave 10 nobody gets a land choice.
const G = require('./play/engine.js'), B = require('./bots.js'), { X, Y, N } = G;
const mul = a => () => { let t = a = (a + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BOTS = { quick: { every: 45, shape: 4, until: 0, kinds: 2, reads: 4 }, slow: { every: 120, shape: 4, until: 0, kinds: 2, reads: 4 }, new: { every: 180, shape: 0, until: 0, rand: 1 }, mid: { every: 90, shape: 4, until: 0, rand: 1 } };
const FORM = process.env.FORM || 'plain'; let on7 = true; const RAIN = () => on7 && (FORM === 'rain' || FORM === 'carry'), late = v => { G.T.late = v; }; const HARD = FORM === 'hard' ? .10 : .06; late(HARD);
const hyp = Math.hypot, snap = s => JSON.stringify(Object.assign({}, s, { ev: [], f: 0, fu: 0, rd: 0 }));
const wake = (j, seed) => { const s = JSON.parse(j); s.ev = []; if (seed !== undefined) s.rng = seed | 0; G.refresh(s); return s; };
function cards(s, o, r) {
  if (s.phase !== 'cards') return;
  if (o.rand) { G.choose(s, Math.floor(r() * s.offer.length)); for (let i = s.hand.length - 1; i >= 0; i--) { const q = []; for (let c = 0; c < N; c++) if (G.canUse(s, s.hand[i], c)) q.push(c); if (q.length) G.use(s, i, q[Math.floor(r() * q.length)]); } }
  else { let b = 0, bv = -99; s.offer.forEach((f, i) => { const v = B.cardScore(s, f, o); if (v > bv) { bv = v; b = i; } }); G.choose(s, b); B.spend(s, o); }
}
/* sets flags, plays one wave; returns mean depth of deaths (0 top, 1 door) as a tie-breaker finer than lamps */
function wave(s, o) {
  B.aim(s, o, G.waveDef(s.wave + 1)); G.start(s); let k = 0, d = 0, n = 0;
  while (s.phase === 'wave' && k++ < 12000) { G.step(s); for (const e of s.ev) if (e.k === 'die') { d += Math.max(0, e.y) / 14; n++; } else if (e.k === 'in') { d += 1; n++; } s.ev.length = 0; if (k % o.every === 0) B.touch(s, o); }
  s.ev.length = 0; if (k >= 12000) s.phase = 'lost', s.lit = 0; return n ? d / n : 0;
}
/* rain before waves 7..10: the free hill that lengthens the road most is washed out */
function rain(s) { if (!RAIN() || s.wave < 6 || s.wave > 9) return; const b = B.walked(s, s.heft); let m = -1, v = b - 1; for (let c = 0; c < N; c++) if (ridge(s, c)) { const h = s.heft.slice(); h[c] = 2; const w = B.walked(s, h); if (w <= v) { v = w; m = c; } } if (m >= 0) { s.heft[m] = 2; s.dug[m] = 0; s.seeds[m] = 0; s.washed = (s.washed || 0) + 1; G.refresh(s); } }
const ridge = (s, c) => s.heft[c] >= 4 && !s.rock[c] && !s.tw[c];
function apply(s, a) { if (a.k === 'clear') { s.clr--; s.heft[a.c] = 0; s.dug[a.c] = 0; s.seeds[a.c] = 0; G.refresh(s); } if (a.k === 'move') { const t = s.towers.find(t => t.id === a.id), was = t.c; t.c = a.c; if (FORM === 'carry' && !s.rock[was]) { s.heft[was] = 2; s.dug[was] = 0; s.seeds[was] = 0; } if (t.type === 'drum') { t.mx = X(a.c); t.my = Y(a.c); } G.refresh(s); if (t.type !== 'drum') G.moveMark(s, t.id, t.mx, t.my); G.beats(s); } return s; }
const clears = s => { const o = []; if (s.clr > 0) for (let c = 0; c < N; c++) if (ridge(s, c)) o.push({ k: 'clear', c }); return o; };
const free = s => { const o = []; for (let c = 0; c < N; c++) if (G.canStand(s, c)) o.push(c); return o; };
const all = s => clears(s).concat(...s.towers.map(t => free(s).map(c => ({ k: 'move', id: t.id, c }))));
const site = (s, c, t) => B.siteScore(s, c, t.type);
const top = (a, f) => a.length ? a.reduce((b, x) => f(x) > f(b) ? x : b) : null, SKIP = { k: 'skip' };
const cut = (s, a) => { const h = s.heft.slice(); h[a.c] = 0; return B.walked(s, h); };
const off = (s, t) => Math.min(...G.roadOf(s).map(q => hyp(X(q) - X(t.c), Y(q) - Y(t.c))));
const RULES = {                                                   // each can be said in one sentence
  longest: s => { const b = B.walked(s, s.heft), a = top(clears(s), a => cut(s, a)); return a && cut(s, a) > b + .5 ? a : SKIP; },      // clear the hill that makes the road longest
  farthest: s => { const t = top(s.towers.filter(t => t.type !== 'drum'), t => off(s, t)), c = t && top(free(s), c => site(s, c, t)); return c === null || !t || site(s, c, t) <= site(s, t.c, t) ? SKIP : { k: 'move', id: t.id, c }; },      // move the tower farthest from the road to the hill with most road in reach
  bestHigh: s => { const t = top(s.towers.filter(t => t.type !== 'drum'), B.dps), c = t && top(free(s), c => G.level(s, c) * 100 + site(s, c, t)); return c === null || !t || G.level(s, c) <= G.level(s, t.c) ? SKIP : { k: 'move', id: t.id, c }; },      // move the strongest tower to the tallest free hill
  bestSite: s => { let b = SKIP, bv = .5; for (const t of s.towers) if (t.type !== 'drum') for (const c of free(s)) { const v = site(s, c, t) - site(s, t.c, t); if (v > bv) { bv = v; b = { k: 'move', id: t.id, c }; } } return b; },      // make the move that gains most road in reach
};
/* value of a choice: lamps after this wave and the next (cards by the bot, no second land choice), on a random draw of the future */
function roll(j, a, o, seed) { const s = apply(wake(j, Math.imul(seed, 2654435761)), a), r = mul(seed ^ 0x77); let d = wave(s, o), z = s.lit; if (s.phase === 'cards' && s.wave < 11) { cards(s, o, r); rain(s); d += wave(s, o); z = s.lit; } else if (s.phase === 'lost') d += 1; return [z, z - d]; }
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
function plan(s, o, sd, only) {                                   // try them all twice, the best six eight times more; pick on those eight plus two
  const j = snap(s), c0 = clears(s), base = B.walked(s, s.heft), F = free(s);
  let c = c0.map(a => [a, Math.abs(cut(s, a) - base) * 1 + s.heft[a.c] * .05 + (s.towers.some(t => t.type !== 'drum' && G.cellOf(t.mx, t.my) === a.c) ? 5 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(a => a[0]);
  for (const t of s.towers) c = c.concat(F.map(q => [q, site(s, q, t) + G.level(s, q)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => ({ k: 'move', id: t.id, c: q[0] })));
  const ev = c.map(a => ({ a, v: [1, 2].map(i => roll(j, a, o, sd * 100 + i)[1]) })); const sk = { a: SKIP, v: [1, 2].map(i => roll(j, SKIP, o, sd * 100 + i)[1]) };
  const S = ev.slice().sort((a, b) => mean(b.v) - mean(a.v)), pickC = S.filter(e => e.a.k === 'clear').slice(0, 3), pickM = S.filter(e => e.a.k === 'move').slice(0, 3), P = [...new Set([sk, ...S.slice(0, 5), ...pickC, ...pickM])];
  for (const e of P) for (let i = 3; i <= 8; i++) e.v.push(roll(j, e.a, o, sd * 100 + i)[1]);
  const b = l => l.length ? l.reduce((x, y) => mean(y.v) > mean(x.v) ? y : x).a : SKIP;
  return { best: b(P), clear: b([sk, ...pickC]), move: b([sk, ...pickM]), n: c.length };
}
function enter(seed, o) { const s = G.create(seed, {}), r = mul(seed ^ 0x55aa); while (s.wave < 6) { wave(s, o); if (s.phase !== 'cards') return null; cards(s, o, r); } s.clr = 1; return snap(s); }      // ready for wave 7, card placed
/* plays on from wave 7. pol(s, r) gives the land choice */
function on(j, seed, o, pol) { const s = wake(j, Math.imul(seed, 2654435761) ^ 0x1234), r = mul(seed ^ 0x99), by = []; let l10 = 0, a10 = 0;
  while (s.wave < 15) { if (s.wave >= 6 && s.wave < 10) { rain(s); apply(s, pol(s, r)); } const w = s.lit; wave(s, o); by.push(w - s.lit); if (s.wave === 10) { l10 = s.lit; a10 = s.lit > 0 ? 1 : 0; } if (s.phase !== 'cards') break; cards(s, o, r); }
  return [l10, a10, s.phase === 'won' ? 1 : 0, s.wave]; }
const [, , job, who, F0, n0, secs] = process.argv, o = BOTS[who], F = +F0, n = +n0, T0 = Date.now();
const rand = (s, r) => { const c = clears(s), q = all(s).filter(a => a.k === 'move'); const l = c.length && (r() < .25 || !q.length) ? c : q; return l.length ? l[Math.floor(r() * l.length)] : SKIP; };
for (let i = 0; i < n; i++) {
  if (secs && Date.now() - T0 > secs * 1000) break; const seed = F + i, j = enter(seed, o); if (!j) { console.log(JSON.stringify({ seed, dead: 1 })); continue; }
  const out = { seed, lit: JSON.parse(j).lit, pol: {} }, R = [1, 2, 3, 4], go = (name, p, l) => { out.pol[name] = l.map(q => on(j, seed * 10 + q, o, p)); };
  on7 = false; late(.06); go('today', () => SKIP, R); on7 = true; late(HARD); go('skip', () => SKIP, R); if (job === 'full') {
    go('random', rand, R); for (const k in RULES) go(k, RULES[k], R);
    out.dec = []; go('planner', s => { const w = s.wave + 1, sd = seed * 20 + w, p = plan(s, o, sd), js = snap(s), h = {}, val = a => mean([51, 52, 53, 54, 55, 56].map(q => roll(js, a, o, sd * 100 + q)[0]));
      const opt = Object.assign({ skip: SKIP, best: p.best, clear: p.clear, move: p.move }, Object.fromEntries(Object.entries(RULES).map(([k, f]) => [k, f(s)]))), seen = {}; for (const k in opt) { const q = JSON.stringify(opt[k]); h[k] = seen[q] === undefined ? seen[q] = val(opt[k]) : seen[q]; }
      { const q = mul(sd ^ 0x31); h.random = mean([51, 52, 53, 54, 55, 56].map(i => roll(js, rand(s, q), o, sd * 100 + i)[0])); }
      const d = a => { if (a.k === 'skip') return a; const t = s.towers.find(t => t.id === a.id); return Object.assign({ x: X(a.c), y: Y(a.c), heft: s.heft[a.c], tall: s.heft[a.c] === Math.max(...clears(s).map(q => s.heft[q.c])) ? 1 : 0, onRoad: G.roadOf(s).includes(a.c) ? 1 : 0 }, a, t ? { type: t.type, from: G.level(s, t.c) } : {}); };
      out.dec.push({ w, washed: s.washed || 0, turn: +(B.walked(apply(wake(js), p.best), JSON.parse(snap(apply(wake(js), p.best))).heft) - B.walked(s, s.heft)).toFixed(1), n: p.n, best: d(p.best), same: Object.keys(RULES).filter(k => JSON.stringify(opt[k]) === JSON.stringify(p.best)), h }); return p.best; }, [1]);
  }
  out.ms = Date.now() - T0; console.log(JSON.stringify(out));
}
