// Hold Up a Mirror: the rule as geometry, without a browser. Picture 100 wide, 140 high, y down.
// An edge L = {x, y, a, s}; its normal s*(sin a, -cos a) points to the side that stays.
(function (root) {
'use strict';
const FLOOR = 118, CUT = 1.6, OFF = 2, ANG = 9, NOSE = 4, GAZE = 25, RAD = Math.PI / 180, SHELF = 54;
const box = (l, r, t) => [[l, 0], [r, 0], [r, -t], [l, -t]], ring = (r, half) => Array.from({length: 24}, (_, i) => { const a = i * Math.PI / 12, x = r * Math.cos(a); return [half ? -Math.abs(x) : x, r * Math.sin(a)] });
const half = Array.from({length: 13}, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 12; return [20 * Math.cos(a), 20 * Math.sin(a)] });
const SHAPE = {   // outline round the foot point (or the middle), looking right
 moon: half, moonfull: ring(20), ida: [[-10, 0], [9, 0], [10, -14], [6, -36], [12.4, -45], [9, -60], [-9, -60], [-14, -48], [-10, -14]], boy: [[-7, 0], [9, 0], [9, -36], [11.5, -49], [8, -60], [-9, -60], [-10, -46], [-7, -36]],
 kid: [[-8, 0], [8, 0], [8, -22], [9, -38], [4, -46], [-5, -46], [-8.5, -38], [-8, -11]], candleSmall: box(-1.7, 1.7, 20), pizza: ring(32), bite: ring(9.5), mouse: [[-9.5, 5], [7, 5], [12, 4], [7, -5], [-5, -8], [-10, -1]],
 grandma: [[-17, 0], [17, 0], [17, -40], [9, -58], [-9, -58], [-17, -40]], cat: [[-13, 0], [12, 0], [14, -6], [10, -13], [-13, -11]], catsit: [[-10, 0], [8, 0], [11, -18], [7, -24], [-3, -22], [-10, -4]],
 prince: [[-8, 0], [9, 0], [9, -40], [14, -56], [8, -62], [-8, -62], [-9, -40]], princeback: [[-8, 0], [9, 0], [9, -40], [13, -56], [9, -62], [-8, -62], [-15, -58], [-9, -40]],
 dog: box(-11, 11, 22), sausage: box(-8, 8, 5), cage: box(-8, 8, 22), screen: box(-6, 6, 70), candle: [[-5, 0], [5, 0], [2, -40], [0, -52], [-2, -40]], plant: box(-9, 9, 30), lamp: box(-8, 8, 56),
 lily: [[-9, 0], [9, 0], [12.5, -13], [12.5, -34], [8, -58], [-8, -58], [-12.5, -34], [-12.5, -13]], drac: [[-13, 0], [11, 0], [13, -33], [9, -62], [-9, -62], [-12, -30]], rival: [[-9, 0], [9, 0], [9, -62], [-9, -62], [-13, -35]], canary: box(-4, 4, 6),
 sunflower: box(-7, 7, 24), jug: [[-9, 0], [9, 0], [9, -22], [-9, -22], [-11, -20]], bowl: box(-8, 8, 14), fish: box(-6, 6, 6), water: box(-2, 2, 2)};
const SYM = new Set(['grandma', 'candle', 'lily', 'cage', 'screen', 'lamp', 'plant', 'candleSmall', 'moon']), TALL = new Set(['screen']), MID = new Set(['moon', 'pizza', 'bite']);
const SPOUT = [-11, -20];
function t(kind, x, y = FLOOR, face = 1, state = 'calm', o = {}) { return {kind, x, y, face, state, shape: o.shape || kind, holds: o.holds || null, A: [1, 0, 0, 1, 0, 0], clips: [], path: '', single: kind === 'drac'} }
const turned = (c, deg) => { const r = deg * RAD, C = Math.cos(r), S = Math.sin(r); c.A = [C, -S, S, C, c.x - C * c.x + S * c.y, c.y - S * c.x - C * c.y]; return c };
const LEVELS = {
 1: {wish: 'Make it a full moon.', presses: 1, things: [turned(t('moon', 58, 46, 1, 'half'), 18)]},
 2: {wish: 'Ida would like a kiss.', presses: 1, things: [t('ida', 32), t('boy', 78)]},
 3: {wish: 'She turns five today. Five candles!', presses: 1, things: [t('kid', 14, 114), t('candleSmall', 29, 79), t('candleSmall', 36, 79), t('candleSmall', 51, 79)]},
 4: {wish: 'Nobody may see that this pizza was touched.', presses: 1, things: [t('pizza', 50, 70), t('bite', 65, 45), t('mouse', 81, 88)]},
 5: {wish: 'Dracula wants to dance with Lily. Just the two of them.', presses: 1, things: [t('drac', 27), t('lily', 53), t('rival', 81, FLOOR, -1)]},
 6: {wish: "Grandma wants to get up. The cat won't budge.", presses: 1, things: [t('lamp', 86), t('grandma', 34, FLOOR, 1, 'stuck'), t('cat', 42, FLOOR - 24, 1, 'lap')]},
 7: {wish: 'Dracula wants to sing with a Lily on each side of him.', presses: 1, things: [t('candle', 48.5, FLOOR, 1, 'lit'), t('lily', 88), t('drac', 64.5, FLOOR, -1, 'squint')]},
 8: {wish: 'The dog would like that sausage.', presses: 1, things: [t('screen', 74), t('prince', 38, FLOOR, 1, 'calm', {holds: 'sausage'}), t('sausage', 54, FLOOR - 53.5), t('dog', 13)]},
 9: {wish: 'The sunflower is thirsty.', presses: 1, things: [t('sunflower', 30, FLOOR, 1, 'thirsty'), t('jug', 70, FLOOR, 1, 'full'), t('bowl', 84, SHELF, 1, 'fish')]},
 10: {wish: 'The canary wants out.', presses: 2, things: [t('plant', 88), t('prince', 30, FLOOR, -1, 'calm', {holds: 'cage', shape: 'princeback'}), t('cage', 46, FLOOR - 36, 1, 'bird'), t('cat', 46, FLOOR, 1, 'sit', {shape: 'catsit'})]},
 11: {wish: '', presses: 4, things: [t('ida', 10, 84), t('kid', 41, 78), t('drac', 56, 82), t('lily', 73, 82), t('rival', 91, 82, -1), t('canary', 24, 9, 1, 'fly'), t('grandma', 72, FLOOR, 1, 'stuck'), t('cat', 80, FLOOR - 24, 1, 'lap'), t('prince', 31, FLOOR, 1, 'calm', {holds: 'sausage'}), t('sausage', 47, FLOOR - 53.5), t('dog', 9), t('mouse', 18, 132), t('sunflower', 50, 136, 1, 'thirsty'), t('jug', 88, 136, 1, 'full')]}};
for (const n in LEVELS) LEVELS[n].things.forEach((c, i) => c.id = i);
const Z = 'pizza bite mouse moon lamp plant screen water rival boy kid candle candleSmall lily grandma bowl prince cage cat drac sausage dog sunflower jug fish ida canary feathers'.split(' ');

// ---- geometry
const normal = a => [Math.sin(a * RAD), -Math.cos(a * RAD)], hyp = Math.hypot, dst = (p, q) => hyp(p[0] - q[0], p[1] - q[1]);
const to = (A, p) => [A[0] * p[0] + A[1] * p[1] + A[4], A[2] * p[0] + A[3] * p[1] + A[5]];
const back = (A, p) => { const x = p[0] - A[4], y = p[1] - A[5]; return [A[0] * x + A[2] * y, A[1] * x + A[3] * y] };
const world = (c, dx, dy) => to(c.A, [c.x + c.face * dx, c.y + dy]);
const hp = L => { const n = normal(L.a); return [L.x, L.y, n[0] * L.s, n[1] * L.s] }, hpd = (h, p) => (p[0] - h[0]) * h[2] + (p[1] - h[1]) * h[3];
const hpback = (A, h) => { const p = back(A, h); return [p[0], p[1], A[0] * h[2] + A[2] * h[3], A[1] * h[2] + A[3] * h[3]] };
function clip(P, h) {
 const out = [];
 for (let i = 0; i < P.length; i++) {
  const a = P[i], b = P[(i + 1) % P.length], u = hpd(h, a), v = hpd(h, b);
  if (u >= 0) out.push(a);
  if ((u >= 0) !== (v >= 0)) { const k = u / (u - v); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]) }
 }
 return out;
}
function area(p) { let s = 0; if (p.length > 2) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return Math.abs(s) / 2 }
const shapeOf = c => SHAPE[c.kind === 'moon' && c.state === 'full' ? 'moonfull' : c.shape];
function rim(c, full) { let p = shapeOf(c).map(([a, b]) => [c.x + c.face * a, c.y + b]); if (!full) for (const h of c.clips) p = clip(p, h); return p.map(q => to(c.A, q)) }
const shows = (c, p) => { const q = back(c.A, p); return c.clips.every(h => hpd(h, q) >= -.3) };
const framed = p => p[0] >= -1 && p[0] <= 101 && p[1] >= -1 && p[1] <= 141;
const clip4 = p => [[0, 0, 1, 0], [100, 0, -1, 0], [0, 0, 0, 1], [0, 140, 0, -1]].reduce(clip, p);
const visible = c => area(clip4(rim(c))), seen = c => visible(c) >= .75 * area(rim(c, true)) - 1e-6;
const upright = c => c.A[3] > .93 || (c.A[3] > 0 && Math.abs(c.A[1]) < .36), whole = c => !c.clips.length;
const flipOf = L => { const h = hp(L), n = [h[2], h[3]], k = 2 * (h[0] * n[0] + h[1] * n[1]); return [1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], k * n[0], k * n[1]] };
const height = c => Math.max(...SHAPE[c.shape].map(p => -p[1])), middle = c => world(c, 0, MID.has(c.kind) ? 0 : -height(c) / 2);
function edge(x1, y1, x2, y2, keep) { const a = Math.atan2(y2 - y1, x2 - x1) / RAD, n = normal(a), w = {left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1]}[keep]; return {x: x1, y: y1, a, s: n[0] * w[0] + n[1] * w[1] > 0 ? 1 : -1} }

/** The mirror alone, nobody reacts. */
function mirror(cs, L) {
 const h = hp(L), F = flipOf(L), out = [];
 for (const c of cs) {
  const r = rim(c); if (r.length < 3) continue;
  const ds = r.map(p => hpd(h, p)), lo = Math.min(...ds), hi = Math.max(...ds), A = c.A;
  if (SYM.has(c.kind) && c.state !== 'full' && hi > (c.kind === 'moon' ? 5 : CUT)) {
   const top = height(c), a = hpd(h, world(c, 0, c.kind === 'moon' ? top : 0)), b = hpd(h, world(c, 0, -top)), len = c.kind === 'moon' ? 2 * top : top;
   if (Math.abs(a + b) / 2 <= OFF && Math.abs(Math.asin(Math.max(-1, Math.min(1, (a - b) / len))) / RAD) <= ANG && (c.kind === 'moon' || Math.abs(area(clip(r, h)) - area(clip(rim(c, true), h))) < 2)) { out.push({...c, clips: [], path: c.path + 'a', state: c.kind === 'moon' ? 'full' : c.state}); continue }
  }
  if (hi <= CUT) continue;
  if (c.single) { out.push({...c, path: c.path + 'a', clips: lo < -4 ? [...c.clips, hpback(A, h)] : c.clips}); continue }
  const cl = lo < -CUT ? [...c.clips, hpback(A, h)] : c.clips, m = to(F, [A[4], A[5]]);
  out.push({...c, path: c.path + 'a', clips: cl}, {...c, path: c.path + 'b', clips: cl, A: [F[0] * A[0] + F[1] * A[2], F[0] * A[1] + F[1] * A[3], F[2] * A[0] + F[3] * A[2], F[2] * A[1] + F[3] * A[3], m[0], m[1]]});
 }
 return out;
}

// ---- reactions
const gaze = c => { const a = world(c, 0, 0), b = world(c, 1, 0); return [b[0] - a[0], b[1] - a[1]] };
function meet(a, pa, b, pb) {
 const v = [pb[0] - pa[0], pb[1] - pa[1]], d = hyp(...v), g = gaze(a), f = gaze(b), lim = Math.cos(GAZE * RAD);
 if (d <= 2 * CUT) return g[0] * f[0] + g[1] * f[1] < -lim;
 return (g[0] * v[0] + g[1] * v[1]) / d > lim && (f[0] * v[0] + f[1] * v[1]) / d < -lim;
}
function crosses(p, q, P) { const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return P.some((a, i) => { const b = P[(i + 1) % P.length]; return s(p, q, a) * s(p, q, b) < 0 && s(a, b, p) * s(a, b, q) < 0 }) }
const nose = c => c.state === 'sit' ? world(c, 11, -21) : world(c, 14, -6), key = c => c.path + '|' + c.kind + '|' + c.id;
function react(level, base) {
 const cs = base.map(c => ({...c})), mom = new Map(), gone = new Set(), extra = [], falls = [];
 const cats = cs.filter(c => c.kind === 'cat' && whole(c) && (c.state === 'lap' || c.state === 'sit'));
 cats.forEach((a, i) => cats.slice(0, i).forEach(b => { if (dst(nose(a), nose(b)) <= 2 * NOSE && meet(a, nose(a), b, nose(b))) for (const c of [a, b]) { gone.add(key(c)); mom.set(key(c), {...c, state: 'hiss', shape: 'cat', x: c.x - (c.state === 'sit' ? 3 * c.face : 0)}) } }));
 let now = cs.filter(c => !gone.has(key(c)));
 const pr = cs.filter(c => c.kind === 'prince' && whole(c) && c.state === 'calm'), eye = c => world(c, 5, -52), tall = cs.filter(c => TALL.has(c.kind)).map(c => rim(c)).filter(r => r.length > 2);
 const vain = pr.filter(a => pr.some(b => a !== b && meet(a, eye(a), b, eye(b)) && !tall.some(r => crosses(eye(a), eye(b), r))));
 for (const a of vain) {
  mom.set(key(a), {...a, state: 'vain'}); a.state = 'vain';
  for (const c of now) {
   if (c.path !== a.path || c.kind !== a.holds) continue;
   mom.set(key(c), {...c, y: (c.y + FLOOR) / 2});
   const near = k => Math.abs(back(c.A, world(k, 0, 0))[0] - c.x) < 14;
   if (c.kind === 'sausage') {
    const dog = now.find(d => d.kind === 'dog' && d.path === a.path && whole(d) && d.state === 'calm');
    if (dog && whole(c)) { dog.state = 'happy'; dog.x = c.x - 9; gone.add(key(c)) } else c.y = FLOOR;
   } else {
    if (now.some(k => k.kind === 'cat' && !shows(k, nose(k)) && near(k))) { c.y = FLOOR - 21; continue }     // lands softly on what is left of the cat and stays shut
    c.y = FLOOR; const had = c.state === 'bird' && whole(c); c.state = 'open';
    const under = now.find(k => k.kind === 'cat' && k.state === 'sit' && shows(k, nose(k)) && near(k) && upright(k) === upright(c));
    if (had && under) { under.state = 'full'; under.shape = 'catsit'; under.x = c.x + 21 * under.face; extra.push({...under, kind: 'feathers', shape: 'canary', state: 'calm', x: c.x, y: FLOOR - 32}) }
    else if (had) extra.push({...c, kind: 'canary', shape: 'canary', state: 'fly', y: FLOOR - 76, x: c.x + 2, face: -a.face});
   }
  }
  a.holds = null;
 }
 if (extra.some(c => c.kind === 'canary') && !extra.some(c => c.kind === 'feathers')) for (const c of now) if (c.kind === 'cage' && c.state === 'bird' && whole(c)) { c.state = 'open'; c.late = true; extra.push({...c, kind: 'canary', shape: 'canary', state: 'fly', y: c.y - 34, x: c.x + 2}) }
 now = now.filter(c => !gone.has(key(c))).concat(extra);
 if (level === 7) {
  const lit = now.filter(c => c.kind === 'candle').filter(c => { const p = world(c, 0, -49); return framed(p) && shows(c, p) }).length;
  for (const c of now) if (c.kind === 'drac' && lit !== 1) { c.state = lit ? 'hide' : 'dark'; mom.set(key(c), {...c, state: 'squint'}) }
 }
 for (const g of now) if (g.kind === 'grandma' && whole(g) && g.state === 'stuck' && !now.some(c => c.kind === 'cat' && (c.path.startsWith(g.path) || dst(world(c, 0, 0), world(g, c.face > 0 ? 8 : -8, -24)) < 18))) g.state = 'up';
 // water: whatever holds it and lies on its side pours straight down from its lowest lip
 for (const c of now.slice()) {
  if (!((c.kind === 'jug' && c.state === 'full') || (c.kind === 'bowl' && c.state === 'fish')) || c.A[3] > Math.cos(85 * RAD)) continue;
  const jug = c.kind === 'jug', lips = (jug ? [SPOUT] : [[-6, -14], [6, -14]]).map(p => world(c, ...p)), p = lips.sort((a, b) => b[1] - a[1])[0];
  if (jug ? !whole(c) : !shows(c, world(c, 0, -7))) continue;
  if (p[0] < -6 || p[0] > 106 || p[1] < -14) { if (!jug) c.state = 'empty'; continue }
  let end = FLOOR, hit = null;
  for (const f of now) if (f.kind === 'sunflower' && whole(f) && upright(f)) { const q = world(f, 0, -24); if (Math.abs(q[0] - p[0]) <= 7 && p[1] < q[1] + 2) { hit = f; end = q[1] } }
  if (!hit) for (const f of now) if (f !== c && f.kind === 'jug' && upright(f)) { const q = world(f, 0, -22); if (Math.abs(q[0] - p[0]) <= 9 && p[1] < q[1]) end = q[1] }
  mom.set(key(c), {...c}); falls.push({kind: 'water', x: p[0], y: p[1], h: Math.max(2, end - p[1]), face: 1, state: 'calm', shape: 'water', A: [1, 0, 0, 1, 0, 0], clips: [], path: c.path, id: 90 + c.id, from: c.kind});
  if (jug) { c.state = 'empty'; if (hit && hit.state === 'thirsty') hit.state = 'happy' }
  else { const m = world(c, 0, -7), x = Math.max(8, Math.min(92, m[0])), f = {...t('fish', x, FLOOR + 6, 1, 'flop'), path: c.path, id: 80 + c.id}; c.state = 'empty'; now.push(f); falls.push({...f, y: (m[1] + FLOOR) / 2}); mom.set(key(c), {...c}) }
 }
 // what the edge left in pieces and nobody holds: the shelf comes down, and half a Dracula won't stay
 now = now.filter(c => !(c.clips.length && ((level === 9 && c.kind === 'bowl') || (level === 11 && c.kind === 'drac'))));
 return {moment: mom.size ? base.map(c => mom.get(key(c)) || c).concat(falls) : null, settled: now};
}
const start = n => LEVELS[n].things.map(c => ({...c, clips: []}));
function press(n, cs, L) { const raw = mirror(cs, L); return {raw, ...react(n, raw)} }

// ---- levels 1 to 5: judged by outlines of ellipses, as in the first round
const obj = (kind, x, y, w, h, o = {}) => ({kind, x, y, w, h, up: 0, face: 0, axis: false, pts: {}, half: false, single: false, ...o});
const OLD = {
 1: [obj('moon', 58, 46, 40, 40, {up: 18, axis: true, half: true})], 2: [obj('ida', 32, 88, 22, 60, {face: 1, pts: {lips: [44, 73.4]}}), obj('boy', 78, 88, 20, 60, {face: 1})],
 3: [obj('kid', 14, 88, 18, 52, {face: 1}), ...[29, 36, 51].map(x => obj('candle', x, 71, 3.4, 16, {axis: true}))], 4: [obj('pizza', 50, 70, 64, 64), obj('bite', 65, 45, 19, 19), obj('mouse', 81, 88, 15, 14)],
 5: [obj('drac', 27, 85, 24, 66, {face: 1, single: true}), obj('lily', 53, 88, 26, 60, {axis: true}), obj('rival', 81, 86, 22, 64, {face: -1})]};
function copies(n) {
 return OLD[n].map((o, id) => {
  const u = o.up * RAD, C = Math.cos(u), S = Math.sin(u), at = (a, b) => [o.x + a * C - b * S, o.y + a * S + b * C];
  const r = Array.from({length: 12}, (_, i) => { const x = o.w / 2 * Math.cos(i * Math.PI / 6); return at(o.half ? -Math.abs(x) : x, o.h / 2 * Math.sin(i * Math.PI / 6)) });
  return {id, kind: o.kind, single: o.single, half: o.half, bad: false, rim: r, mid: [o.x, o.y], axis: o.axis ? [at(0, -o.h / 2), at(0, o.h / 2)] : null, up: at(0, -5), pts: o.pts};
 });
}
function oldPress(cs, L) {
 const h = hp(L), F = flipOf(L), f = p => to(F, p), out = [], told = [];
 for (const c of cs) {
  const ds = c.rim.map(p => hpd(h, p)), lo = Math.min(...ds), hi = Math.max(...ds);
  if (c.axis) { const a = c.axis.map(p => hpd(h, p)), tilt = Math.asin(Math.min(1, Math.abs(a[0] - a[1]) / dst(...c.axis))) / RAD; if (Math.abs(a[0] + a[1]) / 2 <= OFF && tilt <= ANG && (!c.half || hi > 5)) { out.push({...c, half: false}); told.push('fused'); continue } }
  if (hi <= CUT) { told.push('gone'); continue }
  if (c.single) { out.push({...c, bad: c.bad || lo < -4}); told.push(lo < -4 ? 'cut' : 'whole'); continue }
  const k = {...c, bad: c.bad || lo < -CUT}; told.push(lo < -CUT ? 'cut' : 'doubled');
  out.push(k, {...k, rim: c.rim.map(f), mid: f(c.mid), axis: c.axis && c.axis.map(f), up: f(c.up), pts: Object.fromEntries(Object.entries(c.pts).map(([a, p]) => [a, f(p)]))});
 }
 return {out, told};
}
function oldJudge(n, Ls) {
 let cs = copies(n), told = []; for (const L of Ls) { const r = oldPress(cs, L); cs = r.out; told = r.told }
 const all = k => cs.filter(c => c.kind === k), sn = c => c.rim.filter(framed).length >= 9, bad = k => all(k).some(c => c.bad), up = c => c.mid[1] - c.up[1] > 4.7;
 let ok, why;
 if (n === 1) { ok = all('moon').some(sn) && told[0] === 'fused'; why = ok ? 'whole' : all('moon').length ? 'odd' : 'none' }
 else if (n === 2) { const i = all('ida'); ok = i.length === 2 && !bad('ida') && dst(i[0].pts.lips, i[1].pts.lips) <= 5.5 && dst(i[0].mid, i[1].mid) > 8 && i.every(c => up(c) && sn(c)); why = ok ? 'kiss' : !i.length ? 'none' : bad('ida') ? 'cut' : 'far' }
 else if (n === 3) { const k = all('candle').filter(sn).length; ok = k === 5 && !bad('candle') && all('candle').every(up); why = bad('candle') ? 'cut' : String(k) }
 else if (n === 4) { const off = Math.abs(hpd(hp(Ls[0]), [50, 70])), b = all('bite').length, m = all('mouse').length; ok = off <= 2.6 && !b && !m; why = ok ? 'whole' : m ? 'mouse' : b ? 'bite' : 'shape' }
 else { const d = all('drac'), l = all('lily'), r = all('rival'); ok = d.length === 1 && !bad('drac') && l.length === 1 && !bad('lily') && !r.length; why = ok ? 'dance' : !d.length ? 'nodrac' : bad('lily') || bad('drac') ? 'cut' : r.length ? 'rival' : !l.length ? 'nolily' : 'extra' }
 return [ok, why];
}
function judge(n, cs, Ls) {
 if (n <= 5) return oldJudge(n, Ls);
 const all = k => cs.filter(c => c.kind === k && visible(c) > 6), good = k => all(k).filter(c => whole(c) && seen(c) && upright(c)), cut = k => all(k).some(c => !whole(c)); let ok, why;
 if (n === 6) { ok = good('grandma').some(c => c.state === 'up'); why = ok ? 'up' : !all('grandma').length ? 'none' : cut('grandma') ? 'cut' : cut('cat') ? 'twohead' : 'cats' }
 else if (n === 8) { ok = good('dog').some(c => c.state === 'happy'); why = ok ? 'fed' : !all('dog').length ? 'nodog' : cut('dog') || cut('prince') || cut('sausage') ? 'cut' : all('prince').some(c => c.state === 'vain') ? 'floor' : !all('sausage').length ? 'nosausage' : 'hold' }
 else if (n === 7) { const d = all('drac')[0], l = good('lily'), s = d && d.state, mid = c => world(c, 0, 0)[0]; ok = !!d && whole(d) && seen(d) && s === 'squint' && all('lily').length === 2 && l.some(c => mid(c) < d.x) && l.some(c => mid(c) > d.x); why = ok ? 'sing' : !d ? 'nodrac' : cut('drac') || cut('lily') ? 'cut' : s === 'dark' ? 'dark' : s === 'hide' ? 'bright' : !all('lily').length ? 'nolily' : 'side' }
 else if (n === 9) { const f = all('sunflower'), fish = cs.some(c => c.kind === 'fish'); ok = !fish && good('sunflower').some(c => c.state === 'happy'); why = ok ? 'drink' : fish ? 'fish' : !f.length ? 'none' : cut('sunflower') ? 'cut' : cs.some(c => c.kind === 'jug' && c.state === 'empty') ? 'self' : 'dry' }
 else if (n === 10) { const f = all('feathers').length; ok = !f && all('canary').some(c => framed(world(c, 0, 0))); why = ok ? 'free' : f ? 'eaten' : !all('cage').length ? 'nobird' : all('cage').some(c => c.y === FLOOR - 21) ? 'perch' : cut('prince') || cut('cage') ? 'cut' : 'holding' }
 else { ok = false; why = '' }
 return [ok, why];
}
const SAY = {
 1: {odd: ['moon', 'What am I?']}, 2: {kiss: ['ida', 'Mwah!'], far: ['ida', 'Hello? Anyone?'], cut: ['ida', 'My face!'], none: ['boy', '...']}, 3: {5: ['kid', 'Five! I am five!'], cut: ['kid candleSmall', 'That candle is broken.'], '*': ['kid candleSmall', 'But I am not {}!']},
 4: {mouse: ['mouse', 'Squeak. More pizza!'], bite: ['pizza', 'Somebody had a bite!'], shape: ['pizza', 'Funny shape for a pizza.'], whole: ['pizza', 'Fresh from the oven.']},
 5: {dance: ['drac', 'At last, alone.'], extra: ['lily', 'And who dances with me?'], rival: ['rival', 'I am still here!'], nodrac: ['lily rival', 'Where did he go?'], nolily: ['drac', 'Nobody to dance with.'], cut: ['lily drac', 'Ouch!']},
 6: {up: ['grandma', 'Up at last!'], twohead: ['grandma', 'And still I sit.'], cats: ['grandma', 'One each. How cosy.'], cut: ['grandma', 'Something of me is missing.'], none: ['lamp', '...']},
 7: {sing: ['drac', 'La la laaa!'], nodrac: ['lily', 'Where did he go?'], cut: ['drac lily', 'Ouch!'], dark: ['drac', 'Who put out the light?'], bright: ['drac', 'Too bright! Too bright!'], nolily: ['drac', 'A solo, then.'], side: ['drac', 'It is lonely on my other side.']},
 8: {fed: ['dog', 'Mmpf!'], nodog: ['prince', 'Such a quiet house.'], cut: ['prince dog', 'Ouch!'], nosausage: ['dog', 'And what do we eat?'], hold: ['prince', 'Mine. All mine.'], floor: ['prince', 'Oops.']},
 9: {drink: ['sunflower', 'Aaah.'], fish: ['fish', 'My water!'], self: ['sunflower', 'Over here!'], dry: ['sunflower', 'Still thirsty.'], none: ['bowl jug', '...'], cut: ['sunflower', 'Ouch!']},
 10: {free: ['canary', 'Tweeeet!'], eaten: ['cat', 'Burp.', 'prince', 'My bird!'], nobird: ['prince plant', 'What bird?'], cut: ['prince', 'Ouch!'], perch: ['cage', 'Wobbly in here!'], holding: ['cage', 'Still in here!']}};
function says(n, why, cs, who) {
 const e = SAY[n] && (SAY[n][why] || SAY[n]['*']); if (!e) return []; const vis = cs.filter(c => visible(c) > (c.kind === 'candleSmall' || c.kind === 'canary' ? 8 : 25));
 for (const k of (who || e[0]).split(' ')) {
  let c = vis.filter(c => c.kind === k); if (why === 'cut') c = [...c.filter(x => x.clips.length), ...c]; if (why === 'extra') c.reverse(); if (why === 'fed') c = c.filter(x => x.state === 'happy'); if (n > 5 || k !== 'pizza') c = [...c.filter(upright), ...c.filter(x => !upright(x))];
  if (why === 'drink') c = c.filter(x => x.state === 'happy');
  if (c.length) { const r = k === 'pizza' ? c.flatMap(x => clip4(rim(x))) : clip4(rim(c[0])); let x = k === 'pizza' ? (Math.min(...r.map(p => p[0])) + Math.max(...r.map(p => p[0]))) / 2 : r.reduce((s, p) => s + p[0], 0) / r.length; if (why === 'kiss') { const i = vis.filter(c => c.kind === 'ida').map(c => world(c, 12, -45)[0]); x = i.reduce((a, b) => a + b, 0) / i.length } return [{x, y: Math.min(...r.map(p => p[1])) - 1 - (why === 'drink' ? 28 : 0), text: (who ? e[3] : e[1]).replace('{}', why)}] }
 }
 if (e[3] && who !== e[2]) return says(n, why, cs, e[2]);
 return [];
}
function verdict(n, cs, Ls) { const [ok, why] = judge(n, cs, Ls || []); return {ok, why, say: says(n, why, cs)} }
/** What is said while the moment lasts. */
function murmur(raw, mom) {
 const out = [];
 for (const c of mom) {
  const p = world(c, 0, c.kind === 'cat' ? -18 : -66);
  if (c.state === 'hiss' && framed(p) && !out.some(o => o.text === 'Hssss!')) out.push({x: p[0], y: p[1], text: 'Hssss!'});
  if (c.state === 'vain' && !out.length && framed(p) && raw.some(r => r.path === c.path && r.id === c.id && r.state === 'calm')) out.push({x: p[0], y: p[1], text: 'Hello, handsome.'});
 }
 return out;
}
/** Is there no press left that could still win? */
function hopeless(n, cs, left) {
 if (left <= 0) return true; if (n !== 10) return false;
 if (cs.some(c => c.kind === 'feathers')) return true;
 const pr = cs.filter(c => c.kind === 'prince' && whole(c) && c.state === 'calm'); if (!pr.length || !cs.some(c => c.kind === 'cage' && c.state === 'bird')) return true;
 const wins = L => judge(n, press(n, cs, L).settled, [L])[0];
 for (const c of pr) for (let d = 8; d <= 40; d += 2) for (const w of [0, 6, -6]) { const p = world(c, d, 0), q = world(c, d + w, -50), a = Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD; for (const s of [1, -1]) if (wins({x: p[0], y: p[1], a, s})) return false }
 for (let x = 0; x <= 100; x++) for (const s of [1, -1]) if (wins({x, y: 70, a: 90, s})) return false;
 return true;
}
root.World = {LEVELS, SHAPE, Z, FLOOR, SHELF, SPOUT, start, mirror, press, verdict, hopeless, murmur, edge, normal, hp, hpd, flipOf, world, middle, rim, shows, framed, visible, upright, whole, clip, clip4, hpback, to, back};
if (typeof module !== 'undefined') module.exports = root.World;
})(typeof window !== 'undefined' ? window : globalThis);
