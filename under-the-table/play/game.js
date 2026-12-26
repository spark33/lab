// Under the Table: the lace, the finger, and what happens when dinner is over.
(function () {
'use strict';
const $ = id => document.getElementById(id), cv = $('c'), Q = new URLSearchParams(location.search), TEST = Q.has('test'), SH = PICS.shapes, ALL = PICS.tables, LAST = ALL.length;
const INK = '#35292f', CREAM = '#fff6e4', FONT = 'Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif', W = 200, H = 180, UNDER = 78, PULL = .52, RED = '#c8483a', REDD = '#96302a';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = t => 1 - Math.pow(1 - t, 3), inout = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
let g = cv.getContext('2d'), k = 1.95, dpr = 1, clock = 0;
let n = 1, tab = ALL[0], wish = 0, phase = 'aim', first = '', bows = {}, looks = {}, base = [], began = 0, change = null, act = null, last = null, sheet = null, sheetAt = 0;

// ---- progress and sound. seen[n] = the endings found, won[n] = how many of the wishes, in order, are granted
const mem = {get(a) { try { return localStorage.getItem('under-the-table.' + a) } catch (e) { return null } }, set(a, v) { try { localStorage.setItem('under-the-table.' + a, v) } catch (e) {} }};
let seen = {}, won = {}; try { seen = JSON.parse(mem.get('seen')) || {}; won = JSON.parse(mem.get('won')) || {} } catch (e) {}
const count = m => { const t = ALL[m - 1], all = new Set(Object.values(t.goes).map(go => go.end).filter(Boolean)); return [(seen[m] || []).filter(x => all.has(x)).length, t.ends || all.size] }, granted = m => (won[m] || 0) >= ALL[m - 1].wishes.length;
const reached = () => { let m = 1; while (m < LAST && granted(m)) m++; return m };
let sound = mem.get('sound') !== 'off', ac = null;
function audio() { if (!sound || TEST) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch (e) { ac = null } return ac }
function tone(f, dur, vol, at = 0, type = 'sine', f2 = f) { const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur) }
const sfx = {thud() { tone(130, .16, .4, 0, 'triangle', 60) }, bell() { tone(1046, .9, .15); tone(1568, 1.1, .1, .1) }, tick() { tone(760, .04, .08, 0, 'triangle') }, pull() { tone(190, .3, .16, 0, 'triangle', 900); tone(1250, .07, .1, .28, 'triangle', 700) }, up() { tone(300, .09, .1, 0, 'triangle', 620) }};

// ---- the drawings
function rrect(p, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath() }
/** Paths once, and the box round a shape, so it can be squashed about its feet. */
function ready(s) {
 if (s.box) return s; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const inn = (x, y, a = 0, b = a) => { x0 = Math.min(x0, x - a); x1 = Math.max(x1, x + a); y0 = Math.min(y0, y - b); y1 = Math.max(y1, y + b) };
 s.draw = s.ops.map(o => {
  const p = new Path2D(), t = o[0];
  if (t === 'd') { p.ellipse(o[2], o[3], Math.max(o[4], .01), Math.max(o[5], .01), o[6] || 0, 0, 7); o[6] ? inn(o[2], o[3], Math.max(o[4], o[5])) : inn(o[2], o[3], o[4], o[5]); return {t, c: o[1], p} }
  if (t === 'p') { for (let i = 2; i < o.length; i += 2) { p.lineTo(o[i], o[i + 1]); inn(o[i], o[i + 1]) } p.closePath(); return {t, c: o[1], p} }
  if (t === 'l') { for (let i = 3; i < o.length; i += 2) { p.lineTo(o[i], o[i + 1]); inn(o[i], o[i + 1], o[2] / 2) } return {t, c: o[1], w: o[2], p} }
  if (t === 'b') { rrect(p, o[2], o[3], o[4], o[5], o[6] || 0); inn(o[2], o[3]); inn(o[2] + o[4], o[3] + o[5]); return {t, c: o[1], p} }
  if (t === 't') { inn(o[4], o[5], o[2] * o[3].length * .3, o[2] / 2); return {t, c: o[1], size: o[2], text: o[3], x: o[4], y: o[5]} }
  s.shade = true; inn(0, 0); inn(W, H); return {t, c: o[1], a: o[2], holes: o[3]};
 });
 s.box = [x0, y0, x1, y1]; const near = x0 - 4 <= 0 && x1 + 4 >= 0 && y0 - 4 <= 0 && y1 + 14 >= 0; s.foot = near ? [0, Math.min(Math.max(y1, 0), 3)] : [(x0 + x1) / 2, y1]; s.big = x1 - x0 > 130 || y1 - y0 > 130; s.alive = !s.big && y1 - y0 > 13 && y1 - y0 > (x1 - x0) * .55; return s;
}
let veil = null;
function shade(d, alpha) {
 veil = veil || document.createElement('canvas'); const m = g.getTransform(), z = Math.max(.5, m.a); veil.width = Math.ceil(W * z); veil.height = Math.ceil(H * z); const q = veil.getContext('2d'); q.scale(z, z); q.fillStyle = d.c; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out';
 for (const h of d.holes) { q.beginPath(); q.ellipse(h[0], h[1], h[2], h[3], 0, 0, 7); q.fill() } g.save(); g.globalAlpha = alpha * d.a; g.drawImage(veil, 0, 0, W, H); g.restore();
}
function shape(i, x, y, sx = 1, sy = 1, turn = 0, alpha = 1) {
 const s = ready(SH[i]); g.save(); g.translate(x, y); if (!s.shade && (sx !== 1 || sy !== 1 || turn)) { const f = s.foot; g.translate(f[0], f[1]); g.rotate(turn); g.scale(sx, sy); g.translate(-f[0], -f[1]) }
 g.lineCap = g.lineJoin = 'round';
 for (const d of s.draw) {
  if (d.t === 's') shade(d, alpha); else if (d.t === 'l') { g.strokeStyle = d.c; g.lineWidth = d.w; g.stroke(d.p) }
  else { g.fillStyle = d.c; if (d.t === 't') { g.font = `700 ${d.size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, d.x, d.y) } else g.fill(d.p) }
 }
 g.restore();
}
const isBg = it => String(it[3]).startsWith('bg'), isLace = it => /^(lace|knot|tie)/.test(String(it[3]));

// ---- red things: the bow and the lace
function bow(x, y, s = 1, c = RED, d = REDD) {
 g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.4;
 for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(q * 7, -4.4); g.lineTo(q * 7.6, 3.2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 0); g.lineTo(q * 4, 6); g.stroke() }
 g.fillStyle = d; g.beginPath(); g.arc(0, 0, 2.1, 0, 7); g.fill(); g.restore();
}
function string(pts, w = 2, c = RED) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const q of pts) g.lineTo(q[0], q[1]); g.stroke() }
const N = 16, bend = (a, m, b) => { const o = []; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; o.push([u * u * a.x + 2 * u * t * m.x + t * t * b.x, u * u * a.y + 2 * u * t * m.y + t * t * b.y]) } return o };
/** A lace in a frame, read back as 17 points from left to right, so a slack one can turn into a tight one. */
function laceOf(it) {
 const ops = SH[it[0]].ops, l = ops.filter(o => o[0] === 'l').map(o => { let s = 0; for (let i = 5; i < o.length; i += 2) s += Math.hypot(o[i] - o[i - 2], o[i + 1] - o[i - 1]); return [s, o] }).sort((a, b) => b[0] - a[0])[0]; if (!l) return null;
 const o = l[1], raw = []; for (let i = 3; i < o.length; i += 2) raw.push([o[i] + it[1], o[i + 1] + it[2]]); if (raw[0][0] > raw[raw.length - 1][0]) raw.reverse();
 const at = [0]; for (let i = 1; i < raw.length; i++) at.push(at[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const all = at[at.length - 1], pts = [];
 for (let i = 0, j = 0; i <= N; i++) { const s = all * i / N; while (j < raw.length - 2 && at[j + 1] < s) j++; const f = clamp((s - at[j]) / (at[j + 1] - at[j] || 1), 0, 1); pts.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]) }
 const d = ops.find(o => o[0] === 'd'); return {pts, w: o[2], c: o[1], b: d ? [d[2] + it[1], d[3] + it[2]] : null, s: d ? d[4] / 2.1 : 0};
}
function lace(a, b, q) {
 const m = (x, y) => x + (y - x) * q; string(a.pts.map((p, i) => [m(p[0], b.pts[i][0]), m(p[1], b.pts[i][1])]), m(a.w, b.w), b.c); const u = a.b || b.b, v = b.b || a.b; if (u) bow(m(u[0], v[0]), m(u[1], v[1]), m(a.s || b.s, b.s || a.s));
}

// ---- from one frame to the next: who slides, falls, swaps, comes and goes. Everybody who moves takes the same time, so the lace stays on
const named = f => { const m = new Map(); for (const it of f) { let a = String(it[3]), i = 2; while (m.has(a)) a = String(it[3]) + '#' + i++; m.set(a, it) } return m };
function plan(from, to, tied) {
 const A = named(from), B = named(to), list = [...B.keys()]; let prev = null; for (const key of A.keys()) { if (!B.has(key)) list.splice(prev === null ? 0 : list.indexOf(prev) + 1, 0, key); prev = key }
 const cues = [], items = list.map(key => {
  const a = A.get(key), b = B.get(key), it = a || b, e = {key, a, b, bg: isBg(it), dur: 0};
  const same = a && b && a[0] === b[0], dx = a && b ? b[1] - a[1] : 0, dy = a && b ? b[2] - a[2] : 0, far = Math.hypot(dx, dy); e.kind = !a ? 'in' : !b ? 'out' : same ? far < .05 ? 'stay' : 'slide' : 'swap';
  if (isLace(it)) { const x = a && laceOf(a), y = b && laceOf(b); if (x || y) { e.lace = [x || (tied && !a ? tied : null), y]; if (e.kind !== 'stay') e.dur = e.lace[0] && y ? 'move' : .2; return e } }
  if (e.kind !== 'stay') {
   const s = ready(SH[it[0]]); e.wide = e.bg || s.shade || s.big; e.far = far; e.fall = !e.bg && dy > 7 && dy > Math.abs(dx) * .8; e.walk = !e.bg && !e.fall && Math.abs(dx) > 14 && Math.abs(dy) < 12;
   e.dur = e.wide && e.kind !== 'slide' ? .45 : e.fall ? .16 + .5 * Math.sqrt(dy / 150) : e.kind === 'slide' || far > 3 ? 'move' : e.kind === 'out' ? .2 : .32;
  }
  return e;
 });
 const far = Math.max(0, ...items.map(e => e.dur === 'move' && !e.wide && e.far || 0)), move = .36 + Math.min(.5, far / 240); let end = 0;
 for (const e of items) { if (e.dur === 'move') e.dur = move; if (e.fall && e.b[2] - e.a[2] > 14) cues.push(e.dur); end = Math.max(end, e.dur + (e.fall ? .16 : 0)) }
 return {items, end, cues, at: clock};
}
const stills = new Map(), still = f => { let p = stills.get(f); if (!p) stills.set(f, p = plan(f, f)); return p };
function entry(e, t, o) {
 const q = e.dur ? clamp(t / e.dur, 0, 1) : 1, {a, b} = e;
 if (e.lace) { const [x, y] = e.lace; if (x && y) lace(x, y, inout(q)); else if (q < 1 && x) { const h = Math.round(q * N / 2), p = x.pts; string(p.slice(0, N / 2 - h + 1), x.w, x.c); string(p.slice(N / 2 + h), x.w, x.c) } else if (y && q === 1) lace(y, y, 1); return }
 if (q === 1 && !b) return; if (q === 0 && !a) return;
 if (e.wide && e.kind !== 'slide' && e.kind !== 'stay') {
  if (ready(SH[(a || b)[0]]).shade) { const s = b || a; shape(s[0], s[1], s[2], 1, 1, 0, a && b ? 1 : b ? q : 1 - q); return }
  const y = H * inout(q); if (a && q < 1) { g.save(); g.beginPath(); g.rect(-9, y, W + 18, H); g.clip(); shape(a[0], a[1], a[2]); g.restore() } if (b && q > 0) { g.save(); g.beginPath(); g.rect(-9, -9, W + 18, y + 9.2); g.clip(); shape(b[0], b[1], b[2]); g.restore() } return;
 }
 let x = (b || a)[1], y = (b || a)[2], sx = 1, sy = 1, turn = 0, i = (b || a)[0];
 if (a && b && q < 1) { const d = inout(q); x = a[1] + (b[1] - a[1]) * (e.fall ? q : d); y = a[2] + (b[2] - a[2]) * (e.fall ? q * q : d); if (e.walk) { const s = Math.sin(Math.PI * q * Math.max(2, Math.round(Math.abs(b[1] - a[1]) / 22))); y -= Math.abs(s) * 2; turn = s * .04 * Math.sign(b[1] - a[1]) } if (e.fall) { sy = 1 + .08 * q; sx = 1 - .05 * q } }
 if (e.kind === 'swap') { if (q < .42) { const r = q / .42; i = a[0]; sy *= 1 - .3 * r * r; sx *= 1 + .12 * r * r } else if (q < 1) { const r = (q - .42) / .58, z = .7 + .3 * back(r); sy *= z; sx *= 1 + (1 - z) * .4 } }
 else if (e.kind === 'in' && q < 1) { sx = sy = Math.max(.02, back(q)) } else if (e.kind === 'out') { sx = sy = Math.max(.02, 1 - q * q) }
 if (e.fall && q === 1) { const r = (t - e.dur) / .16; if (r < 1) { const z = Math.sin(Math.PI * r); sy = 1 - .16 * z; sx = 1 + .1 * z } }
 if (o.live && !e.bg && ready(SH[i]).alive && (e.kind === 'stay' || q === 1) && !calm.matches) { let h = 0; for (const c of e.key) h += c.charCodeAt(0); sy *= 1 + .009 * Math.sin(clock * 2.1 + h) }
 shape(i, x, y, sx, sy, turn);
}
let ground = null, groundKey = '';
function show(p, t, o) {
 let i = 0; if (o.keep) { while (i < p.items.length && p.items[i].kind === 'stay' && p.items[i].bg) i++; if (i) {     // the scenery that stands still is one picture
  const key = k * dpr + ':' + p.items.slice(0, i).map(e => e.b.join()).join('|'); if (key !== groundKey) { groundKey = key; ground = ground || document.createElement('canvas'); ground.width = Math.round(W * k * dpr); ground.height = Math.round(H * k * dpr); const was = g; g = ground.getContext('2d'); g.scale(ground.width / W, ground.height / H); for (const e of p.items.slice(0, i)) shape(e.b[0], e.b[1], e.b[2]); g = was } g.drawImage(ground, 0, 0, W, H) } }
 for (; i < p.items.length; i++) entry(p.items[i], t, o);
}

// ---- the lace in the hand: hold = the bow it starts at, over = the bow it would be tied to, tip = its loose end (with a little lag), mid = its belly, a spring
let hold = null, over = null, chosen = false, finger = null, hand = null, touched = false, drop = null; const tip = {x: 0, y: 0, lx: 0, ly: 0}, mid = {x: 0, y: 0, vx: 0, vy: 0};
const aiming = () => phase === 'aim' || phase === 'more', pair = (a, b) => [a, b].sort().join('+'), goOf = (a, b) => a !== b && tab.goes[first + pair(a, b)], reach = a => Object.keys(bows).filter(b => goOf(a, b)), wins = key => tab.wishes[wish].wins.includes(key), two = t => Object.keys(t.goes).some(x => x.includes(';'));
const wantTip = () => over ? bows[over] : finger || {x: bows[hold].x + (bows[hold].x > 100 ? -9 : 9), y: Math.min(bows[hold].y + 9, H - 4)};
function aimTip() { const w = wantTip(); tip.lx = tip.x - w.x; tip.ly = tip.y - w.y }
const belly = (a, b) => { const d = Math.hypot(a.x - b.x, a.y - b.y); return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + clamp(17 - d * .16, 3, 15) * Math.min(1, d / 14)} };
function take(a) { if (hold === a) return; hold = a; over = null; const b = bows[a]; Object.assign(tip, {x: b.x, y: b.y}); Object.assign(mid, {x: b.x, y: b.y, vx: 0, vy: 0}); drop = null; aimTip(); sfx.up(); panel() }
function light(b) { if (over === b) return; over = b; aimTip(); if (b) { sfx.tick(); buzz(6) } panel() }
function letDrop(quiet) { if (hold && !quiet) { drop = {a: {...bows[hold]}, x: tip.x, y: tip.y, at: clock} } hold = over = finger = null; chosen = false; panel() }
const buzz = ms => { if (navigator.vibrate) try { navigator.vibrate(ms) } catch (e) {} };
/** The bow under a finger: at least 22 px round it, the nearest one wins. */
function near(p, px, can) {
 let best = null, bd = px / k, off = 1e9; for (const [id, b] of Object.entries(bows)) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (!can(id)) off = Math.min(off, d); else if (d < bd) { bd = d; best = id } } return best && off < bd - 5 / k ? null : best;
}

// ---- drawing the whole
/** How big a bow is drawn in the picture: read from its middle dot. */
function sizeOf(id) {
 const b = bows[id]; if (b.s) return b.s; let bd = 3; b.s = 1; for (const it of base) for (const o of SH[it[0]].ops) if (o[0] === 'd' && String(o[1]).toLowerCase() === REDD) { const d = Math.hypot(it[1] + o[2] - b.x, it[2] + o[3] - b.y); if (d < bd) { bd = d; b.s = clamp(o[4] / 2.1, .5, 1.6) } } return b.s;
}
function sight(id) {
 const l = looks && looks[id]; if (!l) return; for (const [r, c] of [[2.3, CREAM], [1.4, INK]]) l.forEach((q, i) => { g.beginPath(); g.arc(q[0], q[1], i === l.length - 1 ? r * 1.9 : r, 0, 7); g.fillStyle = c; g.fill() });
}
function rings() {
 const can = reach(hold), pulse = calm.matches ? 0 : Math.sin(clock * 5) * .035; for (const id of Object.keys(bows)) if (id !== hold && !can.includes(id)) bow(bows[id].x, bows[id].y, sizeOf(id) * 1.06, '#dba596', '#c48c80');
 for (const id of can) { const b = bows[id], on = id === over, s = sizeOf(id) * (on ? 1.5 : 1.22 + pulse), r = (on ? 14 : 11.5) * Math.max(.85, sizeOf(id)); g.beginPath(); g.arc(b.x, b.y + .6, r, 0, 7); g.lineWidth = on ? 5 : 3.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = on ? 3.4 : 2; g.strokeStyle = CREAM; g.stroke(); bow(b.x, b.y, s) }
}
function held() {
 const a = bows[hold]; string(bend(a, {x: 2 * mid.x - (a.x + tip.x) / 2, y: 2 * mid.y - (a.y + tip.y) / 2}, tip), 2.4); if (!over) { g.fillStyle = REDD; g.beginPath(); g.arc(tip.x, tip.y, 2.3, 0, 7); g.fill() } bow(a.x, a.y, sizeOf(hold) * 1.35);
}
/** Table 1, before the first touch: a faint lace goes from one bow to the next. */
function hint() {
 const ids = Object.keys(bows).sort((a, b) => bows[a].x - bows[b].x), all = ids.flatMap((a, i) => ids.slice(i + 1).filter(b => goOf(a, b)).map(b => [a, b])); if (!all.length) return; const T = 2.4, c = (clock - began - .6) / T; if (c < 0) return; const [a, b] = all[Math.floor(c) % all.length].map(i => bows[i]), t = calm.matches ? .6 : c % 1, q = inout(clamp(t / .5, 0, 1)), fade = t > .8 ? (1 - t) / .2 : 1;
 const pts = bend(a, {x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 16}, b), n = Math.max(1, Math.round(q * N)), e = pts[n]; g.save(); g.globalAlpha = .55 * fade; string(pts.slice(0, n + 1), 2.4); g.beginPath(); g.arc(e[0], e[1], 5, 0, 7); g.fillStyle = CREAM; g.fill(); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke(); g.restore();
}
function pulling() {     // slack, tight, a small shiver, and the knot sits in the middle
 const {a, b} = act, t = (clock - act.at) / PULL, q = calm.matches ? 1 : clamp(t / .5, 0, 1), sag = 15 * (1 - q * q * q) - (t > .5 && !calm.matches ? Math.sin((t - .5) * 34) * 3.2 * (1 - t) : 0), m = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag}; string(bend(a, m, b), 2 + .7 * (1 - Math.abs(2 * q - 1)));
 bow(m.x, (a.y + b.y) / 2 + sag / 2, .8 * (t < .3 ? 0.01 : back(clamp((t - .3) / .4, 0, 1))));
}
function draw() {
 if (!$('pages').hidden) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const slide = sheet && !calm.matches ? out(clamp((clock - sheetAt) / .42, 0, 1)) : 1;
 g.save(); g.scale(k, k); g.beginPath(); g.rect(0, 0, W, H); g.clip();
 if (slide < 1) { g.drawImage(sheet, -W * slide, 0, W, H); g.translate(W * (1 - slide), 0) } else sheet = null;
 const moving = change && clock - change.at < change.end; show(moving ? change : still(last), moving ? clock - change.at : 0, {live: true, keep: true});
 if (aiming()) { if (hold) { sight(hold); rings(); held() } else if (drop) { const q = (clock - drop.at) / .16; if (q >= 1) drop = null; else { const z = 1 - out(q), e = {x: drop.a.x + (drop.x - drop.a.x) * z, y: drop.a.y + (drop.y - drop.a.y) * z}; string(bend(drop.a, {x: (drop.a.x + e.x) / 2, y: (drop.a.y + e.y) / 2 + 6 * z}, e), 2.4) } } else if (n === 1 && !touched && !(seen[1] || []).length && slide === 1 && phase === 'aim') hint() }
 else if (act && act.i < 0) pulling();
 g.restore();
}

// ---- the course of a table
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s }, name = id => bows[id].label;
function caption(s, help) { put('cap', s); $('cap').className = help ? 'help' : '' }
const KNOT = '<svg viewBox="-9 -7 18 15" aria-hidden="true"><path d="M0 0L-7-4.400-7.600 3.200zM0 0L7-4.400 7.600 3.200zM0 0L-4 6M0 0L4 6"/></svg>';
// after two lost goes at a table with two knots: what the first knot could change
const HINT = {7: 'Leo and Ada together might hold Uncle Bo.', 8: 'After her chocolate, Nina wants to go out too.', 9: 'With the television off, Tim would go to bed.'}, lost = {};
const after = s => s.replace(/^The /, 'the ');
function panel() {
 const done = phase === 'done', win = done && act.win, [a, b] = count(n), used = phase === 'more' ? 1 : act ? first ? 2 : 1 : 0; $('app').className = win ? 'won' : '';
 const more = phase === 'more'; $('again').hidden = !done && !more; $('again').className = win || more ? 'quiet' : 'big'; put('again', win ? 'Tie something else' : more ? 'Start over' : 'Again'); $('next').hidden = !win; $('pics').hidden = win || !granted(1); $('gap').hidden = done; $('mute').hidden = win && k * W < 460;
 put('where', `${n} of ${LAST}` + (wish ? ', another wish' : '')); const kn = two(tab) ? used + 1 : 0; if (+$('knots').dataset.n !== kn) { $('knots').dataset.n = kn; $('knots').innerHTML = kn ? [1, 2].map(i => KNOT.replace('<svg', `<svg class="${i <= used ? 'on' : ''}"`)).join('') : ''; $('knots').setAttribute('aria-label', kn ? `Two knots, ${used} tied` : '') }
 put('tally', a ? (win ? 'Granted. ' : '') + `${a} of ${b} endings` + (done && !win && !first && two(tab) ? '. One knot left over.' : '') : '');
 if (aiming()) { const h = hold ? over ? `${name(hold)} and ${after(name(over))}` : name(hold) : phase === 'more' ? 'One more knot.' : n === 1 && !(seen[1] || []).length ? 'Tie two red bows that are next to each other.' : (n === 1 && !granted(1)) || (n === 2 && !(seen[2] || []).length) ? 'Everybody goes to what they are looking at. The bigger one pulls.' : lost[n] > 1 && !granted(n) && HINT[n] ? HINT[n] : two(tab) && !granted(n) ? 'You have two knots here, if dinner lasts that long.' : ''; caption(h, !(hold || phase === 'more')) }
 for (const el of $('folk').children) { el.setAttribute('aria-pressed', el.id === 'b-' + hold); el.disabled = !aiming() }
}
function people() {
 $('folk').textContent = ''; for (const id of Object.keys(bows).sort((a, b) => bows[a].x - bows[b].x)) { if (!reach(id).length) continue; const e = document.createElement('button'); e.id = 'b-' + id; e.setAttribute('aria-label', name(id)); e.style.left = clamp(bows[id].x * k, 24, W * k - 24) + 'px'; e.style.top = clamp(bows[id].y * k, 24, H * k - 24) + 'px'; e.onclick = () => { touched = true; if (!hold) { take(id); chosen = true; panel(); put('live', `${name(id)}. Can be tied to ${reach(id).map(name).join(', ')}.`) } else if (hold === id) letDrop(); else if (goOf(hold, id)) tie(hold, id, true); else { letDrop(true); take(id); chosen = true; panel() } }; e.onfocus = () => { if (hold && chosen) light(goOf(hold, id) ? id : null) }; $('folk').append(e) }
}
function fit() { const h = $('wish'); for (let s = 24; s > 14; s--) { h.style.fontSize = s + 'px'; if (document.querySelector('header').scrollHeight <= 78) break } }
function start(m, w) {
 m = clamp(m | 0 || 1, 1, LAST); const mine = document.activeElement, focus = mine && ['again', 'next'].includes(mine.id) && mine.matches(':focus-visible'), same = m === n && last; $('pages').hidden = true; if (mine && mine.blur && !focus) mine.blur();
 if (!same && last) { sheet = document.createElement('canvas'); sheet.width = Math.round(W * k * dpr); sheet.height = Math.round(H * k * dpr); sheet.getContext('2d').drawImage(cv, 0, 0); sheetAt = clock }
 const from = same ? last : null; n = m; tab = ALL[n - 1]; wish = clamp(w === undefined ? granted(n) ? 0 : won[n] || 0 : w, 0, tab.wishes.length - 1); phase = 'aim'; first = ''; act = null; hand = null; hold = over = finger = drop = null; chosen = false; bows = tab.bows; looks = tab.look; base = tab.start; began = clock; change = from && !calm.matches ? plan(from, base) : null; if (change) change.cues = []; last = base;
 const sky = ready(SH[(base.find(isBg) || base[0])[0]]).draw.find(d => d.c); document.body.style.background = document.documentElement.style.background = innerWidth > 700 && sky ? sky.c : CREAM;
 put('wish', tab.wishes[wish].text); put('live', ''); mem.set('level', n); mem.set('wish', wish); people(); panel(); fit(); if (focus && $('folk').firstChild) $('folk').firstChild.focus({preventScroll: true});
}
function tie(a, b, keys) {
 const go = aiming() && bows[a] && bows[b] && goOf(a, b); if (!go) return false; touched = true; act = {go, key: first + pair(a, b), a: bows[a], b: bows[b], i: -1, at: clock, keys}; if (act.a.x > act.b.x) [act.a, act.b] = [act.b, act.a];
 hand = hold = over = finger = drop = null; chosen = false; change = null; last = base; phase = 'play'; caption(''); put('live', ''); sfx.pull(); buzz(14); panel(); return true;
}
const words = s => s ? Math.max(1.15, .45 + .23 * s.split(' ').length) : 0;
function to(i) {
 const {go, a, b} = act, tied = {pts: bend(a, {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}, b), w: 2, c: RED, b: [(a.x + b.x) / 2, (a.y + b.y) / 2], s: .8}, c = go.cap[i] || (i === 0 && !first ? 'Dinner is over.' : ''); change = plan(last, go.f[i], i ? null : tied); if (calm.matches) change.end = 0; last = go.f[i]; act.i = i; act.at = clock; if (c || i === 2) caption(c); act.hold = change.end + (i === 2 ? .25 : go.cap[i] ? words(c) : i === 0 ? c ? .75 : .25 : .4);
}
function finish() {
 const {go, key} = act; if (go.over === false) { act.i = 3; act.at = clock; act.hold = words(go.cap[2]); return }
 if (go.end && !(seen[n] = seen[n] || []).includes(go.end)) { seen[n].push(go.end); mem.set('seen', JSON.stringify(seen)); $('tally').classList.remove('new'); void $('tally').offsetWidth; $('tally').classList.add('new') }
 act.win = wins(key); if (!act.win) lost[n] = (lost[n] || 0) + 1; if (act.win) { won[n] = Math.max(won[n] || 0, wish + 1); mem.set('won', JSON.stringify(won)); sfx.bell() } phase = 'done'; act.doneAt = clock; panel(); if (act.keys) (act.win ? $('next') : $('again')).focus({preventScroll: true});
}
function onward() {     // the first knot is out; everybody sits or stands where they are now, and there is one more
 const {go, key, keys} = act; first = key + ';'; bows = go.bows2; looks = go.look2; base = go.start2; phase = 'more'; act = null; change = calm.matches ? null : plan(last, base); last = base; people(); panel(); put('live', 'One more knot.'); if (keys && $('folk').firstChild) $('folk').firstChild.focus({preventScroll: true});
}
function skip() { if (phase !== 'play' || act.i < 0 || clock - act.at < .12) return; if (clock - change.at < change.end) { change.end = clock - change.at; act.hold = act.i === 2 ? 0 : Math.min(act.hold, clock - act.at + 1.1) } else act.hold = 0 }
function step(dt) {
 clock += dt;
 if (hold) { const w = wantTip(), f = Math.exp(-dt * 26); tip.lx *= f; tip.ly *= f; if (calm.matches) tip.lx = tip.ly = 0; tip.x = w.x + tip.lx; tip.y = w.y + tip.ly; const m = belly(bows[hold], tip); for (const c of ['x', 'y']) { mid['v' + c] += ((m[c] - mid[c]) * 420 - mid['v' + c] * 20) * dt; mid[c] += mid['v' + c] * dt } if (calm.matches) Object.assign(mid, m) }
 if (change) while (change.cues.length && clock - change.at >= Math.min(...change.cues)) { change.cues.splice(change.cues.indexOf(Math.min(...change.cues)), 1); sfx.thud() }
 if (phase !== 'play') return; const t = clock - act.at; if (act.i < 0) { if (t >= PULL) { sfx.thud(); to(0) } } else if (t >= act.hold) { if (act.i < 2) to(act.i + 1); else if (act.i === 2) finish(); else onward() }
}

// ---- finger and mouse
const at = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k} }, gone = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) * k, some = id => reach(id).length > 0;
function follow(p) { finger = {x: clamp(p.x, 1, W - 1), y: clamp(p.y, 1, H - 1)}; const was = over, b = near(p, 34, id => !!goOf(hold, id)); if (b !== was) light(b) }
cv.addEventListener('pointerdown', e => {
 audio(); if (hand || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); touched = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (phase === 'play') return skip(); if (phase === 'done') { if (!act.win && clock - act.doneAt > .9) start(n, wish); return } if (!aiming()) return; try { cv.setPointerCapture(e.pointerId) } catch (x) {}
 const p = at(e), to = chosen && hold ? near(p, 30, id => !!goOf(hold, id)) : null, q = to || near(p, 32, some); hand = {id: e.pointerId, p, q, to, was: chosen && hold === q}; if (to) { light(to); return } if (!q) { hand = null; if (hold) letDrop(); return } if (hold !== q) { letDrop(true); take(q) } cv.classList.add('held');
});
cv.addEventListener('pointermove', e => {
 if (!aiming()) return; const p = at(e); if (!hand) { if (e.pointerType === 'mouse') { if (chosen && hold) follow(p); cv.style.cursor = near(p, 32, some) ? 'grab' : '' } return } if (hand.id !== e.pointerId) return;
 if (!hand.moved) { if (gone(p, hand.p) < 7) return; hand.moved = true; if (hand.to) { const q = hand.q; letDrop(true); take(q) } chosen = false; tip.x = p.x; tip.y = p.y; tip.lx = bows[hold].x - p.x; tip.ly = bows[hold].y - p.y }
 follow(p);
});
function letGo(e, lost) {
 if (!hand || hand.id !== e.pointerId) return; const h = hand; hand = null; cv.classList.remove('held'); if (!aiming() || !hold) return; if (lost) return letDrop();
 if (h.moved) { const p = at(e); follow(p); if (over) tie(hold, over); else if (gone(p, h.p) < 14) { chosen = true; finger = null; panel() } else letDrop() } else if (h.to) tie(hold, h.to); else if (h.was) letDrop(); else { chosen = true; finger = null; panel() }
}
cv.addEventListener('pointerup', e => letGo(e)); cv.addEventListener('pointercancel', e => letGo(e, true));
// ---- keys: Tab or arrows go from bow to bow, Enter takes one and then ties it, Escape lets go
addEventListener('keydown', e => {
 if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') { if (!$('pages').hidden) return closePages(); if (hold) letDrop(); return } if (!$('pages').hidden) return; const el = document.activeElement, all = [...$('folk').children];
 if (e.key.startsWith('Arrow') && aiming() && all.length) { e.preventDefault(); const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1, i = all.indexOf(el), can = hold ? all.filter(b => goOf(hold, b.id.slice(2))) : all, j = can.indexOf(el); (j >= 0 ? can[(j + d + can.length) % can.length] : (d > 0 ? can.find(b => all.indexOf(b) > i) : can.filter(b => i < 0 || all.indexOf(b) < i).pop()) || can[0]).focus({preventScroll: true}) }
 else if (e.key === 'Enter' && phase === 'play') skip();
});

// ---- the page of tables
let backTo = 'aim', keyed = false; addEventListener('keydown', () => { keyed = true }, true); addEventListener('pointerdown', () => { keyed = false }, true);
function pages() {
 if ($('pages').hidden && phase !== 'pages') backTo = phase; phase = 'pages'; hold = over = finger = null; chosen = false; const all = ALL.every((_, i) => granted(i + 1)), box = $('nine'), px = Math.min(innerWidth - 24, (innerHeight - 170) / 3 * 200 / 180 * 3, 760); box.style.maxWidth = Math.floor(px) + 'px'; box.textContent = ''; $('pages').hidden = false;
 put('head', all ? 'That was the last table. Dinner is over.' : 'Tables'); put('back', all && backTo === 'done' ? 'First table' : 'Back');
 ALL.forEach((p, i) => {
  const m = i + 1, open = m <= reached() || won[m], b = document.createElement('button'), [x, y] = count(m); b.id = 'pic-' + m; b.disabled = !open; b.setAttribute('aria-label', open ? `Table ${m}, ${p.name}, ${x} of ${y} endings` : `Table ${m}, not yet`);
  if (!open) { const z = document.createElement('i'); z.textContent = m; b.append(z, document.createTextNode('\u00a0')) }
  else { const c = document.createElement('canvas'), z = px / 3 * Math.min(2, devicePixelRatio || 1); c.width = Math.round(z); c.height = Math.round(z * .9); b.append(c); const go = granted(m) && p.goes[p.wishes[0].wins[0]], was = g; g = c.getContext('2d'); g.scale(c.width / W, c.height / H); show(still(go ? go.f[2] : p.start), 9, {}); g = was; b.append(`${x} of ${y}`); if (x >= y) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 6 6.3.6-4.800 4.300 1.500 6.500L10 15l-5.700 3.400 1.500-6.500L1 7.600 7.300 7z"/></svg>') }
  b.onclick = () => start(m); box.append(b);
 }); if (keyed) $('back').focus({preventScroll: true});
}
function closePages() { if ($('back').textContent === 'First table') return start(1); $('pages').hidden = true; phase = backTo; panel(); if (keyed) $('pics').focus({preventScroll: true}) }
$('back').onclick = closePages; $('pics').onclick = () => { if (phase !== 'play') pages() }; $('again').onclick = () => start(n, wish); $('next').onclick = () => wish + 1 < tab.wishes.length ? start(n, wish + 1) : n === LAST ? pages() : start(n + 1);
const heard = () => { $('mute').setAttribute('aria-pressed', sound); $('wave').style.display = sound ? '' : 'none'; $('cross').style.display = sound ? 'none' : '' }; $('mute').onclick = () => { sound = !sound; mem.set('sound', sound ? 'on' : 'off'); heard(); sfx.tick() }; heard();

// a touch works the button as the finger leaves it; the click that may follow in the same place is not counted again
let acted = -1e9, spot = [0, 0]; addEventListener('click', e => { if (e.detail && e.timeStamp - acted < 400 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 12) { e.stopPropagation(); e.preventDefault() } }, true);
for (const id of ['again', 'next', 'pics', 'back', 'mute']) $(id).addEventListener('pointerup', e => { const b = $(id), r = b.getBoundingClientRect(); if (e.pointerType !== 'touch' || b.disabled || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; acted = e.timeStamp; spot = [e.clientX, e.clientY]; b.onclick() });

function size() {
 const a = $('app'), s = getComputedStyle(a), w = a.clientWidth, h = a.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom); k = Math.max(1, Math.min(w / W, (h - 78 - 62 - UNDER) / H, 3.8)); dpr = Math.min(3, devicePixelRatio || 1);
 const px = Math.floor(W * k), py = Math.floor(H * k); cv.width = Math.round(px * dpr); cv.height = Math.round(py * dpr); cv.style.width = px + 'px'; cv.style.height = $('stage').style.height = py + 'px'; $('stage').style.width = px + 'px'; for (const q of ['header', 'footer', '#under']) document.querySelector(q).style.width = px + 'px';
 if (last) { people(); panel(); fit(); if (!$('pages').hidden) pages() }
}
const L0 = +Q.get('level') || 0, W0 = +mem.get('wish') || 0, N0 = +mem.get('level') || 1; size(); if (L0) start(L0, 0); else start(N0, W0); addEventListener('resize', size);
window.GAME = {get n() { return n }, get wish() { return wish }, get phase() { return phase }, get k() { return k }, get act() { return act }, get hold() { return hold }, get over() { return over }, start, tie, reach, bows: () => bows, box() { const r = cv.getBoundingClientRect(); return new DOMRect(r.left, r.top, W * k, H * k) }};
let then = 0;
if (TEST) { window.TICK = s => { for (let l = s; l > 1e-6; l -= 1 / 60) step(Math.min(l, 1 / 60)); draw() }; draw() }
else requestAnimationFrame(function loop(t) { let dt = Math.min(.05, (t - then) / 1000 || 0); then = t; while (dt > 0) { step(Math.min(dt, 1 / 60)); dt -= 1 / 60 } draw(); requestAnimationFrame(loop) });
})();
