// node corner.js file <levels.json|-> <only> <ms>   : corner player's share and best other plan per level
// node corner.js gen <template,template..> <seed> <secs> : random layouts of a template that beat the corner player but have a sturdy other plan
require('./play/world.js');
const W = globalThis.World, T = W.T, DT = 1 / 60, K = W.KINDS;
const [mode, a1, a2, a3] = process.argv.slice(2);
let seed = mode === 'gen' ? (+a2 * 7919 + 13) : 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 20; i++) rnd();
const u = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)], s1 = () => rnd() < .5 ? -1 : 1;
function stroke(w, s) {
  const D = Math.hypot(s.dx, s.dy); let p = 0, v = 0, y0 = 620 - Math.max(0, s.dy);
  w.grab(s.x, y0);
  while (p < D && w.state === 'play') { v = Math.min(s.v, v + s.v * DT / 0.07); p = Math.min(D, p + v * DT); w.move(s.x + s.dx * p / D, y0 + s.dy * p / D); w.step(DT); }
  for (let i = 0; i < 6; i++) w.step(DT);
  w.release();
  for (let i = 0; i < 90 && w.state === 'play'; i++) { w.step(DT); if (i > 6 && w.items.every(o => o.state !== 'on' || Math.hypot(o.vx, o.vy) < 3)) break; }
}
const play = (lv, plan) => { const w = W.create(lv); for (const s of plan) { if (w.state !== 'play') break; stroke(w, s); } return w; };
const noisy = plan => plan.map(s => ({ x: s.x + u(-10, 10), dx: s.dx + u(-10, 10), dy: s.dy + u(-10, 10), v: s.v * u(.85, 1.15) }));
const REG = { L: [40, 130], M: [150, 240], R: [260, 350] };
function cornerPlan(r, hem, n) {
  const p = []; if (hem) { const d = s1() * u(70, 170); p.push({ x: d > 0 ? u(50, 200) : u(190, 340), dx: d, dy: u(0, 20), v: u(70, 150) }); }
  const v = u(250, 600), a = rnd() < .4 ? 0 : s1() * u(0, Math.PI / 4), x = u(...REG[r]);
  for (let i = 0; i < n; i++) { const D = Math.min(380, v * u(.4, .9)), b = a + u(-.12, .12); p.push({ x: x + u(-15, 15), dx: Math.sin(b) * D, dy: Math.cos(b) * D, v: v * u(.85, 1.15) }); }
  return p;
}
function corner(lv, per) { // per plans for each of 3 regions x hem or not
  const o = { win: 0, lost: 0, n: 0, by: {} };
  for (const hem of [0, 1]) for (const r of 'LMR') { let k = 0; for (let i = 0; i < per; i++) { const w = play(lv, cornerPlan(r, hem, 2 + i % 4)); if (w.state === 'won') k++; else if (w.state === 'lost') o.lost++; } o.win += k; o.n += per; o.by[(hem ? 'h' : '') + r] = Math.round(100 * k / per); }
  return o;
}
// a player who looks: each pull is the best of 5 imagined ones of the allowed speed (food nearest, nothing that breaks near the edge), first may be a slow hem drag
function look(lv, runs, slow, steps = 6) {
  let k = 0;
  for (let q = 0; q < runs; q++) {
    let plan = [], done = false;
    for (let i = 0; i < steps && !done; i++) {
      let best = null;
      for (let c = 0; c < 5; c++) {
        const p = i === 0 && c < 2 ? cornerPlan('M', 1, 0) : cornerPlan(pick(['L', 'M', 'R']), 0, 1);
        if (slow && p[0].v > 200) { p[0].v = u(70, 150); p[0].dy *= 1.2; }
        const w = play(lv, plan.concat(p)); if (w.state === 'won') { done = true; k++; break; } if (w.state === 'lost') continue;
        let sc = 0; for (const o of w.items) if (o.state === 'on') { if (K[o.kind].food) sc += o.y; else if (K[o.kind].breaks || K[o.kind].cat) sc -= 1.5 * Math.max(0, o.y - 400); }
        else if (K[o.kind].food) sc += 500;
        if (!best || sc > best.sc) best = { sc, p };
      }
      if (!best) break; plan = plan.concat(best.p);
    }
  }
  return Math.round(100 * k / runs);
}
const SP = { s: [70, 150], b: [250, 600], y: [950, 1350] };
const rs = c => { const side = rnd() < .2, v = u(...SP[c]); return side ? { x: u(50, 340), dx: s1() * u(60, 180), dy: u(0, 25), v } : { x: u(40, 350), dx: rnd() < .4 ? 0 : u(-130, 130), dy: u(80, 390), v }; };
const other = p => p.some(s => s.v < 200 || s.v > 800);
const rob = (lv, p, n) => { let k = 0; for (let q = 0; q < n; q++) if (play(lv, noisy(p)).state === 'won') k++; return k; };
function search(lv, ms, giveUp) {
  const end = Date.now() + ms, half = Date.now() + ms * (giveUp || 1); let best = null, tries = 0, wins = 0;
  while (Date.now() < end) {
    let p; if (best && rnd() < .65) { p = noisy(best.p); if (p.length > 1 && rnd() < .25) p.splice(Math.floor(rnd() * p.length), 1); }
    else { const n = 1 + Math.floor(rnd() * 4), pat = pick(['ys', 'ys', 'sy', 's', 'y', 'sb', 'yb']); p = []; for (let i = 0; i < n; i++) p.push(rs(pat.length === 1 ? pat : i < n / 2 ? pat[0] : pat[1])); }
    if (!other(p)) continue; tries++;
    if (play(lv, p).state !== 'won') { if (!best && Date.now() > half) break; continue; }
    wins++; const r = rob(lv, p, 12) - p.length * .7; if (!best || r > best.r) best = { p, r };
  }
  return { best, tries, wins };
}
const str = p => p.map(q => `x${q.x.toFixed(0)}(${q.dx.toFixed(0)},${q.dy.toFixed(0)})@${q.v.toFixed(0)}`).join(' ');
const I = (kind, x, y) => ({ kind, x: Math.round(x / 5) * 5, y: Math.round(y / 5) * 5 });
const TPL = {
  plates: () => [I('pudding', u(150, 240), u(200, 270)), I('plate', u(65, 115), u(350, 395)), I('plate', u(275, 325), u(350, 395))],
  plate1: () => [I(pick(['pudding', 'sausages']), u(100, 290), u(200, 270)), I('plate', u(100, 290), u(340, 395)), I('glass', u(65, 325), u(340, 398))],
  strand: () => [I('pudding', u(100, 290), u(195, 240)), I('glass', u(70, 130), u(380, 400)), I('glass', u(260, 325), u(380, 400)), I('glass', u(160, 230), u(340, 400))],
  twofood: () => [I(pick(['roast', 'sausages', 'pudding']), u(65, 120), u(200, 330)), I(pick(['roast', 'sausages', 'pudding']), u(270, 325), u(200, 330)), I(pick(['glass', 'plate', 'candle']), u(165, 225), u(300, 398))],
  twofood2: () => [I(pick(['roast', 'sausages']), u(65, 120), u(200, 270)), I(pick(['pudding', 'sausages']), u(270, 325), u(200, 270)), I('glass', u(65, 130), u(370, 398)), I('glass', u(260, 325), u(370, 398))],
  candles: () => [I(pick(['roast', 'sausages', 'pudding']), u(150, 240), u(200, 260)), I('candle', u(65, 120), u(300, 395)), I('candle', u(270, 325), u(300, 395))],
  candleglass: () => [I(pick(['roast', 'sausages', 'pudding']), u(130, 260), u(200, 260)), I('candle', u(65, 160), u(250, 395)), I('glass', u(230, 325), u(370, 398))],
  candleplate: () => [I(pick(['roast', 'sausages', 'pudding']), u(100, 290), u(200, 260)), I('candle', u(65, 325), u(200, 395)), I('plate', u(65, 325), u(330, 395))],
  cat: () => [I(pick(['roast', 'sausages', 'pudding']), u(100, 290), u(200, 250)), I('cat', u(90, 300), u(300, 370)), I(pick(['glass', 'plate', 'candle']), u(65, 325), u(300, 398))],
  push: () => { const x = u(80, 310); return [I(pick(['roast', 'sausages']), x, u(200, 250)), I(pick(['glass', 'orange', 'plate']), x + u(-20, 20), u(310, 398)), I(pick(['glass', 'candle']), u(65, 130), u(340, 398)), I(pick(['glass', 'candle']), u(260, 325), u(340, 398))]; }
};
const ok = it => it.every((a, i) => a.x >= 60 && a.x <= 330 && a.y >= 190 && a.y <= 400 && it.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.y - b.y) >= K[a.kind].r + K[b.kind].r + 13));
function report(lv, ms, tag) {
  const c = corner(lv, 50), s = search(lv, ms), b = s.best, r = b ? rob(lv, b.p, 40) / 2 : 0;
  console.log(`${tag} corner ${(100 * c.win / c.n).toFixed(0)}% lost ${(100 * c.lost / c.n).toFixed(0)}% ${JSON.stringify(c.by)} | looking: brisk ${look(lv, 20)}% slow ${look(lv, 12, 1)}% | other ${r}/20 wins ${s.wins}/${s.tries} ${b ? str(b.p) : 'NONE'}`);
}
// clean plans a person could describe: round numbers, straight pulls or level hem drags, one or two speeds
function clean(lv, ms) {
  const end = Date.now() + ms, top = [], seen = {}, X = [60, 100, 150, 195, 240, 290, 330];
  const one = v => rnd() < .3 ? { x: pick([100, 195, 290]), dx: pick([-150, -100, 100, 150]), dy: 0, v } : { x: pick(X), dx: rnd() < .7 ? 0 : pick([-80, 80]), dy: pick([150, 200, 250, 320]), v };
  const add = (p, r) => { top.push({ p, r }); top.sort((a, b) => b.r - b.p.length * .6 - a.r + a.p.length * .6); top.length = Math.min(top.length, 6); };
  for (const p of lv.tries || []) add(p.map(q => ({ x: q[0], dx: q[1], dy: q[2], v: q[3] })), rob(lv, p.map(q => ({ x: q[0], dx: q[1], dy: q[2], v: q[3] })), 40) / 2);
  while (Date.now() < end) {
    let p; if (top.length && rnd() < .5) { p = pick(top).p.slice(); const i = Math.floor(rnd() * p.length); if (rnd() < .25 && p.length > 1) p.splice(i, 1); else p[i] = one(pick([100, 1200])); }
    else { const n = 2 + Math.floor(rnd() * 3), ny = pick([0, 1, 1, 2]); p = []; for (let i = 0; i < n; i++) p.push(one(i < ny ? 1200 : 100)); }
    const id = str(p); if (seen[id]) continue; seen[id] = 1;
    if (play(lv, p).state !== 'won') continue; const r = rob(lv, p, 20); if (r > 6) add(p, r);
  }
  return top.slice(0, 4).map(t => `      ${rob(lv, t.p, 60) / 3}/20 ${str(t.p)}`).join('\n');
}
if (mode === 'plan') { // plan <level> : check the named plans in plans.json, 60 jittered runs each
  const P = JSON.parse(require('fs').readFileSync(a1));
  for (const q of P[+a2]) { const p = q.p.map(z => ({ x: z[0], dx: z[1], dy: z[2], v: z[3] })), l = q.items ? { items: q.items, pins: [] } : W.LEVELS.find(z => z.name === q.name); console.log(q.name, (rob(l, p, 60) / 3).toFixed(1) + '/20', str(p)); }
} else if (mode === 'clean') {
  const L = JSON.parse(require('fs').readFileSync(a1));
  for (const i of a2.split(',')) { const l = L[i - 1]; if (!l) continue; const c = corner(l, 50); console.log(`${i} ${l.name} ${l.items.map(o => o.kind + ' ' + o.x + ',' + o.y).join(' / ')}\n    corner ${(100 * c.win / c.n).toFixed(0)}% lost ${(100 * c.lost / c.n).toFixed(0)}% looking: brisk ${look(l, 40)}% slow ${look(l, 12, 1)}%\n${clean(l, +a3)}`); }
} else if (mode === 'file') {
  const L = a1 === '-' ? W.LEVELS : JSON.parse(require('fs').readFileSync(a1));
  L.forEach((l, i) => { if (!a2 || a2 === 'all' || a2.split(',').includes(String(i + 1))) report(l, +a3 || 5000, `${i + 1} ${l.name} ${l.items.map(o => o.kind + ' ' + o.x + ',' + o.y).join(' / ')}\n   `); });
} else {
  const end = Date.now() + a3 * 1000, ts = a1.split(','); let seen = 0, hard = 0;
  while (Date.now() < end) {
    const t = pick(ts), items = TPL[t](); if (!ok(items)) continue; seen++;
    const lv = { name: t, items, pins: [] }, c0 = corner(lv, 6); if (c0.win > 4) continue; hard++;
    const s = search(lv, 5000, .45); if (!s.best || s.best.r < 7) continue;
    const r = rob(lv, s.best.p, 20); if (r < 14) continue;
    const c = corner(lv, 25);
    console.log(`HIT ${t} corner ${(100 * c.win / c.n).toFixed(0)}% lost ${(100 * c.lost / c.n).toFixed(0)}% ${JSON.stringify(c.by)} other ${r}/20 (${s.wins}/${s.tries}) ${str(s.best.p)} ${JSON.stringify(items)}`);
  }
  console.log(`seen ${seen} hard ${hard} ${a1}`);
}
