// node critic.js --set=grid|final --part=k --of=n [--levels=f.json] [--seeds=8] : one-sentence players. They look between strokes
// (and may stop a pull by eye, 0.15 s late); they never search. Thumb noise ±10 px, ±15% speed.
require('./play/world.js');
const W = globalThis.World, T = W.T, DT = 1 / 60, arg = (k, d) => { const a = process.argv.find(q => q.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const lf = arg('levels', ''); if (lf) { W.LEVELS.length = 0; W.LEVELS.push(...JSON.parse(require('fs').readFileSync(lf))); }
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, u = (a, b) => a + rnd() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v));
function stroke(w, s) {
  const x = cl(s.x, 35, 355) + u(-10, 10), dx = s.dx + u(-10, 10), dy = s.dy + u(-10, 10), vm = s.v * u(.85, 1.15), D = Math.hypot(dx, dy), y0 = 620 - Math.max(0, dy);
  let p = 0, v = 0, late = 0; w.grab(x, y0);
  while (p < D && w.state === 'play') { if (s.stop && (late || s.stop(w)) && ++late > 9) break; v = Math.min(vm, v + vm * DT / .07); p = Math.min(D, p + v * DT); w.move(x + dx * p / D, y0 + dy * p / D); w.step(DT); }
  for (let i = 0; i < 6; i++) w.step(DT); w.release();
  for (let i = 0; i < 90 && w.state === 'play'; i++) { w.step(DT); if (i > 6 && w.items.every(o => o.state !== 'on' || Math.hypot(o.vx, o.vy) < 3)) break; }
}
const on = w => w.items.filter(o => o.state === 'on'), K = o => W.KINDS[o.kind];
const food = w => on(w).filter(o => K(o).food).sort((a, b) => b.y - a.y)[0], bad = w => on(w).filter(o => K(o).breaks || K(o).cat);
const near = (w, f) => bad(w).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
const away = (w, f) => { const h = near(w, f); return h && Math.abs(h.x - f.x) > 3 ? Math.sign(f.x - h.x) : f.x > 195 ? -1 : 1; };   // the side with no crockery
const need = f => Math.min(400, T.b - f.y + 60), way = (w, f) => bad(w).find(h => h.y > f.y && Math.abs(h.x - f.x) < 60);
const F = {
  straight: (v, L) => w => { const f = food(w); return { x: f.x, dx: 0, dy: Math.min(L, need(f)), v }; },
  aside: (off, sl, v) => w => { const f = food(w), a = away(w, f), d = need(f); return { x: f.x + a * off, dx: a * sl * d, dy: d, v }; },
  briskslow: (v1, mg, v2, off) => w => { const f = food(w), a = away(w, f), d = need(f); return f.y > T.b - mg - 15 ? { x: f.x + a * off, dx: 0, dy: d, v: v2 } : { x: f.x + a * off, dx: 0, dy: d, v: v1, stop: q => f.y > T.b - mg }; },
  look: (v1, off, sl) => w => { const f = food(w), a = away(w, f), d = need(f), h = way(w, f); return h && h.kind !== 'candle' ? { x: f.x + a * off, dx: a * sl * d, dy: d, v: v1 } : { x: f.x, dx: 0, dy: d, v: 120 }; },
  slide: (g, v, v2) => w => { const f = food(w), a = away(w, f); return way(w, f) && f.x > 65 && f.x < 325 ? { x: f.x, dx: a * g, dy: 10, v } : { x: f.x + a * 30, dx: 0, dy: need(f), v: v2 }; },
  tugs: (L, v, off) => w => { const f = food(w), a = away(w, f); return { x: f.x + a * off, dx: 0, dy: L, v }; }
};
// two clauses: "wide on the empty side, diagonal and fast; but if there's a candle, a steady medium pull"
F.candle = (off, sl, v, v2) => w => { const c = on(w).some(o => o.kind === 'candle'); return F.aside(c ? 40 : off, c ? .4 : sl, c ? v2 : v)(w); };
const X = (...a) => a.reduce((p, q) => p.flatMap(r => q.map(z => [...r, z])), [[]]);
const grid = [
  ...X(['straight'], [110, 250, 350, 450, 600], [400, 120]), ...X(['aside'], [40, 80, 130], [0, .4, .8], [120, 250, 350, 500]),
  ...X(['briskslow'], [350, 500, 700], [50, 90], [100, 160], [0, 60]), ...X(['look'], [350, 450, 600], [0, 60], [0, .5]),
  ...X(['slide'], [80, 130], [100, 200], [110, 350]), ...X(['tugs'], [40, 80], [500, 900, 1350], [0, 60])];
let final = []; try { final = JSON.parse(require('fs').readFileSync('final.json')); } catch (_) {}
const set = arg('set', 'grid') === 'grid' ? grid : final, part = +arg('part', 1), of = +arg('of', 1), N = +arg('seeds', 8), base = +arg('base', 100);
set.forEach((s, k) => {
  if (k % of !== part - 1) return;
  const r = W.LEVELS.map((_, i) => { let n = 0; for (let q = 0; q < N; q++) { seed = base + q * 7919 + i * 104729; for (let z = 0; z < 5; z++) rnd(); const w = W.create(i), pol = F[s[0]](...s.slice(1)); for (let t = 0; t < 10 && w.state === 'play' && food(w); t++) stroke(w, pol(w)); if (w.state === 'won') n++; } return Math.round(100 * n / N); });
  const late = lf ? r : r.slice(2), avg = late.reduce((a, b) => a + b, 0) / late.length;
  console.log(String(Math.round(avg)).padStart(3, '0') + ' avg  >=50%: ' + late.filter(v => v >= 50).length + '/' + late.length + '  ' + s.join(' ').padEnd(26) + r.map(v => String(v).padStart(4)).join(''));
});
