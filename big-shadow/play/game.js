// Big Shadow: the candle, the wall, and what everybody makes of it.
(function () {
'use strict';
const $ = id => document.getElementById(id), cv = $('c'), Q = new URLSearchParams(location.search), TEST = Q.has('test'), ALL = PICS.pics, LAST = ALL.length, FIGS = PICS.figs, EYES = PICS.eyes;
const W = 200, H = 250, FOOT = 150, HEAD = 74, UNDER = 78, BAR = 60, CREAM = '#fff6e4', FONT = 'Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif';
const WALL = '#5c5262', LIT = '246,204,138', FLOOR = '#54423e', FLIT = '206,152,100', DARK = '#181122', RING = '#d8ad9a', RIM = '#fffaf0', NWALL = '#22346f', NFLOOR = '#0f1839', NTINT = '#1c2a5e', X0 = 5, X1 = 195, Z0 = 48, Z1 = 100, RUG = 46;
const LOOK = .35, STILL = 'plant cactus coat crown cheese ladder candle'.split(' ');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = t => 1 - Math.pow(1 - t, 3), inout = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, ease = (v, to, dt, s) => Math.abs(to - v) < .004 ? to : v + (to - v) * (1 - Math.exp(-dt / s));
const canvas = () => document.createElement('canvas');
let g = cv.getContext('2d'), k = 1.8, dpr = 1, clock = 0, dirty = true;
let n = 1, pic = ALL[0], state = 0, room = pic.states[0], phase = 'aim', act = null, moved = false, touched = false, keep = false, sheet = null, sheetAt = 0;
const candle = {n: 'candle', x: 100, z: 96}, edge = [0, 0, 0, 0], push = [0, 0, 0, 0];     // left, right, wall side, front
let cast = [], wall = [], live = true, share = 0, dim = 0, mood = 'calm';

// ---- progress and sound. seen[n] = endings found ("half:id"), won[n] = where the candle stood
const mem = {get(a) { try { return localStorage.getItem('big-shadow.' + a) } catch (e) { return null } }, set(a, v) { try { localStorage.setItem('big-shadow.' + a, v) } catch (e) {} }};
let seen = {}, won = {}; try { seen = JSON.parse(mem.get('seen')) || {}; won = JSON.parse(mem.get('won')) || {} } catch (e) {}
const ends = ALL.map(p => p.states.flatMap((s, i) => Object.keys(s.ends).filter(e => !s.ends[e].rare).map(e => i + ':' + e)));
const count = m => [(seen[m] || []).filter(e => ends[m - 1].includes(e)).length, ends[m - 1].length], granted = m => !!won[m], reached = () => { let m = 1; while (m < LAST && granted(m)) m++; return m };
let sound = mem.get('sound') !== 'off', ac = null;
function audio() { if (!sound || TEST) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch (e) { ac = null } return ac }
function tone(f, dur, vol, at = 0, type = 'sine', f2 = f) { const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur) }
const sfx = {look() { tone(420, .09, .11, 0, 'triangle', 640); tone(560, .1, .1, .1, 'triangle', 840) }, win() { tone(784, .5, .12); tone(1046, .9, .13, .1); tone(1568, 1, .07, .2) }, loss() { tone(330, .16, .14, 0, 'triangle', 290); tone(247, .3, .14, .15, 'triangle', 190) }, night() { tone(196, .9, .14, 0, 'sine', 147); tone(98, 1.1, .16, .05) }, tick() { tone(760, .04, .08, 0, 'triangle') }};
const buzz = ms => { if (navigator.vibrate) try { navigator.vibrate(ms) } catch (e) {} };

// ---- the figures: once as paths, one outline for the shadow, and pictures of them at the size of the stage
const figOf = (a, pose) => FIGS[a + '/' + pose] ? a + '/' + pose : a + '/calm', shapes = {};
const probe = canvas().getContext('2d');
/** The outline of an op as closed polygons, all the same way round, so that together they are one shape. */
function outline(o) {
 const ring = (x, y, a, b, t, m) => { const q = [], c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < m; i++) { const u = i / m * 6.28319, X = a * Math.cos(u), Y = b * Math.sin(u); q.push(x + X * c - Y * s, y + X * s + Y * c) } return q };
 if (o[0] === 'd') return [ring(o[2], o[3], o[4], o[5], o[6] || 0, clamp(Math.round(8 + 5 * Math.max(o[4], o[5])), 10, 36))]; if (o[0] === 'p') return [o.slice(2)];
 const r = o[2] / 2, p = []; for (let i = 3; i < o.length; i += 2) { const l = p.length; if (!l || Math.hypot(o[i] - p[l - 1][0], o[i + 1] - p[l - 1][1]) > .02) p.push([o[i], o[i + 1]]) } const e = p[p.length - 1], m = clamp(Math.round(8 + 6 * r), 8, 20), q = [ring(p[0][0], p[0][1], r, r, 0, m)]; if (p.length < 2) return q; q.push(ring(e[0], e[1], r, r, 0, m));
 const L = [], R = []; p.forEach(([x, y], i) => { const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l] }, u = i ? n(p[i - 1], p[i]) : n(p[0], p[1]), v = i < p.length - 1 ? n(p[i], p[i + 1]) : u, X = u[0] + v[0], Y = u[1] + v[1], h = Math.hypot(X, Y); if (h < 1.2) { q.push(ring(x, y, r, r, 0, m)); L.push(x + u[0] * r, y + u[1] * r, x + v[0] * r, y + v[1] * r); R.unshift(x - v[0] * r, y - v[1] * r, x - u[0] * r, y - u[1] * r) } else { const f = r * 2 / h / h; L.push(x + X * f, y + Y * f); R.unshift(x - X * f, y - Y * f) } }); q.push(L.concat(R)); return q;
}
function shape(key) {
 let s = shapes[key]; if (s) return s; const f = FIGS[key]; let x0 = 0, x1 = 0, y0 = 0, y1 = 0; const all = new Path2D(), parts = [];
 const ops = f.ops.map(o => {
  const p = new Path2D(), t = o[0]; for (const q of outline(o)) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, turn = 0; const l = q.length; for (let i = 0; i < l; i += 2) { a = Math.min(a, q[i]); b = Math.max(b, q[i]); c = Math.min(c, q[i + 1]); d = Math.max(d, q[i + 1]); turn += q[i] * q[(i + 3) % l] - q[(i + 2) % l] * q[i + 1] } x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, c); y1 = Math.max(y1, d); parts.push({q, turn, big: (b - a) * (d - c)}) }
  if (t === 'd') { p.ellipse(o[2], o[3], Math.max(.01, o[4]), Math.max(.01, o[5]), o[6] || 0, 0, 7); return {c: o[1], p} }
  for (let i = t === 'p' ? 2 : 3; i < o.length; i += 2) p.lineTo(o[i], o[i + 1]); if (t === 'p') { p.closePath(); return {c: o[1], p} } return {c: o[1], w: o[2], p};
 });
 // what lies inside the rest (eyes, buttons, stripes) isn't needed for a shadow
 parts.sort((a, b) => b.big - a.big); for (const {q, turn} of parts) { const l = q.length; let out = false; for (let i = 0; i < l && !out; i += 2) out = !probe.isPointInPath(all, q[i], q[i + 1]) || !probe.isPointInPath(all, (q[i] + q[(i + 2) % l]) / 2, (q[i + 1] + q[(i + 3) % l]) / 2); if (!out) continue; for (let j = 0; j < l; j += 2) { const i = turn > 0 ? j : l - 2 - j; j ? all.lineTo(q[i], q[i + 1]) : all.moveTo(q[i], q[i + 1]) } all.closePath() }
 return shapes[key] = {key, w: f.w, h: f.h, ops, all, x0, x1, y0, y1};
}
const paint = (q, ops) => { q.lineCap = q.lineJoin = 'round'; for (const o of ops) if (o.w) { q.strokeStyle = o.c; q.lineWidth = o.w; q.stroke(o.p) } else { q.fillStyle = o.c; q.fill(o.p) } };
let pictures = new Map();
/** night 0 or 1. The warm light and the blue of the night are already in the picture. */
function picture(a, pose, night) {
 const key = figOf(a, pose), id = key + night; let s = pictures.get(id); if (s) return s; const f = shape(key), z = k * dpr, c = canvas(), pad = 2; c.width = Math.ceil((f.x1 - f.x0) * z) + 2 * pad; c.height = Math.ceil((f.y1 - f.y0) * z) + 2 * pad; const q = c.getContext('2d'), lies = pose === 'asleep' || pose === 'full';
 q.setTransform(z, 0, 0, z, pad - f.x0 * z, pad - f.y0 * z); paint(q, a === 'candle' ? f.ops.filter(o => !flame(o)) : f.ops); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = night ? a === 'candle' ? .35 : lies ? .35 : .62 : a === 'candle' ? 0 : a === 'ladder' ? .5 : .12; q.fillStyle = night ? NTINT : '#fad6a8'; q.fillRect(0, 0, c.width, c.height);
 s = {c, x: f.x0 - pad / z, y: f.y0 - pad / z, w: c.width / z, h: c.height / z}; pictures.set(id, s); return s;
}
const flame = o => o.c === '#f59a2d' || o.c === '#ffe58a';
let haloW = null, haloF = null, layers = null;
function halo(rgb) { const c = canvas(); c.width = c.height = 256; const q = c.getContext('2d'), r = q.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.1, `rgba(${rgb},1)`); r.addColorStop(.3, `rgba(${rgb},.87)`); r.addColorStop(.55, `rgba(${rgb},.5)`); r.addColorStop(.8, `rgba(${rgb},.14)`); r.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = r; q.fillRect(0, 0, 256, 256); return c }
/** S = the shadows, T = one outline, R = all outlines, C = figures that stand in front of the wall. As big as the wall, made once. */
function prepare() { pictures = new Map(); haloW = haloW || halo(LIT); haloF = haloF || halo(FLIT); layers = layers || Object.fromEntries(['S', 'T', 'R', 'C'].map(a => [a, canvas().getContext('2d')])); for (const a in layers) { layers[a].canvas.width = Math.round(W * k * dpr); layers[a].canvas.height = Math.round(FOOT * k * dpr) } used.fill(0); front.fill(0) }

// ---- who stands where. Everybody goes from (x,z,lift) to (X,Z,L) between `at` and `at + dur`
function actor(name, at) { return {n: name, x: at[0], z: at[1], lift: 0, a: 1, w: at[2], h: at[3], pose: 'calm', face: 1, sx: 0, sz: 0, sl: 0, sa: 1, X: at[0], Z: at[1], L: 0, A: 1, at: -9, dur: 0, delay: 0, step: 0, going: 'calm', P: 'calm', F: 1, pop: -9, near: 0, gone: false} }
function setting(p, st) { const s = p.states[st], o = {}; for (const a in s.things) o[a] = {x: s.things[a][0], z: s.things[a][1], w: s.things[a][2], h: s.things[a][3], pose: s.pose[a] || 'calm', face: s.face[a] || 1}; if (p.baby) o.baby = {x: 160, z: 100, w: 24, h: 24, pose: s.pose.baby || 'calm', face: s.face.baby || 1}; return o }
/** Everybody to their places in this half; from where they are now, if they are here. */
function stand(quick) {
 const o = setting(pic, state), old = cast; cast = []; for (const a in o) { const t = o[a], was = !quick && old.find(q => q.n === a && q.a > .3); let c = was; if (!c) { c = actor(a, [t.x, t.z, t.w, t.h]); if (!quick) c.a = 0 } c.gone = false; cast.push(c); send(c, t.x, t.z, 0, 1, t.pose, t.face, quick ? 0 : .34, true); if (quick) { c.pose = t.pose; c.face = t.face } }
}
function send(c, x, z, lift, a, pose, face, dur, back) {
 const far = Math.hypot(x - c.x, z - c.z, lift - c.lift); c.sx = c.x; c.sz = c.z; c.sl = c.lift; c.sa = c.a; c.X = x; c.Z = z; c.L = lift; c.A = a; c.P = pose; c.F = face; c.at = clock; c.step = back ? 0 : STILL.includes(c.n) ? 0 : Math.max(1, Math.round(far / 13));
 if (calm.matches) { c.x = x; c.z = z; c.lift = lift; c.pose = pose; c.face = face; c.a = c.sa = back && c.a >= 1 && far < 1 ? 1 : 0; c.sx = x; c.sz = z; c.sl = lift; c.dur = .18; c.step = 0; if (!a) c.a = c.sa = 1; else if (far < 1.5 && !back) { c.a = 1; arrive(c) } return }
 c.dur = far < 1.5 && a === c.a ? 0 : dur === undefined ? clamp(.3 + far / (pose === 'run' ? 170 : 105), .4, .9) : dur; if (!c.dur) { c.x = x; c.z = z; c.lift = lift; c.a = a; arrive(c); return }
 c.pose = back ? pose : pose === 'run' ? 'run' : c.pose === 'asleep' ? 'calm' : c.pose; c.face = back ? face : Math.abs(x - c.sx) > 4 ? x > c.sx ? 1 : -1 : face;
}
function arrive(c) { c.dur = 0; if (c.pose !== c.P) c.pop = clock; c.pose = c.P; c.face = c.F }
function walk() {
 for (const c of cast) if (c.dur) { const t = clamp((clock - c.at) / c.dur, 0, 1), q = inout(t); c.x = c.sx + (c.X - c.sx) * q; c.z = c.sz + (c.Z - c.sz) * q; c.lift = c.sl + (c.L - c.sl) * q; c.a = c.A ? c.sa + (1 - c.sa) * Math.min(1, t * 2) : c.gone === 'walk' ? 1 - clamp(t * 5 - 4, 0, 1) : 1 - t; if (t >= 1) { c.a = c.A; arrive(c) } }
}
const still = () => cast.every(c => !c.dur);

// ---- the wall. Live: it follows the candle. After a look it stays as they saw it
function cast_(name, X, w, h, face, pose, to) { let q = wall.find(q => q.n === name); if (!q) wall.push(q = {n: name, f: to}); q.X = X; q.w = w; q.h = h; q.face = face; q.pose = pose; q.on = true; q.to = to; return q }
function cover(sh) { share = RULE.share(sh); const T = share < RULE.NIGHT ? RULE.touching(sh, pic, state) : {}; for (const q of wall) q.on = false; for (const s of sh) { const c = setNow[s[0]]; cast_(s[0], s[1], s[2], s[3], c.face, c.pose, RULE.counts(sh, s[0]) ? 1 : .45).joined = !!T[s[0]] } for (let i = wall.length; i--;) if (!wall[i].on) wall.splice(i, 1) }
let setNow = {}, lx = -1, lz = -1;
const sway = () => n === 1 && !touched && phase === 'aim' && !(seen[1] || []).length && !calm.matches ? Math.sin(Math.max(0, clock - .5) * 1.7) * 13 : 0;
function look() { const x = clamp(candle.x + sway(), X0, X1); if (!live || (x === lx && candle.z === lz)) return; lx = x; lz = candle.z; cover(RULE.shadows(pic, state, x, candle.z)); dirty = true }
/** Where the room has really changed, the wall shows those who are there now. */
function relook() { const sh = [], cz = candle.z; for (const c of cast) if (c.n !== 'baby' && c.a > .5 && cz > c.z + 4) { const s = cz / (cz - c.z), X = candle.x + (c.x - candle.x) * s; if (X + c.w * s / 2 > 0 && X - c.w * s / 2 < W) sh.push([c.n, X, c.w * s, c.h * s]) } share = Math.min(share, RULE.share(sh)); for (const q of wall) q.on = false; for (const s of sh) { const c = cast.find(q => q.n === s[0]); cast_(s[0], s[1], s[2], s[3], c.face, c.P === 'run' || c.pose === 'run' ? 'calm' : c.pose, 1) } for (let i = wall.length; i--;) if (!wall[i].on) wall.splice(i, 1) }
/** After a win the shadows slide the last few units: noses, crown and hair sit properly. */
function settle() {
 const at = a => wall.find(q => q.n === a), pair = PICS.slide[pic.id + '.' + state], on = PICS.pairs[pic.id]; for (const q of wall) { q.from = q.X; q.goal = q.X }
 if (pair) { const l = at(pair[0]), r = at(pair[1]); if (l && r) { const c = Math.min(W - r.w, Math.max(l.w, (l.X + r.X) / 2)); l.goal = c - l.w / 2 + .7; r.goal = c + r.w / 2 - .7; l.face = 1; r.face = -1 } }
 for (const a in on || {}) { const q = at(a), to = at(on[a][0]); if (q && to) q.goal = to.X + on[a][1] * to.w }
}

// ---- drawing
const put3 = (q, z, x, y, sx, sy) => q.setTransform(z * sx, 0, 0, z * sy, z * x, z * y);
// only the part of a layer that has something on it is wiped and copied: [left, top, width, height] in pixels
const used = [0, 0, 0, 0], one = [0, 0, 0, 0], front = [0, 0, 0, 0];
function part(b, z, x0, y0, x1, y1) { const c = layers.S.canvas, l = clamp(Math.floor(x0 * z), 0, c.width), t = clamp(Math.floor(y0 * z), 0, c.height); b[0] = l; b[1] = t; b[2] = clamp(Math.ceil(x1 * z), l, c.width) - l; b[3] = clamp(Math.ceil(y1 * z), t, c.height) - t }
const wipe = (q, b) => { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(b[0], b[1], b[2], b[3]) }, copy = (q, from, b) => { if (b[2] && b[3]) q.drawImage(from.canvas, b[0], b[1], b[2], b[3], b[0], b[1], b[2], b[3]) };
function shadowsOn(z) {
 const {S, T, R} = layers; wipe(S, used); wipe(R, used); let x0 = 1e9, x1 = -1e9, top = FOOT; for (const q of wall) { x0 = Math.min(x0, q.X - q.w / 2 - 3); x1 = Math.max(x1, q.X + q.w / 2 + 3); top = Math.min(top, FOOT - q.h - 3) } if (wall.length) part(used, z, x0, top, x1, FOOT); else used.fill(0); S.fillStyle = DARK;
 for (const q of wall) { const f = shape(figOf(q.n, q.pose)); put3(S, z, q.X, FOOT, q.w / f.w * q.face, q.h / f.h); S.globalAlpha = .72 * q.f; S.fill(f.all) }
 // the outline of each stays visible in the others, and on whoever stands in front of it
 let ring = false;
 for (const q of wall) {
  let need = false; for (const o of wall) if (o !== q && Math.abs(o.X - q.X) < (o.w + q.w) / 2) need = true; if (!need) for (const c of cast) if (c.z - c.h - c.lift < 0 && Math.abs(c.x - q.X) < (c.w + q.w) / 2) need = true; if (!need) continue;
  const f = shape(figOf(q.n, q.pose)), s = q.h / f.h; ring = true; part(one, z, q.X - q.w / 2 - 3, FOOT - q.h - 3, q.X + q.w / 2 + 3, FOOT); wipe(T, one); put3(T, z, q.X, FOOT, q.w / f.w * q.face, s); T.lineJoin = 'round'; T.strokeStyle = RING; T.lineWidth = 1.7 / s; T.stroke(f.all); T.globalCompositeOperation = 'destination-out'; T.fill(f.all); R.globalAlpha = q.f; copy(R, T, one);
 }
 S.setTransform(1, 0, 0, 1, 0, 0); if (ring) { S.globalCompositeOperation = 'source-atop'; S.globalAlpha = .7; copy(S, R, used) }
 // shadows that touch get one rim round the two of them, so you see it before you let go
 S.setTransform(1, 0, 0, 1, 0, 0); S.globalCompositeOperation = 'destination-over'; S.globalAlpha = 1; for (const q of wall) if (q.joined) { const f = shape(figOf(q.n, q.pose)), s = q.h / f.h; part(one, z, q.X - q.w / 2 - 3, FOOT - q.h - 3, q.X + q.w / 2 + 3, FOOT); wipe(T, one); put3(T, z, q.X, FOOT, q.w / f.w * q.face, s); T.lineJoin = 'round'; T.strokeStyle = RIM; T.lineWidth = 2.8 / s; T.stroke(f.all); T.globalCompositeOperation = 'destination-out'; T.fill(f.all); copy(S, T, one) } S.globalCompositeOperation = 'source-over'; return ring;
}
const hop = c => { if (calm.matches || STILL.includes(c.n) || c.pose === 'asleep' || c.pose === 'full') return 0; if (act && !act.said && clock - act.at < .3) return Math.sin(Math.PI * clamp((clock - act.at) / .28, 0, 1)) * 3.2; if (c.dur && c.step) return Math.abs(Math.sin(Math.PI * c.step * (clock - c.at) / c.dur)) * 2; return 0 };
function who(q, c, z, d) {
 const up = c.lift + hop(c), p = clamp((clock - c.pop) / .22, 0, 1), sq = p < 1 && !calm.matches ? 1 - .16 * Math.sin(Math.PI * p) * (1 - p) * 1.6 : 1; put3(q, z, c.x, FOOT + c.z - up, c.face * (2 - sq), sq);
 for (let i = 0; i < 2; i++) { const a = i ? d : 1; if (a <= 0) continue; const s = picture(c.n, c.pose, i); q.globalAlpha = c.a * a; q.drawImage(s.c, s.x, s.y, s.w, s.h) }
 const e = EYES[c.n], lies = c.pose === 'asleep' || c.pose === 'full', b = clamp((d - .12) / .45, 0, 1);
 if (e && b > 0 && !lies) { const f = FIGS[figOf(c.n, c.pose)], x = c.x + e[0] * f.w * c.face, y = FOOT + c.z - up - e[1] * f.h; put3(q, z, x, y, 1, 1); q.globalAlpha = c.a * b; for (let i = -1; i < 2; i += 2) { q.fillStyle = '#fff6dc'; q.beginPath(); q.ellipse(i * 2.4, 0, 2, 2.3, 0, 0, 7); q.fill(); q.fillStyle = '#0c1024'; q.beginPath(); q.arc(i * 2.4 + .75 * c.face, .2, 1, 0, 7); q.fill() } }
 q.globalAlpha = 1;
}
function windowOn(z, d, a) {
 const m = mood; g.save(); g.globalAlpha = a; g.setTransform(z, 0, 0, z, 0, 0); const [x, y, w, h] = pic.window, l = x - w / 2, t = y - h, dark = d > .6; g.fillStyle = dark ? '#1c2a55' : '#a8794f'; g.fillRect(l - 2.2, t - 2.2, w + 4.4, h + 4.4); g.fillStyle = dark ? '#0c1430' : m === 'empty' || m === 'shut' ? '#31406e' : '#e8b45a'; g.fillRect(l, t, w, h);
 if (m === 'shut') for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2a3a70' : '#33468a'; g.fillRect(l + i * w / 8, t, w / 8 + .1, h) }
 else if (m !== 'empty') { g.beginPath(); g.rect(l, t, w, h); g.clip(); const f = FIGS[figOf('leo', m)]; for (let i = 0; i < 2; i++) { const s = picture('leo', m, i); if (i && d <= 0) continue; put3(g, z, x, y - 28 + f.h, -1, 1); g.globalAlpha = a * (i ? d : 1); g.drawImage(s.c, s.x, s.y, s.w, s.h) } if (d > .5) { put3(g, z, x - 1.6, y - 28 + f.h * .18, 1, 1); g.globalAlpha = a * (d - .5) * 2; for (let i = -1; i < 2; i += 2) { g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(i * 2.4, 0, 2, 2.3, 0, 0, 7); g.fill(); g.fillStyle = '#0c1024'; g.beginPath(); g.arc(i * 2.4 - .75, .2, 1, 0, 7); g.fill() } } }
 g.restore(); g.save(); g.globalAlpha = a; g.setTransform(z, 0, 0, z, 0, 0); g.fillStyle = dark ? '#24346a' : '#c4935f'; g.fillRect(l - 3.5, y, w + 7, 2.4); g.restore();
}
const order = []; const byZ = (a, b) => a.z - b.z || (a.dur ? 1 : 0) - (b.dur ? 1 : 0);
function scene(shift) {
 const z = k * dpr, d = dim, cx = clamp(candle.x + sway(), X0, X1), cz = candle.z; g.setTransform(z, 0, 0, z, z * shift, 0); g.globalAlpha = 1; const ring = shadowsOn(z), base = () => g.setTransform(z, 0, 0, z, z * shift, 0);
 // floor, rug, light, wall
 g.fillStyle = FLOOR; g.fillRect(0, FOOT, W, H - FOOT); g.drawImage(haloF, cx - 126, FOOT + cz - 126, 252, 252);
 g.fillStyle = 'rgba(112,28,52,.44)'; g.fillRect(3, FOOT + RUG, W - 6, H); g.fillStyle = 'rgba(255,214,160,.2)'; g.fillRect(3, FOOT + RUG + 3.5, W - 6, 2.2); g.fillRect(3, FOOT + RUG + 8, W - 6, 1.2); g.fillRect(3, H - 8, W - 6, 2.2);
 if (d) { g.globalAlpha = d * .9; g.fillStyle = NFLOOR; g.fillRect(0, FOOT, W, H - FOOT); g.globalAlpha = 1 }
 g.fillStyle = `rgb(255,226,160)`; for (let i = 0; i < 4; i++) if (edge[i] > .01) { g.globalAlpha = edge[i] * .85; if (i < 2) g.fillRect(i ? W - 3.8 : 2.4, FOOT + RUG, 1.4, H); else g.fillRect(3, i === 2 ? FOOT + RUG - .7 : H - 1.6, W - 6, 1.6) } g.globalAlpha = 1;
 g.save(); g.beginPath(); g.rect(0, 0, W, FOOT); g.clip(); g.fillStyle = WALL; g.fillRect(0, 0, W, FOOT); const r = (140 + cz) * .7; g.drawImage(haloW, cx - r, 82 - r, 2 * r, 2 * r); if (d) { g.globalAlpha = d; g.fillStyle = NWALL; g.fillRect(0, 0, W, FOOT) } g.globalAlpha = 1; g.restore();
 if (pic.window && !state) windowOn(z, d, 1); g.setTransform(1, 0, 0, 1, 0, 0);
 g.globalAlpha = 1; copy(g, layers.S, used); g.globalAlpha = 1; if (pic.window && !state) windowOn(z, d, .6); base();
 g.fillStyle = d > .6 ? '#0b1230' : '#3f3038'; g.fillRect(0, FOOT - .4, W, 1.2);
 // what stands nearer to you than the candle throws its shadow towards you
 g.fillStyle = '#281620'; for (const c of cast) if (c.near > .01 && c.n !== 'baby') { let dx = c.x - cx, dz = Math.max(4, c.z - cz + 6); const l = Math.hypot(dx, dz), len = clamp(c.h * .75, 9, 26); dx /= l; dz /= l; const f = shape(figOf(c.n, c.pose)), s = -z * len / f.h; g.globalAlpha = .4 * c.near * c.a * (1 - d * .4); g.setTransform(z * c.face, 0, s * dx, s * dz, z * (c.x + shift), z * (FOOT + c.z - 1)); g.fill(f.all) } base();
 order.length = 0; for (const c of cast) order.push(c); candle.x_ = cx; order.push(candle); order.sort(byZ);
 for (const c of order) if (c !== candle) { if (c.lift < 30 && c.n !== 'baby') { base(); g.globalAlpha = (d ? .55 : .75) * c.a * (1 - c.lift / 30); g.fillStyle = d > .6 ? '#080e24' : '#3a2830'; g.beginPath(); g.ellipse(c.x, FOOT + c.z - .2, FIGS[figOf(c.n, c.pose)].w * .42, 1.5, 0, 0, 7); g.fill() } who(g, c, z, d) } else light(z, cx, cz, d);
 // whoever stands in front of the wall lets the shadows behind show through
 let x0 = 1e9, x1 = -1e9, top = FOOT; for (const c of cast) { const f = shape(figOf(c.n, c.pose)), y = FOOT + c.z - c.lift + f.y0 - 5; if (y < FOOT) { top = Math.min(top, y); const m = Math.max(-f.x0, f.x1) + 3; x0 = Math.min(x0, c.x - m); x1 = Math.max(x1, c.x + m) } }
 if (top < FOOT && wall.length) { const C = layers.C; wipe(C, front); part(front, z, x0, top, x1, FOOT); for (const c of order) if (c !== candle && FOOT + c.z - c.lift + shape(figOf(c.n, c.pose)).y0 - 5 < FOOT) who(C, c, z, d); C.setTransform(1, 0, 0, 1, 0, 0); C.globalCompositeOperation = 'source-atop'; C.globalAlpha = .22 * (1 - d); copy(C, layers.S, front); if (ring) { C.globalAlpha = .6 * (1 - d); copy(C, layers.R, front) } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; copy(g, C, front) }
 base(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (const c of cast) if ((c.pose === 'asleep' || c.pose === 'full') && !c.dur && c.a > .5) { const f = FIGS[figOf(c.n, c.pose)], s = c.n === 'baby' ? -1 : 1; g.fillStyle = d > .6 ? '#a9b8ee' : '#2f1d2b'; for (let i = 0; i < 3; i++) { g.font = `700 ${6 + i * 1.8}px ${FONT}`; g.globalAlpha = calm.matches ? .9 : .72 + .22 * Math.sin(clock * 2.2 - i * .9); g.fillText('z', c.x + s * (7 * c.face + i * 4.2 * c.face), FOOT + c.z - f.h - 2 - i * 6) } } g.globalAlpha = 1;
}
function light(z, x, zz, d) {
 g.setTransform(z, 0, 0, z, 0, 0); g.globalAlpha = .75; g.fillStyle = '#3a2830'; g.beginPath(); g.ellipse(x, FOOT + zz - .2, 4.6, 1.5, 0, 0, 7); g.fill(); if (d) { g.globalAlpha = .5 * d; g.drawImage(haloF, x - 24, FOOT + zz - 18 - 24, 48, 48) }
 put3(g, z, x, FOOT + zz, 1, 1); for (let i = 0; i < 2; i++) { g.globalAlpha = i ? d : 1; if (i && !d) continue; const s = picture('candle', 'calm', i); g.drawImage(s.c, s.x, s.y, s.w, s.h) } g.globalAlpha = 1;
 const f = 1 - .42 * d, w = calm.matches ? 0 : Math.sin(clock * 9) * .05 + Math.sin(clock * 23) * .03; g.translate(0, -16); g.scale(f * (1 - w), f * (1 + w)); g.translate(0, 16); for (const o of shape('candle/calm').ops) if (flame(o)) { g.fillStyle = o.c; g.fill(o.p) }
}
function draw() {
 if (!$('pages').hidden) return; dirty = false; const s = sheet && !calm.matches ? out(clamp((clock - sheetAt) / .42, 0, 1)) : 1; scene(0); if (s < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const w = cv.width; g.drawImage(cv, w * (1 - s), 0); g.drawImage(sheet, -w * s, 0); dirty = true } else sheet = null;
}

// ---- the course of a picture
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s };
function caption(s, help) { put('cap', s); const c = $('cap'); c.className = help ? 'help' : ''; for (let f = help ? 17 : 18; f > 12; f--) { c.style.fontSize = f + 'px'; if (c.offsetHeight + $('tally').offsetHeight <= UNDER - 6) break } }
function panel() {
 const said = act && act.said, win = said && act.win, on = said && act.goes, done = said && !on, [a, b] = count(n), wide = $('app').clientWidth, half = state > 0 && !win && (done || phase === 'aim'); $('app').className = win ? 'won' : '';
 $('again').hidden = !done; $('again').className = win ? 'quiet' : 'big'; put('again', win ? 'Try something else' : 'Again'); $('next').hidden = !win; $('first').hidden = !half; $('pics').hidden = win || !granted(1) || (half && (done || wide < 350)); $('gap').hidden = !!done; $('mute').hidden = !!win && wide < 460;
 put('num', `${n} of ${LAST}`); put('tally', on ? 'It goes on.' : a ? (win ? 'Granted. ' : '') + `${a} of ${b} endings` : '');
 if (phase === 'aim' && !keep) { const h = n === 1 && !(seen[1] || []).length ? moved ? 'Let go and everybody looks at the wall.' : 'Drag the candle.' : ''; caption(h, true) } else caption($('cap').textContent, false);
}
function fit() { const h = $('wish'); for (let s = 24; s > 14; s--) { h.style.fontSize = s + 'px'; if (h.offsetHeight + $('num').offsetHeight <= HEAD - 14) break } }
// the drawings that may be needed soon are made one a frame, so that nothing stops when the night comes or somebody pulls a face
let soon = [], best = 2, slow = 0;
function warm() { soon = []; for (const c of cast) soon.push([c.n, c.pose, 1]); for (const e of Object.values(room.ends)) { for (const a in e.after) for (const i of [0, 1]) { soon.push([a, e.after[a].pose || 'calm', i]); if (Math.abs(e.after[a].x - (setNow[a] || 0).x) > 4) soon.push([a, 'calm', i]) } if (e.window && e.window !== 'empty' && e.window !== 'shut') soon.push(['leo', e.window, 0]) } }
function begin(quick) { room = pic.states[state]; setNow = setting(pic, state); phase = 'aim'; act = null; mood = 'calm'; live = true; lx = -1; for (const q of wall) q.goal = undefined; stand(quick); look(); if (quick) { for (const q of wall) q.f = q.to; dim = darkness(); for (const c of cast) c.near = c.z >= candle.z - 4 ? 1 : 0 } warm(); dirty = true }
function start(m, st = 0) {
 m = clamp(m | 0 || 1, 1, LAST); const shown = $('pages').hidden, same = m === n && cast.length && shown, el = document.activeElement, focus = el && el.closest && el.closest('footer,#pages') && keyed; $('pages').hidden = true;
 if (!same && cast.length && shown) { sheet = sheet || canvas(); sheet.width = cv.width; sheet.height = cv.height; sheet.getContext('2d').drawImage(cv, 0, 0); sheetAt = clock } else sheet = null;
 n = m; pic = ALL[n - 1]; state = clamp(st | 0, 0, pic.states.length - 1); keep = moved = false; hand = null; if (!same) { candle.x = 100; candle.z = 96; wall.length = 0 } begin(!same); put('wish', pic.wish); mem.set('level', n); mem.set('half', state); panel(); fit(); if (focus) $('stage').focus({preventScroll: true});
}
function again() { if (!act || !act.said) return; if (act.goes) return onward(); const f = keyed; keep = moved = false; begin(false); panel(); if (f) $('stage').focus({preventScroll: true}) }
function onward() { state = act.goes; mem.set('half', state); keep = true; moved = false; begin(false); panel() }
/** The finger is off the candle: everybody looks. */
function go() {
 if (phase !== 'aim') return false; touched = true; lx = -1; look(); for (const c of cast) if (c.dur) { c.x = c.X; c.z = c.Z; c.lift = c.L; c.a = c.A; arrive(c) }
 const id = RULE.look(pic, state, candle.x, candle.z), e = room.ends[id]; act = {id, end: e, at: clock, said: false, win: e.next === 'win', goes: typeof e.next === 'number' ? e.next : 0, doneAt: 0, keys: keyed}; phase = 'play'; live = false; keep = false; hand = null; cv.classList.remove('held'); push.fill(0); sfx.look(); buzz(8); caption(''); panel(); dirty = true; return true;
}
function say() {
 const {end, id, win} = act, key = state + ':' + id; act.said = true; const fresh = !(seen[n] = seen[n] || []).includes(key); if (fresh) { seen[n].push(key); mem.set('seen', JSON.stringify(seen)) }
 if (win) { won[n] = [Math.round(candle.x * 10) / 10, Math.round(candle.z * 10) / 10, state]; mem.set('won', JSON.stringify(won)); mem.set('half', state) }
 caption(end.cap); if (win) settle(); if (end.window) mood = end.window; const o = end.after || {};
 for (const a in o) {
  const t = o[a]; let c = cast.find(q => q.n === a); if (!c) { const f = FIGS[figOf(a, 'calm')]; c = actor(a, [150, 2, f.w, f.h]); if (pic.window) c.lift = 74 + 2; c.face = c.F = t.face || 1; cast.push(c) }
  let x = Array.isArray(t.x) ? candle.x + (candle.x < 175 ? t.x[1] : -t.x[1]) : t.x === undefined ? c.X : t.x, z = Array.isArray(t.z) ? candle.z + t.z[1] : t.z === undefined ? c.Z : t.z;
  if (t.gone) { const under = Object.values(o).some(q => q !== t && typeof q.x === 'number' && Math.hypot(q.x - c.x, (q.z || c.z) - c.z) < 14), leave = !STILL.includes(a) && !under; c.gone = leave ? 'walk' : 'fade'; send(c, leave ? c.x > W / 2 ? W + c.w : -c.w : c.x, c.z, 0, 0, c.pose, c.face, leave ? .9 : .5); continue }
  send(c, x, z, t.lift || 0, 1, t.pose || c.P, t.face || c.F);
 }
 win ? sfx.win() : share >= RULE.NIGHT ? sfx.night() : sfx.loss(); panel(); if (fresh && !end.rare) { $('tally').classList.remove('new'); void $('tally').offsetWidth; $('tally').classList.add('new') } if (act.keys && !act.goes) $(win ? 'next' : 'again').focus({preventScroll: true});
}
const darkness = () => share >= RULE.NIGHT ? 1 : share <= .25 ? 0 : (share - .25) / (RULE.NIGHT - .25) * .55;
function step(dt) {
 clock += dt; look(); walk(); if (act && act.said && act.end.moved) relook();
 if (phase === 'play') { const t = clock - act.at; if (!act.said) { if (t >= LOOK) say() } else if (still() && t > LOOK + .45) { phase = 'done'; act.doneAt = clock } } else if (phase === 'done' && act.goes && clock - act.doneAt >= 1.2) onward();
 if (act && act.said && act.win) { const q = calm.matches ? 1 : inout(clamp((clock - act.at - LOOK) / .4, 0, 1)); for (const w of wall) if (w.goal !== undefined) w.X = w.from + (w.goal - w.from) * q }
 let to = darkness(); if (act && act.said && to < 1) to *= .4; const was = dim; dim = ease(dim, to, dt, .05); if (dim !== was) dirty = true; for (const q of wall) if (q.f !== q.to) { q.f = ease(q.f, q.to, dt, .05); dirty = true }
 for (let i = 0; i < 4; i++) if (edge[i] !== push[i]) { edge[i] = ease(edge[i], push[i], dt, .06); dirty = true } for (const c of cast) { const v = c.z >= candle.z - 4 ? 1 : 0; if (c.near !== v) { c.near = ease(c.near, v, dt, .04); dirty = true } }
 if (phase === 'play' || !still() || sheet || (act && clock - act.at < 1.6)) dirty = true;
}

// ---- the finger moves the candle by as much as it moves itself, from anywhere on the stage
let hand = null, keyed = false; addEventListener('keydown', () => { keyed = true }, true); addEventListener('pointerdown', () => { keyed = false }, true);
function shove(dx, dz) { const x = candle.x + dx, z = candle.z + dz; candle.x = clamp(x, X0, X1); candle.z = clamp(z, Z0, Z1); push[0] = x < X0 ? 1 : 0; push[1] = x > X1 ? 1 : 0; push[2] = z < Z0 ? 1 : 0; push[3] = z > Z1 ? 1 : 0; dirty = true }
cv.addEventListener('pointerdown', e => {
 audio(); if (hand || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (act) { if (!act.said || act.win || clock - act.at < .6) return; again() } if (phase !== 'aim') return;
 if (!touched) { candle.x = clamp(candle.x + sway(), X0, X1); touched = true } try { cv.setPointerCapture(e.pointerId) } catch (x) {} hand = {id: e.pointerId, x: e.clientX, y: e.clientY, went: false}; cv.classList.add('held');
});
cv.addEventListener('pointermove', e => {
 if (!hand || hand.id !== e.pointerId || phase !== 'aim') return; const dx = e.clientX - hand.x, dy = e.clientY - hand.y; if (!hand.went) { if (Math.hypot(dx, dy) < 4) return; hand.went = true; if (!moved || keep) { moved = true; keep = false; panel() } } hand.x = e.clientX; hand.y = e.clientY; shove(dx / k, dy / k);
});
function lift(e, lost) { if (!hand || hand.id !== e.pointerId) return; const h = hand; hand = null; cv.classList.remove('held'); push.fill(0); if (h.went && !lost) go() }
cv.addEventListener('pointerup', e => lift(e)); cv.addEventListener('pointercancel', e => lift(e, true)); $('stage').addEventListener('touchmove', e => e.preventDefault(), {passive: false});
const ARROWS = {ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -2], ArrowDown: [0, 2]}; let idle = 0;
addEventListener('keydown', e => {
 if (e.metaKey || e.ctrlKey || e.altKey) return; if (!$('pages').hidden) { if (e.key === 'Escape') closePages(); return } const a = ARROWS[e.key], b = document.activeElement, button = b && b.tagName === 'BUTTON';
 if (a) { e.preventDefault(); if (act && act.said && !act.win && clock - act.at > .6) again(); if (phase !== 'aim') return; if (!touched) { candle.x = clamp(candle.x + sway(), X0, X1); touched = true } if (!moved || keep) { moved = true; keep = false; panel() } if (button) $('stage').focus({preventScroll: true}); shove(...a); clearTimeout(idle); idle = setTimeout(() => { push.fill(0); dirty = true }, 200) }
 else if ((e.key === 'Enter' || e.key === ' ') && !button) { e.preventDefault(); if (!e.repeat && phase === 'aim') go() }
});

// ---- the page of pictures, also the end
let backTo = 'aim';
function pages() {
 if ($('pages').hidden) backTo = phase; const box = $('nine'), px = Math.floor(Math.min(innerWidth - 24, (innerHeight - 208) / 3 * W / H * 3 + 16, 620)), now = {n, pic, state, room, cast, wall, live, share, dim, mood, act, x: candle.x, z: candle.z, setNow, phase, touched}, c = px / 3 * Math.min(2, devicePixelRatio || 1); box.style.maxWidth = px + 'px'; box.textContent = ''; put('head', 'Big Shadow'); sheet = null; touched = true;
 ALL.forEach((p, i) => {
  const m = i + 1, open = m <= reached() || won[m], b = document.createElement('button'), [x, y] = count(m); b.id = 'pic-' + m; b.disabled = !open; b.setAttribute('aria-label', open ? `${m}, ${p.title}, ${x} of ${y} endings` : `${m}, not yet`);
  if (!open) { const z = document.createElement('i'); z.textContent = m; b.append(z, document.createTextNode('\u00a0')) }
  else { const w = won[m] || [100, 96, 0], t = canvas(); t.width = Math.round(c); t.height = Math.round(c * H / W); n = m; pic = p; state = w[2]; candle.x = w[0]; candle.z = w[1]; cast = []; wall = []; begin(true); if (won[m]) { settle(); for (const q of wall) q.X = q.goal } scene(0); const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cv, 0, 0, t.width, t.height); b.append(t, `${x} of ${y}`); if (x >= y) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 6 6.3.6-4.800 4.300 1.500 6.500L10 15l-5.700 3.400 1.500-6.500L1 7.600 7.300 7z"/></svg>') }
  b.onclick = () => start(m); box.append(b);
 });
 ({n, pic, state, room, cast, wall, live, share, dim, mood, act, setNow, touched} = now); candle.x = now.x; candle.z = now.z; phase = 'pages'; $('pages').hidden = false; if (keyed) $('back').focus({preventScroll: true});
}
function closePages() { $('pages').hidden = true; phase = backTo; dirty = true; panel(); if (keyed) $('stage').focus({preventScroll: true}) }
$('back').onclick = closePages; $('pics').onclick = () => { if (phase !== 'play') pages() }; $('again').onclick = again; $('first').onclick = () => start(n, 0); $('next').onclick = () => n === LAST ? pages() : start(n + 1);
const heard = () => { $('mute').setAttribute('aria-pressed', sound); $('wave').style.display = sound ? '' : 'none'; $('cross').style.display = sound ? 'none' : '' }; $('mute').onclick = () => { sound = !sound; mem.set('sound', sound ? 'on' : 'off'); heard(); sfx.tick() }; heard();
// a touch works the button as the finger leaves it; the click that may follow in the same place is not counted again
let acted = -1e9, spot = [0, 0]; addEventListener('click', e => { if (e.detail && e.timeStamp - acted < 400 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 12) { e.stopPropagation(); e.preventDefault() } }, true);
for (const id of ['again', 'next', 'pics', 'back', 'mute', 'first']) $(id).addEventListener('pointerup', e => { const b = $(id), r = b.getBoundingClientRect(); if (e.pointerType !== 'touch' || b.disabled || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; acted = e.timeStamp; spot = [e.clientX, e.clientY]; b.onclick() });

function size() {
 const a = $('app'), s = getComputedStyle(a), w = a.clientWidth, h = a.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom); k = Math.max(.8, Math.min(w / W, (h - HEAD - BAR - UNDER) / H, 2.56)); dpr = Math.min(best, devicePixelRatio || 1);
 const px = Math.floor(W * k), py = Math.floor(H * k); k = Math.min(px / W, py / H); cv.width = Math.round(px * dpr); cv.height = Math.round(py * dpr); cv.style.width = $('stage').style.width = px + 'px'; cv.style.height = $('stage').style.height = py + 'px'; for (const q of ['header', 'footer', '#under']) document.querySelector(q).style.width = Math.min(w, Math.max(px, 440)) + 'px'; prepare(); dirty = true;
 if (cast.length) { panel(); fit(); if (!$('pages').hidden) { const b = backTo; phase = b; $('pages').hidden = true; pages(); backTo = b } }
}
const L0 = +Q.get('level') || 0, N0 = +mem.get('level') || 1, S0 = +mem.get('half') || 0; size(); if (L0) start(L0, 0); else start(N0, S0); addEventListener('resize', size);
window.GAME = {get n() { return n }, get state() { return state }, get phase() { return phase }, get k() { return k }, get act() { return act }, get at() { return [candle.x, candle.z] }, get cast() { return cast }, get dim() { return dim }, start, go, candle(x, z) { touched = true; candle.x = clamp(x, X0, X1); candle.z = clamp(z, Z0, Z1); look() }, box() { const r = cv.getBoundingClientRect(); return new DOMRect(r.left, r.top, W * k, H * k) }};
let then = 0, flick = 0;
if (TEST) { window.TICK = s => { for (let l = s; l > 1e-6; l -= 1 / 60) step(Math.min(l, 1 / 60)); draw() }; draw() }
else requestAnimationFrame(function loop(t) { let dt = Math.min(.3, (t - then) / 1000 || 0); if (hand && hand.went && t - then < 400) { slow = Math.max(0, slow + (t - then > 38 ? 1 : -1)); if (slow > 14 && best > 1) { best = best > 1.5 ? 1.5 : 1; slow = 0; size() } } then = t;     // a slow phone gets a coarser picture, not a late one
  if ($('pages').hidden) { let made = false; while (soon.length && !made) { const q = soon.shift(); made = !pictures.has(figOf(q[0], q[1]) + q[2]); picture(...q) } while (dt > 0) { step(Math.min(dt, 1 / 60)); dt -= 1 / 60 } if (dirty || (!calm.matches && t - flick > 90)) { flick = t; draw() } } requestAnimationFrame(loop) });
})();
