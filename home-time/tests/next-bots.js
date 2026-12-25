// Bots for play-next (two big helpers always in line). usage: node next-bots.js <variants.json> <variant> [seeds] | ... sane
// They touch the game only through press/move/lift and see the cue `react` seconds late, plus timing noise (60 ms) and a finger that is off by `aimN` px per throw.
const W = require(process.env.WORLD || '../play-next/world.js').World, P = W.P, DT = W.DT;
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
  const RT = Math.round((B.react || 0.2) / DT), AN = B.aimN === undefined ? 7 : B.aimN; let ox = 0, oy = 0, rr = 1; const hist = []; let fx = P.cx, fy = P.cy, mode = 'gather', tgt = null, ph = 0, t0 = 0, liftAt = 0, pressAt = 0.3, bias = 0, dir = 1, idle = 0, dly = 0, aim0 = null, cue = null, th0 = 0;
  const m = { lifts: 0, thrown: 0, right: 0, hugT: 0, grips: 0, snow: 0, wrong: 0, short: 0, joins: 0, badG: 0, badS: 0, first: 0, trains: 0 }; let seen = 0, flying = {};
  const edge = f => { const dx = P.cx - f.x, dy = P.cy - f.y, k = 1 - (P.thick - 0.02); return { x: f.x + dx * k, y: f.y + dy * k, ux: dx / hyp(dx, dy), uy: dy / hyp(dx, dy) }; };
  const go = (x, y, sp) => { const dx = x - fx, dy = y - fy, d = hyp(dx, dy), s = Math.min(900, sp) * DT; if (d <= s) { fx = x; fy = y; } else { fx += dx / d * s; fy += dy / d * s; } return d <= s; };
  const late = () => Math.max(0, nrm() * 0.06 * NB);
  let tick = 0;
  while (!g.over) { tick++;
    const L = g.lead, T = g.line[g.line.length - 1], n = g.line.length - 1 - (P.helpers || 0), now = g.t;
    if (B.cue === 1 && tick % 3 === 0) { const a = g.aim(); cue = a && a.end; }
    hist.push({ x: T.x, y: T.y, vx: T.vx, vy: T.vy, id: T.id, cue, k: g.kids.map(k => [k.x, k.y, k.state]) });
    const o = hist[Math.max(0, hist.length - 1 - RT)], o2 = hist[Math.max(0, hist.length - 7 - RT)]; if (hist.length > 60) hist.shift();
    if (!g.down) { fx = L.x; fy = L.y; if (now >= pressAt) { g.press(fx, fy); mode = 'gather'; tgt = null; liftAt = 0; } }
    else if (liftAt && now >= liftAt) { if (n > 0) { const q = g.tailRun(); m.lifts++; m.thrown += q; if (q > 1) m.trains++; flying[T.id] = m.lifts; } g.lift(); liftAt = 0; pressAt = now + 0.25; }
    else if (B.style === 'mad') { if (tick % 40 === 0) { tgt = { x: 40 + r() * 310, y: 90 + r() * 490 }; if (r() < 0.2 && n) liftAt = now + 1e-6; } if (tgt && tgt.x) go(tgt.x, tgt.y, 900); }
    else if (B.style === 'circle') { // never fetches, never aims
      go(P.cx + Math.cos(now * 5) * 45, P.cy + Math.sin(now * 5) * 45, 900); if (!liftAt && n && o.id === T.id && o.cue === 'hug') liftAt = now + late() + 1e-6;
    } else {
      const loose = g.kids.filter((k, i) => o.k[i][2] === 'loose' && k.state === 'loose'), run = n ? g.tailRun() : 0;
      let ready;
      if (B.train) { const same = loose.filter(k => k.who === T.who).length, under = g.line[g.line.length - 1 - run], under2 = g.line[g.line.length - 2 - run];
        ready = n > 0 && (run >= Math.min(B.cap, run + same) || (run === 1 && under && under2 && under.who >= 0 && under.who === under2.who)); }
      else ready = n >= B.cap || (!loose.length && n > 0);
      if (mode === 'gather' && ready) { mode = 'throw'; ph = 0; t0 = th0 = now; bias = nrm() * 4 * NB * Math.PI / 180; ox = nrm() * AN; oy = nrm() * AN; rr = 1 + nrm() * 0.12; }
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
            ph = 1; let a = Math.atan2(L.vy, L.vx), D = (g.line.length - 1) * P.link + 25, best = null;
            for (const w of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) { const x = q[0] + Math.cos(a + w) * D, y = q[1] + Math.sin(a + w) * D; if (W.radial(x, y) < P.thick - .03 && !others.some(u => hyp(u[0] - x, u[1] - y) < 40)) { best = { x, y }; break; } }
            tgt.to = best || { x: P.cx, y: P.cy }; } }
          else if (go(tgt.to.x, tgt.to.y, 400) && hyp(L.x - fx, L.y - fy) < 10) { ph = 0; }
        }
      } else if (!liftAt) {
        const f = g.folk[T.who], E = edge(f);
        if (B.style === 'dash') {
          const D = Math.min(190, 90 + (g.line.length - 1) * P.link), S = { x: E.x + E.ux * D, y: E.y + E.uy * D };
          if (ph === 0) { if (go(S.x, S.y, 450) && hyp(L.x - S.x, L.y - S.y) < 12) { ph = 1; const a = Math.atan2(f.y - S.y, f.x - S.x) + bias; aim0 = { x: S.x + Math.cos(a) * (D + 60), y: S.y + Math.sin(a) * (D + 60) }; } }
          else if (B.cue === 1) { go(aim0.x + ox, aim0.y + oy, 900); if (o.id === T.id && o.cue === 'hug') liftAt = now + late() + 1e-6; else if (hyp(L.x - E.x, L.y - E.y) < 40 && hyp(L.vx, L.vy) < 40) { ph = 0; } else if (now - t0 > 6) { ph = 0; t0 = now; } }
          else { go(aim0.x + ox, aim0.y + oy, 900); const dd = hyp(L.x - E.x, L.y - E.y); if (dd < P.leadMax * 0.12 + 12 || now - t0 > 6) liftAt = now + Math.max(0, 0.06 + nrm() * 0.06 * NB); }
        } else { // swing (spin = fetch, then circle in the middle and wait for the cue)
          const R = (B.R || 45) * rr, C = B.style === 'spin' ? { x: P.cx + ox, y: P.cy + oy } : { x: E.x + E.ux * (R + 8) + ox, y: E.y + E.uy * (R + 8) + oy };
          if (ph === 0) { go(C.x, C.y, 500); if (hyp(L.x - C.x, L.y - C.y) < R + 12) { ph = 1; t0 = now; const c = (T.x - C.x) * T.vy - (T.y - C.y) * T.vx; dir = c >= 0 ? 1 : -1; } }
          else {
            const sp = hyp(o.vx, o.vy);
            if (B.style === 'sweep') { const s = Math.sin((now - t0) * (B.om || 3)) * 85 * dir; go(C.x - E.uy * s, C.y + E.ux * s, 900); }
            else { const th = Math.atan2(L.y - C.y, L.x - C.x) + dir * 0.9, R2 = R + 10; go(C.x + Math.cos(th) * R2, C.y + Math.sin(th) * R2, 900); }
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
    const want = tgt && tgt.k && tgt.k.who; g.step();
    for (; seen < g.events.length; seen++) { const e = g.events[seen], fl = flying[e.id];
      if (e.e === 'join') { m.joins++; if (mode === 'throw') m.badS++; else if (tgt && tgt.k && g.kids[e.id].who !== want) m.badG++; }
      if (e.e === 'letgo' && e.why === 'grip') m.grips++;
      if (e.e === 'home' && fl) { m.right++; if (e.soft) m.hugT++; if (fl === 1) m.first = 1; } if (e.e === 'wrong' && fl) m.wrong++; if (e.e === 'snow') m.snow++;
      if (e.e === 'home' || e.e === 'wrong' || e.e === 'snow') delete flying[e.id]; }
    for (const id in flying) if (g.kids[id].state === 'loose' || g.kids[id].state === 'line') { m.short++; delete flying[id]; }
  }
  return Object.assign(m, { home: g.home / g.kids.length, cheers: g.cheers, left: g.left, idle, won: g.home === g.kids.length });
}
const BOTS = { dash1: { style: 'dash', cap: 1 }, dash1cue: { style: 'dash', cap: 1, cue: 1, react: .25 }, dashtr: { style: 'dash', cap: 3, train: 1 }, dashtrcue: { style: 'dash', cap: 3, train: 1, cue: 1, react: .25 },
  swing1c25: { style: 'swing', cap: 1, cue: 1, react: .25 }, swingc20: { style: 'swing', cap: 3, train: 1, cue: 1, react: .2 }, swingc25: { style: 'swing', cap: 3, train: 1, cue: 1, react: .25 }, swingc30: { style: 'swing', cap: 3, train: 1, cue: 1, react: .3 },
  sweepc25: { style: 'sweep', cap: 3, train: 1, cue: 1, react: .25 }, swingnocue: { style: 'swing', cap: 3, train: 1 }, mad: { style: 'mad' }, circle: { style: 'circle', cue: 1, react: .25 } };

function table(seeds) {
  for (const b in BOTS) { if (process.env.ONLY && !process.env.ONLY.split(',').includes(b)) continue;
    for (let ev = 0; ev < 5; ev++) { if (process.env.EV && !process.env.EV.includes(ev)) continue; const a = []; for (let s = 1; s <= seeds; s++) a.push(play(ev, s, BOTS[b])); const S = k => a.reduce((q, x) => q + +x[k], 0), n = a.length, l = S('lifts') || 1, j = S('joins') || 1;
      console.log(process.argv[3].padEnd(5) + b.padEnd(11) + ev + [[S('home') / n * 100, 0], [S('won') / n * 100, 0], [S('cheers') / n, 1], [S('left') / n, 0], [S('lifts') / n, 1], [S('thrown') / l, 2], [S('right') / l * 100, 0], [S('hugT') / l * 100, 0], [S('short') / l * 100, 0], [S('first') / n * 100, 0], [S('snow') / n, 1], [S('grips') / n, 1], [S('joins') / n, 1], [S('badG') / j * 100, 0], [S('badS') / j * 100, 0]].map(x => x[0].toFixed(x[1]).padStart(7)).join('')); } }
}
const HEAD = 'var  bot        ev  home%   all% cheers   left throws kids/th right%  hug%  short% first%   snow   grip  joins  badG%  badS%';
function sane() { // aim() against what really happens, nobody lost, no NaN, every evening ends
  let bad = 0, lifts = 0, ok = 0, promised = 0, pok = 0, tr = 0, trok = 0, ended = 0, eves = 0; const why = {};
  for (let ev = 0; ev < 5; ev++) for (let s = 1; s <= 30; s++) { const g = W.make(ev, s), r = rng(s * 13 + ev); eves++; let x = 195, y = 376, a = 0, hold = 0, watch = null, n = 0; const om = 3 + r() * 4, R = 25 + r() * 45; let cx = 195, cy = 336;
    while (!g.over && n++ < 120 * 200) {
      if (!g.down) g.press(g.lead.x, g.lead.y);
      if (n % 240 === 0) { cx = 110 + r() * 170; cy = 200 + r() * 270; } a += om * DT; g.move(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      const m = n % 2 ? null : g.aim(); if (m && !watch && r() < (m.kind ? .08 : m.end === 'hug' ? .1 : .004)) { const T = g.line[g.line.length - 1]; watch = { id: T.id, end: m.end, kind: !!m.kind, n: m.n, x: m.x, y: m.y, got: 0 }; g.lift(); lifts++; }
      const e0 = g.events.length; g.step();
      for (let i = e0; i < g.events.length; i++) { const e = g.events[i]; if (watch && e.id === watch.id && ['home', 'snow', 'wrong'].includes(e.e)) { const end = e.e === 'home' ? e.soft ? 'hug' : 'hard' : e.e; done(end); } }
      if (watch && g.kids[watch.id].state === 'loose') done('stop'); 
      if (g.kids.some(k => !isFinite(k.x + k.y + k.vx + k.vy) || W.radial(k.x, k.y) > 1.15 && k.state !== 'home') || g.line.length < 3 || !isFinite(g.lead.x)) bad++;
      function done(end) { const good = end === watch.end; if (good) ok++; else why[watch.end + '>' + end] = (why[watch.end + '>' + end] || 0) + 1; if (watch.kind) { promised++; if (good) pok++; } watch = null; }
    }
    if (g.over) ended++; if (watch) lifts--; if (g.kids.filter(k => k.state === 'home').length !== g.home) bad++; }
  console.log('sane: aim matched ' + ok + ' of ' + lifts + ' lifts (late lifts ' + pok + ' of ' + promised + '), odd ' + JSON.stringify(why) + ', lost/NaN frames ' + bad + ', evenings ended ' + ended + ' of ' + eves);
}
if (process.argv[4] === 'sane') sane(); else if (process.argv[4] === 'head') console.log(HEAD); else table(+process.argv[4] || 40);
