// Every Bud level solver. Enumerates every card (rooted lattice trees, each non-root node bud or none) up to `max` stems,
// grows each with a fast integer-grid copy of Engine.grow (cross-checked against Engine), and reports the solutions.
//   node solver.js design <i>   pick goals for candidates.js[i] greedily so few cards survive
//   node solver.js verify <i>   count solutions for levels.js[i]
const fs = require('fs'), E = require('./engine.js');
const W = 128, C0 = 64 * W + 64, cell = (q, r) => C0 + r * W + q, D = E.DIRS;
const COL = ['', 'A', 'B'];
const mkSlot = () => ({ n: 0, par: new Int32Array(8), dir: new Int32Array(8), bud: new Int32Array(8), q: new Int32Array(8), r: new Int32Array(8), off: Array.from({ length: 6 }, () => new Int32Array(8)) });
const slots = [null, mkSlot(), mkSlot()];
function setNode(s, i, par, dir) { // node i = end of stem i (1-based), node 0 = root
  s.par[i] = par; s.dir[i] = dir; s.q[i] = s.q[par] + D[dir][0]; s.r[i] = s.r[par] + D[dir][1];
  for (let h = 0; h < 6; h++) { const [a, b] = E.rot(s.q[i], s.r[i], h); s.off[h][i] = b * W + a; }
}
function load(s, card) {
  const id = { '0,0': 0 }; s.n = 0;
  for (const st of card.stems) { const i = ++s.n; setNode(s, i, id[E.key(st[0], st[1])], st[2]); const k = E.key(s.q[i], s.r[i]); id[k] = i; s.bud[i] = COL.indexOf(card.buds[k] || ''); }
}
function dump(s) {
  const c = { stems: [], buds: {} };
  for (let i = 1; i <= s.n; i++) { const p = s.par[i]; c.stems.push([s.q[p], s.r[p], s.dir[i]]); if (s.bud[i]) c.buds[E.key(s.q[i], s.r[i])] = COL[s.bud[i]]; }
  return c;
}
// every tree with 1..max stems exactly once (Redelmeier), every bud labelling with `cols` colours
function each(s, max, cols, cb) {
  const occ = new Set([0]); const id = (q, r) => r * 64 + q; s.n = 0;
  (function rec(untried) {
    while (untried.length) {
      const [p, d] = untried.pop(), q = s.q[p] + D[d][0], r = s.r[p] + D[d][1], k = id(q, r);
      if (occ.has(k)) continue;
      occ.add(k); const n = ++s.n; setNode(s, n, p, d);
      let tot = 1; for (let i = 0; i < n; i++) tot *= cols + 1;
      for (let l = 0; l < tot; l++) { let x = l; for (let i = 1; i <= n; i++) { s.bud[i] = x % (cols + 1); x = (x / (cols + 1)) | 0; } cb(); }
      if (n < max) { const u = untried.slice(); for (let e = 0; e < 6; e++) u.push([n, e]); rec(u); }
      s.n = n - 1; occ.delete(k);
    }
  })([0, 1, 2, 3, 4, 5].map((d) => [0, d]));
}
const terrain = new Uint8Array(W * W), touched = new Uint32Array(W * W), endAt = new Uint32Array(W * W), seenB = new Uint32Array(W * W * 18);
let stamp = 0, bstamp = 0, cur = new Int32Array(200000), nxt = new Int32Array(200000), alive = new Uint8Array(8);
function setTerrain(stones) { for (let r = -64; r < 64; r++) for (let q = -64; q < 64; q++) terrain[cell(q, r)] = 2 * r + q < 0 ? 1 : 0; for (const [q, r] of stones || []) terrain[cell(q, r)] = 1; }
function fast(days, seed) {
  stamp++; let n = 1; cur[0] = C0 * 18 + seed; touched[C0] = stamp; alive[0] = 1;
  for (let day = 0; day < days; day++) {
    bstamp++; let m = 0;
    for (let i = 0; i < n; i++) {
      const v = cur[i], c = (v / 18) | 0, hc = v - c * 18, h = (hc / 3) | 0, s = slots[hc - h * 3];
      if (!s.n) { if (seenB[v] !== bstamp) { seenB[v] = bstamp; nxt[m++] = v; } continue; }
      const off = s.off[h];
      for (let j = 1; j <= s.n; j++) {
        if (!alive[s.par[j]]) { alive[j] = 0; continue; }
        const e = c + off[j]; if (terrain[e]) { alive[j] = 0; continue; }
        alive[j] = 1; touched[e] = stamp;
        if (s.bud[j]) { let d = s.dir[j] + h; if (d > 5) d -= 6; const w = e * 18 + d * 3 + s.bud[j]; if (seenB[w] !== bstamp) { seenB[w] = bstamp; nxt[m++] = w; } }
      }
    }
    const t = cur; cur = nxt; nxt = t; n = m; if (!n) break;
  }
  for (let i = 0; i < n; i++) endAt[(cur[i] / 18) | 0] = stamp;
}
// all card sets for a level: cb(sizeUsed, cards())
function space(L, max, cb) {
  const cards = () => { const o = { A: dump(slots[1]) }; if (L.two || L.locked) o.B = L.locked ? L.locked.B : dump(slots[2]); return o; };
  if (L.locked) { load(slots[2], L.locked.B); each(slots[1], max, 2, () => cb(slots[1].n, cards)); }
  else if (L.two) each(slots[1], max, 2, () => {
    const a = slots[1]; slots[2].n = 0; cb(a.n, cards);
    let has = false; for (let i = 1; i <= a.n; i++) if (a.bud[i] === 2) has = true;
    if (has && a.n < max) each(slots[2], max - a.n, 2, () => cb(a.n + slots[2].n, cards));
  });
  else each(slots[1], max, 1, () => cb(slots[1].n, cards));
}
const xy = E.toXY, mir = ([q, r]) => [-q, r + q], same = (a, b) => a[0] === b[0] && a[1] === b[1];
const show = (cs) => Object.entries(cs).map(([c, k]) => c + ':' + k.stems.map((s) => { const e = E.stemEnd(s); return `${s[0]},${s[1]}>${s[2]}${k.buds[E.key(...e)] || ''}`; }).join(' ')).join(' | ');
function sizeOf(L, cs) { return Object.keys(cs).filter((c) => !(L.locked && L.locked[c])).reduce((n, c) => n + cs[c].stems.length, 0); }
function report(L, res, max) { // exhaustive solutions up to max stems, all re-checked with Engine
  setTerrain(L.stones); const by = {}, sols = []; let bad = 0, N = 0;
  const dr = (L.drops || []).map((p) => cell(...p)), ne = (L.nests || []).map((p) => cell(...p)), bl = (L.blooms || []).map((p) => cell(...p));
  let rnd = 0;
  space(L, max, (n, cards) => {
    N++; fast(L.days, 1);
    const ok = dr.every((c) => touched[c] === stamp) && !ne.some((c) => touched[c] === stamp) && bl.every((c) => endAt[c] === stamp);
    if (ok) { by[n] = (by[n] || 0) + 1; if (sols.length < 3000 || n < 3) sols.push(cards()); }
    if (ok ? sols.length < 3000 : N % 997 === 0) { rnd++; if (E.check({ ...L, budget: 99 }, cards()).ok !== ok) bad++; }
  });
  const par = Math.min(...Object.keys(by).map(Number));
  const atPar = sols.filter((c) => sizeOf(L, c) === par);
  const plants = new Set(atPar.map((c) => E.grow(L, c).segs.map((s) => { const e = E.stemEnd([s.q, s.r, s.dir]); return [E.key(s.q, s.r), E.key(...e)].sort().join('|'); }).sort().join(' ')));
  const straight = [1, 2, 3, 4, 5].some((n) => [0, 1].some((all) => { const c = { stems: [], buds: {} }; for (let i = 0; i < n; i++) { c.stems.push([0, i, 0]); if (all || i === n - 1) c.buds['0,' + (i + 1)] = 'A'; } return E.check({ ...L, budget: 99 }, { A: c, B: L.locked ? L.locked.B : E.emptyCard() }).ok; }));
  Object.assign(res, { searched: N, max, par, by, plantsAtPar: plants.size, engineMismatch: bad, crossChecked: rnd, straight, sample: atPar.slice(0, 6).map(show), first: atPar[0] });
}
const T = (a) => { const c = { stems: [], buds: {} }, p = [[0, 0]]; for (const [f, d, b] of a) { const s = [...p[f], d]; c.stems.push(s); const e = E.stemEnd(s); p.push(e); if (b) c.buds[E.key(...e)] = b; } return c; };
module.exports = { T, each, dump, slots, show, mir, space, sizeOf };
if (require.main === module) {
  const [, , mode, i] = process.argv, t0 = Date.now(); let L, res = {};
  if (mode === 'verify') {
    const all = require('./levels.js'); L = all[i]; L.two = !L.locked && !!L.solution.B;
    report(L, res, Math.min(L.budget, +(process.env.MAX || 5)));
    res.solutionOk = E.check(L, L.solution).ok; res.solSize = sizeOf(L, L.solution);
    if (L.stones.length) res.needsStone = !E.check({ ...L, stones: [] }, L.solution).ok;
    res.prev = all.slice(0, i).filter((p) => E.check({ ...L, budget: 99 }, { B: L.locked ? L.locked.B : E.emptyCard(), ...p.solution, ...(L.locked || {}) }).ok).map((p) => p.id);
  } else {
    const c = require('./candidates.js')[i]; L = { id: c.id, days: c.days, stones: c.stones || [], drops: c.drops || [], nests: c.nests || [], blooms: c.blooms || [], locked: c.B && c.lock ? { B: c.B } : undefined, two: !!c.B && !c.lock };
    L.solution = { A: c.A, ...(c.B ? { B: c.B } : {}) }; const max = sizeOf(L, L.solution);
    if (!c.fixed) {
      const g = E.grow(L, L.solution), g0 = E.grow({ ...L, stones: [] }, L.solution), ends = new Set(g.buds.map((b) => E.key(b.q, b.r)));
      const near = (q, r) => D.some(([a, b]) => E.key(q + a, r + b) in g.touched), F = [];
      for (let q = -7; q <= 7; q++) for (let r = -7; r <= 14; r++) {
        const [x, y] = xy(q, r), k = E.key(q, r); if (Math.abs(x) > 6.1 || y > 12 || y < 0.4 || (q === 0 && r === 0)) continue;
        if (L.stones.some((s) => same(s, [q, r]))) continue;
        if (c.nd && k in g.touched) F.push({ t: 'drops', p: [q, r] });
        if (c.nn && !(k in g.touched) && near(q, r)) F.push({ t: 'nests', p: [q, r], saved: k in g0.touched });
        if (c.nb && ends.has(k)) F.push({ t: 'blooms', p: [q, r] });
      }
      const fc = F.map((f) => cell(...f.p)), nw = Math.ceil(F.length / 32); let bits = new Uint32Array(nw << 16), wt = new Uint8Array(1 << 16), N = 0;
      setTerrain(L.stones);
      space(L, max, (n) => {
        fast(L.days, 1); if (N === wt.length) { const b = new Uint32Array(bits.length * 2); b.set(bits); bits = b; const w = new Uint8Array(wt.length * 2); w.set(wt); wt = w; }
        for (let f = 0; f < F.length; f++) { const t = F[f].t, ok = t === 'drops' ? touched[fc[f]] === stamp : t === 'nests' ? touched[fc[f]] !== stamp : endAt[fc[f]] === stamp; if (ok) bits[N * nw + (f >> 5)] |= 1 << (f & 31); }
        wt[N++] = L.two && !slots[2].n ? 12 : n < max ? 4 : 1;
      });
      let live = Uint32Array.from({ length: N }, (_, j) => j); const left = { drops: c.nd || 0, nests: c.nn || 0, blooms: c.nb || 0 };
      const maxSol = c.maxSol || 8; let needSaved = !!c.needSaved;
      while (live.length > maxSol || needSaved || (left.drops === c.nd && c.nd) || (left.blooms === c.nb && c.nb)) {
        const cnt = new Float64Array(F.length); for (const j of live) for (let f = 0; f < F.length; f++) if (bits[j * nw + (f >> 5)] >>> (f & 31) & 1) cnt[f] += wt[j];
        let best = -1; for (let f = 0; f < F.length; f++) { const x = F[f]; if (x.used || left[x.t] <= 0 || (needSaved && !x.saved)) continue; if (live.length <= maxSol && !needSaved && left[x.t] !== c[{ drops: 'nd', nests: 'nn', blooms: 'nb' }[x.t]]) continue; if (best < 0 || cnt[f] < cnt[best]) best = f; }
        if (best < 0) break; needSaved = false;
        const pick = [best]; if (c.sym) { const m = F.findIndex((x) => x.t === F[best].t && same(x.p, mir(F[best].p))); if (m >= 0 && m !== best) pick.push(m); }
        for (const f of pick) { F[f].used = 1; left[F[f].t]--; L[F[f].t].push(F[f].p); live = live.filter((j) => bits[j * nw + (f >> 5)] >>> (f & 31) & 1); }
      }
    }
    report(L, res, max); res.solutionOk = E.check({ ...L, budget: max }, L.solution).ok; if (L.stones.length) res.needsStone = !E.check({ ...L, budget: max, stones: [] }, L.solution).ok;
  }
  res.secs = (Date.now() - t0) / 1000; delete L.two;
  fs.mkdirSync('out', { recursive: true }); fs.writeFileSync(`out/${mode}-${String(i).padStart(2, '0')}.json`, JSON.stringify({ L, res }));
}
