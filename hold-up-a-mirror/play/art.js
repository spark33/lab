/* Hold Up a Mirror: every figure and every ground. No text, no outlines, flat colour only.
   ART.fig.NAME(g, state, opt): g is already moved, turned and flipped; origin = middle of the feet or the bottom, units = world units, looks RIGHT
   (also the mouse and the rival: in their levels they need face -1). Origin is the MIDDLE for moon, pizza, bite, mouse, sausage, canary, feathers, eyes.
   The jug's spout is at its upper LEFT for face 1: tip (-11, -20). opt.t = seconds in this state, opt.h = height of the falling water, opt.holds = sausage | cage. */
(function () {
'use strict';
const INK = '#35292f', CREAM = '#fff6e4', SKIN = '#f7c9a3', RED = '#c8483a', REDD = '#96302a', TEAL = '#2f7672', GOLD = '#efb23e', BROWN = '#7b4a2d',
  CAT = '#4d434f', CATD = '#35292f', PINK = '#e58aa0', BLUSH = '#ee9d83', YEL = '#f9d648', YELD = '#dfa32a', PALE = '#e9e6dc', PLUM = '#7d5a86', BLUE = '#5a83b5', BLUED = '#41658f', TEALD = '#235c59', GREY = '#d9d6d0',
  WATER = '#4f9dc0', WATERL = '#8cc5da', GLASS = '#d6e8ea', LEAF = '#5f8f4e', LEAFL = '#6f9455', FISH = '#e8762c', FISHD = '#c4551c', WHITE = '#ffffff';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, two = [-1, 1];
let T = 0;                                              // seconds of the figure being drawn
const shut = () => (T + 1.1) % 4.1 < .13;

/* The pen of the rig: a small matrix of its own, so that pens of several parts can be used in turn. */
class Pen {
  constructor(g, m) { this.g = g; this.m = m || [1, 0, 0, 1, 0, 0]; }
  at(x, y, k = 1, turn = 0, flip = 1) {
    const [a, b, c, d, e, f] = this.m, C = cos(turn) * k, S = sin(turn) * k, p = flip * C, q = S, r = -flip * S, s = C;
    return new Pen(this.g, [a * p + c * q, b * p + d * q, a * r + c * s, b * r + d * s, a * x + c * y + e, b * x + d * y + f]);
  }
  go(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  k() { return Math.hypot(this.m[0], this.m[1]); }
  trace(pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const q = this.go(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); }
  poly(pts, fill) { this.trace(pts); this.g.closePath(); this.g.fillStyle = fill; this.g.fill(); }
  dot(x, y, r, fill, ry) { const g = this.g, q = this.go(x, y), k = this.k(); g.beginPath(); g.ellipse(q[0], q[1], r * k, (ry || r) * k, Math.atan2(this.m[1], this.m[0]), 0, 2 * PI); g.fillStyle = fill; g.fill(); }
  box(x, y, w, h, fill, r = 3) {
    const p = [];
    for (const [cx, cy, a] of [[x + w - r, y + h - r, 0], [x + r, y + h - r, PI / 2], [x + r, y + r, PI], [x + w - r, y + r, PI * 1.5]]) for (let t = 0; t < 5; t++) p.push([cx + r * cos(a + t * PI / 8), cy + r * sin(a + t * PI / 8)]);
    this.poly(p, fill);
  }
  stroke(w, c) { const g = this.g; g.lineWidth = w * this.k(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.stroke(); }
  line(pts, w, c) { this.trace(pts); this.stroke(w, c); }
  curve(a, b, c, w, col) { const g = this.g, p = this.go(...a), q = this.go(...b), r = this.go(...c); g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(q[0], q[1], r[0], r[1]); this.stroke(w, col); }
  rect(x0, y0, x1, y1, c) { this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c); }
  blob(pts, fill) {                                     // closed shape with the corners rounded off
    for (let n = 0; n < 3; n++) { const o = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (const u of [.75, .25]) o.push([a[0] * u + b[0] * (1 - u), a[1] * u + b[1] * (1 - u)]); }); pts = o; }
    this.poly(pts, fill);
  }
}

function eye(q, x, y, mood, r = 2.6) {
  if (mood === 'happy') q.curve([x - r, y + 1], [x, y - r - 1], [x + r, y + 1], 1.8, INK);
  else if (mood === 'shut' || shut()) q.curve([x - r, y - 1], [x, y + r], [x + r, y - 1], 1.6, INK);
  else { q.dot(x, y, r, INK, r * 1.25); q.dot(x + r * .3, y - r * .5, r * .33, WHITE); }
  if (mood === 'sad') q.line([[x - r - 1, y - r * 2], [x + r, y - r * 2 - 2]], 1.6, INK);
}

/* ---------------------------------------------------------------- moon, children, rival */
function moon(p, st, o) {
  const full = st === 'full', hap = (o.mood || (full ? 'happy' : 'asleep')) === 'happy', D = '#e3c877', S = full ? two : [-1];
  if (full) p.dot(0, 0, 20, '#f6e3a6');
  else { const a = []; for (let t = 0; t <= 40; t++) a.push([-20 * sin(t * PI / 40), -20 * cos(t * PI / 40)]); p.poly(a, '#f6e3a6'); }
  for (const s of S) { p.dot(s * 11, -7, 2.6, D); p.dot(s * 8, 8, 3.4, D); p.dot(s * 5, -13, 1.4, D); }
  for (const s of S) {
    if (hap) p.curve([s * 7, -1], [s * 4.5, -4], [s * 2.5, -1], 1.2, INK);
    else if (shut()) p.line([[s * 5.8, -2], [s * 3.4, -2]], 1, INK);
    else p.dot(s * 4.6, -2, 1.2, INK, 1.6);
  }
  if (full) hap ? p.curve([-5, 4], [0, 10], [5, 4], 1.3, REDD) : p.curve([-4, 5.4], [0, 6.6], [4, 5.4], 1.2, REDD);
  else hap ? p.curve([-5, 4], [-2.5, 7], [-.6, 7], 1.3, REDD) : p.curve([-4, 5.4], [-2, 6], [-.6, 6], 1.2, REDD);
}

/* Profile, 100 tall. Ida's lips reach x 20, y -76. */
function side(p, h, who, mood) {
  const q = p.at(0, 0, h / 100), [hair, top, dark] = { ida: ['#b5562a', TEAL, TEALD], boy: [BROWN, GOLD, '#d2921f'], kid: [INK, PINK, '#c96a83'] }[who];
  for (const s of two) { q.line([[s * 5, -34], [s * 5, -5]], 7, who !== 'boy' ? SKIN : '#46587f'); q.poly([[s * 5 - 5, -6], [s * 5 + 4, -6], [s * 5 + 10, -2], [s * 5 + 10, 0], [s * 5 - 5, 0]], INK); }
  if (who === 'ida') { const w = sin(T * 2.2) * .8; for (let i = 0; i < 4; i++) q.dot(-16 - i * 2.4 - w * i * .5, -84 + i * 7, 6 - i * .8, hair); q.dot(-14, -89, 3.4, RED); }
  if (who === 'kid') q.box(-17, -94, 18, 32, hair, 7);
  if (who === 'boy') { q.box(-11, -62, 22, 34, top, 6); q.line([[-3, -56], [2, -44], [12, -40]], 7, dark); q.dot(13, -40, 4.2, SKIN); }
  else {
    q.poly([[-7, -63], [7, -63], [10, -46], [17, -24], [-17, -24], [-10, -46]], top);
    if (who === 'ida') { q.line([[0, -58], [-10, -48], [-16, -38]], 6, dark); q.dot(-17, -36, 4, SKIN); }
    else if (mood === 'happy') { q.line([[0, -57], [10, -54], [18, -62]], 6, dark); q.dot(19, -63.5, 4, SKIN); }
    else { q.line([[0, -57], [7, -47], [15, -48]], 6, dark); q.dot(16, -48, 4, SKIN); }
  }
  q.dot(0, -80, 16.5, SKIN, 17);
  q.poly([[-17, -72], [-18, -86], [-12, -96], [-2, -100], [9, -97], [15, -89], [4, -91], [-3, -84], [-5, -74], [-10, -66]], hair); q.dot(-4, -78, 3.4, SKIN);
  q.dot(16, -82, 3.4, SKIN, 3);
  if (who === 'ida') {
    q.dot(17, -75.8, 3.4, RED, 3.6); q.line([[15, -75.8], [19, -75.8]], .9, REDD);
    if (mood === 'happy') q.curve([4, -82], [8, -78], [12, -82], 2, INK); else eye(q, 8, -83, mood);
    q.dot(4, -74, 3.6, BLUSH, 2.6);
  } else {
    eye(q, 9, -83, mood);
    if (mood === 'sad') q.curve([7, -70], [11, -73], [15, -70], 1.8, RED); else q.curve([6, -73], [10, -68], [15, -73], 2.2, RED);
  }
  if (who === 'kid') { q.poly([[-11, -95], [9, -97], [0, -118]], GOLD); q.dot(0, -118, 3.4, RED); }
}

function rival(p, st) {
  const q = p.at(0, 0, .63);
  for (const s of two) { q.line([[s * 5, -40], [s * 5, -4]], 8, '#46587f'); q.poly([[s * 5 - 5, -6], [s * 5 + 4, -6], [s * 5 + 10, 0], [s * 5 - 5, 0]], INK); }
  q.box(-12, -66, 23, 32, LEAFL, 5); q.dot(0, -81, 15, SKIN, 16); q.poly([[-15, -76], [-16, -90], [-6, -99], [8, -98], [15, -91], [3, -91], [-6, -84], [-8, -74]], GOLD);
  q.dot(15, -82, 3.6, SKIN, 3); eye(q, 8, -84, st === 'happy' || st === 'sad' ? st : 'calm'); q.poly([[4, -76], [17, -77], [14, -72], [6, -72]], BROWN); q.line([[0, -60], [9, -52], [18, -55]], 6.5, '#54743e'); q.dot(19, -55, 4, SKIN);
}

/* ---------------------------------------------------------------- lily and dracula */
function lily(p, st, o) {
  if (st === 'dark') return eyes(p.at(0, -46.8), 1.7, 6.7);
  const q = p.at(0, 0, .6), hold = o.cat || st === 'hold', hap = st === 'happy', w = hap ? sin(T * 5) * 2 : 0;
  for (const s of two) { q.line([[s * 6, -30], [s * 6, -4]], 6, SKIN); q.dot(s * 7, -2, 5.5, REDD, 3); q.box(s * 11 - 7, -92, 14, 36, INK, 7); }
  q.poly([[-7, -62], [7, -62], [9, -46], [20, -20], [-20, -20], [-9, -46]], RED); q.poly([[-19, -24], [19, -24], [20, -20], [-20, -20]], GOLD);
  for (const s of two) {
    if (hold) q.line([[s * 6, -58], [s * 16, -47], [s * 13, -42], [0, -41]], 5.4, SKIN);
    else if (hap) { q.line([[s * 6, -58], [s * 15, -58], [s * 21 + w, -68]], 5, SKIN); q.dot(s * 21.5 + w, -69, 3.8, SKIN); }
    else { q.line([[s * 6, -58], [s * 13, -50], [s * 20, -54]], 5, SKIN); q.dot(s * 20.5, -54, 3.8, SKIN); }
  }
  q.dot(0, -78, 14.5, SKIN, 15.5); q.poly([[-15.5, -76], [-14, -90], [-6, -96], [6, -96], [14, -90], [15.5, -76], [7, -87], [0, -91], [-7, -87]], INK); q.dot(0, -95, 4, RED);
  for (const s of two) { eye(q, s * 5.6, -78, hap ? 'happy' : 'calm', 2.3); q.dot(s * 9, -71.5, 2.6, BLUSH, 2); }
  q.curve([-4.5, -69], [0, st === 'sad' ? -72 : -65], [4.5, -69], 2, RED);
}

function eyes(p, r = 2, gap = 5.4) {
  for (const s of two) {
    if (shut()) { p.line([[s * gap / 2 - r * .8, 0], [s * gap / 2 + r * .8, 0]], .7, CREAM); continue; }
    p.dot(s * gap / 2, 0, r, CREAM, r * 1.35); p.dot(s * gap / 2 + r * .3, .2, r * .45, INK, r * .65);
  }
}

function drac(p, st) {
  const q = p.at(0, 0, .64), W = PALE;
  if (st === 'dark') return eyes(p.at(5, -54));
  if (st === 'hide') {
    const w = sin(T * 16) * .5;
    for (const s of two) { q.line([[s * 8, -14], [s * 8, -4]], 5, W); q.poly([[s * 8 - 6, -6], [s * 8 + 4, -6], [s * 8 + 11, -1.6], [s * 8 + 11, 0], [s * 8 - 6, 0]], INK); }
    q.poly([[2, -93], [9, -87], [13, -70], [17, -44], [24 + w, -12], [16 + w, -15], [8, -11], [0, -15], [-8, -11], [-16 + w, -15], [-24 + w, -12], [-17, -44], [-13, -70], [-9, -87], [-2, -93]], INK);
    q.poly([[1, -46], [8, -11], [0, -15], [-3, -13.5]], RED); q.poly([[-13, -70], [-19, -80], [-5, -72], [0, -66], [5, -72], [19, -80], [13, -70], [0, -60]], REDD); return;
  }
  q.poly([[-6, -70], [8, -70], [15, -4], [-22, -4], [-16, -40]], INK); q.poly([[1, -66], [8, -66], [13, -8], [3, -8]], RED); q.box(-6, -5, 11, 5, INK, 2); q.box(6, -5, 13, 5, INK, 2);
  q.poly([[-13, -84], [-13, -62], [8, -62], [4, -70]], REDD); q.poly([[-3, -65], [8, -65], [5, -46]], WHITE); q.poly([[-1, -63], [8, -63], [3, -59]], RED);
  q.dot(1, -82, 13.5, W, 15.5); q.poly([[-13, -78], [-13, -92], [-5, -99], [6, -99], [14, -91], [13, -86], [6, -92], [4, -85], [-3, -91], [-6, -78]], INK); q.poly([[-6, -84], [-11, -90], [-9, -78]], W); q.dot(14, -83, 3.5, W, 2.8);
  if (st === 'squint') {                                // too bright: the eye screwed shut, the brow down on it, teeth clenched, a hand held up
    q.line([[4.6, -86.4], [10.6, -83.6], [4.6, -81.4]], 1.8, INK); q.line([[3, -90.6], [12.6, -87.4]], 2.4, INK);
    q.poly([[3.4, -76.6], [13.6, -77.4], [13, -72.4], [4.4, -72]], REDD); q.poly([[4.6, -75.7], [12.8, -76.4], [12.4, -73.8], [5, -73.4]], WHITE);
  } else {
    eye(q, 8, -84, st === 'happy' || st === 'sad' ? st : 'calm', 2.2); if (st !== 'sad') q.line([[4, -89.5], [12, -88]], 1.8, INK);
    if (st === 'sad') q.curve([5, -72], [9, -75], [13, -72], 1.8, REDD); else q.curve([4, -75], [9, -71], [14, -76], 1.8, REDD);
  }
  q.poly([[9, -74], [12, -74], [10.5, -69]], WHITE);
  if (st === 'happy') { const w = sin(T * 5) * 2; q.line([[-1, -58], [11, -60], [20 + w, -70]], 6.5, INK); q.dot(21 + w, -72, 4.2, W); }
  else if (st === 'squint') { q.line([[-1, -58], [10, -61], [19.6, -74]], 6.5, INK); q.dot(20.4, -77.4, 4, W, 4.8); }
  else { q.line([[-1, -58], [8, -50], [19, -52]], 6.5, INK); q.dot(20, -52, 4.2, W); }
}

/* ---------------------------------------------------------------- grandma */
function grandma(q, st) {
  const up = st !== 'stuck', w = up ? sin(T * 6) * 1.2 : 0;
  q.box(-13.5, -47, 27, 42, TEAL, 6); q.box(-10.5, -44, 21, 30, '#3b8b86', 5);
  for (const s of two) { q.box(s * 14 - 3, -26, 6, 24, TEALD, 2.8); q.box(s * 13.5 - 1.5, -3, 3, 3, BROWN, .5); }
  q.box(-12, -16, 24, 12, TEAL, 2);
  if (up) {
    for (const s of two) { q.line([[s * 3, -12], [s * 3, -2]], 3.2, SKIN); q.dot(s * 4, -1.4, 3.6, REDD, 1.8); }
    q.poly([[-5, -39], [5, -39], [7, -28], [11, -9], [-11, -9], [-7, -28]], PLUM); q.poly([[-4.4, -28], [4.4, -28], [7, -12], [-7, -12]], CREAM);
    for (const s of two) { q.line([[s * 4.5, -36.5], [s * 11.5, -43], [s * 13.5 + w, -54]], 4, PLUM); q.dot(s * 13.8 + w, -56.5, 2.6, SKIN); }
  } else {
    for (const s of two) { q.line([[s * 4, -10], [s * 4, -2]], 3.4, SKIN); q.dot(s * 4.8, -1.4, 3.8, REDD, 1.8); }
    q.poly([[-5, -38], [5, -38], [8, -26], [-8, -26]], PLUM); q.box(-10.5, -26, 21, 19, PLUM, 4); q.box(-7, -24, 14, 15, CREAM, 2);
    for (const s of two) q.line([[s * 5, -35.5], [s * 10.5, -29], [s * 8, -39]], 3.8, '#694a72');
  }
  const h = q.at(0, up ? -46.5 : -45.5);
  h.dot(0, -8.6, 4, GREY); h.dot(0, 0, 7.4, SKIN, 7.8); h.poly([[-8, 1], [-7.6, -5], [-4, -8.6], [4, -8.6], [7.6, -5], [8, 1], [5.4, -3.6], [0, -5.6], [-5.4, -3.6]], GREY); h.line([[-2.8, -6.9], [2.8, -6.9]], 1, RED);
  for (const s of two) {
    h.dot(s * 3.1, 0, 2.9, INK); h.dot(s * 3.1, 0, 2.2, WHITE);
    if (up) h.curve([s * 3.1 - 1.3, .6], [s * 3.1, -1.7], [s * 3.1 + 1.3, .6], .9, INK);
    else { if (shut()) h.line([[s * 3.1 - 1.2, .6], [s * 3.1 + 1.2, .6]], .8, INK); else h.dot(s * 3.1, .9, 1.1, INK); h.line([[s * 1.4, -4.4], [s * 4.6, -3.2]], .9, '#a5a19b'); }
    h.dot(s * 5, 3.6, 1.4, BLUSH, 1);
  }
  if (up) h.poly([[-2.8, 3], [2.8, 3], [1.6, 5.6], [-1.6, 5.6]], REDD);
  else { h.curve([-2, 5.2], [0, 3.4], [2, 5.2], 1.1, RED); for (const s of two) h.dot(s * 7.4, 4.4, 2.3, SKIN, 2.8); }
}

/* ---------------------------------------------------------------- the cat */
function cathead(p, x, y, turn, mood) {                 // profile; the tip of the nose is at (x, y)
  const h = p.at(x, y, 1, turn);
  if (mood === 'hiss') { h.poly([[-11, -3], [-15, -8], [-7, -6]], CATD); h.poly([[-8, -5], [-12, -11], [-3.6, -5.6]], CAT); }
  else { h.poly([[-11.6, -3], [-11.4, -10.4], [-6.6, -6]], CATD); h.poly([[-7.6, -5.6], [-4.8, -10.8], [-2.4, -4]], CAT); h.poly([[-6.2, -6], [-4.9, -9], [-3.4, -5]], PINK); }
  h.dot(-6.4, -.8, 5.7, CAT, 5.5);
  if (mood === 'hiss') {
    h.poly([[-1, 0], [-6.4, 1], [-3.6, 5.6], [-.4, 4]], REDD); h.poly([[-1.6, .4], [-3, .6], [-2.1, 3]], WHITE); h.poly([[-4, .7], [-5.4, .9], [-4.4, 3]], WHITE);
    h.dot(-2, -.7, 2, CREAM, 1.4); h.dot(-5, -2.8, 2.1, YEL); h.dot(-4.6, -2.8, .7, INK, 1.6);
  } else {
    h.dot(-2.4, .8, 2.4, CREAM, 2);
    if (mood === 'sleep') h.curve([-7.2, -1.8], [-5.5, .4], [-3.8, -1.8], 1, CREAM);
    else if (mood === 'lick') { if (shut()) h.line([[-6.4, -2.4], [-3.4, -2.4]], .9, YEL); else { h.dot(-4.9, -2.4, 1.9, YEL, 2.1); h.dot(-4.3, -2.6, .9, INK, 1.5); } h.dot(-.8, 2.2, 1.5, RED, 1.2 + .5 * Math.max(0, sin(T * 3))); }
    else if (mood === 'fear') { h.dot(-4.9, -2.4, 2.3, WHITE, 2.6); h.dot(-4.2, -2.2, .9, INK); }
    for (const a of two) h.line([[-3, 1], [-7, 1.6 + a]], .35, CREAM);
  }
  h.dot(-.7, -.5, 1, PINK, .8);
}

function cat(q, st) {
  const w = sin(T * 2.4);
  if (st === 'lap') {
    q.curve([-10, -3], [-15, 1], [-12.4 + w, 7], 2.8, CATD); q.dot(-12.3 + w, 7.2, 1.6, CREAM);
    q.dot(-3.4, -6, 10, CAT, 6 + w * .15); q.dot(-7.5, -4.2, 5.6, CATD, 4.2);
    q.line([[4, -2], [5.4, 5]], 2.8, CAT); q.dot(5.5, 5.6, 1.7, CREAM); q.line([[8.5, -1.8], [9.8, 3.6]], 2.8, CATD); q.dot(9.9, 4.2, 1.7, CREAM);
    cathead(q, 14, -6, 0, 'sleep');
  }
  if (st === 'sit') {
    q.curve([-7, -2], [-15, -1], [-13 + w, -9], 2.8, CATD); q.dot(-13 + w, -9.6, 1.6, CREAM);
    q.dot(-4, -5.6, 6.6, CAT, 5.8); q.poly([[-9, -7], [-3, -17], [4, -17], [5, -1], [-4, -1]], CAT); q.dot(3, -10, 2.4, CREAM, 4.4); q.line([[3.6, -8], [4, -1.6]], 3, CAT);
    q.dot(5, -1.2, 2.4, CREAM, 1.3); q.dot(-3, -1.2, 3, CREAM, 1.3); cathead(q, 11, -21, -.6, 'lick');
  }
  if (st === 'hiss') {
    const z = sin(T * 26) * .35, sp = [];
    q.poly([[-11, -12], [-15, -17], [-13.6, -18], [-18.4, -22], [-15.4, -23], [-20 + z, -28], [-16.4, -28.4], [-19.6 + z, -34], [-15 + z, -39], [-12.4, -33], [-10, -33], [-11, -28], [-8.4, -27], [-10, -23], [-7, -21], [-8, -17], [-6, -14]], CATD);
    for (const [a, b, c] of [[-8, -11, CATD], [6, 3, CATD], [-6, -7, CAT], [7, 7.6, CAT]]) { q.line([[a, -14], [b, -1.6]], 3, c); q.dot(b + .7, -1.2, 2, CREAM, 1.2); }
    for (let i = 0; i < 15; i++) { const a = -11 + 21 * i / 14, b = -13 - 17 * sin(PI * (i / 14 * .86 + .07)), v = (i - 7) / 7, k = i % 2 ? 3.8 + z : 0; sp.push([a + v * k, b - k]); }
    q.poly([...sp, [9, -10], [4.4, -13], [0, -19], [-4.4, -13], [-10, -10]], CAT); cathead(q, 14, -13, 0, 'hiss');
  }
  if (st === 'run') {
    const r = sin(T * 16) * 3;
    q.curve([9, -10], [15, -16], [22, -12 + r * .5], 3.4, CATD); q.dot(22, -12 + r * .5, 1.8, CREAM);
    for (let [a, b, c, d] of [[-7, -7, -17, -1.4], [7, -7, 17, -2]]) { c -= Math.sign(a) * Math.abs(r); q.line([[a, b], [c, d]], 3, CATD); q.line([[a, b], [c + (a < 0 ? 3 : -3), d + .2]], 3, CAT); q.dot(c, d, 1.8, CREAM, 1.3); }
    q.dot(0, -9, 11.5, CAT, 4.6); cathead(q.at(0, 0, 1, 0, -1), 18, -9, 0, 'fear');
  }
  if (st === 'full') {
    q.curve([8, -2], [18, 0], [16 + w, -8], 3, CATD); q.dot(16 + w, -8.4, 1.8, CREAM);
    q.dot(0, -9.6, 13, CAT, 9.6); q.dot(0, -7.4, 9 + w * .2, CREAM, 7 + w * .2);
    for (const s of two) { q.dot(s * 6, -1, 3.6, CAT, 1.8); q.line([[s * 10.6, -12], [s * 5, -8]], 3, CATD); q.dot(s * 4.6, -7.8, 1.8, CREAM); q.poly([[s * 7.4, -20], [s * 7.6, -29.6], [s * 1.6, -24.4]], CAT); q.poly([[s * 6.4, -23], [s * 6.7, -27.2], [s * 3.4, -24.6]], PINK); }
    q.dot(0, -19.6, 8, CAT, 6.4);
    for (const s of two) { q.curve([s * 4 - 2, -19.8], [s * 4, -23], [s * 4 + 2, -19.8], 1, YEL); q.dot(s * 1.9, -16.4, 2.5, CREAM, 2); }
    feather(q, 12, -1, .2, 1.2); feather(q, -13, -27 + Math.min(T, 3) * 2, -1 + w * .3, 1.1);
    q.dot(0, -18, 1.2, PINK, .9); q.curve([-2.6, -15.6], [0, -13.6], [2.6, -15.6], .9, REDD);
    feather(q, 7, -13.6, .45, 1.35); feather(q, -7, -14, 2.75, 1.35); feather(q, 2.6, -11.4, 1.2, 1.1);
  }
}

/* ---------------------------------------------------------------- the prince (drawn 100 high, scale .62) */
function star(q, x, y, r) { const a = []; for (let i = 0; i < 8; i++) { const k = i % 2 ? r * .28 : r; a.push([x + k * sin(i * PI / 4), y - k * cos(i * PI / 4)]); } q.poly(a, WHITE); }
function heart(q, x, y, r, c) { q.dot(x - r * .48, y - r * .3, r * .56, c); q.dot(x + r * .48, y - r * .3, r * .56, c); q.poly([[x - r * .98, y - r * .02], [x, y - r * .5], [x + r * .98, y - r * .02], [x, y + r * 1.1]], c); }

function prince(p, st, o) {
  const base = p.at(0, 0, .62), vain = st === 'vain', sw = st === 'swoon', holds = vain || sw ? null : o.holds, H = [25.8, -86], C = [-25.8, -93];
  if (sw) { base.line([[-7, -34], [0, -26], [-6, -12]], 8.4, '#e8dcc4'); base.line([[2, -34], [13, -25], [6, -12]], 8.4, CREAM); }     // knees gone, boots still on the floor
  for (const s of two) { if (!sw) base.line([[s * 5, -36], [s * 5, -8]], 8.4, s > 0 ? CREAM : '#e8dcc4'); base.box(s * 5 - 5, -19, 10, 19, INK, 2); base.poly([[s * 5 - 5, -5], [s * 5 + 4, -6], [s * 5 + 12, -1.6], [s * 5 + 12, 0], [s * 5 - 5, 0]], INK); }
  const q = sw ? base.at(-2, -33, 1, -.3 + sin(T * 2.4) * .035).at(0, 36) : base;
  if (holds === 'cage') q.line([[-6, -58], [-12, -88]], 6.5, BLUED);
  if (sw) { q.line([[-6, -57], [-17, -44], [-19, -27]], 6.5, BLUED); q.dot(-19, -23, 4.4, SKIN); }
  let c = q.at(-11, -42, 1, -.35); c.box(-3, -14, 4, 18, RED, 1); for (let i = 0; i < 5; i++) c.box(-7, -13.4 + i * 3, 5, 1.7, RED, .4);
  q.poly([[-10, -63], [9, -63], [13, -54], [9, -34], [-12, -34]], BLUE); q.poly([[-12, -38], [9.5, -38], [9, -33], [-12, -33]], GOLD); q.poly([[-9, -63], [-3, -63], [11, -42], [9.6, -37]], RED);
  q.box(-12, -40, 7, 6, BLUED, 1);
  const h = q.at(0, -62, 1, sw ? -.34 : -.16);          // chin up
  h.line([[0, 2], [0, -5]], 9, SKIN); h.dot(0, -17, 14, SKIN, 14.5); h.poly([[2, -6], [14, -9], [13, -2], [5, 0]], SKIN); h.dot(14.6, -18.5, 3.6, SKIN, 2.8);
  h.poly([[-14, -9], [-17, -22], [-12, -32], [0, -31], [8, -24], [-3, -23], [-5, -12], [-9, -6]], BROWN); h.dot(-4, -15, 3.2, SKIN);
  c = h.at(-11, -31, 1, sw ? -.9 : -.5); c.poly([[-6, 0], [-7.5, -9], [-3.4, -5], [0, -11], [3.4, -5], [7.5, -9], [6, 0]], GOLD); c.dot(0, -2.6, 1.6, RED);
  if (holds === 'cage') { q.line([[-13, -89], C], 6.5, BLUED); q.dot(C[0], C[1], 4.4, SKIN); }
  h.blob([[-16, -20], [-15, -36], [0, -42], [16, -46], [28, -38], [23, -24], [15, -25], [17, -33], [8, -28], [2, -22]], BROWN);
  h.curve([-7, -30], [0, -37], [12, -38], 3, CREAM); h.dot(17.6, -37, 1.7, CREAM);
  if (vain) { eye(h, 8, -19, 'happy', 3); h.curve([3, -8], [8, -3], [13, -9], 2.2, RED); h.dot(4, -11, 3.6, BLUSH, 2.4); }
  else if (sw) { h.curve([4.6, -19.6], [8, -15.6], [11.4, -19.6], 1.9, INK); h.line([[4.4, -26], [11, -25.4]], 1.6, BROWN); h.dot(9.6, -7.4, 2.9, REDD, 2.5); h.dot(3.6, -11, 3.6, BLUSH, 2.4); }
  else { if (!shut()) h.dot(8, -19, 2.4, INK, 2.8); h.poly([[4.4, -23.5], [11.6, -23.5], [11.6, -19.4], [4.4, -19.4]], SKIN); h.line([[4.6, -19.4], [11.4, -19.4]], 1.5, INK); h.line([[4.6, -25.4], [11, -27]], 1.6, BROWN); h.curve([6, -8], [10, -6], [13, -9.4], 2, RED); }
  if (vain) {
    const a = sin(T * 5) * 2.2, b = .75 + .25 * cos(T * 4);
    q.line([[-3, -57], [-5, -46], [5, -49]], 6.5, BLUED); q.dot(7, -50, 4.2, SKIN); q.line([[3, -57], [22, -62], [25 + a * .6, -84 - a]], 6.5, BLUED); q.dot(24 + a * .7, -89 - a, 4.6, SKIN); star(q, 27, -108, 6.5 * b);
  } else if (sw) {                                      // back of the hand on the brow, hearts going up
    q.line([[3, -57], [25, -62], [17, -83]], 6.5, BLUED); q.dot(13.5, -87, 4.6, SKIN);
    [[26, -104, 5.4], [37, -92, 3.8], [14, -117, 3.2]].forEach(([x, y, r], i) => heart(base, x + sin(T * 2 + i * 2) * 1.5, y - (T * 3 + i * 3) % 8, r, RED));
  } else if (holds === 'sausage') { q.line([[3, -57], [19, -64], H], 6.5, BLUED); q.dot(H[0], H[1], 4.4, SKIN); }
  else if (holds === 'cage') { q.line([[4, -57], [13, -47], [6, -39]], 6.5, BLUED); q.dot(6, -39, 4, SKIN); }
  else { q.line([[2, -57], [-3, -46], [6, -39]], 6.5, BLUED); q.dot(6, -39, 4, SKIN); }
  q.dot(holds === 'cage' ? -8 : 1, -61, 5, GOLD, 3);
}

/* ---------------------------------------------------------------- things */
function sausage(q) {
  q.curve([-5, -1.2], [0, 2.6], [5, -1.2], 4.4, '#a9432b'); q.curve([-4.4, -2], [0, 1], [4.4, -2], .9, '#e08a62');
  for (const s of two) q.poly([[s * 6.4, -2], [s * 8, -4], [s * 8.4, -2.2]], '#a9432b');
}
function feather(p, x, y, turn = 0, k = 1) { const q = p.at(x, y, k, turn); q.poly([[-3.4, 0], [-1, -1.6], [2.4, -1.4], [4, 0], [2.4, 1.4], [-1, 1.6]], YEL); q.line([[-4.4, 0], [1.6, 0]], .5, YELD); }
function feathers(q) { [[0, -1, .4], [-6, -5, -.8], [6, -6, 1.1], [-8, 3, 2.6], [8, 2, -.3], [0, -10, 1.6], [1, 6, .1]].forEach(([a, b, t], i) => { const u = Math.min(T, 4); feather(q, a + (sin(u * 2 + i) - sin(i)) * 1.4, b + u * (1 + i % 3 * .5), t + (sin(u * 2.4 + i) - sin(i)) * .4, 1.1); }); }
function canary(q, st) {
  const fly = st !== 'sit', f = fly ? 1 - 1.3 * Math.max(0, sin(T * 18)) : 1;     // the wings beat
  if (fly) q.poly([[0, -1], [3, -1 - 8 * f], [-4, -1 - 6 * f]], YELD);
  q.poly([[-3, 0], [-8, fly ? -1.6 : 3], [-7, fly ? 1.4 : 4.6]], YELD); q.dot(-.4, .4, 4, YEL, 3); q.dot(3, -2.4, 2.6, YEL); q.poly([[5.2, -3.2], [7.4, -2.2], [5.2, -1.4]], '#e0752e'); if (!shut()) q.dot(3.6, -2.9, .7, INK);
  if (fly) q.poly([[-2, -1], [2, -1], [-2, -1 - 9 * f], [-7, -1 - 7 * f]], '#fbe27a'); else q.dot(-1.4, .8, 2.6, YELD, 1.6);
}
function cage(q, st) {
  const B = '#8a5a1f', bird = st !== 'open', dome = [];
  for (let t = 0; t < 13; t++) dome.push([-7 * cos(t * PI / 12), -11 - 7.4 * sin(t * PI / 12)]);
  q.poly([[-7, -1.5], ...dome, [7, -1.5]], '#c5ddd6');
  if (bird) { q.line([[-5, -5], [5, -5]], .8, BROWN); canary(q.at(-.6, -8.4 - .5 * Math.max(0, sin(T * 5))), 'sit'); }
  for (const a of bird ? [-7, -3.5, 0, 3.5, 7] : [-7, -3.5, 7]) q.line([[a, -2], [a, -11], [a * .72, -15.6], [0, -18.6]], .8, B);
  if (!bird) { q.poly([[-1.8, -3], [5.4, -3], [5.4, -12], [-1.8, -12]], '#7fa39b'); q.poly([[5.4, -3], [12, -1], [12, -12.6], [5.4, -12]], GOLD); q.poly([[6.8, -4.4], [10.8, -3.2], [10.8, -10.8], [6.8, -10.6]], '#c5ddd6'); q.line([[8.8, -4], [8.8, -10.8]], .7, B); }
  else q.line([[-7, -11], [7, -11]], .8, B);
  q.box(-8, -2.6, 16, 2.6, GOLD, 1); q.dot(0, -20, 2, B); q.dot(0, -20, 1.1, '#c5ddd6');
}
function screen(q) {
  [[-6, RED], [-2, REDD], [2, RED]].forEach(([a, c], i) => {
    const u = i % 2 ? -2.4 : 0, v = i % 2 ? 0 : -2.4, e = i < 2 ? .15 : 0; q.poly([[a, u], [a + 4 + e, v], [a + 4 + e, v - 67.6], [a, u - 67.6]], c);
    for (const t of [-12, -35, -58]) q.dot(a + 2, t - 1.2, 1.1, GOLD, 3.4);
    q.poly([[a, u - 65.6], [a + 4 + e, v - 65.6], [a + 4 + e, v - 67.6], [a, u - 67.6]], GOLD);
  });
}
function candle(q, st) {
  if (st !== 'out') { q.dot(0, -49, 40, 'rgba(255,226,150,.16)'); q.dot(0, -49, 27, 'rgba(255,226,150,.2)'); }        // the light it gives, two flat rounds
  q.poly([[-6, 0], [6, 0], [4, -2.4], [1.4, -4], [-1.4, -4], [-4, -2.4]], '#b98421'); q.box(-1.1, -30, 2.2, 28, '#b98421', .5); q.dot(0, -17, 2.2, GOLD); q.box(-5, -31.4, 10, 2.4, GOLD, 1);
  q.box(-2.5, -44, 5, 13, CREAM, .8); const f = sin(T * 7) * .5;
  if (st !== 'out') { q.poly([[f, -52], [2, -48.4], [2.9, -46], [1.8, -43.6], [0, -43], [-1.8, -43.6], [-2.9, -46], [-2, -48.4]], GOLD); q.poly([[f * .5, -49], [1.3, -46], [.8, -44], [-.8, -44], [-1.3, -46]], RED); }
  else q.line([[0, -44], [0, -46]], .8, INK);
}
function candleSmall(q) { const f = sin(T * 7) * .25; q.rect(-1.5, -13, 1.5, 0, TEAL); q.dot(f, -16.6, 2, GOLD, 3.3); q.dot(f * .5, -15.8, 1, RED, 1.7); }
function pot(p, k) { const q = p.at(0, 0, k); q.poly([[-6, -10], [6, -10], [4.6, 0], [-4.6, 0]], '#b9603f'); q.box(-7, -11.6, 14, 3, '#cf7a55', .8); }
function plant(q) {
  for (const [t, r, c] of [[-.95, 15, LEAF], [.95, 15, LEAF], [-.5, 20, LEAFL], [.5, 20, LEAFL], [0, 22, LEAF]]) q.at(0, -9, 1, t).poly([[0, 0], [-2.8, -r * .5], [-1.8, -r * .8], [0, -r], [1.8, -r * .8], [2.8, -r * .5]], c);
  pot(q, 1);
}
function lamp(q) { q.rect(-.9, -40, .9, -2, BROWN); q.dot(0, -1.4, 6, BROWN, 1.8); q.poly([[-4, -55], [4, -55], [8.5, -39], [-8.5, -39]], GOLD); }
function dog(q, st) {
  const hap = st === 'happy', D = '#e3c79a', w = sin(T * (hap ? 14 : 5)) * (hap ? 2 : 1);
  q.curve([-7, -3], [-12, -5], [-11 - w, hap ? -12 : -8], 2.4, BROWN);
  q.dot(-4.4, -5, 5.4, CREAM, 5); q.poly([[-9, -7], [-3.4, -15], [3, -15], [4.4, -1], [-4, -1]], CREAM); q.dot(-5.6, -7.6, 3, BROWN, 2.6);
  q.line([[-1, -8], [0, -1.4]], 2.6, D); q.line([[2.6, -9], [3.2, -1.4]], 2.8, CREAM); q.dot(4, -1, 2.2, CREAM, 1.2); q.dot(-3.4, -1, 3, D, 1.2); q.line([[-2.4, -12.6], [3.6, -11.8]], 1.6, RED);
  const h = q.at(1.4, -15.6, 1, hap ? -.12 : -.55);
  h.dot(0, 0, 5.4, CREAM, 5); h.box(2, -1.6, 8, 5, CREAM, 2.2); h.dot(9.8, -1, 1.4, INK, 1.2);
  if (hap) { h.curve([1.4, -1.4], [3, -4.4], [4.6, -1.4], .9, INK); sausage(h.at(7.4, 3.6)); h.line([[4, 1.6], [9, 1.6]], 1.3, CREAM); }
  else { if (shut()) h.line([[1.6, -1.8], [4, -1.8]], .8, INK); else { h.dot(2.8, -2, 1.1, INK, 1.4); h.dot(3.1, -2.5, .4, WHITE); } h.line([[4, 2], [8.4, 2]], .6, INK); h.dot(6.6, 3.6, 1.3, RED, 2 + .3 * sin(T * 6)); }
  h.line([[-2.4, -3], [-5, 1.6], [-4.4, 4]], 3.4, BROWN);
}

/* ---------------------------------------------------------------- pizza, bite, mouse */
function pizza(p) {
  p.dot(0, 0, 36, PALE); p.dot(0, 0, 32, '#c9813c'); p.dot(0, 0, 28.6, '#f0bd55');
  for (const [x, y] of [[-14, -14], [-19, 5], [-6, 18], [-2, -3], [13, 11], [3, -21], [12, 24]]) { p.dot(x, y, 4.4, RED); p.dot(x - 1, y - 1, 1, '#e58a6a'); }
  for (const [x, y] of [[-10, -24], [-10, 5], [-20, -7], [5, 8], [-16, 18], [4, -11]]) p.at(x, y, 1, x).dot(0, 0, 2.4, LEAF, 1.2);
}
function bite(p) {                                      // the plate shows through; never past the plate's rim (its middle is at -15, 25)
  const g = p.g; g.save(); g.beginPath(); g.arc(-15, 25, 35.9, 0, 2 * PI); g.clip();
  for (const [a, b, r] of [[0, 0, 7.5], [6, 5, 5.8], [-4, -5, 5.6], [4, -5, 8], [9, -1, 6]]) p.dot(a, b, r, PALE);
  g.restore();
}
function mouse(p) {
  const q = p.at(0, 0, 1, 0, -1), G = '#7e7b80', w = sin(T * 3); q.curve([5, 3], [13, 6], [12 + w, -5], 1.3, '#c98a86'); q.dot(1, 0, 6.6, G, 5); q.dot(-5, -2, 4.4, G, 3.6); q.dot(-2.6, -5.6, 2.7, G); q.dot(-2.6, -5.6, 1.5, '#e0a5a0'); if (!shut()) q.dot(-6, -2.8, .9, INK); q.dot(-9.2, -1.4, 1, RED);
}

/* ---------------------------------------------------------------- level 9: sunflower, jug, bowl, fish, water */
function petals(h, n, r0, r1, w, c, a0 = 0) { for (let i = 0; i < n; i++) h.at(0, 0, 1, a0 + i * 2 * PI / n).poly([[-w * .6, -r0], [-w, -(r0 + r1) / 2], [0, -r1], [w, -(r0 + r1) / 2], [w * .6, -r0]], c); }
function sunflower(p, st) {
  const DISC = '#6b3f26';
  if (st === 'happy') {
    const q = p.at(0, -9, 1, sin(T * 2.6) * .05);
    q.line([[0, 0], [0, -20]], 2.6, LEAF);
    for (const f of two) q.at(0, -9, 1, 0, f).poly([[0, 1.4], [5, 0], [10.5, -8], [4.6, -6.6], [0, -1.6]], f > 0 ? LEAFL : LEAF);
    const h = q.at(0, -24.5, 1, -.12); petals(h, 12, 4, 13, 2.7, YELD, .26); petals(h, 12, 4, 12.4, 2.5, YEL); h.dot(0, 0, 7.6, DISC);
    for (const f of two) { h.curve([f * 3 - 1.5, -1.6], [f * 3, -4.6], [f * 3 + 1.5, -1.6], 1.1, CREAM); h.dot(f * 5, 1.2, 1.3, RED, .9); }
    h.poly([[-3.2, 1], [3.2, 1], [2, 4.2], [0, 5], [-2, 4.2]], CREAM); h.dot(0, 3.6, 1.5, RED, 1);
    pot(p, .86); return;
  }
  p.line([[0, -8], [-3.4, -15], [-4.6, -20.4]], 2.2, LEAFL); p.curve([-4.6, -20.4], [-4.4, -26.4], [2.4, -23.4], 2.2, LEAFL);     // the stem gives up half way
  pot(p, .86);
  p.poly([[-2.8, -13], [-7, -13.4], [-9.4, -8], [-9, -3.4], [-7, -7], [-5, -10]], LEAFL);                                          // a leaf hangs over the rim
  const h = p.at(4.6, -16.2, 1.12, .14 + sin(T * 1.6) * .05);
  for (const [a, l, c] of [[2.3, 10.5, YELD], [2.75, 11.4, YEL], [3.2, 11.8, YELD], [3.65, 11.2, YEL], [4.1, 10.4, YELD], [1.7, 9, YEL], [4.75, 9, YEL], [5.5, 8, YELD], [.9, 8, YELD], [.1, 7.6, YEL]]) h.at(0, 0, 1, a - .3).poly([[-1.6, -4], [-2, -l * .72], [-.4, -l], [1.5, -l * .74], [1.6, -4]], c);
  h.dot(0, 0, 6.3, DISC);
  for (const f of two) {
    if (shut()) h.line([[f * 2.6 - 1.2, -.6], [f * 2.6 + 1.2, -.6]], .7, CREAM); else { h.dot(f * 2.5, -.5, 1.9, CREAM, 2.2); h.dot(f * 2.5, -1.4, 1, INK, 1.15); }
    h.line([[f * 1.2, -5], [f * 4.7, -2.9]], .85, CREAM);
  }
  h.curve([-2.4, 4.3], [0, 1.9], [2.4, 4.3], .9, CREAM); h.dot(.9, 4.7, 1.1, RED, 1.6);                                              // tongue out
  p.at(10, -.7, 1, 1.4).poly([[-1.6, 3], [-1.8, 0], [0, -3], [1.6, 0], [1.4, 3]], YELD);                                            // one petal has gone already
}

function jug(q, st) {
  q.curve([5, -17.5], [13.4, -16], [6, -5.5], 2, '#a3bfca');
  q.poly([[-5.6, 0], [5.6, 0], [7.4, -3], [7.4, -8], [5, -14], [5, -22], [-5, -22], [-11, -20], [-6, -16.4], [-5, -14], [-7.4, -8], [-7.4, -3]], GLASS);
  if (st !== 'empty') { q.poly([[-4.9, -1.2], [4.9, -1.2], [6.2, -3.4], [6.2, -7.8], [3.9, -13.6], [3.9, -18.6], [-6.7, -18.6], [-5, -16.6], [-3.9, -13.6], [-6.2, -7.8], [-6.2, -3.4]], WATER); q.poly([[-6.7, -18.6], [3.9, -18.6], [3.9, -17.2], [-5.5, -17.2]], WATERL); }
  q.line([[3.9, -9.4], [4.8, -6.6]], 1, WHITE);
}

function goldfish(q, cross) {                           // about 11 long, its middle at 0,0
  const w = sin(T * (cross ? 11 : 4));
  q.poly([[-3.4, 0], [-8, -3.8 + w * .7], [-6.8, w * .4], [-8, 3.8 + w * .7]], FISHD); q.poly([[-2.6, -2.4], [-.6, -5.2], [2.4, -2.8]], FISHD); q.dot(0, 0, 4.8, FISH, 3.5);
  if (!cross) q.poly([[-1.6, .6], [-4 - w * .3, 2.8], [-.6, 2.6]], FISHD);
  if (shut() && !cross) q.curve([1, -.9], [2.2, .2], [3.4, -.9], .7, INK); else { q.dot(2.2, -1, 1.5, WHITE, 1.6); q.dot(cross ? 2.5 : 2.7, cross ? -.7 : -1, .8, INK, .95); }
  if (cross) { q.poly([[.4, -2.9], [.9, -3.9], [4.2, -1.7], [3.7, -.9]], INK); q.curve([2, 2.2], [3.4, .7], [4.7, 1.5], .75, INK); }
  else q.curve([2.1, 1.1], [3.5, 2.6], [4.7, .6], .75, REDD);
}
function round(r, y0, y1) { const a = [], b = []; for (let i = 0; i <= 24; i++) { const y = y0 + (y1 - y0) * i / 24, x = r * Math.sqrt(Math.max(0, 1 - (y / r) ** 2)); a.push([x, y]); b.unshift([-x, y]); } return [...a, ...b]; }   // a ball cut off above and below
function bowl(q, st) {                                  // with its own little shelf, so that both go together
  for (const x of [-7, 7]) q.rect(x - .9, 1, x + .9, 6.4, '#5d3620'); q.rect(-11, 0, 11, 2.2, BROWN);
  const c = q.at(0, -7.4), E = '#b9cfd6'; q.box(-4.6, -1.4, 9.2, 1.4, E, .5);
  c.poly(round(8, -5.6, 6.9), GLASS); c.box(-6.6, -6.6, 13.2, 1.4, E, .6);
  if (st !== 'empty') {
    c.poly(round(7.2, -3.4, 6.2), WATERL); c.poly([[-5.4, 4.4], [5.4, 4.4], [3.4, 6.2], [-3.4, 6.2]], GOLD); c.line([[-4.4, 4.6], [-5, 1.6], [-4.2, -.6]], .9, LEAF);
    goldfish(c.at(.7 + sin(T * 1.3) * .5, .5 + sin(T * 2) * .4, .92)); c.dot(5.3, -2 - (T * 1.2) % 1.2, .5, WHITE);
  }
  c.line([[-6, -2.4], [-6.3, 0]], .8, WHITE);
}
function fish(p) {                                      // on the floor, a fin on the hip
  const b = Math.abs(sin(T * 7)) * .8; p.dot(0, -.5, 9, WATERL, 1.1);
  const q = p.at(-.4, -5.6 - b, 1.35, -.1 + sin(T * 7) * .07); goldfish(q, true); q.line([[-.8, 1.2], [-2.6, 2.4], [-1, 3.3]], .9, FISHD);
}
function water(p, st, o) {
  const h = o.h || 40, w = i => sin(T * 9 + i * 1.7) * .35, a = [], b = [], n = 12;
  for (let i = 0; i <= n; i++) { const y = h * i / n, r = 1.5 + .7 * i / n; a.push([w(i) - r, y]); b.unshift([w(i) + r, y]); }
  p.dot(0, h, 7.5, WATER, 1.3); p.poly([...a, ...b], WATER); p.line([[-.4 + w(1), 2], [-.5 + w(5), h * .45]], .7, WATERL);
  for (const [x, v] of [[-5.5, .3], [5, .5], [-3.4, .7], [6.8, .8]]) { const u = (T * 2.2 + v) % 1; p.dot(x * (.5 + u * .7), h - 1 - 14 * u * (1 - u), .85, WATER); }
}

/* ---------------------------------------------------------------- grounds */
const WALL = { 1: '#33415f', 2: '#dfe8e4', 3: '#f2dcb8', 4: '#8fb3a6', 5: '#dca58a', 6: '#dfe8e4', 7: '#5c6785', 8: '#e8c9a2', 9: '#cfc0d3', 10: '#cfdfd2', 11: '#e9cdb0' };
function floor(p, y, c, e) { p.rect(-100, y, 200, 220, c); p.rect(-100, y, 200, y + 1.6, e); }
const GROUND = {
  1(p) { for (const [x, y] of [[14, 22], [24, 78], [84, 88], [88, 18], [40, 12], [66, 80], [12, 52]]) p.dot(x, y, .9, CREAM); p.rect(-100, 118, 200, 220, '#26324b'); p.poly([[10, 118.3], [10, 104], [20, 95], [30, 104], [30, 118.3]], '#1b2438'); p.rect(17, 106, 23, 112, GOLD); },
  2(p) { floor(p, 118, '#b5c79a', '#a3b787'); },
  3(p) {
    floor(p, 114, '#cf8f62', '#b97a50');
    p.rect(26, 98, 29, 114, BROWN); p.rect(54, 98, 57, 114, BROWN); p.rect(23, 95.8, 60, 99, BROWN); p.rect(25, 79, 58, 96, '#e9a7a0'); p.rect(25, 79, 58, 84, CREAM); p.rect(25, 89, 58, 91, CREAM);
    for (const x of [27, 33, 39, 45, 51, 56]) p.dot(x, 84, 2.6, CREAM);
  },
  4(p) { for (let i = -7; i < 15; i++) p.rect(i * 14, -80, i * 14 + 7, 220, '#9dbfb2'); },
  5(p) { floor(p, 116, '#8a5a40', '#74482f'); p.rect(-100, 14, 200, 16, '#c98a6d'); },
  6(p) { floor(p, 116, '#cf8f62', '#b97a50'); p.rect(60, 28, 78, 50, BROWN); p.rect(62, 30, 76, 48, CREAM); p.dot(69, 40, 4.5, GOLD); },
  7(p) { floor(p, 116, '#4f3c3a', '#41302f'); p.rect(12, 30, 34, 64, '#5d3620'); p.rect(14, 32, 32, 62, '#26324b'); p.dot(25, 42, 4.5, '#f6e3a6'); p.rect(22.4, 32, 23.6, 62, '#5d3620'); p.rect(14, 47, 32, 48.2, '#5d3620'); },
  8(p) { floor(p, 116, '#b9603f', '#96482d'); p.rect(-100, 24, 200, 26, '#d3a978'); },
  9(p) {
    floor(p, 116, '#a9714f', '#8f5b3d'); p.rect(10, 22, 36, 54, WHITE); p.rect(12, 24, 34, 52, '#a9d3e0'); p.dot(28.6, 33, 4, GOLD); p.rect(22.4, 24, 23.6, 52, WHITE); p.rect(12, 41, 34, 42.2, WHITE); p.rect(8, 53, 38, 55.4, WHITE);
  },
  10(p) { floor(p, 116, '#d9b27c', '#c39a63'); p.rect(66, 26, 84, 54, WHITE); p.rect(68, 28, 82, 52, '#a9d3e0'); p.rect(74.4, 28, 75.6, 52, WHITE); },
  11(p) { floor(p, 116, '#8a5a40', '#74482f'); p.rect(-100, 14, 200, 16, '#d3a978'); }
};

const F = { moon, rival, lily, drac, grandma, cat, prince, sausage, feathers, canary, cage, screen, candle, candleSmall, plant, lamp, dog, pizza, bite, mouse, sunflower, jug, bowl, fish, water,
  eyes: (p, st, o) => eyes(p, o.r, o.gap), ida: (p, st) => side(p, 60, 'ida', st), boy: (p, st) => side(p, 60, 'boy', st), kid: (p, st) => side(p, 46, 'kid', st) };
const FIRST = { moon: 'half', grandma: 'stuck', cat: 'lap', cage: 'bird', canary: 'fly', sunflower: 'thirsty', jug: 'full', bowl: 'fish', fish: 'flop', candle: 'lit' };
const fig = {};
for (const n in F) fig[n] = (g, state, opt) => { opt = opt || {}; T = opt.t || 0; g.save(); F[n](new Pen(g), state || FIRST[n] || 'calm', opt); g.restore(); };

const ART = window.ART = {
  fig, SHELF: 56,                                       // y of the shelf's top in ground 9 = the foot of the bowl; may be set
  ground: n => ({ wall: WALL[n] || WALL[11], draw(g) { g.save(); const p = new Pen(g); p.rect(-100, -80, 200, 220, WALL[n] || WALL[11]); (GROUND[n] || GROUND[11])(p); g.restore(); } }),   // 11 = a plain room for the last picture
  SIZE: { moon: [40, 40], ida: [22, 60], boy: [20, 60], kid: [18, 56], candleSmall: [4, 20], pizza: [72, 72], bite: [19, 19], mouse: [22, 14], lily: [25, 60], rival: [22, 63], drac: [26, 64], grandma: [34, 58], cat: [28, 13], prince: [34, 67], sausage: [17, 6], cage: [16, 22], canary: [15, 13], feathers: [22, 22], dog: [22, 22], screen: [12, 70], candle: [12, 52], plant: [18, 32], lamp: [17, 55], sunflower: [18, 25], jug: [20, 22], bowl: [16, 14], fish: [18, 13], water: [15, 40] },
  AT: { idaLips: [12, -45.5], catNose: { lap: [14, -6], sit: [11, -21], hiss: [14, -13], run: [-18, -9], full: [0, -18] }, grandmaLap: [0, -24], princeSausage: [16, -56], princeCage: [-16, -58], cageRing: [0, -22], dogMouth: [10, -13], candleFlame: [0, -49], dracEyes: [5, -54], lilyEyes: [0, -46.8], jugLip: [-11, -20], bowlLips: [[-6.6, -14], [6.6, -14]], bowlFish: [.7, -6.9], fishMouth: [4, -4], sunflowerMouth: { thirsty: [4.2, -12.6], happy: [0, -37] } },
  bubbleFont: 'Futura, "Century Gothic", "Avenir Next", "URW Gothic", Jost, "Trebuchet MS", sans-serif'
};
})();
