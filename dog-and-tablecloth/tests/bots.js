// node bots.js [--probe] : checks for ../play/world.js. A stroke = {x, dx, dy, v}: bite at x, drag by dx,dy at v px/s.
require('./play/world.js');
const W = globalThis.World, T = W.T, t0 = Date.now(), DT = 1 / 60;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const u = (a, b) => a + rnd() * (b - a);
function stroke(w, s) {
  const D = Math.hypot(s.dx, s.dy); let p = 0, v = 0, y0 = 620 - Math.max(0, s.dy);
  w.grab(s.x, y0);
  while (p < D && w.state === 'play') { v = Math.min(s.v, v + s.v * DT / 0.07); p = Math.min(D, p + v * DT); w.move(s.x + s.dx * p / D, y0 + s.dy * p / D); w.step(DT); }
  for (let i = 0; i < 6; i++) w.step(DT);
  w.release();
  for (let i = 0; i < 90 && w.state === 'play'; i++) { w.step(DT); if (i > 6 && w.items.every(o => o.state !== 'on' || Math.hypot(o.vx, o.vy) < 3)) break; }
}
function play(lv, plan, opts) { const w = W.create(lv, opts); for (const s of plan) { if (w.state !== 'play') break; stroke(w, s); } return w; }
const noisy = plan => plan.map(s => ({ x: s.x + u(-10, 10), dx: s.dx + u(-10, 10), dy: s.dy + u(-10, 10), v: s.v * u(.85, 1.15) }));
function rep(lv, v, max) { // keep pulling straight at the nearest food
  const w = W.create(lv);
  for (let k = 0; k < max && w.state === 'play'; k++) { const f = w.items.filter(o => o.state === 'on' && W.KINDS[o.kind].food).sort((a, b) => b.y - a.y)[0]; if (!f) break; stroke(w, { x: f.x, dx: 0, dy: Math.min(420, T.b - f.y + 60), v }); }
  return w;
}
function far(lv, v) { // keep pulling straight at the side away from whatever breaks, the way players C to F did
  const w = W.create(lv), o = w.items.find(q => !W.KINDS[q.kind].food), f = w.items.find(q => W.KINDS[q.kind].food);
  const x = o && o.x < 195 || o && o.x === 195 && f.x > 195 ? 345 : 45;
  for (let k = 0; k < 6 && w.state === 'play'; k++) stroke(w, { x, dx: 0, dy: 300, v }); return w;
}
function probe() {
  const P = (kind, x, y) => ({ items: [{ kind, x, y }, { kind: 'sausages', x: 60, y: 135 }], pins: [] });
  console.log('moved px (dx,dy) of a thing at 195,240, straight pull of 180 px at its x');
  for (const v of [60, 100, 150, 250, 350, 500, 900, 1300]) console.log(String(v).padStart(5), ['roast', 'sausages', 'pudding', 'plate', 'glass', 'orange'].map(k => { const w = play(P(k, 195, 240), [{ x: 195, dx: 0, dy: 180, v }]); return k + ' ' + (w.items[0].y - 240).toFixed(0); }).join('  '));
  console.log('cat (always rides) at y=240, pull 150 down, bite at 60/195/330: moved dx,dy');
  for (const x of [90, 195, 300]) console.log(' thing x', x, [60, 195, 330].map(b => { const w = play(P('cat', x, 240), [{ x: b, dx: 0, dy: 150, v: 200 }]); const o = w.items[0]; return `${(o.x - x).toFixed(0)},${(o.y - 240).toFixed(0)}`; }).join('   '));
  console.log('slow right 100, quick back left 100, x3: moved dx,dy; and cloth node under it');
  for (const k of ['roast', 'sausages', 'plate', 'glass']) for (const y of [260, 400]) { const pl = []; for (let i = 0; i < 3; i++) pl.push({ x: 195, dx: 100, dy: 0, v: 120 }, { x: 295, dx: -100, dy: 0, v: 1300 }); const w = play(P(k, 195, y), pl), o = w.items[0]; console.log(' ', k, 'y', y, (o.x - 195).toFixed(0), (o.y - y).toFixed(0), w.state); }
}
if (process.argv.includes('--probe')) probe();
const lf=(process.argv.find(a=>a.startsWith('--levels='))||'').slice(9);if(lf){W.LEVELS.length=0;W.LEVELS.push(...JSON.parse(require('fs').readFileSync(lf)))}
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const LV = W.LEVELS.map((l, i) => i).filter(i => !only || only.split(',').includes(String(i + 1)));
const SPEEDS = [70, 110, 160, 280, 380, 500, 1000, 1350], pick = a => a[Math.floor(rnd() * a.length)];
const rs = () => { const side = rnd() < .2; return { x: u(40, 350), dx: side ? u(-170, 170) : u(-130, 130), dy: side ? u(0, 30) : u(60, 400), v: pick(SPEEDS) }; };
const len = p => p.reduce((s, q) => s + Math.hypot(q.dx, q.dy) / q.v + .5, 0);
const rob = (i, p, n) => { let k = 0; for (let q = 0; q < n; q++) if (play(i, noisy(p)).state === 'won') k++; return k; };
function search(i, ms) {
  const end = Date.now() + ms, wins = []; let tries = 0, best = null, one = 0, oneN = 0;
  while (Date.now() < end) {
    const n = rnd() < .5 ? 1 : 1 + Math.ceil(rnd() * 3); let plan = [];
    if (wins.length && rnd() < .4) plan = noisy(pick(wins).plan); else for (let k = 0; k < n; k++) plan.push(rs());
    const fresh = plan.length === n; tries++; if (n === 1 && fresh) oneN++;
    const w = play(i, plan); if (w.state !== 'won') continue;
    if (n === 1 && fresh) one++;
    const r = rob(i, plan, 6), c = { plan, r }; wins.push(c); if (!best || r > best.r || (r === best.r && len(plan) < len(best.plan))) best = c;
  }
  return { wins, tries, best, one, oneN };
}
const lazy = { slow1: i => rep(i, 100, 1), med1: i => rep(i, 350, 1), yank1: i => rep(i, 1300, 1), slowR: i => rep(i, 100, 6), medR: i => rep(i, 350, 6), far: i => far(i, 100), farM: i => far(i, 350) };
const sum = {}; let eqAll = 0, eqWin = 0; const budget = Math.min(+process.env.MS||5000, 45000 / LV.length);
console.log('\nlevel'.padEnd(20), Object.keys(lazy).map(k => k.padEnd(8)).join(''), 'thumb  wins/tries  equal-grip  strokes secs  best plan');
for (const i of LV) {
  const row = Object.entries(lazy).map(([k, f]) => { const w = f(i); if (w.state === 'won' && i >= 2) sum[k] = (sum[k] || 0) + 1; return (w.state === 'won' ? 'WON' : w.why || 'stuck').padEnd(8); }).join('');
  const s = search(i, budget); let tail = 'NO WIN FOUND in ' + s.tries;
  if (s.best) {
    const ps = s.wins.filter(c => c.r >= 4).sort((a, b) => b.r - a.r).slice(0, 10); if (!ps.length) ps.push(s.best);
    let e = 0, en = 0; for (const c of ps) for (const g of [120, 450, 1500]) { en++; if (play(i, c.plan, { equalGrip: g }).state === 'won') e++; }
    if (i >= 2) { eqAll += en; eqWin += e; }
    tail = `1-stroke ${s.one}/${s.oneN}  ${rob(i, s.best.plan, 20)}/20  ${s.wins.length}/${s.tries}  ${e}/${en}  ${s.best.plan.length}  ${len(s.best.plan).toFixed(1)}  ` + s.best.plan.map(q => `x${q.x.toFixed(0)}(${q.dx.toFixed(0)},${q.dy.toFixed(0)})@${q.v.toFixed(0)}`).join(' ');
  }
  console.log(`${i + 1} ${W.LEVELS[i].name}`.padEnd(19), row, tail);
}
console.log('levels 3+ won by lazy players:', JSON.stringify(sum), 'of', LV.filter(i => i >= 2).length, '| equal grips (120,450,1500): wins', eqWin, 'of', eqAll, '| run', ((Date.now() - t0) / 1000).toFixed(0) + 's');
