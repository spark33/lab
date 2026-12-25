// Finger-path bots for Home Time. usage: node bots.js <variants.json> <variant> [seeds] | node bots.js <variants.json> <variant> physics
// Bots touch the game only through press/move/lift and see it 0.2 s late.
const W = require(process.env.WORLD || '../play/world.js').World, P = W.P, DT = W.DT;
const V = JSON.parse(require('fs').readFileSync(process.argv[2]))[process.argv[3]] || {};
Object.assign(P, V.P || {}); for (const f of ['thick', 'time', 'stop', 'folk', 'kids']) (V[f] || []).forEach((t, i) => { if (t) W.EVENINGS[i][f] = t; }); // make() copies thick and stop into P, so reach()/arriveV() are right once an evening is made
const hyp = Math.hypot, NZ = +(process.env.NOISE || 1); // NOISE=0.01 for a steady hand
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const stopOf = n => P.slideStop / (1 + (P.heavy || 0) * (n - 1));
function reach(v, n = 1) { const k = stopOf(n) / P.slideDrag; return Math.max(0, (v - k * Math.log(1 + v / k)) / P.slideDrag); }
function arriveV(v, d, n = 1) { for (let x = 0; x < d; x += v / 60) { v = v * Math.exp(-P.slideDrag / 60) - stopOf(n) / 60; if (v < 30) return 0; } return v; }
function rayBank(x, y, a) { const c = Math.cos(a), s = Math.sin(a); let d = 0; while (d < 900 && W.radial(x + c * d, y + s * d) < 1) d += 12; return { x: x + c * d, y: y + s * d, d }; }

function play(ev, seed, B) {
  const g = W.make(ev, seed), r = rng(seed * 77 + 5), nrm = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()), NB = NZ * (B.noise || 1);
  const hist = []; let fx = P.cx, fy = P.cy, mode = 'gather', tgt = null, ph = 0, t0 = 0, liftAt = 0, pressAt = 0.3, bias = 0, dir = 1, idle = 0, dly = 0, aim0 = null, cue = null, th0 = 0;
  const m = { lifts: 0, thrown: 0, right: 0, hugT: 0, grips: 0, snow: 0, wrong: 0, short: 0, joins: 0, badG: 0, badS: 0, first: 0, trains: 0 }; let seen = 0, flying = {};
  const edge = f => { const dx = P.cx - f.x, dy = P.cy - f.y, k = 1 - (P.thick - 0.02); return { x: f.x + dx * k, y: f.y + dy * k, ux: dx / hyp(dx, dy), uy: dy / hyp(dx, dy) }; };
  const go = (x, y, sp) => { const dx = x - fx, dy = y - fy, d = hyp(dx, dy), s = Math.min(900, sp) * DT; if (d <= s) { fx = x; fy = y; } else { fx += dx / d * s; fy += dy / d * s; } return d <= s; };
  const late = () => Math.max(0, nrm() * 0.06 * NB);
  let tick = 0;
  while (!g.over) { tick++;
    const L = g.lead, T = g.line[g.line.length - 1], n = g.line.length - 1, now = g.t;
    if (B.cue === 1 && tick % 3 === 0) { const a = g.aim(); cue = a && a.end; }
    hist.push({ x: T.x, y: T.y, vx: T.vx, vy: T.vy, id: T.id, cue, k: g.kids.map(k => [k.x, k.y, k.state]) });
    const o = hist[Math.max(0, hist.length - 25)], o2 = hist[Math.max(0, hist.length - 31)]; if (hist.length > 60) hist.shift();
    if (!g.down) { fx = L.x; fy = L.y; if (now >= pressAt) { g.press(fx, fy); mode = 'gather'; tgt = null; liftAt = 0; } }
    else if (liftAt && now >= liftAt) { if (n > 0) { const q = g.tailRun(); m.lifts++; m.thrown += q; if (q > 1) m.trains++; flying[T.id] = m.lifts; } g.lift(); liftAt = 0; pressAt = now + 0.25; }
    else if (B.style === 'circle') { // never fetches, never aims
      go(P.cx + Math.cos(now * 5) * 45, P.cy + Math.sin(now * 5) * 45, 900); if (!liftAt && n && o.id === T.id && o.cue === 'hug') liftAt = now + late() + 1e-6;
    } else {
      const loose = g.kids.filter((k, i) => o.k[i][2] === 'loose' && k.state === 'loose'), run = n ? g.tailRun() : 0;
      let ready;
      if (B.train) { const same = loose.filter(k => k.who === T.who).length, under = g.line[g.line.length - 1 - run], under2 = g.line[g.line.length - 2 - run];
        ready = n > 0 && (run >= Math.min(B.cap, run + same) || (run === 1 && under && under2 && under.who >= 0 && under.who === under2.who)); }
      else ready = n >= B.cap || (!loose.length && n > 0);
      if (mode === 'gather' && ready) { mode = 'throw'; ph = 0; t0 = th0 = now; bias = nrm() * 4 * NB * Math.PI / 180; }
      if (mode === 'throw' && !n) mode = 'gather', tgt = null;
      if (mode === 'gather') {
        if (!loose.length) idle += DT;
        else {
          const want = B.train && n ? T.who : -1;
          if (!tgt || tgt.k.state !== 'loose' || now - t0 > 5 || (want >= 0 && tgt.k.who !== want)) {
            const pal = k => Math.min(150, ...loose.filter(q => q !== k && q.who === k.who).map(q => hyp(q.x - k.x, q.y - k.y)));
            const score = k => hyp(k.x - L.x, k.y - L.y) + (want >= 0 && k.who !== want ? 900 : 0) + (B.train && !n ? 0.8 * pal(k) : 0) + (tgt && tgt.k === k ? 150 : 0);
            tgt = { k: loose.sort((a, b) => score(a) - score(b))[0] }; t0 = now; ph = 0;
          }
          const q = o.k[tgt.k.id], others = B.train ? loose.filter(k => k.who !== tgt.k.who).map(k => o.k[k.id]) : [];
          if (ph === 0) { let ax = q[0], ay = q[1]; const dx = ax - L.x, dy = ay - L.y, D = hyp(dx, dy) || 1;
            for (const u of others) { const al = ((u[0] - L.x) * dx + (u[1] - L.y) * dy) / D, la = ((u[0] - L.x) * dy - (u[1] - L.y) * dx) / D; // steer round a child who isn't wanted
              if (al > 0 && al < D - 15 && Math.abs(la) < 42) { const sg = la > 0 ? -1 : 1; ax = u[0] + sg * dy / D * 58; ay = u[1] - sg * dx / D * 58; break; } }
            go(ax, ay, 500); if (hyp(L.x - q[0], L.y - q[1]) < 16) {
            ph = 1; let a = Math.atan2(L.vy, L.vx), D = n * P.link + 25, best = null;
            for (const w of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) { const x = q[0] + Math.cos(a + w) * D, y = q[1] + Math.sin(a + w) * D; if (W.radial(x, y) < P.thick - .03 && !others.some(u => hyp(u[0] - x, u[1] - y) < 40)) { best = { x, y }; break; } }
            tgt.to = best || { x: P.cx, y: P.cy }; } }
          else if (go(tgt.to.x, tgt.to.y, 400) && hyp(L.x - fx, L.y - fy) < 10) { ph = 0; }
        }
      } else if (!liftAt) {
        const f = g.folk[T.who], E = edge(f);
        if (B.style === 'dash') {
          const D = Math.min(170, 90 + n * P.link), S = { x: E.x + E.ux * D, y: E.y + E.uy * D };
          if (ph === 0) { if (go(S.x, S.y, 450) && hyp(L.x - S.x, L.y - S.y) < 12) { ph = 1; const a = Math.atan2(f.y - S.y, f.x - S.x) + bias; aim0 = { x: S.x + Math.cos(a) * (D + 60), y: S.y + Math.sin(a) * (D + 60) }; } }
          else { go(aim0.x, aim0.y, 900); const dd = hyp(L.x - E.x, L.y - E.y); if (dd < P.leadMax * 0.12 + 12 || now - t0 > 6) liftAt = now + Math.max(0, 0.06 + nrm() * 0.06 * NB); }
        } else { // swing (spin = fetch, then circle in the middle and wait for the cue)
          const R = B.R || 30, C = B.style === 'spin' ? { x: P.cx, y: P.cy } : { x: E.x + E.ux * (R + 8), y: E.y + E.uy * (R + 8) };
          if (ph === 0) { go(C.x, C.y, 500); if (hyp(L.x - C.x, L.y - C.y) < R + 12) { ph = 1; t0 = now; const c = (T.x - C.x) * T.vy - (T.y - C.y) * T.vx; dir = c >= 0 ? 1 : -1; } }
          else {
            const sp = hyp(o.vx, o.vy), fast = sp > 0.8 * P.gripV, th = Math.atan2(L.y - C.y, L.x - C.x) + dir * (fast ? 0.5 : 1.0), R2 = R + (fast ? 0 : 14);
            go(C.x + Math.cos(th) * R2, C.y + Math.sin(th) * R2, 900);
            if (B.cue === 1) { if (o.id === T.id && o.cue === 'hug' && now - t0 > 0.2) liftAt = now + late() + 1e-6; else if (now - t0 > 6) { t0 = now; dir = -dir; } }
            else if (now - t0 > 0.45 && o.id === T.id && (tick & 1)) { // look 0.32 s ahead of what the eye has, then lift on that beat
              let a = Math.atan2(o.vy, o.vx), da = a - Math.atan2(o2.vy, o2.vx); da = Math.atan2(Math.sin(da), Math.cos(da)) / (6 * DT);
              let x = o.x, y = o.y; for (let i = 0; i < 32; i++) { x += Math.cos(a) * sp * .01; y += Math.sin(a) * sp * .01; a += da * .01; }
              const D = hyp(f.x - x, f.y - y), tired = now - t0 > 3; let off = Math.atan2(f.y - y, f.x - x) - a - bias; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); let ok;
              if (B.cue === 2) { ok = false; if (off < 1.4) { const sv = [T.x, T.y, T.vx, T.vy], gd = g.good; g.good = null; T.x = x; T.y = y; T.vx = Math.cos(a) * sp; T.vy = Math.sin(a) * sp; ok = g.aim().end === 'hug'; [T.x, T.y, T.vx, T.vy] = sv; g.good = gd; } } // follows the sweeping cue and leads it
              else ok = off < (tired ? .35 : .22) && reach(sp, run) > D * 1.05 && (tired || arriveV(sp, D, run) < P.hardV);
              if (ok) liftAt = now + Math.max(0, 0.12 + nrm() * 0.06 * NB); else if (now - t0 > 6) { t0 = now; dir = -dir; }
            }
          }
        }
      }
    }
    if (g.down) g.move(fx, fy);
    const want = tgt && tgt.k.who; g.step();
    for (; seen < g.events.length; seen++) { const e = g.events[seen], fl = flying[e.id];
      if (e.e === 'join') { m.joins++; if (mode === 'throw') m.badS++; else if (tgt && g.kids[e.id].who !== want) m.badG++; }
      if (e.e === 'letgo' && e.why === 'grip') m.grips++;
      if (e.e === 'home' && fl) { m.right++; if (e.soft) m.hugT++; if (fl === 1) m.first = 1; } if (e.e === 'wrong' && fl) m.wrong++; if (e.e === 'snow') m.snow++;
      if (e.e === 'home' || e.e === 'wrong' || e.e === 'snow') delete flying[e.id]; }
    for (const id in flying) if (g.kids[id].state === 'loose' || g.kids[id].state === 'line') { m.short++; delete flying[id]; }
  }
  return Object.assign(m, { home: g.home / g.kids.length, cheers: g.cheers, left: g.left, idle, won: g.home === g.kids.length });
}
const BOTS = { single: { style: 'swing', cap: 1 }, dash1: { style: 'dash', cap: 1 }, train: { style: 'swing', cap: 3, train: 1 }, hoarder: { style: 'swing', cap: 99 },
  singlecue: { style: 'swing', cap: 1, cue: 1 }, traincue: { style: 'swing', cap: 3, train: 1, cue: 1 }, singlelead: { style: 'swing', cap: 1, cue: 2 }, trainlead: { style: 'swing', cap: 3, train: 1, cue: 2 },
  hoardlead: { style: 'swing', cap: 99, cue: 2 }, dashtrain: { style: 'dash', cap: 3, train: 1 }, hoardcue: { style: 'swing', cap: 99, cue: 1 }, circle: { style: 'circle', cue: 1 }, spin: { style: 'spin', cap: 1, cue: 1 }, spintrain: { style: 'spin', cap: 3, train: 1, cue: 1 }, clumsy: { style: 'swing', cap: 1, noise: 3 } };

function table(seeds) {
  for (const b in BOTS) { if (process.env.ONLY && !process.env.ONLY.split(',').includes(b)) continue;
    for (let ev = 0; ev < 5; ev++) { if (process.env.EV && !process.env.EV.includes(ev)) continue; const a = []; for (let s = 1; s <= seeds; s++) a.push(play(ev, s, BOTS[b])); const S = k => a.reduce((q, x) => q + +x[k], 0), n = a.length, l = S('lifts') || 1, j = S('joins') || 1;
      console.log(process.argv[3].padEnd(5) + b.padEnd(11) + ev + [[S('home') / n * 100, 0], [S('won') / n * 100, 0], [S('cheers') / n, 1], [S('left') / n, 0], [S('lifts') / n, 1], [S('thrown') / l, 2], [S('right') / l * 100, 0], [S('hugT') / l * 100, 0], [S('short') / l * 100, 0], [S('first') / n * 100, 0], [S('snow') / n, 1], [S('grips') / n, 1], [S('joins') / n, 1], [S('badG') / j * 100, 0], [S('badS') / j * 100, 0]].map(x => x[0].toFixed(x[1]).padStart(7)).join('')); } }
}
const HEAD = 'var  bot        ev  home%   all% cheers   left throws kids/th right%  hug%  short% first%   snow   grip  joins  badG%  badS%';
function physics() {
  console.log('## physics ' + process.argv[3]);
  console.log('slide px by speed ' + [100, 150, 200, 250, 300, 400, 500, 600].map(v => v + ':' + reach(v).toFixed(0)).join(' '));
  for (const n of [1, 2, 3, 5, 9, 12]) { const row = [];
    for (const [nm, path] of [['circ20', t => [20 * Math.cos(t * 9), 20 * Math.sin(t * 9)]], ['circ30', t => [44 * Math.cos(t * 6), 44 * Math.sin(t * 6)]], ['circ60', t => [75 * Math.cos(t * 4), 75 * Math.sin(t * 4)]], ['eight', t => [80 * Math.sin(t * 2.5), 90 * Math.sin(t * 5)]], ['stop', t => t < 1.2 ? [-80 + 130 * t, 0] : [76, 0]]]) {
      const g = W.make({ time: 99, folk: [270], kids: Array(n).fill(0) }, 3); g.kids.forEach((k, i) => { k.state = 'line'; k.x = k.px = g.lead.x; k.y = k.py = g.lead.y + 25 * (i + 1); while (W.radial(k.x, k.y) > .9) { k.y -= 60; k.x += 20; } g.line.push(k); });
      const gv = P.gripV; P.gripV = 1e9; g.press(g.lead.x, g.lead.y); let vs = [], jit = 0, lv = 0, c = 0, stretch = 0, E0 = 0, up = 0, pd = null, end = 0;
      for (let i = 0; i < 960; i++) { const t = i * DT, q = path(t); g.move(P.cx + q[0], P.cy + q[1]); g.step(); const T = g.line[g.line.length - 1], v = hyp(T.vx, T.vy);
        if (t > 1.5) { vs.push(v); lv += hyp(g.lead.vx, g.lead.vy); c++; if (pd) { const ax = T.vx - pd[0], ay = T.vy - pd[1]; if (pd[2] !== undefined && ax * pd[2] + ay * pd[3] < 0 && hyp(ax, ay) > 12) jit++; pd = [T.vx, T.vy, ax, ay]; } else pd = [T.vx, T.vy];
          for (let j = 1; j < g.line.length; j++) stretch = Math.max(stretch, hyp(g.line[j].x - g.line[j - 1].x, g.line[j].y - g.line[j - 1].y) / P.link);
          const E = g.line.reduce((s, k) => s + (k.vx ** 2 + k.vy ** 2) / k.w, 0); if (nm === 'stop' && E0 && E > E0 * 1.02 && E > 5000) up++; E0 = E; } end = v; }
      P.gripV = gv; vs.sort((a, b) => a - b); row.push(nm + ' lead' + (lv / c).toFixed(0) + ' med' + vs[vs.length >> 1].toFixed(0) + ' p95 ' + vs[vs.length * .95 | 0].toFixed(0) + ' max' + vs[vs.length - 1].toFixed(0) + ' jit' + (jit / c * 100).toFixed(0) + '% str' + stretch.toFixed(2) + (nm === 'stop' ? ' Eup' + up + ' end' + end.toFixed(0) : '')); }
    console.log('n' + n + ' | ' + row.join(' | ')); }
}
if (process.argv[4] === 'physics') physics(); else if (process.argv[4] === 'head') console.log(HEAD); else table(+process.argv[4] || 40);
