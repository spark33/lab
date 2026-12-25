// Hold Up a Mirror: the glass, the finger, the press and the pictures after it.
(function () {
'use strict';
const W = World, $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d'), Q = new URLSearchParams(location.search), TEST = Q.has('test'), RAD = Math.PI / 180;
const INK = '#35292f', CREAM = '#fff6e4', FONT = 'Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif', LAST = 10, FREE = 11;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), FOLD = .26, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const WON = {1: 'A full moon.', 2: 'One kiss, delivered.', 3: 'Happy birthday!', 4: 'Nobody will ever know.', 5: 'Just the two of them.', 6: 'She is up!', 7: 'What a trio.', 8: 'Good dog.', 9: 'Not thirsty any more.', 10: 'Free as a bird.'};
ART.SHELF = W.SHELF;
let k = 3.9, dpr = 1, clock = 0, phaseAt = 0, n = 1, phase = 'aim', things = [], Ls = [], L = null, goal = null, left = 1, res = null, mood = 'calm', bubbles = [], from = new Map(), ghosts = [], moment = null, intro = 0, dirty = true, touched = false;
const since = () => clock - phaseAt, go = p => { phase = p; phaseAt = clock; dirty = true };

// ---- progress and sound
const mem = {get(a) { try { return localStorage.getItem('hold-up-a-mirror.' + a) } catch (e) { return null } }, set(a, v) { try { localStorage.setItem('hold-up-a-mirror.' + a, v) } catch (e) {} }};
let sound = mem.get('sound') !== 'off', ac = null;
function audio() { if (!sound || TEST) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch (e) { ac = null } return ac }
function noise(dur, type, f0, f1, vol, at = 0) {
 const a = audio(); if (!a) return; const t = a.currentTime + at, b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
 const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); s.buffer = b; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(v).connect(a.destination); s.start(t);
}
function tone(f, dur, vol, at = 0, type = 'sine') { const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur) }
const sfx = {clack() { noise(.05, 'bandpass', 2600, 900, .9); tone(190, .09, .5, 0, 'triangle'); tone(520, .04, .25, .035, 'triangle') }, hiss() { noise(.5, 'highpass', 3000, 5200, .3) }, pour() { noise(.9, 'bandpass', 700, 1500, .35) }, bell() { tone(1046, .9, .16); tone(1568, 1.1, .1, .09) }, tick() { tone(900, .03, .07, 0, 'triangle') }, thud() { tone(120, .16, .35, 0, 'triangle') }};

// ---- the edge
const norm = a => W.normal(a);
/** Both ends of the visible edge, the first one towards (cos a, sin a). */
function ends(E) {
 const c = Math.cos(E.a * RAD), s = Math.sin(E.a * RAD); let lo = -1e9, hi = 1e9;
 for (const [p, d, m] of [[E.x, c, 100], [E.y, s, 140]]) { if (Math.abs(d) < 1e-9) { if (p < -1e-6 || p > m + 1e-6) return null; continue } const a = -p / d, b = (m - p) / d; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)) }
 return hi < lo - 1e-6 ? null : [[E.x + c * hi, E.y + s * hi], [E.x + c * lo, E.y + s * lo]];
}
function tame(E) {      // the edge never leaves the picture
 const m = norm(E.a), ds = [[0, 0], [100, 0], [0, 140], [100, 140]].map(p => (p[0] - E.x) * m[0] + (p[1] - E.y) * m[1]), lo = Math.min(...ds), hi = Math.max(...ds), by = lo > 0 ? lo : hi < 0 ? hi : 0;
 return by ? {...E, x: E.x + m[0] * by, y: E.y + m[1] * by} : E;
}
const centred = E => { const e = ends(E); return e ? {...E, x: (e[0][0] + e[1][0]) / 2, y: (e[0][1] + e[1][1]) / 2} : E };
function knob(E) { const e = ends(E) || [[E.x, E.y]], m = 26 / k, c = Math.cos(E.a * RAD), s = Math.sin(E.a * RAD), p = e[0]; return [clamp(p[0] - c * m * .2, m, 100 - m), clamp(p[1] - s * m * .2, m, 140 - m)] }
function snapped(E) {
 let S = centred(E); const q = Math.round(S.a / 90) * 90; if (Math.abs(S.a - q) <= 3) S = {...S, a: q};
 const h = W.hp(S); let best = null;
 for (const c of things) { const r = W.rim(c).map(p => W.hpd(h, p)); if (!r.length) continue; for (const d of [Math.min(...r), Math.max(...r), W.hpd(h, W.middle(c))]) if (Math.abs(d) <= 1.6 && (!best || Math.abs(d) < Math.abs(best))) best = d }
 if (best) S = {...S, x: S.x + h[2] * best, y: S.y + h[3] * best};
 S = tame(S); return n !== FREE && good(E) && !good(S) ? E : S;     // the help may never spoil an edge that was right
}
function good(E) { const s = W.press(n, things, E).settled; return W.verdict(n, s, [...Ls, E]).ok || (left > 1 && !W.hopeless(n, s, left - 1)) }

// ---- drawing
function half(h, e = 0) { const [x, y, a, b] = h, X = x - a * e, Y = y - b * e, f = 500; g.beginPath(); g.moveTo(X - b * f, Y + a * f); g.lineTo(X + b * f, Y - a * f); g.lineTo(X + b * f + a * f, Y - a * f + b * f); g.lineTo(X - b * f + a * f, Y + a * f + b * f); g.closePath() }
const mat = A => g.transform(A[0], A[2], A[1], A[3], A[4], A[5]);
function paintGround(gr, edges) {
 if (!edges.length) return stage ? g.drawImage(stage, -90, -70, 280, 280) : gr.draw(g); const E = edges[edges.length - 1], rest = edges.slice(0, -1), h = W.hp(E);
 g.save(); half([h[0], h[1], -h[2], -h[3]], .3); g.clip(); mat(W.flipOf(E)); paintGround(gr, rest); g.restore();
 g.save(); half(h); g.clip(); paintGround(gr, rest); g.restore();
}
const groundOf = m => ART.ground(m);
let ground = null, stage = null;
/** The empty room as one picture: a clipped picture leaves no seam, clipped shapes would. */
function build() { if (!ground) return; const s = k * Math.min(dpr, 2); stage = stage || document.createElement('canvas'); stage.width = stage.height = Math.round(280 * s); const q = stage.getContext('2d'); q.setTransform(s, 0, 0, s, 90 * s, 70 * s); ground.draw(q) }
function figure(c, t) {
 const f = ART.fig[c.kind]; let st = c.state, m = mood;
 if (c.kind === 'ida' || c.kind === 'kid') st = m; else if (c.kind === 'lily' && m === 'happy') st = 'happy'; else if (c.kind === 'drac' && m === 'happy') st = 'happy';
 f(g, st, {t, holds: c.holds, mood: c.kind === 'moon' ? (m === 'happy' ? 'happy' : 'asleep') : m, h: c.h});
}
function paint(c, t) {
 g.save(); mat(c.A); for (const h of c.clips) { half(h, .2); g.clip() }
 let x = c.x, y = c.y; const o = from.get(c.path + '|' + c.id), e = calm.matches ? 1 : ease(since() / .3); if (o && (phase === 'moment' || phase === 'settled')) { x = o.x + (x - o.x) * e; y = o.y + (y - o.y) * e }
 if (phase === 'settled' && !calm.matches) {     // the freed bird calls at the other cage first and lets that one out
  if (c.late && since() < .75) { if (c.kind === 'canary') { g.restore(); return } c = {...c, state: 'bird'} }
  const l = c.kind === 'canary' && !c.late && since() < 1.3 && things.find(d => d.late && d.kind === 'cage');
  if (l) { const w = W.back(c.A, W.world(l, -9, -12)), u = o || c, q = since(), a = ease(q / .7), z = ease((q - .75) / .5); x = q < .75 ? u.x + (w[0] - u.x) * a : w[0] + (c.x - w[0]) * z; y = q < .75 ? u.y + (w[1] - u.y) * a - 14 * Math.sin(Math.PI * a) : w[1] + (c.y - w[1]) * z }
 }
 g.translate(x, y); if (c.face < 0) g.scale(-1, 1); figure(c.kind === 'water' ? {...c, h: c.h * (calm.matches ? 1 : clamp(since() / .25, .05, 1))} : c, t); g.restore();
}
const order = (a, b) => W.Z.indexOf(a.kind) - W.Z.indexOf(b.kind) || (a.path < b.path ? -1 : a.path > b.path ? 1 : a.id - b.id);
const front = (a, b) => n === FREE ? (a.y > 100 || a.kind === 'cat' || a.kind === 'sausage' || a.kind === 'canary') - (b.y > 100 || b.kind === 'cat' || b.kind === 'sausage' || b.kind === 'canary') || order(a, b) : order(a, b);
function scene(cs, edges, t) {
 if (cs.some(c => c.kind === 'drac' && c.state === 'dark')) {
  g.fillStyle = '#17131c'; g.fillRect(-90, -70, 280, 280);
  for (const c of cs) { const p = c.kind === 'drac' ? [5, -54] : c.kind === 'lily' ? [0, -46.8] : null; if (!p || !W.shows(c, W.world(c, ...p))) continue; g.save(); mat(c.A); g.translate(c.x + c.face * p[0], c.y + p[1]); ART.fig.eyes(g, 'calm', {t}); g.restore() }
  return;
 }
 if (edges.length) paintGround(ground, edges); else ground.draw(g);
 for (const c of cs.slice().sort(front)) paint(c, t);
}
const HEAD = {moon: [-8, 0, 13], ida: [0, -48, 11], boy: [0, -48, 11], kid: [0, -37, 9], grandma: [0, -50, 9], prince: [2, -50, 10], cat: [8, -8, 7], drac: [1, -52, 10], lily: [0, -47, 10], rival: [0, -51, 10], dog: [6, -15, 8], sunflower: [0, -18, 10], candleSmall: [0, -16, 4], candle: [0, -48, 5], bowl: [0, -7, 7], fish: [0, -4, 7], canary: [0, 0, 7], mouse: [-5, -3, 6]};
function rounded(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
function bubble(b, cs) {     // in screen pixels; upright, inside the picture, off every face
 const w0 = 100 * k, h0 = 140 * k, size = clamp(k * 4.4, 15, 21); g.font = `600 ${size}px ${FONT}`; const w = g.measureText(b.text).width + size * 1.4, h = size * 2, ax = clamp(b.x * k, 14, w0 - 14), ay = clamp(b.y * k, h + 18, h0 - 8);
 if (!b.at) {
  const heads = cs.filter(c => HEAD[c.kind] && W.visible(c) > 6).map(c => { const q = HEAD[c.kind], p = W.world(c, c.state === 'full' && c.kind === 'cat' ? 0 : q[0], c.kind === 'sunflower' && c.state === 'happy' ? -41 : q[1]); return [p[0] * k, p[1] * k, q[2] * k] });
  let best = 1e9; for (const up of [0, 10, 22, 36, 52, 70, 90, 115, 140]) for (const sx of [0, -.3, .3, -.5, .5]) {
   const X = clamp(ax + sx * w, w / 2 + 6, w0 - w / 2 - 6), Y = clamp(ay - 14 - h / 2 - up, h / 2 + 6, h0 - h / 2 - 6); let cost = up * .5 + Math.abs(X - ax) * .3;
   for (const q of heads) { const dx = Math.max(0, Math.abs(q[0] - X) - w / 2), dy = Math.max(0, Math.abs(q[1] - Y) - h / 2), o = q[2] - Math.hypot(dx, dy); if (o > 0) cost += 40 + o * 12 }
   if (cost < best) { best = cost; b.at = [X, Y] }
  }
 }
 const [X, Y] = b.at, s = calm.matches ? 1 : .7 + .3 * ease(since() / .16), tx = clamp(ax, X - w / 2 + 14, X + w / 2 - 14);
 g.save(); g.translate(ax, ay); g.scale(s, s); g.translate(-ax, -ay); g.fillStyle = '#ffffff';
 if (ay > Y + h / 2) { g.beginPath(); g.moveTo(tx - 8, Y + h / 2 - 2); g.lineTo(tx + 8, Y + h / 2 - 2); g.lineTo(ax + clamp(tx - ax, -10, 10) * .2, Math.min(ay, Y + h / 2 + 26)); g.fill() }
 rounded(X - w / 2, Y - h / 2, w, h, h * .42); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, X, Y + 1); g.restore();
}
function line(p, q, w, c) { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineWidth = w; g.strokeStyle = c; g.stroke() }
function rimAndKnob(E, tint) {
 const h = W.hp(E), e = ends(E), u = 1 / k; if (!e) return; const deep = Math.max(...[[0, 0], [100, 0], [0, 140], [100, 140]].map(p => -W.hpd(h, p))), inn = Math.max(0, 7 - deep * k);      // at the rim of the picture the glass still shows its edge
 g.save(); half([h[0], h[1], -h[2], -h[3]]); g.clip(); g.fillStyle = `rgba(176,208,222,${tint})`; g.fillRect(-90, -70, 280, 280); g.restore();
 const c = Math.cos(E.a * RAD), s = Math.sin(E.a * RAD), a = [e[0][0] + c * 9, e[0][1] + s * 9], b = [e[1][0] - c * 9, e[1][1] - s * 9], off = (p, d) => [p[0] - h[2] * (d - inn) * u, p[1] - h[3] * (d - inn) * u];
 line(off(a, 2.5), off(b, 2.5), 5 * u, INK); line(off(a, 6), off(b, 6), 2 * u, '#eef6f8');
 const p = knob(E); g.lineCap = 'round'; line(off(e[0], 2.5), p, 7 * u, INK); g.lineCap = 'butt';
 for (const [r, col] of [[17, INK], [14.5, '#c98a4e'], [8.5, '#dba669'], [3, '#7b4a2d']]) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, 7); g.fillStyle = col; g.fill() }
}
function draw() {
 const t = since(); g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); let cs = things;
 if (phase === 'aim') { g.save(); scene(W.mirror(things, L), [...Ls, L], clock); g.restore(); rimAndKnob(L, .2) }
 else {
  const h = W.hp(Ls[Ls.length - 1]);
  if (phase === 'fold') {     // the glass claps shut onto its own edge and leaves the print behind
   const q = clamp(t / FOLD, 0, 1), kick = Math.sin(Math.min(1, q * 1.6) * Math.PI) * 1.3; cs = res.raw; g.save(); g.translate(h[2] * kick, h[3] * kick); scene(cs, Ls, clock); const reach = 175 * Math.pow(1 - q, 2.2);
   g.save(); half([h[0], h[1], -h[2], -h[3]]); g.clip(); half([h[0] - h[2] * reach, h[1] - h[3] * reach, h[2], h[3]]); g.fillStyle = `rgba(238,246,248,${.72 - .3 * q})`; g.fill(); g.restore();
   const e = ends(Ls[Ls.length - 1]); if (e) { line(e[0], e[1], (5 - 4 * q) / k, INK) } g.restore();
  } else if (phase === 'moment') { cs = moment; scene(cs, Ls, t) }
  else {
   scene(things, Ls, t);
   if (t < .7 && !calm.matches) for (const c of ghosts) { g.save(); mat(c.A); g.translate(c.x - c.face * (6 + t * 190), c.y < W.FLOOR ? c.y + (W.FLOOR - c.y) * ease(t / .2) : c.y); if (c.face < 0) g.scale(-1, 1); figure({...c, state: 'run'}, t); g.restore() }
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); if (phase !== 'fold') for (const b of bubbles) bubble(b, cs);
 }
}

// ---- the course of a level
function put(id, text) { if ($(id).textContent !== text) $(id).textContent = text }
function show() {
 const over = phase === 'settled' && res.over; $('tools').hidden = over; $('strip').hidden = !over; $('help').hidden = !(n === 1 && phase === 'aim' && !Ls.length); $('press').disabled = phase !== 'aim'; $('turn').disabled = phase !== 'aim';
 put('num', n === FREE ? 'All ten pictures done' : `${n} of ${LAST}` + (W.LEVELS[n].presses > 1 && !over ? left === 2 ? ', two presses' : ', one more press' : ''));
}
function fit() { const h = $('wish'); let s = 24; for (; s > 13; s--) { h.style.fontSize = s + 'px'; if (h.scrollHeight <= (s > 19 ? s * 1.3 : 38) && h.scrollWidth <= h.clientWidth + 1) break } }
function start(m) {
 n = clamp(m | 0 || 1, 1, FREE); things = W.start(n); Ls = []; left = W.LEVELS[n].presses; mood = 'calm'; bubbles = []; ghosts = []; res = null; from.clear(); ground = groundOf(n); L = {x: 100, y: 70, a: 90, s: 1}; if (W.hpd(W.hp(L), [0, 70]) < 0) L.s = -1; build(); goal = null; hands.clear(); touched = false; intro = n === 1 ? 1 : 0;
 document.body.style.background = ground.wall; put('wish', n === FREE ? 'Everybody is here. Press what you like.' : W.LEVELS[n].wish); put('live', ''); if (n <= LAST) mem.set('level', n); go('aim'); show(); fit();
}
function press() {
 if (phase !== 'aim') return; if (goal) L = goal; goal = null; intro = 0; hands.clear(); cv.classList.remove('held');
 const E = {...L}; Ls.push(E); left--; res = W.press(n, things, E); res.judged = W.verdict(n, res.settled, Ls); moment = res.moment; const lost = !res.judged.ok && n !== FREE && left > 0 && W.hopeless(n, res.settled, left);
 res.over = res.judged.ok || left <= 0 || lost || res.settled.length > 70; res.lost = lost; sfx.clack(); if (navigator.vibrate) try { navigator.vibrate(14) } catch (e) {}
 from.clear(); bubbles = []; go('fold'); show(); if (calm.matches) phaseAt -= FOLD;
}
const places = cs => { from.clear(); for (const c of cs) { from.set(c.path + '|' + c.id, c); if (c.kind === 'bowl') from.set(c.path + '|' + (80 + c.id), {x: W.middle(c)[0], y: W.middle(c)[1]}) } };
function settle() {
 if (moment) places(moment); else from.clear(); things = res.settled; ghosts = moment ? moment.filter(c => c.kind === 'cat' && c.state === 'hiss') : []; const j = res.judged;
 mood = j.ok ? 'happy' : res.over && n !== FREE ? 'sad' : 'calm'; bubbles = res.over ? j.say : []; go('settled');
 if (res.over) { put('line', j.ok ? WON[n] : n === FREE ? '' : res.lost && j.say[0] ? `“${j.say[0].text}”` : 'Not granted.'); $('next').hidden = !(j.ok || n === FREE); put('next', n === FREE ? 'First picture' : 'Next'); $('again').className = j.ok || n === FREE ? 'quiet' : ''; put('live', (j.say[0] ? j.say[0].text + ' ' : '') + (j.ok ? 'Wish granted. ' + WON[n] : n === FREE ? '' : 'Not granted.')); if (j.ok) { sfx.bell(); if (n < LAST) mem.set('level', n + 1) } else if (moment) sfx.thud() }
 show(); if (res.over && document.activeElement && document.activeElement.id === 'press') (j.ok ? $('next') : $('again')).focus();
}
function step(dt) {
 clock += dt; const t = since();
 if (phase === 'aim') {
  if (goal) { const q = 1 - Math.exp(-dt * 32), d = goal.a - L.a; L = {...goal, x: L.x + (goal.x - L.x) * q, y: L.y + (goal.y - L.y) * q, a: L.a + d * q}; if (Math.hypot(goal.x - L.x, goal.y - L.y) < .03 && Math.abs(goal.a - L.a) < .03) { L = goal; goal = null } dirty = true }
  if (intro && !touched) { const q = clamp((t - .7) / 1.1, 0, 1); if (calm.matches) { L.x = 82; intro = 0 } else { L.x = 100 - 18 * (q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q)); if (q >= 1) intro = 0 } dirty = true }
  if (Ls.length && !touched && t < .4) { L.x = 112 - 12 * (calm.matches ? 1 : ease(t / .35)); L = L.x > 100 ? L : {...L, x: 100}; dirty = true }
 } else if (phase === 'fold' && t >= FOLD) {
  if (moment) { places(res.raw); bubbles = W.murmur(res.raw, moment); go('moment'); if (moment.some(c => c.state === 'hiss')) sfx.hiss(); if (moment.some(c => c.kind === 'water')) sfx.pour() } else settle();
 } else if (phase === 'moment' && t >= (calm.matches ? .5 : bubbles.length || moment.some(c => c.kind === 'water') ? 1.1 : .55)) settle();
 else if (phase === 'settled' && !res.over && t >= .9) { L = {x: 100, y: 70, a: 90, s: Ls.length && W.hpd(W.hp({x: 100, y: 70, a: 90, s: 1}), [0, 70]) < 0 ? -1 : 1}; touched = false; from.clear(); ghosts = []; go('aim'); show(); if (n !== FREE) put('live', 'One more press.') }
}

// ---- finger, mouse, keys
const hands = new Map(); let grab = null;
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k] };
const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD, small = d => ((d + 540) % 360) - 180;
cv.addEventListener('pointerdown', e => {
 audio(); if (phase !== 'aim' || hands.size > 1 || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); cv.focus({preventScroll: true}); try { cv.setPointerCapture(e.pointerId) } catch (x) {}
 const p = at(e); goal = null; intro = 0; touched = true; if (L.x > 100) L.x = 100; hands.set(e.pointerId, p); cv.classList.add('held');
 const q = knob(L); grab = hands.size === 1 && Math.hypot(p[0] - q[0], p[1] - q[1]) * k <= 32 ? 'knob' : 'glass'; if (grab === 'knob') L = centred(L);
});
cv.addEventListener('pointermove', e => {
 const was = hands.get(e.pointerId); if (!was || phase !== 'aim') return; const p = at(e); let E = {...L};
 if (hands.size === 2) {
  const o = [...hands].find(([i]) => i !== e.pointerId)[1], d = small(ang(o, p) - ang(o, was)), c = [(o[0] + was[0]) / 2, (o[1] + was[1]) / 2], C = Math.cos(d * RAD), S = Math.sin(d * RAD), x = E.x - c[0], y = E.y - c[1];
  E = {...E, x: c[0] + x * C - y * S + (p[0] - was[0]) / 2, y: c[1] + x * S + y * C + (p[1] - was[1]) / 2, a: E.a + d};
 } else if (grab === 'knob') { if (Math.hypot(p[0] - E.x, p[1] - E.y) > 4) E.a += small(ang([E.x, E.y], p) - ang([E.x, E.y], was)) }
 else { E.x += p[0] - was[0]; E.y += p[1] - was[1] }
 hands.set(e.pointerId, p); L = tame(E); dirty = true;
});
const drop = e => { if (!hands.delete(e.pointerId)) return; if (hands.size) { grab = 'glass'; return } cv.classList.remove('held'); if (phase === 'aim') { const S = snapped(L); if (Math.hypot(S.x - centred(L).x, S.y - centred(L).y) > .05 || S.a !== L.a) sfx.tick(); L = centred(L); goal = S; dirty = true } };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
function round() { if (phase !== 'aim') return; if (goal) L = goal; goal = null; intro = 0; touched = true; if (L.x > 100) L.x = 100; L = {...L, s: -L.s}; sfx.tick(); dirty = true }
addEventListener('keydown', e => {
 if (e.metaKey || e.ctrlKey || e.altKey || phase !== 'aim') return; const by = e.shiftKey ? 5 : 1, d = {ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by]}[e.key], key = e.key.toLowerCase(); let E = goal || L;
 if (d) E = {...E, x: E.x + d[0], y: E.y + d[1]}; else if (key === 'q' || key === 'e') { E = centred(E); E.a += (key === 'e' ? 3 : -3) } else if (key === 'f') { round(); e.preventDefault(); return } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { press(); if (!TEST) setTimeout(() => $('strip').hidden || ($('next').hidden ? $('again') : $('next')).focus(), 1600); e.preventDefault(); return } else return;
 goal = null; intro = 0; touched = true; L = tame(E); dirty = true; e.preventDefault();
});
$('press').onclick = press; $('turn').onclick = round; $('again').onclick = () => start(n); $('next').onclick = () => start(n === FREE ? 1 : n + 1);
const heard = () => { $('mute').setAttribute('aria-pressed', sound); $('wave').style.display = sound ? '' : 'none'; $('cross').style.display = sound ? 'none' : '' }; $('mute').onclick = () => { sound = !sound; mem.set('sound', sound ? 'on' : 'off'); heard(); sfx.tick() }; heard();

function size() {
 const a = $('app'), s = getComputedStyle(a), w = a.clientWidth, h = a.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom); k = Math.max(1.5, Math.min(w / 100, (h - 118) / 140, 5.6)); dpr = Math.min(3, devicePixelRatio || 1);
 const px = Math.floor(100 * k), py = Math.floor(140 * k); cv.width = Math.round(px * dpr); cv.height = Math.round(py * dpr); cv.style.width = px + 'px'; cv.style.height = py + 'px'; for (const id of ['pic', 'tools', 'strip']) $(id).style.width = px + 'px'; document.querySelector('header').style.width = px + 'px'; for (const b of bubbles) b.at = null; dirty = true; build(); if (things.length) fit();
}
addEventListener('resize', size); size(); start(+Q.get('level') || +mem.get('level') || 1);
window.GAME = {get n() { return n }, get L() { return L }, get things() { return things }, get phase() { return phase }, get res() { return res }, get k() { return k }, knob: () => knob(L), snap: snapped, box: () => cv.getBoundingClientRect(), set(E) { goal = null; intro = 0; touched = true; L = tame({...L, ...E}); dirty = true }, press, start};
let then = 0, slow = 0;
if (TEST) window.TICK = s => { for (let left = s; left > 1e-6; left -= 1 / 60) step(Math.min(left, 1 / 60)); draw() };
else requestAnimationFrame(function loop(now) { const dt = Math.min(.05, (now - then) / 1000 || 0); then = now; step(dt); slow += dt; if (dirty || slow > .045 || phase === 'fold' || phase === 'moment' || (phase === 'settled' && since() < .8)) { dirty = false; slow = 0; draw() } requestAnimationFrame(loop) });
if (TEST) draw();
})();
