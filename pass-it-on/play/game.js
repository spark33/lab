// Pass It On: the line, the whisper, and what the van brings.
(function () {
'use strict';
const $ = id => document.getElementById(id), cv = $('c'), pv = $('pic'), Q = new URLSearchParams(location.search), TEST = Q.has('test'), SH = PICS.shapes, ALL = PICS.levels, LAST = ALL.length;
const INK = '#35292f', CREAM = '#fff6e4', SNOW = '#fffdf6', RED = '#d9482b', FONT = 'Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif', W = 200, PH = 128;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inout = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
let g = cv.getContext('2d'), k = 1.95, dpr = 1, clock = 0, Y0 = 0, GH = 152;     // the garden shows Y0..Y0+GH of its own height
let n = 1, lev = ALL[0], phase = 'aim', line = ['S'], old = '', act = null, began = 0, touched = false, grownAt = -9, vanAt = -9, frameNow = null, cut = null, order = [], nb = {};

// ---- progress and sound. seen[n] = endings found, won[n] = granted once, notes[n] = letter -> [heard, said]
const mem = {get(a) { try { return localStorage.getItem('pass-it-on.' + a) } catch (e) { return null } }, set(a, v) { try { localStorage.setItem('pass-it-on.' + a, v) } catch (e) {} }}, load = a => { try { return JSON.parse(mem.get(a)) || {} } catch (e) { return {} } };
const seen = load('seen'), won = load('won'), notes = load('notes'), lost = {};
const kinds = m => new Set(Object.values(ALL[m - 1].goes).map(x => x.end)), caps = (m, l) => new Set(l.map(x => ALL[m - 1].ends[x].cap)), count = m => { const all = kinds(m); return [caps(m, (seen[m] || []).filter(x => all.has(x))).size, caps(m, [...all]).size] };     // two drawings with the same line count once
const reached = () => { let m = 1; while (m < LAST && won[m]) m++; return m };
let sound = mem.get('sound') !== 'off', ac = null, hiss = null;
function audio() { if (!sound || TEST) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch (e) { ac = null } return ac }
function tone(f, dur, vol, at = 0, type = 'sine', f2 = f) { const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur) }
const VOICE = {S: 2500, G: 1100, N: 1500, B: 760, T: 2900, P: 3300, F: 2700, A: 1900};
/** A whisper: a few short puffs of filtered noise, as many as there are words. */
function whisper(c, text) {
 const a = audio(); if (!a) return; if (!hiss) { hiss = a.createBuffer(1, a.sampleRate * .5, a.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
 text.split(' ').slice(0, 4).forEach((w, i) => { const t = a.currentTime + i * .09, s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(), d = .06 + w.length * .008; s.buffer = hiss; f.type = 'bandpass'; f.Q.value = 3.5; f.frequency.setValueAtTime((VOICE[c] || 1800) * (1 + (i % 2) * .16), t); f.frequency.exponentialRampToValueAtTime((VOICE[c] || 1800) * .8, t + d); v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.3, t + .015); v.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(v).connect(a.destination); s.start(t, Math.random() * .3); s.stop(t + d) });
}
const sfx = {step(i) { tone(420 + i * 70, .06, .1, 0, 'triangle') }, undo() { tone(420, .07, .08, 0, 'triangle', 300) }, horn() { for (const f of [349, 440]) { tone(f, .13, .07, 0, 'square'); tone(f, .24, .07, .17, 'square') } }, thud() { tone(130, .16, .35, 0, 'triangle', 60) }, pling() { tone(1046, .9, .14); tone(1568, 1.1, .1, .11) }};
const buzz = ms => { if (navigator.vibrate) try { navigator.vibrate(ms) } catch (e) {} };

// ---- the drawings
function rrect(p, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath() }
function ready(s) {
 return s.draw || (s.draw = s.ops.map(o => {
  const p = new Path2D(), t = o[0];
  if (t === 'd') p.ellipse(o[2], o[3], Math.max(o[4], .01), Math.max(o[5], .01), o[6] || 0, 0, 7); else if (t === 'p') { for (let i = 2; i < o.length; i += 2) p.lineTo(o[i], o[i + 1]); p.closePath() }
  else if (t === 'l') { for (let i = 3; i < o.length; i += 2) p.lineTo(o[i], o[i + 1]); return {t, c: o[1], w: o[2], p} } else if (t === 'b') rrect(p, o[2], o[3], o[4], o[5], o[6] || 0);
  else if (t === 't') return {t, c: o[1], size: o[2], text: o[3], x: o[4], y: o[5]}; else return {t, c: o[1], a: o[2], holes: o[3]};
  return {t, c: o[1], p};
 }));
}
function frame(f) {
 for (const it of f) {
  g.save(); g.translate(it[1], it[2]); g.lineCap = g.lineJoin = 'round';
  for (const d of ready(SH[it[0]])) {
   if (d.t === 'l') { g.strokeStyle = d.c; g.lineWidth = d.w; g.stroke(d.p) } else if (d.t === 's') { g.globalAlpha = d.a; g.fillStyle = d.c; g.beginPath(); g.rect(0, 0, W, 160); for (const h of d.holes) { g.moveTo(h[0] + h[2], h[1]); g.ellipse(h[0], h[1], h[2], h[3], 0, 0, 7, true) } g.fill('evenodd'); g.globalAlpha = 1 }
   else { g.fillStyle = d.c; if (d.t === 't') { g.font = `700 ${d.size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, d.x, d.y) } else g.fill(d.p) }
  }
  g.restore();
 }
}
function sheet(w, h, f) { const c = document.createElement('canvas'), was = g; c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); g = c.getContext('2d'); f(c); g = was; return c }
const pictures = new Map();
function picture(f) { let c = pictures.get(f); if (!c) pictures.set(f, c = sheet(pv.width, pv.height, () => { g.scale(pv.width / W, pv.height / PH); g.fillStyle = CREAM; g.fillRect(0, 0, W, PH); frame(f) })); return c }

// ---- the garden: who stands where, the ways between them
const who = c => lev.people[c], mid = c => { const p = who(c); return {x: p.x, y: (p.head[1] + p.y) / 2} }, foot = c => [who(c).x, who(c).y - 5];
const way = (a, b) => { const q = lev.paths[a + b], r = !q && lev.paths[b + a]; return q || (r ? [...r].reverse() : [foot(a), foot(b)]) }, last = () => line[line.length - 1], open = () => (nb[last()] || []).filter(c => !line.includes(c));
const lengths = q => { const o = [0]; for (let i = 1; i < q.length; i++) o.push(o[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return o };
function along(q, t) { const l = lengths(q), s = l[l.length - 1] * t; let i = 1; while (i < q.length - 1 && l[i] < s) i++; const f = clamp((s - l[i - 1]) / (l[i] - l[i - 1] || 1), 0, 1); return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f, i] }
function dotted(q, r, c, gap = 4.6) { const l = lengths(q), all = l[l.length - 1], m = Math.max(2, Math.round(all / gap)); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= m; i++) { const p = along(q, i / m); g.moveTo(p[0] + r, p[1]); g.arc(p[0], p[1], r, 0, 7) } g.fill() }
function string(q, w = 3.2, c = RED) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.stroke() }
function arrow(q, c = RED) { const [x, y, i] = along(q, .5), a = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(5, 0); g.lineTo(-3, 4.6); g.lineTo(-3, -4.6); g.fill(); g.restore() }
/** The line through these letters; the last stretch only as far as q. */
function route(ls, q = 1) { for (let i = 1; i < ls.length; i++) { const w = way(ls[i - 1], ls[i]), end = i === ls.length - 1; if (end && q < 1) { const p = along(w, q); string([...w.slice(0, p[2]), [p[0], p[1]]]) } else { string(w); arrow(w) } } }
let ground = null;
/** Where path q runs across path o away from both ends: the short bit of q round every such place. */
function crossings(q, o) {
 const r = [], l = lengths(q), all = l[l.length - 1], m = lengths(o), am = m[m.length - 1];
 for (let i = 1; i < q.length; i++) for (let j = 1; j < o.length; j++) {
  const [a, b, c, d] = [q[i - 1], q[i], o[j - 1], o[j]], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], z = ux * vy - uy * vx; if (Math.abs(z) < 1e-6) continue;
  const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / z, u = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / z; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
  const at = l[i - 1] + t * (l[i] - l[i - 1]), ot = m[j - 1] + u * (m[j] - m[j - 1]); if (at < 9 || at > all - 9 || ot < 9 || ot > am - 9) continue; r.push([-4.5, -2, 0, 2, 4.5].map(e => along(q, clamp((at + e) / all, 0, 1)).slice(0, 2)));
 } return r;
}
function floor() {
 ground = sheet(cv.width, cv.height, () => {
  g.scale(k * dpr, k * dpr); g.translate(0, -Y0); const first = lev.ground.length && ready(SH[lev.ground[0][0]])[0], under = first ? first.c : CREAM; g.fillStyle = under; g.fillRect(0, Y0, W, GH + 1); frame(lev.ground);
  const ways = Object.values(lev.paths); ways.forEach((q, i) => { g.globalAlpha = 1; for (const o of ways.slice(0, i)) for (const z of crossings(q, o)) string(z, 7.5, under); dotted(q, 1.1, lev.dots) });     // where two cross, the later one goes over a gap in the other
 });
}

// ---- words: bubbles, names, notes. Boxes are [x0, y0, x1, y1] in garden units
const font = s => `700 ${s}px ${FONT}`, wide = (t, s) => { g.font = font(s); return g.measureText(t).width }, least = (u, px) => Math.max(u, px / k);
const NAME = () => least(5.7, 11.5), NOTE = () => least(5.7, 11.3), SAY = () => least(8.6, 14.5), small = k => k < 1.8 ? 12 : 13;
const wrap = (t, m = 11) => { if (t.length <= m) return [t]; const w = t.split(' '); let b = [t], bl = t.length; for (let i = 1; i < w.length; i++) { const q = [w.slice(0, i).join(' '), w.slice(i).join(' ')], l = Math.max(q[0].length, q[1].length); if (l < bl) { bl = l; b = q } } return b };
const over = (a, b, pad = 0) => Math.max(0, Math.min(a[2], b[2]) + pad - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) + pad - Math.max(a[1], b[1]));
function nameAt(c) { const p = who(c), s = NAME(), w = wide(p.label, s) / 2; return {x: clamp(p.x, w + 1.5, W - w - 1.5), y: p.y + s * .85, w, s} }
const nameBox = c => { const q = nameAt(c); return [q.x - q.w - .5, q.y - q.s * .55, q.x + q.w + .5, q.y + q.s * .55] };
const faceBox = c => { const p = who(c), r = p.r; return [p.head[0] - r * 1.15, Math.min(p.head[1] - r * 1.3, p.top === undefined ? 1e9 : Math.max(p.top, p.head[1] - r * 2)), p.head[0] + r * 1.15, p.head[1] + r * 1.2] };
const bodyBox = c => { const p = who(c), w = c === 'V' ? 15 : Math.min(9, (p.w || 9) * .8); return [p.x - w, p.top === undefined ? p.head[1] - p.r : p.top, Math.min(W, p.x + w), p.y] };
const apart = (b, x, y) => Math.hypot(Math.max(b[0] - x, x - b[2], 0), Math.max(b[1] - y, y - b[3], 0));
/** Finds a box for every bubble: never on a face, a name or another bubble, near the one who speaks. list: {c, text, size} */
const horn = c => { const p = who(c), s = lev.scene === 2 || lev.scene === 7 ? -1 : 1, a = p.head[0] + s * p.r, b = p.head[0] + s * p.r * 3.3; return [Math.min(a, b), p.head[1] - p.r * 1.9, Math.max(a, b), p.head[1] + p.r * .4] };     // the ear trumpet is the habit: keep it in sight
function place(list) {
 const cs = Object.keys(lev.people), faces = cs.filter(c => c !== 'V').map(faceBox), names = cs.map(nameBox), bodies = cs.map(bodyBox), horns = cs.filter(c => c === 'G' || c === 'N').map(horn), hard = (b, p = 0) => faces.reduce((s, q) => s + over(b, q, 1 + p), 0) * 8 + names.reduce((s, q) => s + over(b, q, .5), 0) * 10;
 const opt = list.map(e => {
  const p = who(e.c), [hx, hy] = p.head, r = e.c === 'V' ? 7 : p.r, o = [], one = wrap(e.text), two = e.text.length > 7 ? wrap(e.text, 5) : one;
  for (const ls of two.length > one.length ? [one, two] : [one]) { const w = Math.max(...ls.map(t => wide(t, e.size))) + e.size * .95, h = e.size * (1.12 * ls.length + .55), more = ls === one ? 0 : 5;
  for (let dx = -60; dx <= 60; dx += 4) for (let dy = -46; dy <= 46; dy += 4) {
   const b = [hx + dx - w / 2, hy + dy - h / 2, hx + dx + w / 2, hy + dy + h / 2]; if (b[0] < 1.5 || b[1] < Y0 + 1.5 || b[2] > W - 1.5 || b[3] > Y0 + GH - 1.5) continue; const gap = apart(b, hx, hy); let near = 0; for (const c of cs) if (c !== e.c && apart(b, who(c).head[0], who(c).head[1]) < gap) near += 30;
   const body = bodies.reduce((s, q, i) => s + over(b, q) * (cs[i] === 'V' ? 1.4 : .8), 0) + horns.reduce((s, q) => s + over(b, q) * 2.5, 0), bad = hard(b); o.push([bad + (gap < r + 1 && e.c !== 'V' ? 60 : 0) + near + body + Math.abs(gap - r - 3) * 2.4 + Math.abs(dx) * .06 + (dy > 8 ? e.c === 'V' || e.c === 'S' ? 200 : 25 : 0) + more, b, bad, ls]);
  } }
  o.sort((a, b) => a[0] - b[0]); return o.slice(0, 160);
 });
 let best = null, bt = 1e9; const ids = list.map((_, i) => i).sort((a, b) => list[b].text.length - list[a].text.length), clash = (z, at, i) => { let s = 0; for (const j of ids) if (j !== i && at[j]) s += over(z[1], at[j][1], 2); return s * 10 };
 for (let r = 0; r < ids.length; r++) { const at = []; for (let q = 0; q < 3; q++) for (const i of [...ids.slice(r), ...ids.slice(0, r)]) { let m = null, mc = 1e9; for (const z of opt[i]) { if (z[0] >= mc) break; const c = z[0] + clash(z, at, i); if (c < mc) { mc = c; m = z } } at[i] = m } const t = ids.reduce((s, i) => s + (at[i] ? at[i][0] + clash(at[i], at, i) : 999), 0); if (t < bt) { bt = t; best = at } }
 let bad = 0; list.forEach((e, i) => { e.box = best && best[i] ? best[i][1] : [2, Y0 + 2, 50, Y0 + 14]; e.lines = best && best[i] ? best[i][3] : [e.text]; if (best && best[i]) bad += best[i][2] + clash(best[i], best, i) }); list.bad = bad; return list;
}
/** All bubbles of a go. First with everybody at full size; when that is too full, the older ones get their small size from the start. */
function plan(says) { const S = SAY(), s = small(k) / k, o = Math.max(s, S * .78); let best = null; for (const f of [1, .9, 0]) { const l = place(says.map((e, i) => ({...e, size: e.c === 'V' ? S * (f ? 1.2 : 1.05) : f ? Math.max(o, S * f) : i === says.length - 1 ? S : o}))); l.old = o; if (!best || l.bad < best.bad) best = l; if (l.bad < 1) break } return best }
function bubble(e, z, scale, hot) {
 const p = who(e.c), [hx, hy] = e.c === 'V' ? [p.x - 6, p.head[1]] : p.head, r = e.c === 'V' ? 3 : e.c === 'T' ? p.r * .6 : p.r, b = e.box, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, ax = clamp(hx, b[0], b[2]), ay = clamp(hy, b[1], b[3]), s = scale, x0 = ax + (b[0] - ax) * s, x1 = ax + (b[2] - ax) * s, y0 = ay + (b[1] - ay) * s, y1 = ay + (b[3] - ay) * s, bx = clamp(hx, x0 + 5, x1 - 5), by = clamp(hy, y0 + 4, y1 - 4), m = Math.hypot(hx - bx, hy - by) || 1, tx = hx + (bx - hx) / m * (r + 1.2), ty = hy + (by - hy) / m * (r + 1.2), u = -(hy - by) / m * 2.8, v = (hx - bx) / m * 2.8;
 g.save(); g.translate(tx, ty); g.scale(z, z); g.translate(-tx, -ty); const box = new Path2D(), tail = new Path2D(); rrect(box, x0, y0, x1 - x0, y1 - y0, 3.6); tail.moveTo(bx + u, by + v); tail.lineTo(tx, ty); tail.lineTo(bx - u, by - v);
 g.lineJoin = 'round'; if (hot) { g.strokeStyle = RED; g.lineWidth = 2.6; g.stroke(tail); g.stroke(box) } g.fillStyle = SNOW; g.fill(box); g.fill(tail); g.fillStyle = INK; g.font = font(e.size * s); g.textAlign = 'center'; g.textBaseline = 'middle'; e.lines.forEach((t, i) => g.fillText(t, (x0 + x1) / 2, (y0 + y1) / 2 + ((i - (e.lines.length - 1) / 2) * 1.12 + .04) * e.size * s)); g.restore();
}
const bare = s => s.replace(/^an? /, '');
/** What a note can say, best first: all of it, only what changed, the same on two lines. */
function noteForms([a, b], c) {
 if (/hiding/.test(b)) return [[bare(a) + ' \u2192 hides'], [bare(a), '\u2192 hides']]; a = bare(a); b = bare(b); if (a === b) { const why = (c === 'G' || c === 'N') && /big|huge/.test(a) ? 'heard it right' : c === 'T' && /biting/.test(a) ? 'one is plenty' : 'same'; return [[a + ' \u2192 ' + why], [a, '\u2192 ' + why]] }
 const x = a.split(' '), y = b.split(' '), cx = x.filter((w, i) => i === x.length - 1 || !y.includes(w)).join(' '), cy = y.filter((w, i) => i === y.length - 1 || !x.includes(w)).join(' '), o = [[a + ' \u2192 ' + b], [a, '\u2192 ' + b]]; if (cx + cy !== a + b) o.push([cx + ' \u2192 ' + cy], [cx, '\u2192 ' + cy]); return o;
}
let speech = null, slips = [];
function settle() {     // the first words, and the notes round them
 speech = place([{c: 'S', text: lev.start, size: SAY()}]); const my = notes[n] || {}, s = NOTE(), cs = Object.keys(lev.people), faces = cs.map(c => c === 'V' ? bodyBox(c) : faceBox(c)), names = cs.map(nameBox), bodies = cs.map(bodyBox), dots = Object.values(lev.paths).flat();
 const list = Object.keys(my).filter(who).map(c => {
  const q = nameAt(c), o = []; noteForms(my[c], c).forEach((ls, f) => { const w = Math.max(...ls.map(t => wide(t, s))) / 2 + s * .4, h = s * (1.1 * ls.length + .3);
   for (let dx = -44; dx <= 44; dx += 2) for (const dy of [0, 1.5, 3, 5, 8, -h - s * 1.15, -h - s * 1.15 - 3]) {
    const x = who(c).x + dx, y = q.y + s * .6 + dy, b = [x - w, y, x + w, y + h]; if (b[0] < 1 || b[2] > W - 1 || b[3] > Y0 + GH - .3 || (dy < 0 && Math.abs(dx) < w + 7)) continue; let z = [0, 3, 5, 8][f] + Math.abs(dx) * .3 + Math.abs(dy) * .5 + (dy < 0 ? 9 : 0) + (Math.abs(dx) > w ? 5 : 0); const own = apart(b, who(c).x, who(c).y); z += Math.max(0, own - 9) * .9; if (cs.some(d => d !== c && apart(b, who(d).x, who(d).y) < own + 1)) z += 14; cs.forEach((d, i) => { z += over(b, faces[i], .5) * 14 + over(b, names[i]) * 10 + (d === 'G' || d === 'N' ? over(b, horn(d)) * 2 : 0) + over(b, bodies[i]) * (d === c ? 1 : 2.5) + over(b, [who(d).x - 7, who(d).y - 8, who(d).x + 7, who(d).y]) * 3 }); z += over(b, speech[0].box, 1) * 9; for (const p of dots) if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) z += 1.2; o.push([z, b, ls]) } });
  return {c, o: o.sort((a, b) => a[0] - b[0]).slice(0, 260)} }), at = {};
 for (let r = 0; r < 4; r++) for (const e of list) { let mc = 1e9; for (const z of e.o) { if (z[0] >= mc) break; let c = z[0]; for (const d in at) if (d !== e.c) c += over(z[1], at[d][1], 1) * 20; if (c < mc) { mc = c; at[e.c] = z } } }
 slips = Object.entries(at).map(([c, z]) => ({c, box: z[1], lines: z[2]}));
}
function slip(e, i) {
 const b = e.box, s = NOTE(), q = act && phase === 'done' && !calm.matches ? clamp((clock - act.doneAt - i * .07) / .2, 0, 1) : 1; if (!q) return; const z = back(q), x = (b[0] + b[2]) / 2; g.save(); g.translate(x, b[1]); g.scale(z, z); g.translate(-x, -b[1]); g.fillStyle = CREAM; g.beginPath(); rrect(g, b[0], b[1], b[2] - b[0], b[3] - b[1], .8); g.fill(); const p = nameAt(e.c), up = p.y < b[1], tx = clamp(p.x, b[0] + 3, b[2] - 3), ty = up ? b[1] : p.y > b[3] ? b[3] : 0;
 const nb = nameBox(e.c), nx = clamp(x, nb[0], nb[2]), ny = clamp((b[1] + b[3]) / 2, nb[1], nb[3]), fx = clamp(nx, b[0], b[2]), fy = clamp(ny, b[1], b[3]); if (Math.hypot(nx - fx, ny - fy) > 3) { string([[fx, fy], [nx, ny]], 1.3, CREAM) } else if (Math.abs(p.x - x) > 9 && ty) { g.beginPath(); g.moveTo(tx - 2.2, ty); g.lineTo(clamp(p.x, tx - 3, tx + 3), ty + (up ? -2.6 : 2.6)); g.lineTo(tx + 2.2, ty); g.fill() }
 g.fillStyle = INK; g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'middle'; e.lines.forEach((t, j) => g.fillText(t, x, b[1] + s * (.7 + j * 1.1))); g.restore();
}
function name(c) { const q = nameAt(c); g.fillStyle = INK; g.font = font(q.s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who(c).label, q.x, q.y) }

// ---- drawing the whole
let hand = null, finger = null, focus = null;
function drawPicture() {
 const c = pv.getContext('2d'), w = pv.width, h = pv.height; c.setTransform(1, 0, 0, 1, 0, 0); const q = cut ? clamp((clock - cut.at) / .2, 0, 1) : 1; if (q < 1 && !calm.matches) c.drawImage(picture(cut.from), 0, 0);
 const t = cut ? clock - cut.at : 9, sh = cut && !cut.quiet && t < .5 && !calm.matches ? 1 - t / .5 : 0; c.save(); c.globalAlpha = calm.matches ? 1 : q; if (sh) { c.translate(w / 2, h / 2); c.scale(1 + .035 * sh, 1 + .035 * sh); c.translate(-w / 2 + Math.sin(t * 52) * .008 * w * sh, -h / 2 + Math.sin(t * 41) * .014 * h * sh) } c.drawImage(picture(frameNow), 0, 0); c.restore(); if (t > .6) cut = null;
}
let drawn = null;
function draw() {
 if (!$('pages').hidden) return; if (cut || drawn !== frameNow) { drawn = frameNow; drawPicture() }
 const t = act ? act.t : 0, play = phase === 'play', can = phase === 'aim' ? open() : [], pulse = calm.matches ? 0 : Math.sin(clock * 3.6); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground, 0, 0); g.setTransform(k * dpr, 0, 0, k * dpr, 0, -Y0 * k * dpr);
 for (const c of can) { dotted(way(last(), c), 1.75, SNOW); const p = who(c), on = focus === c; g.fillStyle = SNOW; g.globalAlpha = on ? 1 : .8; g.beginPath(); g.ellipse(p.x, p.y - 1.5, (c === 'V' ? 15 : 12) + pulse * .7 + (on ? 2 : 0), 5.4 + pulse * .3 + (on ? 1 : 0), 0, 0, 7); g.fill(); g.globalAlpha = 1 }
 const faint = ls => { for (let i = 1; i < ls.length; i++) { const w = way(ls[i - 1], ls[i]); dotted(w, 1.5, RED); arrow(w) } };     // a way that was, or is still to come: the same dots, in red
 if (phase === 'aim') {
  if (old && line.length < 2 && !finger) { g.globalAlpha = .55; faint('S' + old); g.globalAlpha = 1 }; if (n === 1 && !touched && !count(1)[0]) hint();
  route(line, calm.matches ? 1 : clamp((clock - grownAt) / .13, 0, 1)); if (finger && hand && hand.moved && line.length) { const a = foot(last()); string([a, [finger.x, finger.y]], 2.4); g.fillStyle = RED; g.beginPath(); g.arc(finger.x, finger.y, 2.6, 0, 7); g.fill() }
 } else if (phase === 'done') faint('S' + act.drawn);
 else if (play) { faint('S' + act.drawn); const i = act.legs.findIndex(l => t < l.t1), l = i < 0 ? null : act.legs[i], m = i < 0 ? act.legs.length : i; if (m) route(['S', ...act.legs.slice(0, m).map(x => x.c)]); if (l) { const q = way(l.a, l.c), z = inout(clamp((t - l.t0) / (l.t1 - l.t0), 0, 1)); if (z > 0) { const p = along(q, z); string([...q.slice(0, p[2]), [p[0], p[1]]]) } act.dot = z > 0 && z < 1 ? along(q, z) : null } else act.dot = null }
 for (const c of order) {
  const p = who(c); let x = 0, y = 0; if (c === 'V') { if (phase === 'done') continue; if (play && t > act.drive) { const q = (t - act.drive) / .6; if (calm.matches || q >= 1) continue; x = -3 * Math.sin(Math.min(1, q * 4) * Math.PI) + 60 * q * q } else if (!play && !calm.matches && clock - vanAt < .45) x = 55 * Math.pow(1 - (clock - vanAt) / .45, 3) }
  else if (play && act.hid && c === act.key.slice(-1) && t > act.run) { const q = clamp((t - act.run) / .5, 0, 1); if (q >= 1 || calm.matches) continue; const w = act.runWay, a = along(w, inout(q)); x = a[0] - w[0][0]; y = a[1] - w[0][1] - Math.abs(Math.sin(q * 15)) * 2.5 } else if (phase === 'done' && act.hid && c === act.key.slice(-1)) continue;
  else if (play && !calm.matches) { const b = act.says.find(e => e.c === c), q = b ? (t - b.at) / .3 : 9; if (q > 0 && q < 1) y = -4.5 * Math.sin(Math.PI * q) * (/hiding/.test(b.text) ? 2 : 1) }
  g.save(); g.translate(x, y); if (!calm.matches && !x && !y && c !== 'V') { const s = 1 + .008 * Math.sin(clock * 2 + p.x); g.translate(0, p.y); g.scale(1, s); g.translate(0, -p.y) } frame(p.frame); g.restore();
 }
 for (const c of order) if (!(c === 'V' && (phase === 'done' || play && t > act.drive))) name(c);
 if (play) {
  if (act.dot) { g.fillStyle = SNOW; g.strokeStyle = RED; g.lineWidth = 1.6; g.beginPath(); g.arc(act.dot[0], act.dot[1], 3.4, 0, 7); g.fill(); g.stroke() }
  const up = act.says.filter(e => t >= e.at); up.forEach((e, i) => { const hot = i === up.length - 1, next = up[i + 1], q = calm.matches ? 1 : clamp((t - e.at) / .2, 0, 1), sm = Math.min(1, act.says.old / e.size), h = next && e.c !== 'V' ? calm.matches ? 1 : clamp((t - next.at) / .2, 0, 1) : 0; if (e.c === 'V' && t > act.drive + .25) return; if (act.hid && e.c === act.key.slice(-1) && t > act.run) return; bubble(e, Math.max(.05, back(q)), 1 + (sm - 1) * h, hot) });
 } else { slips.forEach(slip); speech.forEach(e => bubble(e, 1, 1, phase === 'aim')) }
}
/** Picture 1, before the first touch: a faint line draws itself to Grandpa and on to the van. */
function hint() {
 const t = clock - began - .7; if (t < 0) return; const c = calm.matches ? .6 : (t / 3.2) % 1, q = [...way('S', 'G'), ...way('G', 'V').slice(1)], p = along(q, inout(clamp(c / .62, 0, 1))); g.save(); g.globalAlpha = .5 * (c > .85 ? (1 - c) / .15 : 1); string([...q.slice(0, p[2]), [p[0], p[1]]], 3); g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fillStyle = RED; g.fill(); g.restore();
}

// ---- the course of a picture
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s };
function panel() {
 const done = phase === 'done', win = done && act.win, [a, b] = count(n), told = notes[n] && Object.keys(notes[n]).length; $('app').className = win ? 'won' : ''; put('where', `${n} of ${LAST}`);
 $('again').hidden = !done; $('again').className = win ? 'quiet' : 'big'; put('again', win ? 'Send another' : 'Again'); $('next').hidden = !win; put('next', n === LAST ? 'All pictures' : 'Next'); $('pics').hidden = win || !won[1]; $('help').hidden = done; $('mute').hidden = win && k * W < 460; put('tally', a ? `${a} of ${b} deliveries` : '');
 put('help', phase !== 'aim' ? '' : n === 1 && !won[1] ? a ? lost[1] > 1 ? 'Read the notes: who does what?' : 'Everybody passes on what they heard. In their own way.' : 'Draw the whisper\u2019s way to the van.' : lost[n] > 1 && !won[n] && told ? 'Read the notes: who does what?' : '');
 const can = phase === 'aim' ? open() : []; for (const el of $('folk').children) el.disabled = !can.includes(el.dataset.c);
}
function words(s) { put('words', s); const h = $('words'), room = $('band').clientHeight - 8 - ($('tally').textContent ? 16 : 0); for (let z = innerWidth < 350 ? 17 : k * W > 440 ? 20 : 18; z > 12; z -= .5) { h.style.fontSize = z + 'px'; if (h.offsetHeight <= room) break } }
function folk() { $('folk').textContent = ''; for (const c of Object.keys(lev.people).sort((a, b) => who(a).x - who(b).x)) { if (c === 'S') continue; const e = document.createElement('button'), m = mid(c); e.dataset.c = c; e.setAttribute('aria-label', who(c).label); e.style.left = clamp(m.x * k, 26, W * k - 26) + 'px'; e.style.top = (m.y - Y0) * k + 'px'; e.onclick = () => { add(c, true) }; e.onfocus = () => { focus = c }; e.onblur = () => { focus = null }; $('folk').append(e) } }
function start(m) {
 m = clamp(m | 0 || 1, 1, LAST); const mine = document.activeElement, keys = mine && ['again', 'next'].includes(mine.id) && mine.matches(':focus-visible'), same = m === n && frameNow, was = frameNow; if (mine && mine.blur) mine.blur(); $('pages').hidden = true; if (!same) old = '';
 if (same && act) vanAt = clock; n = m; lev = ALL[n - 1]; phase = 'aim'; act = null; line = ['S']; hand = finger = null; began = clock; frameNow = lev.problem; cut = was && was !== frameNow ? {from: was, at: clock, quiet: true} : null; order = Object.keys(lev.people).sort((a, b) => who(a).y - who(b).y); nb = {}; for (const e of Object.keys(lev.paths)) { const [a, b] = e; (nb[a] = nb[a] || []).push(b); (nb[b] = nb[b] || []).push(a) }
 mem.set('level', n); if (!same) size(true); else { settle(); folk() } panel(); words(lev.wish); if (keys) focusFirst();
}
function focusFirst() { const e = [...$('folk').children].find(e => !e.disabled); if (e) e.focus({preventScroll: true}) }
function add(c, keys) {
 if (phase !== 'aim' || !open().includes(c)) return false; touched = true; line.push(c); grownAt = clock; sfx.step(line.length); buzz(6); if (c === 'V') { play(line.slice(1).join(''), keys); return true } panel(); if (keys) { put('live', who(c).label); focusFirst() } return true;
}
function trim(i) { if (phase !== 'aim' || i >= line.length - 1) return; line.length = i + 1; grownAt = -9; sfx.undo(); panel() }
/** Plays a drawn way. If somebody on it hides, the go ends there. */
function play(path, keys) {
 path = path.replace(/V$/, ''); let key = path; if (!lev.goes[key]) for (let i = 1; i <= path.length; i++) if (lev.goes[path.slice(0, i)] && lev.goes[path.slice(0, i)].hid) { key = path.slice(0, i); break } const go = lev.goes[key]; if (!go) { line = ['S']; panel(); return false }
 touched = true; hand = finger = null; line = ['S', ...path, 'V']; const legs = [], says = [{c: 'S', text: lev.start, at: 0}]; let t = .3, a = 'S'; [...key].forEach((c, i) => { legs.push({a, c, t0: t, t1: t + .34}); says.push({c, text: go.say[i], at: t + .34}); t += .76 + Math.max(0, go.say[i].length - 12) * .025; a = c }); let run = 1e9, runWay = null, van;
 if (go.hid) { run = t + .45; runWay = way(a, 'V'); van = run + .5 } else { legs.push({a, c: 'V', t0: t, t1: t + .34}); van = t + .34 } says.push({c: 'V', text: go.hid ? 'Fern' : go.say.length ? go.say[go.say.length - 1] : lev.start, at: van});
 const l = plan(says); l.forEach((e, i) => { e.at = says[i].at }); act = {key, go, hid: !!go.hid, drawn: go.hid ? key : path + 'V', legs, says: l, run, runWay, van, drive: van + 1, t: 0, rate: 1, i: 0, keys, win: !!lev.ends[go.end].win}; act.cues = [...l.filter(e => e.c !== 'V').map(e => [e.at, () => whisper(e.c, e.text)]), [van + .55, sfx.horn], [act.drive + .5, arrive]].sort((x, y) => x[0] - y[0]); phase = 'play'; put('live', ''); panel(); return true;
}
function arrive() { cut = {from: frameNow, at: clock}; frameNow = lev.ends[act.go.end].frame; sfx.thud(); if (act.win) setTimeout(sfx.pling, 180); finish() }
function finish() {
 const {go, key} = act, had = count(n)[0]; if (!(seen[n] = seen[n] || []).includes(go.end)) { seen[n].push(go.end); mem.set('seen', JSON.stringify(seen)) } const isNew = count(n)[0] > had; const my = notes[n] = notes[n] || {}; let h = lev.start; [...key].forEach((c, i) => { my[c] = [h, go.say[i]]; h = go.say[i] }); mem.set('notes', JSON.stringify(notes)); if (act.win) { won[n] = 1; mem.set('won', JSON.stringify(won)) } else lost[n] = (lost[n] || 0) + 1;
 phase = 'done'; act.doneAt = clock; old = act.drawn; settle(); panel(); words(lev.ends[go.end].cap); if (isNew) { const e = $('tally'); e.classList.remove('new'); void e.offsetWidth; e.classList.add('new') } if (act.keys) (act.win ? $('next') : $('again')).focus({preventScroll: true});
}
function step(dt) { clock += dt; if (phase !== 'play') return; act.t += dt * act.rate; while (phase === 'play' && act.cues.length && act.t >= act.cues[0][0]) act.cues.shift()[1]() }

// ---- finger and mouse
const at = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k + Y0} };
/** How far a point is from somebody: measured to the line from head to feet, in pixels. */
function far(c, p) { const q = who(c), y = clamp(p.y, q.head[1], q.y); return Math.max(0, Math.hypot(Math.max(0, Math.abs(p.x - q.x) - (c === 'V' ? 9 : 0)), p.y - y)) * k }
const REACH = () => Math.max(24, 11 * k);
function nearest(p, from = Object.keys(lev.people)) { let b = null, d = 1e9; for (const c of from) { const f = far(c, p); if (f < d) { d = f; b = c } } return [b, d] }
function pull(p) {     // the finger is at p: undo, or go on
 const [c, d] = nearest(p); if (c === last()) return; const i = line.indexOf(c), off = x => Math.min(...way(last(), x).map(q => Math.hypot(q[0] - p.x, q[1] - p.y))); if (i >= 0) { if (i === line.length - 2 && !(d > 4 * k && open().some(x => off(x) < 4 && off(x) < off(c))) && d < REACH() && d < far(last(), p) - 4) trim(i); return } if (d >= REACH() * (c === 'V' ? 1 : .92) || !open().includes(c)) return;
 if (d > (c === 'V' ? 3 : 7) * k && open().some(x => x !== c && off(x) < 5 && off(x) < off(c))) return; add(c);     // on the way to somebody else, only passing by
}
let press = {at: -1e9, x: 0, y: 0}, acted = -1e9, spot = [0, 0]; const twice = e => e.timeStamp - acted < 400 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 24;
cv.addEventListener('pointerdown', e => {
 audio(); if (hand || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); if (twice(e)) return; const again = e.timeStamp - press.at < 400 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 24; press = {at: e.timeStamp, x: e.clientX, y: e.clientY}; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
 if (phase === 'play') { if (!again) act.rate = 3; return } if (phase === 'done') { if (act.win || clock - act.doneAt < .7) return; start(n) } if (phase !== 'aim') return; touched = true; try { cv.setPointerCapture(e.pointerId) } catch (x) {}
 const p = at(e), [c, d] = nearest(p); hand = {id: e.pointerId, p, was: p}; if (d < Math.max(30, REACH())) { const i = line.indexOf(c); if (i >= 0) trim(i); else add(c) } if (phase !== 'aim') hand = null;
});
cv.addEventListener('pointermove', e => {
 if (!hand || hand.id !== e.pointerId || phase !== 'aim') return; const p = at(e); if (!hand.moved && Math.hypot(p.x - hand.p.x, p.y - hand.p.y) * k < 7) return; hand.moved = true; const a = hand.was, m = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) * k / 6)); for (let i = 1; i <= m && hand && phase === 'aim'; i++) pull({x: a.x + (p.x - a.x) * i / m, y: a.y + (p.y - a.y) * i / m}); if (hand) { hand.was = p; finger = {x: clamp(p.x, 2, W - 2), y: clamp(p.y, Y0 + 2, Y0 + GH - 2)} }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (hand && hand.id === e.pointerId) hand = finger = null });
// ---- keys: Tab or arrows go between the people who can be next, Enter adds one, Backspace takes the last one off
addEventListener('keydown', e => {
 if (e.metaKey || e.ctrlKey || e.altKey) return; if (!$('pages').hidden) { if (e.key === 'Escape') closePages(); return }
 if (e.key.startsWith('Arrow') && phase === 'aim') { e.preventDefault(); const l = [...$('folk').children].filter(x => !x.disabled), i = l.indexOf(document.activeElement), d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1; if (l.length) l[i < 0 ? d > 0 ? 0 : l.length - 1 : (i + d + l.length) % l.length].focus({preventScroll: true}) }
 else if (e.key === 'Backspace' && phase === 'aim' && line.length > 1) { e.preventDefault(); trim(line.length - 2); focusFirst() } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'play' && !e.repeat && act.t > .3) act.rate = 3;
});

// ---- the page of pictures
let backTo = 'aim', keyed = false; addEventListener('keydown', () => { keyed = true }, true); addEventListener('pointerdown', () => { keyed = false }, true);
function pages() {
 if ($('pages').hidden) backTo = phase; phase = 'pages'; const all = ALL.every((_, i) => won[i + 1]), box = $('nine'), px = Math.min(innerWidth - 24, (innerHeight - 220) / 3 * 200 / 128 * 3, 760); box.style.maxWidth = Math.floor(px) + 'px'; box.textContent = ''; $('pages').hidden = false; put('head', all ? 'Everything has been passed on.' : 'Pictures'); put('back', all && backTo === 'done' ? 'First picture' : 'Back');
 ALL.forEach((p, i) => {
  const m = i + 1, can = m <= reached() || won[m], b = document.createElement('button'), [x, y] = count(m); b.id = 'pic-' + m; b.disabled = !can; b.setAttribute('aria-label', can ? `Picture ${m}, ${p.title}, ${x} of ${y} deliveries` : `Picture ${m}, not yet`);
  if (!can) { const z = document.createElement('i'); z.textContent = m; b.append(z, document.createTextNode('\u00a0')) }
  else { const z = px / 3 * Math.min(2, devicePixelRatio || 1), e = won[m] && (seen[m] || []).map(q => p.ends[q]).find(q => q && q.win); b.append(sheet(z, z * .64, c => { g.scale(c.width / W, c.height / PH); frame(e ? e.frame : p.problem) })); b.append(`${x} of ${y}`); if (x >= y) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 6 6.3.6-4.800 4.300 1.500 6.500L10 15l-5.700 3.400 1.500-6.500L1 7.600 7.300 7z"/></svg>') }
  b.onclick = () => start(m); box.append(b);
 }); if (keyed) $('back').focus({preventScroll: true});
}
function closePages() { if ($('back').textContent === 'First picture') return start(1); $('pages').hidden = true; phase = backTo; panel(); if (keyed) $('pics').focus({preventScroll: true}) }
$('back').onclick = closePages; $('pics').onclick = () => { if (phase !== 'play') pages() }; $('again').onclick = () => start(n); $('next').onclick = () => n === LAST ? pages() : start(n + 1);
const heard = () => { $('mute').setAttribute('aria-pressed', sound); $('wave').style.display = sound ? '' : 'none'; $('cross').style.display = sound ? 'none' : '' }; $('mute').onclick = () => { sound = !sound; mem.set('sound', sound ? 'on' : 'off'); heard(); sfx.step(3) }; heard();
// a touch works the button as the finger leaves it; a second one in the same place right after it is not counted
addEventListener('click', e => { if (e.detail && twice(e)) { e.stopPropagation(); e.preventDefault() } }, true);
addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button'); if (e.pointerType !== 'touch' || !b || !b.id || b.disabled || twice(e) || b.id.startsWith('pic-')) return; const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; acted = e.timeStamp; spot = [e.clientX, e.clientY]; b.onclick() });

/** As wide as the screen; what is too much in height is cropped off the hedge, and only then does everything get smaller. */
function size(quiet) {
 const a = $('app'), s = getComputedStyle(a), w = a.clientWidth, h = a.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - ['#where', '#band', 'footer'].reduce((m, q) => m + document.querySelector(q).offsetHeight, 0), tops = Math.min(...ALL.flatMap(l => Object.values(l.people).map(p => p.top === undefined ? p.head[1] - p.r * 1.6 : p.top))), crop = clamp(tops - 2, 0, 12); let low = 154; k = w / W; for (let i = 0; i < 5; i++) { low = 137.4 + .85 * NAME() + 2 * NOTE(); k = Math.max(1, Math.min(w / W, 2.8, h / (PH + low - crop))) } GH = Math.min(low, h / k - PH); Y0 = low - GH;     // low: a note fits under the front row
  dpr = Math.min(3, devicePixelRatio || 1); const px = Math.floor(W * k), one = (c, u) => { const y = Math.floor(u * k), cw = Math.round(px * dpr), ch = Math.round(y * dpr); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; if (c === pv) pictures.clear() } c.style.width = px + 'px'; c.style.height = y + 'px' }; one(pv, PH); one(cv, GH); $('stage').style.width = $('band').style.width = document.querySelector('footer').style.width = px + 'px'; drawn = null; floor(); settle(); folk();
 if (!quiet) { panel(); words(phase === 'done' ? lev.ends[act.go.end].cap : lev.wish); if (phase === 'play') { const t = plan(act.says.map(e => ({c: e.c, text: e.text, at: e.at}))); act.says = t } if (!$('pages').hidden) pages() }
}
start(+Q.get('level') || +mem.get('level') || 1); addEventListener('resize', () => size());
window.GAME = {get n() { return n }, get phase() { return phase }, get line() { return line.slice(1).join('') }, get act() { return act }, get k() { return k }, start, go(r) { if (phase !== 'aim') start(n); return play(r) }, open: () => open(), slips: () => slips, speech: () => speech,
 box(c) { const r = cv.getBoundingClientRect(), m = mid(c); return {x: r.left + m.x * k, y: r.top + (m.y - Y0) * k} }, page(x, y) { const r = cv.getBoundingClientRect(); return {x: r.left + x * k, y: r.top + (y - Y0) * k} }, faults() { const cs = Object.keys(lev.people), o = [], list = phase === 'play' ? act.says : [...speech, ...slips.map(e => ({...e, note: 1}))]; list.forEach((e, i) => { cs.forEach(c => { if (c !== 'V' && over(e.box, faceBox(c)) > 1) o.push(`${e.note ? 'note' : 'bubble'} ${e.c} on face ${c}`); if (over(e.box, nameBox(c)) > 1) o.push(`${e.note ? 'note' : 'bubble'} ${e.c} on name ${c}`) }); list.slice(i + 1).forEach(f => { if (over(e.box, f.box) > 1) o.push(`${e.c} on ${f.c}`) }) }); return o }};
let then = 0;
if (TEST) { window.TICK = s => { for (let l = s; l > 1e-6; l -= 1 / 60) step(Math.min(l, 1 / 60)); draw() }; draw() }
else requestAnimationFrame(function loop(t) { let dt = Math.min(.05, (t - then) / 1000 || 0); then = t; step(dt); draw(); requestAnimationFrame(loop) });
})();
