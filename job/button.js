// button.js <form:policy[:new][:easy]> <from> <n>. The button's own aim is copied from toon/play/app.js (dueSoon, openRoad, onWay, strand, plan)
const G = require('./play/engine.js'), B = require('./bots.js');
function hands(s) {
  const aimed = new Map(), lost = new Set();
  function dueSoon(gate) { const due = new Array(G.N).fill(0); if (s.phase !== 'wave') return due;
    const go = (kind, n, x, y, e) => { const K = G.KINDS[kind], f = K.under ? s.fu : s.f, v = K.v * G.T.pace; if (K.fly) return; for (let i = 0; n >= 0 && i < G.N; i++, n = f.next[n]) { e += Math.hypot(G.X(n) - x, G.Y(n) - y) / v; if (!K.under && s.heft[n] >= G.RIDGE) e += G.T.digBase / ((K.dig || 1) * v); if (e > .5) due[n] += Math.min(1, 6 / e); x = G.X(n); y = G.Y(n); } };
    if (gate) for (const q of s.queue) go(q.kind, G.GATE, 5, -1, Math.max(0, q.t - s.t)); else for (const o of s.cr) if (!o.dead) go(o.kind, o.n >= 0 ? o.n : o.c >= 0 ? (G.KINDS[o.kind].under ? s.fu : s.f).next[o.c] : o.n === -2 ? -1 : G.cellOf(o.x, o.y), o.x, o.y, 0);
    return due; }
  const cells = t => G.roadOf(s).filter(c => { if (c === G.GATE || c === G.DOOR || s.rock[c] || s.heft[c] >= G.RIDGE) return false; const q = G.clampMark(s, t, G.X(c), G.Y(c)); return q[0] === G.X(c) && q[1] === G.Y(c); });
  function openRoad(t, dues) { const can = cells(t); if (!can.length) return null; const near = c => s.towers.reduce((m, o) => o === t || o.type === 'drum' ? m : Math.min(m, Math.hypot(o.mx - G.X(c), o.my - G.Y(c))), 9), free = can.filter(c => near(c) > 0), list = free.length ? free : can, due = dues.find(d => list.some(c => d[c])), top = due ? Math.max(...list.map(c => due[c])) : 0;
    let b = null, bv = 1e9; for (const c of list) { const x = G.X(c), y = G.Y(c), m = near(c), was = [t.mx, t.my]; t.mx = x; t.my = y; const bad = G.risks(s).some(r => r.k === 'seal'); [t.mx, t.my] = was; const v = Math.hypot(x - t.mx, y - t.my) + (m < 2 ? (2 - m) * 3 : 0) + (bad ? 8 : 0) + (top ? 12 * (1 - due[c] / top) : 0); if (v < bv) { bv = v; b = [x, y]; } } return b; }
  function onWay(t) { const up = s.phase === 'wave' ? s.cr.concat(s.queue).map(o => o.kind) : G.waveDef(s.wave + 1).map(g => g[0]), line = l => [[5, -.6]].concat(l.map(c => [G.X(c), G.Y(c)]), [[5, 14.6]]), R = G.radiusOf(t), ways = [line(G.roadOf(s))]; if (up.includes('mole')) ways.push(line(G.road(s, s.fu))); if (up.includes('moth')) ways.push([[s.mothX, -.6], [5, 14.6]]);
    return ways.some(l => l.some((b, i) => { if (!i) return false; const a = l[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t.mx - a[0]) * dx + (t.my - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * u - t.mx, a[1] + dy * u - t.my) <= R; })); }
  const strand = () => { for (const t of s.towers) { if (t.type === 'drum') continue; const at = t.mx + ',' + t.my, on = onWay(t), was = aimed.get(t.id); if (on) { aimed.set(t.id, at); lost.delete(t.id); } else if (was === at) lost.add(t.id); else { aimed.delete(t.id); lost.delete(t.id); } } };
  const stuck = () => { strand(); return s.towers.filter(t => t.type !== 'drum' && (G.buried(s, t) || lost.has(t.id)) && cells(t).length); };
  const press = () => { const dues = [dueSoon(), dueSoon(1)], L = stuck().map(t => [cells(t).length, t]).sort((a, b) => a[0] - b[0]); for (const [, t] of L) { const q = openRoad(t, dues); if (q) G.moveMark(s, t.id, q[0], q[1]); } return L.length; };
  return { strand, stuck, press, cells };
}
const O = { shape: 4, until: 0, kinds: 2, reads: 4 };
function game(seed, form, pol, raw, easy, last, slow) {
  const s = G.create(seed, { easy: easy ? 1 : 0, ban: [] }), h = hands(s); let q = seed * 7919 % 2147483647; const r = () => (q = q * 48271 % 2147483647) / 2147483647, r0 = r;
  const gap = (slow ? 9 : raw ? 6 : 4.5) * 30, D = [], R = [], secs = [], lit = [];
  const moveOne = () => { const L = h.stuck(); if (!L.length) return 0;
    if (pol === 'think') { const all = s.towers; for (const t of L) { const was = t.mx + ',' + t.my; if (s.phase === 'wave') { s.towers = [t]; B.touch(s, O); s.towers = all; } else { const l = B.lanes(s, G.waveDef(s.wave + 1)), need = { w: l.w.hp, m: l.m.hp, f: l.f.hp }; l.tot = need.w + need.m + need.f || 1; const b = B.bestMark(s, t, l, need, O, {}); if (b) G.moveMark(s, t.id, b.p[0], b.p[1]); } if (was !== t.mx + ',' + t.my) return 1; } return 0; }
    const t = L[Math.floor(r() * L.length)], c = h.cells(t); let b = c[0]; if (pol === 'careless') b = c[Math.floor(r() * c.length)]; else { let bd = 1e9; for (const k of c) { const d = Math.hypot(G.X(k) - t.mx, G.Y(k) - t.my) + (s.towers.some(o => o !== t && o.type !== 'drum' && o.mx === G.X(k) && o.my === G.Y(k)) ? 3 : 0); if (d < bd) { bd = d; b = k; } } } G.moveMark(s, t.id, G.X(b), G.Y(b)); return 1; };
  while (s.wave < last) { const w = s.wave + 1, free = form !== 'never' && w <= 3, drags = !free && ['near', 'careless', 'think'].includes(pol); let rd = 0, dr = 0, used = 0;
    if (free || form !== 'none' && !drags) h.press(); else if (drags) { if (form !== 'none' && form !== 'never' && pol !== 'think') h.press(); else for (let i = 0; i < 12 && moveOne(); i++) rd++; }
    h.strand(); if (!G.start(s)) break; let k = 0; const next = gap;
    while (s.phase === 'wave' && k < 12000) { G.step(s); s.ev.length = 0; k++; if (k % 15 === 0) h.strand(); if (k % next || s.phase !== 'wave') continue;
      if (free || form === 'today' && pol === 'press') h.press(); else if (form === 'once' && !used && (pol === 'press' || drags)) { const n = h.stuck().length; if (n >= Math.max(1, s.towers.length / 3)) { h.press(); used = 1; } else if (drags) dr += moveOne(); } else if (drags) dr += moveOne(); }
    D.push(dr); R.push(rd); secs.push(k / 30); lit.push(s.phase === 'lost' ? 0 : s.lit); if (s.phase !== 'cards') break;
    if (raw) { G.choose(s, Math.floor(r0() * s.offer.length)); for (let i = s.hand.length - 1; i >= 0; i--) { const q = []; for (let c = 0; c < G.N; c++) if (G.canUse(s, s.hand[i], c)) q.push(c); if (q.length) G.use(s, i, q[Math.floor(r0() * q.length)]); } }
    else { let b = 0, bv = -99; s.offer.forEach((f, i) => { const v = B.cardScore(s, f, O); if (v > bv) { bv = v; b = i; } }); G.choose(s, b); B.spend(s, O); } }
  return { lit, D, R, secs, win: lit.length >= 15 && lit[14] > 0 ? 1 : 0 };
}
module.exports = { game, hands };
if (require.main === module) { const [, , job, from, n] = process.argv, [form, pol, ...x] = job.split(':'); const out = []; for (let i = 0; i < +n; i++) out.push(game(+from + i, form, pol, x.includes('new'), x.includes('easy'), 15, x.includes('slow'))); console.log(JSON.stringify({ job, from: +from, out })); }
