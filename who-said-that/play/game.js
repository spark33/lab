// Who Said That?: the bubble, the finger, and the paper theatre after "Say it".
(function () {
'use strict';
const $ = id => document.getElementById(id), cv = $('c'), Q = new URLSearchParams(location.search), TEST = Q.has('test'), SH = PICS.shapes, ALL = PICS.pics, LAST = ALL.length;
const INK = '#35292f', CREAM = '#fff6e4', FONT = 'Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif', W = 200, H = 180, CAP = 46;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = t => 1 - Math.pow(1 - t, 3), inout = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
let g = cv.getContext('2d'), k = 1.95, dpr = 1, trayH = 70, clock = 0;
let n = 1, pic = ALL[0], phase = 'aim', who = null, place = null, first = '', base = [], tries = 0, change = null, act = null, last = null, sheet = null, sheetAt = 0;

// ---- progress and sound
const mem = {get(a) { try { return localStorage.getItem('who-said-that.' + a) } catch (e) { return null } }, set(a, v) { try { localStorage.setItem('who-said-that.' + a, v) } catch (e) {} }};
let seen = {}, won = {}; try { seen = JSON.parse(mem.get('seen')) || {}; won = JSON.parse(mem.get('won')) || {} } catch (e) {}
const ending = go => go.cap[1] + '|' + go.cap[2], endings = p => new Set(Object.values(p.goes).map(ending)), count = m => { const e = endings(ALL[m - 1]); return [(seen[m] || []).filter(x => e.has(x)).length, e.size] };
const reached = () => { let m = 1; while (m < LAST && won[m]) m++; return m };
let sound = mem.get('sound') !== 'off', ac = null;
function audio() { if (!sound || TEST) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch (e) { ac = null } return ac }
function tone(f, dur, vol, at = 0, type = 'sine', f2 = f) { const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur) }
function voice(name) {     // a chirp with a mouth: one buzz a syllable through a moving filter
 const a = audio(); if (!a) return; let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997; const f = 130 + h % 11 * 32, m = clamp(Math.round(pic.words.length / 4), 1, 3);
 for (let i = 0; i < m; i++) { const t = a.currentTime + i * .13, o = a.createOscillator(), b = a.createBiquadFilter(), v = a.createGain(), d = i === m - 1 ? .2 : .11; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (1 + .12 * i), t); o.frequency.exponentialRampToValueAtTime(f * (1.35 + .1 * i), t + d * .4); o.frequency.exponentialRampToValueAtTime(f * .9, t + d); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(500, t); b.frequency.exponentialRampToValueAtTime(1700, t + d * .5); b.frequency.exponentialRampToValueAtTime(600, t + d); v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(.4, t + .02); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(b).connect(v).connect(a.destination); o.start(t); o.stop(t + d) }
}
const sfx = {thud() { tone(130, .16, .4, 0, 'triangle', 60) }, bell() { tone(1046, .9, .15); tone(1568, 1.1, .1, .1) }, tick() { tone(760, .04, .08, 0, 'triangle') }, up() { tone(300, .09, .1, 0, 'triangle', 620) }};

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

// ---- the bubble. b = {x, y, w, h, mx, my}, all in world units; f = middle of its speaker's face
function bubble(b, f, sx = 1, sy = 1) {
 if (sx < .02 || sy < .02) return; const x0 = b.x - b.w / 2, y0 = b.y - b.h / 2, bx = clamp(b.mx, x0 + 8, x0 + b.w - 8), by = clamp(b.my, y0 + 6, y0 + b.h - 6), dx = b.mx - bx, dy = b.my - by, l = Math.hypot(dx, dy); let q = .86;
 if (f && l > 1) {     // coming from behind the head, the tail stops just inside it and does not cross the face
  const r = Math.hypot(b.mx - f.x, b.my - f.y), ux = dx / l, uy = dy / l, s = 2 * ((b.mx - f.x) * ux + (b.my - f.y) * uy); if (r > 0 && s > 0) q = Math.min(q, clamp((l - s * .6) / l, 0, 1));
 }
 g.save(); g.translate(b.x, b.y); g.scale(sx, sy); g.translate(-b.x, -b.y); const p = new Path2D(), t = new Path2D(); rrect(p, x0, y0, b.w, b.h, 9);
 if (l > .5) { const m = Math.min(5, l), ox = -dy / l * m, oy = dx / l * m; t.moveTo(bx + ox, by + oy); t.lineTo(bx + dx * q, by + dy * q); t.lineTo(bx - ox, by - oy); t.closePath() }
 g.lineJoin = 'round'; g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(t); g.stroke(p); g.fillStyle = '#ffffff'; g.fill(p); g.fill(t);
 const L = pic.lines || [pic.words]; g.font = `700 20px ${FONT}`; const z = Math.min((b.w - 6.5) / Math.max(...L.map(s => g.measureText(s).width)) * 20, (b.h - 4.5) / L.length / .86, 17); g.font = `700 ${z}px ${FONT}`; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; L.forEach((s, i) => g.fillText(s, b.x, b.y + z * .355 + (i - (L.length - 1) / 2) * z * 1.02)); g.restore();
}
const isB = it => it[0] === 'B', boxOf = it => ({x: it[1], y: it[2], w: it[3], h: it[4], mx: it[5], my: it[6]}), isBg = it => !isB(it) && String(it[3]).startsWith('bg');

// ---- from one frame to the next: who slides, falls, swaps, comes and goes
const named = f => { const m = new Map(); for (const it of f) { let a = isB(it) ? 'B' : String(it[3]), i = 2; while (m.has(a)) a = String(it[3]) + '#' + i++; m.set(a, it) } return m };
function plan(from, to, origin) {
 const A = named(from), B = named(to), list = [...B.keys()]; let prev = null; for (const key of A.keys()) { if (!B.has(key)) list.splice(prev === null ? 0 : list.indexOf(prev) + 1, 0, key); prev = key }
 let end = 0; const cues = [], items = list.map(key => {
  const a = A.get(key), b = B.get(key), it = a || b, e = {key, a, b, bg: isBg(it), delay: 0, dur: 0};
  if (isB(it)) { e.dur = a && b && a.join() === b.join() ? 0 : .3; e.kind = 'B' }
  else {
   const same = a && b && a[0] === b[0], dx = a && b ? b[1] - a[1] : 0, dy = a && b ? b[2] - a[2] : 0, far = Math.hypot(dx, dy); e.kind = !a ? 'in' : !b ? 'out' : same ? far < .05 ? 'stay' : 'slide' : 'swap';
   if (e.kind !== 'stay') {
    const s = ready(SH[it[0]]), cx = it[1] + s.foot[0]; e.wide = e.bg || s.shade || s.big; e.fall = !e.bg && dy > 7 && dy > Math.abs(dx) * .8; e.walk = !e.bg && !e.fall && Math.abs(dx) > 14 && Math.abs(dy) < 12;
    e.dur = e.wide && e.kind !== 'slide' ? .45 : e.fall ? .16 + .5 * Math.sqrt(dy / 150) : e.kind === 'slide' || far > 3 ? .34 + Math.min(.45, far / 260) : e.kind === 'out' ? .2 : .32;
    if (origin && !e.wide) e.delay = Math.min(.24, Math.abs(cx - origin.x) / 600);     // the word travels: near ones hear it first
    if (e.fall && dy > 14) cues.push(e.delay + e.dur);
   }
  }
  end = Math.max(end, e.delay + e.dur + (e.fall ? .16 : 0)); return e;
 });
 return {items, end, cues, at: clock, still: end === 0};
}
const stills = new Map(), still = f => { let p = stills.get(f); if (!p) stills.set(f, p = plan(f, f)); return p };
function entry(e, t, o) {
 const q = e.dur ? clamp((t - e.delay) / e.dur, 0, 1) : 1, {a, b} = e;
 if (e.kind === 'B') { if (o.B) o.B(e, q); return }
 if (q === 1 && !b) return; if (q === 0 && !a) return;
 if (e.wide && e.kind !== 'slide' && e.kind !== 'stay') {
  if (ready(SH[(a || b)[0]]).shade) { const s = b || a; shape(s[0], s[1], s[2], 1, 1, 0, a && b ? 1 : b ? q : 1 - q); return }
  const y = H * inout(q); if (a && q < 1) { g.save(); g.beginPath(); g.rect(-9, y, W + 18, H); g.clip(); shape(a[0], a[1], a[2]); g.restore() } if (b && q > 0) { g.save(); g.beginPath(); g.rect(-9, -9, W + 18, y + 9.2); g.clip(); shape(b[0], b[1], b[2]); g.restore() } return;
 }
 let x = (b || a)[1], y = (b || a)[2], sx = 1, sy = 1, turn = 0, i = (b || a)[0];
 if (a && b && q < 1) { const d = e.fall ? q * q : y < a[2] - 7 ? out(q) : inout(q); x = a[1] + (b[1] - a[1]) * (e.fall ? q : d); y = a[2] + (b[2] - a[2]) * d; if (e.walk) { const s = Math.sin(Math.PI * q * Math.max(2, Math.round(Math.abs(b[1] - a[1]) / 22))); y -= Math.abs(s) * 2.6; turn = s * .045 * Math.sign(b[1] - a[1]) } if (e.fall) { sy = 1 + .08 * q; sx = 1 - .05 * q } }
 if (e.kind === 'swap') { if (q < .42) { const r = q / .42; i = a[0]; sy *= 1 - .4 * r * r; sx *= 1 + .16 * r * r } else if (q < 1) { const r = (q - .42) / .58, z = .6 + .4 * back(r); sy *= z; sx *= 1 + (1 - z) * .4 } }
 else if (e.kind === 'in' && q < 1) { sx = sy = Math.max(.02, back(q)) } else if (e.kind === 'out') { sx = sy = Math.max(.02, 1 - q * q) }
 if (e.fall && q === 1) { const r = (t - e.delay - e.dur) / .16; if (r < 1) { const z = Math.sin(Math.PI * r); sy = 1 - .16 * z; sx = 1 + .1 * z } }
 if (o.live && !e.bg && ready(SH[i]).alive && (e.kind === 'stay' || q === 1) && !calm.matches) { let h = 0; for (const c of e.key) h += c.charCodeAt(0); sy *= 1 + .011 * Math.sin(clock * 2.1 + h) }
 if (o.talk && e.key === o.who) { sy *= 1 + .07 * o.talk; sx *= 1 - .03 * o.talk }
 shape(i, x, y, sx, sy, turn);
}
let ground = null, groundKey = '';
function show(p, t, o) {
 let i = 0; if (o.keep) { while (i < p.items.length && p.items[i].kind === 'stay' && p.items[i].bg) i++; if (i) {     // the scenery that stands still is one picture
  const key = k * dpr + ':' + p.items.slice(0, i).map(e => e.b.join()).join('|'); if (key !== groundKey) { groundKey = key; ground = ground || document.createElement('canvas'); ground.width = Math.round(W * k * dpr); ground.height = Math.round(H * k * dpr); const was = g; g = ground.getContext('2d'); g.scale(ground.width / W, ground.height / H); for (const e of p.items.slice(0, i)) shape(e.b[0], e.b[1], e.b[2]); g = was } g.drawImage(ground, 0, 0, W, H) } }
 for (; i < p.items.length; i++) entry(p.items[i], t, o);
}

// ---- the bubble as a thing in the hand: where it wants to be (T) and how far it still is from there (lag), a spring
const F = ['x', 'y', 'w', 'h', 'mx', 'my'], T = {x: 100, y: 200, w: 46, h: 24, mx: 104, my: 220}, lag = {}, vel = {}; for (const f of F) lag[f] = vel[f] = 0; let grown = 1, drag = null, hand = null, fresh = false;
const now = () => { const b = {}; for (const f of F) b[f] = T[f] + lag[f]; return b };
function aimAt(b, jump) { for (const f of F) { if (b[f] === undefined) continue; if (!jump && !calm.matches) lag[f] += T[f] - b[f]; else lag[f] = vel[f] = 0; T[f] = b[f] } }
let crowd = {}; const folk = () => crowd, keyOf = (w, p) => first + w + ' ' + p, goOf = (w, p) => pic.goes[keyOf(w, p)], placesOf = w => ['left', 'over', 'right'].filter(p => goOf(w, p)), spot = (w, p) => boxOf(goOf(w, p).f[0].find(isB));
const size0 = () => { const b = Object.keys(folk()).flatMap(w => placesOf(w).map(p => spot(w, p))).sort((a, b) => a.h - b.h)[0]; return [b.w, Math.min(b.h, 25)] };   // in the tray it always fits, tail and all
function home(jump) { const [w, h] = size0(), x = 100, y = H + (CAP + trayH / 2) / k - 3; aimAt({x, y, w, h, mx: x + 5, my: y + h / 2 + 8}, jump) }
const aiming = () => phase === 'aim' || phase === 'more', settled = () => who && !drag && Math.abs(lag.x) + Math.abs(lag.y) < 1.2;
function give(w, p) {
 if (!aiming() || !folk()[w]) return false; const ps = placesOf(w); if (!ps.length) return false; if (!p || !ps.includes(p)) p = ps.includes('over') ? 'over' : ps[0]; const other = who !== w; who = w; place = p; fresh = false; aimAt(spot(w, p)); if (other) sfx.up(); else sfx.tick(); panel(); return true;
}
function takeBack(jump) { who = place = null; home(jump); panel() }
/** While it is carried the tail keeps to that mouth; the mouth itself is a mix of what the places say. */
function carry(x, y) {
 T.x = clamp(x, T.w / 2 + 1.5, W - T.w / 2 - 1.5); T.y = clamp(y, T.h / 2 + 1.5, H + (CAP + trayH) / k - T.h / 2 - 2);
 if (T.y > H + 5) { if (who) { who = place = null; const [w, h] = size0(); aimAt({w, h}); panel() } fresh = true }
 if (fresh && T.y <= H + 5) { const near = w => Math.hypot(folk()[w].x - T.x, folk()[w].y - (T.y + 12)); let best = who; for (const w of Object.keys(folk())) if (placesOf(w).length && (!best || near(w) < near(best) - (best === who ? 7 : 0))) best = w; if (best !== who) { who = best; place = null; sfx.tick() } }
 if (!who) { aimAt({mx: T.x + 5, my: T.y + T.h / 2 + 8}); return }
 let s = 0, mx = 0, my = 0, best = null, bd = 1e9; for (const p of placesOf(who)) { const b = spot(who, p), d = Math.hypot(b.x - T.x, b.y - T.y), z = 1 / (d * d + .5); s += z; mx += b.mx * z; my += b.my * z; if (d < bd) { bd = d; best = p } }
 const m = {mx: mx / s, my: my / s}; if (Math.hypot(m.mx - T.mx, m.my - T.my) > 8) aimAt(m); else { T.mx = m.mx; T.my = m.my } if (best !== place) { place = best; const b = spot(who, best); aimAt({w: b.w, h: b.h}); panel() }
}

// ---- drawing the whole
/** Picture 8: a dotted line from the speaker's eyes to the one he sees first, over the top of the bubble if it hangs in between. */
function sight() {
 const f = folk(), e = f[who], turned = phase === 'more', to = who === 'gran' ? !turned ? {x: 17, y: 100} : place === 'right' ? f.thief : f.postman : who === 'postman' ? {x: 62, y: 100} : who === 'thief' ? place === 'left' ? f.gran : f.postman : {x: 191, y: 98}, d = Math.sign(to.x - e.x), a = [e.x + d * 5, e.y - 5], z = [to.x - d * 7, to.y - 7], far = Math.abs(z[0] - a[0]), up = far > 55 ? 58 : far > 25 ? 10 : 2, N = Math.max(3, Math.round(far / 5));
 for (const [r, c] of [[1.9, CREAM], [1.15, INK]]) for (let i = 0; i <= N; i++) { const t = i / N, x = a[0] + (z[0] - a[0]) * t, y = a[1] + (z[1] - a[1]) * t - up * 2 * t * (1 - t); g.beginPath(); g.arc(x, y, i === N ? r * 1.9 : r, 0, 7); g.fillStyle = c; g.fill() }
}
function dashed() {
 g.save(); g.lineJoin = 'round'; for (const p of placesOf(who)) { const b = spot(who, p), r = new Path2D(), on = p === place; if (on && !drag) continue; rrect(r, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 9); g.setLineDash([]); g.strokeStyle = CREAM; g.lineWidth = on ? 3.4 : 2.6; g.stroke(r); g.setLineDash([4, 3.4]); g.strokeStyle = INK; g.lineWidth = on ? 1.7 : 1; g.stroke(r) } g.restore();
}
function signs() {      // small empty bubbles: these ones can talk
 Object.values(folk()).forEach((w, i) => { const q = calm.matches ? 0 : Math.max(0, Math.sin(clock * 3.2 - i * 1.1)), x = w.x, y = Math.max(9, w.y - 21) - q * 2.6, p = new Path2D(); rrect(p, x - 7, y - 5, 14, 9.5, 3.5); const t = new Path2D(); t.moveTo(x - 2.4, y + 3); t.lineTo(x, y + 9); t.lineTo(x + 2.4, y + 3); t.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2; g.stroke(t); g.stroke(p); g.fillStyle = '#ffffff'; g.fill(p); g.fill(t); g.fillStyle = INK; for (const d of [-3.4, 0, 3.4]) { g.beginPath(); g.arc(x + d, y - .2, 1, 0, 7); g.fill() } });
}
function draw() {
 if (!$('pages').hidden) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const slide = sheet && !calm.matches ? out(clamp((clock - sheetAt) / .42, 0, 1)) : 1;
 g.save(); g.scale(k, k); g.beginPath(); g.rect(0, 0, W, H); g.clip();
 if (slide < 1) { g.drawImage(sheet, -W * slide, 0, W, H); g.translate(W * (1 - slide), 0) } else sheet = null;
 const face = who && folk()[who], moving = change && clock - change.at < change.end, t = change ? clock - change.at : 0; let top = false;
 if (aiming()) {
  const inside = settled() && !moving; top = !inside; show(moving ? change : still(inside ? goOf(who, place).f[0] : base), t, {live: true, keep: true, B: e => { if (inside) bubble(now(), face) }}); if (who && aiming() && (drag || (n > 2 && inside))) dashed(); if (n === 8 && who && inside && !moving) sight(); if (n === 1 && !who && !drag && !count(1)[0] && slide === 1) signs();
 } else {
  const puff = act && act.i === 0 ? clamp((clock - act.at) / .4, 0, 1) : 1, s = calm.matches ? 0 : Math.sin(puff * Math.PI * 2) * (1 - puff);
  show(moving ? change : still(last), t, {live: true, keep: true, who: act && (act.face.id || act.who), talk: s, B: (e, q) => { const f = act && act.face; if (!e.b) bubble(boxOf(e.a), f, 1 - q * q, 1 - q * q); else if (!e.a) bubble(boxOf(e.b), f, back(q), back(q)); else { const a = boxOf(e.a), b = boxOf(e.b), z = inout(q); for (const c of F) a[c] += (b[c] - a[c]) * z; bubble(a, f, 1 + .13 * s, 1 - .2 * s) } }});
 }
 g.restore(); if (top) { g.save(); g.scale(k, k); bubble(now(), face, back(grown), back(grown)); g.restore() }
}

// ---- the course of a picture
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s };
function caption(s, help) { put('cap', s); $('cap').className = help ? 'help' : '' }
function panel() {
 const done = phase === 'done', win = done && act.go.won, [a, b] = count(n); $('app').className = win ? 'won' : '';
 $('say').hidden = done; $('say').disabled = !(aiming() && who); $('again').hidden = !done; $('again').className = win ? 'quiet' : 'big'; $('next').hidden = !win; $('pics').hidden = !won[1] || (win && k * W < 340 && n === 1); $('mute').hidden = !!win;
 put('num', `${n} of ${LAST}`); put('tray', win ? `Granted. ${a} of ${b} endings seen` : done ? `${a} of ${b} endings seen` : phase === 'more' && !who ? 'One more go' : ''); $('tray').style.fontSize = k * W < 340 ? '15px' : ''; $('tray').style.paddingRight = phase === 'more' ? `calc(50% + ${Math.round(23 * k)}px)` : '';
 if (phase === 'aim') caption(n === 1 && !won[1] ? who ? 'Now press Say it.' : 'Who says it? Tap somebody.' : n === 3 && !won[3] ? 'You can drag the bubble to one side.' : '', true);
 for (const el of $('folk').children) { el.setAttribute('aria-pressed', el.id === 'p-' + who); el.disabled = !aiming() }
}
/** Who can speak now. Somebody who has moved since the start and has no face of his own in who2 is found by his mouth. */
function gather() {
 crowd = {}; for (const key of Object.keys(pic.goes)) { if (!key.startsWith(first) || key.slice(first.length).includes(';')) continue; const w = key.slice(first.length).split(' ')[0]; if (crowd[w]) continue; const f = (tries && pic.who2 && pic.who2[w]) || (!tries && pic.who[w]), b = pic.goes[key].f[0].find(isB); crowd[w] = f || {...(pic.who[w] || {label: 'the ' + w}), x: b[5], y: b[6]} }
}
function people() {
 const f = folk(); $('folk').textContent = ''; for (const w of Object.keys(f).sort((a, b) => f[a].x - f[b].x)) { const e = document.createElement('button'); e.id = 'p-' + w; e.setAttribute('aria-label', 'Give the bubble to ' + f[w].label); e.style.left = f[w].x * k + 'px'; e.style.top = f[w].y * k + 'px'; e.onclick = () => who === w ? say() : (give(w), tell()); $('folk').append(e) }
}
const tell = () => { if (who) put('live', `The bubble hangs ${place === 'over' ? 'over' : 'to the ' + place + ' of'} ${folk()[who].label}.`) };
function fit() { const h = $('wish'); for (let s = 23; s > 14; s--) { h.style.fontSize = s + 'px'; if (document.querySelector('header').scrollHeight <= 78) break } }
function start(m) {
 m = clamp(m | 0 || 1, 1, LAST); const focus = document.activeElement && document.activeElement.tagName === 'BUTTON' && ['again', 'next', 'say'].includes(document.activeElement.id), same = m === n && last; $('pages').hidden = true; let from = null;
 if (same) { const b = act && last.find(isB); from = last; if (b) { aimAt(boxOf(b), true); grown = 1 } else grown = 0 } else if (last) { sheet = document.createElement('canvas'); sheet.width = Math.round(W * k * dpr); sheet.height = Math.round(H * k * dpr); sheet.getContext('2d').drawImage(cv, 0, 0); sheetAt = clock; grown = 0 }
 n = m; pic = ALL[n - 1]; phase = 'aim'; tries = 0; first = ''; gather(); act = null; drag = hand = null; base = pic.start.filter(i => !isB(i)); change = from && !calm.matches ? plan(from.filter(i => !isB(i)), base) : null; if (change) change.cues = []; last = base; who = place = null; home(grown === 0);
 const sky = ready(SH[(base.find(isBg) || base[0])[0]]).draw.find(d => d.c); document.body.style.background = innerWidth > 700 && sky ? sky.c : CREAM; document.documentElement.style.background = document.body.style.background;
 put('wish', pic.wish); put('note', pic.note || ''); $('note').hidden = !pic.note; put('live', ''); mem.set('level', n); people(); panel(); fit(); if (focus) { const e = $('folk').firstChild; if (e) e.focus({preventScroll: true}) }
}
function say() {
 if (!aiming() || !who || drag) return false; const go = goOf(who, place); if (!go) return false; aimAt({}, true); for (const f of F) lag[f] = vel[f] = 0; const mine = document.activeElement; act = {go, key: keyOf(who, place), who, face: folk()[who], i: 0, at: clock, keys: mine && (mine.id === 'say' || mine.parentNode === $('folk'))}; change = null; last = go.f[0]; phase = 'play'; caption(''); put('live', ''); voice(who); if (navigator.vibrate) try { navigator.vibrate(12) } catch (e) {} panel(); return true;
}
function to(i) { const go = act.go; change = plan(go.f[i - 1], go.f[i], act.face); if (calm.matches) change.end = 0; last = go.f[i]; act.i = i; act.at = clock; caption(go.cap[i] || ''); act.hold = change.end + (i === 1 ? go.cap[1] ? Math.max(1.3, .5 + .24 * go.cap[1].split(' ').length) : .35 : .25) }
function finish() {
 const {go} = act, e = ending(go); if (!(seen[n] = seen[n] || []).includes(e)) { seen[n].push(e); mem.set('seen', JSON.stringify(seen)) }
 if (!go.won && go.over === false) { act.i = 3; act.at = clock; act.hold = 1; return }
 if (go.won) { won[n] = 1; mem.set('won', JSON.stringify(won)); sfx.bell() } phase = 'done'; panel(); if (act.keys) (go.won ? $('next') : $('again')).focus({preventScroll: true});
}
function onward() {     // the first go went well: everything stays as it is, the bubble comes back
 const f2 = act.go.f[2], b = f2.find(isB), keys = act.keys; if (b) { aimAt(boxOf(b), true); grown = 1 } else grown = 0; first = act.key + ';'; if (!Object.keys(pic.goes).some(x => x.startsWith(first))) { const twin = Object.keys(pic.goes).find(x => x.includes(';') && ending(pic.goes[x.split(';')[0]]) === ending(act.go)); first = twin.split(';')[0] + ';' }
 tries = 1; phase = 'more'; act = null; who = place = null; gather(); const w = Object.keys(folk()).find(x => placesOf(x).length); base = goOf(w, placesOf(w)[0]).f[0].filter(i => !isB(i)); change = calm.matches ? null : plan(f2.filter(i => !isB(i)), base); last = base; home(grown === 0); people(); panel(); put('live', 'One more go.'); if (keys) $('folk').firstChild.focus({preventScroll: true});
}
function skip() { if (phase !== 'play' || act.i === 0) return; if (clock - act.at < .12) return; if (clock - change.at < change.end) { change.end = Math.min(change.end, clock - change.at); if (act.i === 2) act.hold = 0; else act.hold = Math.min(act.hold, clock - act.at + 1.1) } else act.hold = 0 }
function step(dt) {
 clock += dt; if (grown < 1) grown = Math.min(1, calm.matches ? 1 : grown + dt / .28);
 for (const f of F) { if (!lag[f] && !vel[f]) continue; vel[f] += (-430 * lag[f] - 33 * vel[f]) * dt; lag[f] += vel[f] * dt; if (Math.abs(lag[f]) < .02 && Math.abs(vel[f]) < .5) lag[f] = vel[f] = 0 }
 if (change) while (change.cues.length && clock - change.at >= Math.min(...change.cues)) { change.cues.splice(change.cues.indexOf(Math.min(...change.cues)), 1); sfx.thud() }
 if (phase !== 'play') return; const t = clock - act.at; if (act.i === 0) { if (t >= .42) to(1) } else if (t >= act.hold) { if (act.i === 1) to(2); else if (act.i === 2) finish(); else onward() }
}

// ---- finger and mouse
const at = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k} };
function person(p, far) { let best = null, bd = far; for (const [w, f] of Object.entries(folk())) { const dy = p.y < f.y ? f.y - p.y : Math.max(0, p.y - f.y - 8) * .22, d = Math.hypot(p.x - f.x, dy); if (d < bd && placesOf(w).length) { bd = d; best = w } } return best }
const onBubble = p => { const b = now(); return Math.abs(p.x - b.x) < b.w / 2 + 3 && Math.abs(p.y - b.y) < b.h / 2 + 3 };
cv.addEventListener('pointerdown', e => { audio(); if (hand || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); if (phase === 'play') return skip(); if (!aiming()) return; try { cv.setPointerCapture(e.pointerId) } catch (x) {} const p = at(e); hand = {id: e.pointerId, p, on: onBubble(p)} });
cv.addEventListener('pointermove', e => {
 if (!hand || hand.id !== e.pointerId || !aiming()) return; const p = at(e);
 if (!drag) {
  if (Math.hypot(p.x - hand.p.x, p.y - hand.p.y) * k < 7) return;
  if (!who && !hand.on && hand.p.y < H) { const w = person(hand.p, 45); if (!w) return; give(w); drag = {x: T.x - hand.p.x, y: T.y - hand.p.y} }
  else { const b = now(); for (const f of F) lag[f] = vel[f] = 0; Object.assign(T, b); fresh = !who; drag = {x: T.x - hand.p.x, y: T.y - hand.p.y} }
  cv.classList.add('held');
 }
 carry(p.x + drag.x, p.y + drag.y);
});
function letGo(e, lost) {
 if (!hand || hand.id !== e.pointerId) return; const h = hand; hand = null; cv.classList.remove('held'); if (!aiming()) { drag = null; return }
 if (drag) { drag = null; if (who) give(who, place); else takeBack(); return } if (lost) return;
 if (h.on && who) { const f = folk(), b = now(), under = Object.keys(f).find(w => w !== who && Math.abs(f[w].x - b.x) < b.w / 2 && Math.abs(f[w].y - b.y) < b.h / 2 + 4 && Math.abs(f[w].x - h.p.x) < 20); if (under) give(under); else vel.y = -90; return }
 if (h.on || h.p.y > H) { if (!who) vel.y = -170; return }     // a tap on the waiting bubble: it hops, it wants to be somewhere
 const w = person(h.p, 34); if (w && w !== who) give(w); else if (w) vel.y = -90;
}
cv.addEventListener('pointerup', e => letGo(e)); cv.addEventListener('pointercancel', e => letGo(e, true));
// ---- keys: Tab goes from one to the next, Enter gives and then says, arrows move the bubble
addEventListener('keydown', e => {
 if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && !$('pages').hidden) return closePages(); if (!$('pages').hidden) return;
 const el = document.activeElement, on = el && el.parentNode === $('folk') ? el.id.slice(2) : null;
 if (e.key.startsWith('Arrow') && aiming() && !drag) { e.preventDefault(); const w = who || on || $('folk').firstChild.id.slice(2); if (!who) give(w); else if (e.key === 'ArrowUp') give(w, 'over'); else { const all = [...$('folk').children].flatMap(b => placesOf(b.id.slice(2)).map(p => [b.id.slice(2), p])), i = all.findIndex(x => x[0] === who && x[1] === place) + (e.key === 'ArrowLeft' ? -1 : 1); if (all[i]) give(...all[i]) } if (on) $('p-' + who).focus({preventScroll: true}); tell() }
 else if (e.key === 'Enter' && (!el || el.tagName !== 'BUTTON')) { if (phase === 'play') skip(); else say() }
});

// ---- the page of nine
let backTo = 'aim';
function pages() {
 if ($('pages').hidden && phase !== 'pages') backTo = phase; phase = 'pages'; const all = ALL.every((_, i) => won[i + 1]), box = $('nine'), px = Math.min(innerWidth - 24, (innerHeight - 170) / 3 * 200 / 180 * 3, 760); box.style.maxWidth = Math.floor(px) + 'px'; box.textContent = ''; $('pages').hidden = false;
 put('head', all ? 'That was all nine. Everybody believed every word.' : 'Pictures'); put('back', all && backTo === 'done' ? 'First picture' : 'Back');
 ALL.forEach((p, i) => {
  const m = i + 1, open = m <= reached() || won[m], b = document.createElement('button'), [x, y] = count(m); b.id = 'pic-' + m; b.disabled = !open; b.setAttribute('aria-label', open ? `Picture ${m}, ${p.wish} ${x} of ${y} endings seen` : `Picture ${m}, not yet`);
  if (!open) { const z = document.createElement('i'); z.textContent = m; b.append(z, document.createTextNode('\u00a0')) }
  else { const c = document.createElement('canvas'), z = px / 3 * Math.min(2, devicePixelRatio || 1); c.width = Math.round(z); c.height = Math.round(z * .9); b.append(c); const go = won[m] && Object.values(p.goes).find(q => q.won), was = [g, pic]; g = c.getContext('2d'); pic = p; g.scale(c.width / W, c.height / H); show(still(go ? go.f[2] : p.start), 9, {B: e => bubble(boxOf(e.b), null)}); [g, pic] = was; b.append(`${x} of ${y}`); if (x === y) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 6 6.3.6-4.800 4.300 1.500 6.500L10 15l-5.700 3.400 1.500-6.500L1 7.600 7.300 7z"/></svg>') }
  b.onclick = () => start(m); box.append(b);
 }); $('back').focus({preventScroll: true});
}
function closePages() { if ($('back').textContent === 'First picture') return start(1); $('pages').hidden = true; phase = backTo; $('pics').focus({preventScroll: true}) }
$('back').onclick = closePages; $('pics').onclick = () => { if (phase === 'play') return; pages() }; $('say').onclick = say; $('again').onclick = () => start(n); $('next').onclick = () => n === LAST ? pages() : start(n + 1);
const heard = () => { $('mute').setAttribute('aria-pressed', sound); $('wave').style.display = sound ? '' : 'none'; $('cross').style.display = sound ? 'none' : '' }; $('mute').onclick = () => { sound = !sound; mem.set('sound', sound ? 'on' : 'off'); heard(); sfx.tick() }; heard();

function size() {
 const a = $('app'), s = getComputedStyle(a), w = a.clientWidth, h = a.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom); k = Math.max(1, Math.min(w / W, (h - 78 - 62 - CAP - 24) / (H + 26), 3.8)); dpr = Math.min(3, devicePixelRatio || 1); trayH = Math.round(26 * k + 24);
 const px = Math.floor(W * k), pic0 = Math.floor(H * k), py = pic0 + CAP + trayH; cv.width = Math.round(px * dpr); cv.height = Math.round(py * dpr); cv.style.width = px + 'px'; cv.style.height = $('stage').style.height = py + 'px'; $('stage').style.width = px + 'px'; for (const q of ['header', 'footer']) document.querySelector(q).style.width = px + 'px';
 $('cap').style.top = pic0 + 'px'; $('cap').style.height = CAP + 'px'; $('tray').style.top = pic0 + CAP + 'px'; $('tray').style.height = trayH + 'px'; if (last) { people(); if (!who && aiming()) home(true); panel(); fit(); if (!$('pages').hidden) pages() }
}
size(); start(+Q.get('level') || +mem.get('level') || 1); addEventListener('resize', size);
window.GAME = {get n() { return n }, get phase() { return phase }, get who() { return who }, get place() { return place }, get k() { return k }, get act() { return act }, start, give, say, places: placesOf, spot, bubble: now, folk, box() { const r = cv.getBoundingClientRect(); return new DOMRect(r.left, r.top, W * k, H * k) }};
let then = 0;
if (TEST) { window.TICK = s => { for (let l = s; l > 1e-6; l -= 1 / 60) step(Math.min(l, 1 / 60)); draw() }; draw() }
else requestAnimationFrame(function loop(t) { let dt = Math.min(.05, (t - then) / 1000 || 0); then = t; while (dt > 0) { step(Math.min(dt, 1 / 60)); dt -= 1 / 60 } draw(); requestAnimationFrame(loop) });
})();
