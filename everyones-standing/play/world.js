// Everyone's Standing: the rules. Pixels and seconds, 50 px = 1 m, x 0 = rear wall, 350 = front wall. No drawing here.
// Signs: a > 0 is gas. Angles > 0 lean to the front. Interface: work/interface.md
(function (root) {
'use strict';
var GAS = 150, BRAKE = 250, SLEW = 1250, VMAX = 400, WIDE = 350, ZONE = 400, OVER = 60, LIMIT = 90, H = 1 / 120;
var ROLL = {                       // still while |a| <= stick; share of the push; drag once moving
  orange: {stick: 50, drag: 17.5, share: 5 / 7},
  crate:  {stick: 90, drag: 60, share: 1},
  pram:   {stick: 10, drag: 6, share: 1}
};
var WAKE = 75, FALL = 0.35, SWAY = 0.10, TIP = 75, FLIP = 115, HEAD = 0.35, REST = 0.5;

var LEVELS = [
  {id: 1, name: 'The orange', road: 3000, v0: 0,
    hint: 'Stop at the sign with the orange lying still on the yellow mat. Right is gas, left is the brake. Let go and the bus rolls on.',
    bodies: [{kind: 'orange', x: 150, goal: [300, 350], who: 'boy'}]},
  {id: 2, name: 'Standing room', road: 3400, v0: 0,
    hint: 'The man has nothing to hold. He can take a push, but not a long hard one.',
    bodies: [{kind: 'orange', x: 225, goal: [0, 50], who: 'woman'}, {kind: 'man', x: 200}]},
  {id: 3, name: 'Fast asleep', road: 4000, v0: 0,
    hint: 'The neighbour at the back would love that sleepy head on his shoulder. A short nudge won\'t tip it, a long push will.',
    bodies: [{kind: 'orange', x: 150, goal: [300, 350], who: 'boy'}, {kind: 'sleeper', x: 75, goal: -1, who: 'sleeper'}, {kind: 'man', x: 215}]},
  {id: 4, name: 'Already rolling', road: 3200, v0: 395,
    hint: 'A rolling orange stops only when you let go. Even a soft push keeps it going.',
    bodies: [{kind: 'orange', x: 30, goal: [140, 230], who: 'girl'}, {kind: 'man', x: 275}]},
  {id: 5, name: 'The pram', road: 5500, v0: 0, time: 30,
    hint: 'The pram is on wheels, so every push moves it. A hard bump into a wall wakes the baby. You are late.',
    bodies: [{kind: 'pram', x: 125}, {kind: 'man', x: 215}]},
  {id: 6, name: 'The balloon', road: 3600, v0: 0,
    hint: 'A balloon leans the way the bus is pushed, and everybody else leans the other way. It has to touch the girl once.',
    bodies: [{kind: 'balloon', x: 180, goal: 1, reach: 0.95, who: 'girl'}, {kind: 'man', x: 85}]},
  {id: 7, name: 'Two oranges', road: 4500, v0: 395,
    hint: 'She wants both on her mat. Every push moves both. Hold one against a wall and the other catches up.',
    bodies: [{kind: 'orange', x: 75, goal: [100, 250], who: 'girl'}, {kind: 'orange', x: 250, goal: [100, 250], who: 'girl'}, {kind: 'man', x: 300}]},
  {id: 8, name: 'The hen', road: 5500, v0: 395, time: 40,
    hint: 'The crate is heavy on its feet. It takes a bigger push to start than the orange, and it stops sooner.',
    bodies: [{kind: 'orange', x: 125, goal: [0, 50], who: 'woman'}, {kind: 'crate', x: 100, goal: [190, 350], who: 'farmer'}]}
];

function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

// Half the lever pushes as hard either way, so soft gas and soft brake feel alike; the rest of the brake is stronger.
function toPush(p) { return p > 0 ? p * GAS : p > -0.5 ? p * GAS : -GAS / 2 + (p + 0.5) * 2 * (BRAKE - GAS / 2); }
function toLever(a) { return a > 0 ? a / GAS : a > -GAS / 2 ? a / GAS : -0.5 + (a + GAS / 2) / (2 * (BRAKE - GAS / 2)); }

function World(level) {
  var self = this;
  this.level = level; this.zone = ZONE; this.time = level.time || LIMIT;
  this.v = level.v0 || 0; this.a = 0; this.lev = 0; this.left = level.road; this.t = 0;
  this.state = 'ready'; this.why = null; this.who = -1; this.events = [];
  this.want = 0; this.push = 0; this.rest = 0; this.bank = 0;
  this.held = 0; this.cut = 0; this.wants = level.bodies.some(function (b) { return b.goal !== undefined; });
  this.bodies = level.bodies.map(function (b) {
    return {kind: b.kind, x: b.x, v: 0, ang: 0, angv: 0, near: 0, moving: false, side: 0, ok: false,
      goal: b.goal === undefined ? null : b.goal, who: b.who || null, reach: b.reach || 0, felt: 0, swaying: false, touched: false};
  });
  this.bodies.forEach(function (b) { b.ok = self.good(b); });
}
World.prototype.good = function (b) {
  if (b.kind === 'balloon') return b.touched;
  if (b.kind === 'sleeper') return b.goal === null || b.side === b.goal;
  if (b.goal === null) return true;
  return !b.moving && b.x >= b.goal[0] && b.x <= b.goal[1];
};
World.prototype.lever = function (p) {
  p = clamp(+p || 0, -1, 1);
  this.want = toPush(p);
  if (this.state === 'ready' && (p > 0.02 || (p < -0.02 && this.v > 0))) this.state = 'play';
};
World.prototype.step = function (dt) {
  this.bank += dt;
  while (this.bank > H - 1e-9) { this.bank -= H; this.sub(H); }
};
World.prototype.end = function (why, who) {
  this.state = why ? 'lost' : 'won'; this.why = why || null; this.who = who === undefined ? -1 : who;
  if (why === 'fell' || why === 'baby') this.events.push({e: why, i: who});
  this.events.push({e: this.state, i: this.who});
};
World.prototype.sub = function (h) {
  if (this.state === 'won' || this.state === 'lost') return;
  if (this.state === 'ready' && this.v === 0) return;      // a standing bus waits for the first push
  var i, b, r, a, f, nw, was, ok, still = true, nv;
  this.push += clamp(this.want - this.push, -SLEW * h, SLEW * h);
  this.lev = toLever(this.push);
  nv = clamp(this.v + this.push * h, 0, VMAX);
  a = this.a = (nv - this.v) / h;                          // at either end of the speed the push stops
  this.v = nv; this.left -= nv * h; this.t += h;
  for (i = 0; i < this.bodies.length; i++) {
    b = this.bodies[i]; r = ROLL[b.kind];
    if (r) {
      was = b.moving; f = -a * r.share;
      if (b.v === 0) { if (Math.abs(a) > r.stick) b.v = (f - Math.sign(f) * r.drag) * h; }
      else { nw = b.v + (f - Math.sign(b.v) * r.drag) * h; b.v = nw * b.v < 0 && Math.abs(a) <= r.stick ? 0 : nw; }
      b.x += b.v * h;
      if (b.x < 0 || b.x > WIDE) {
        b.x = b.x < 0 ? 0 : WIDE; f = Math.abs(b.v);
        if (f > 8) this.events.push({e: 'wall', i: i, hit: f});
        if (b.kind === 'pram' && f > WAKE) return this.end('baby', i);
        b.v = f > 20 ? -0.25 * b.v : 0;
      }
      // held against a wall by the push is rest, not a string of slips
      b.moving = b.v !== 0;
      if (b.moving && !was && !(b.x === 0 || b.x === WIDE)) this.events.push({e: 'slip', i: i});
      if (!b.moving && was) this.events.push({e: 'rest', i: i});
      b.near = b.kind === 'pram' && b.moving ? clamp(Math.abs(b.v) / WAKE, 0, 1) : b.moving ? 1 : clamp(Math.abs(a) / r.stick, 0, 1);
      if (b.moving) still = false;
    } else if (b.kind === 'sleeper') {
      b.felt += (a - b.felt) * h / HEAD; was = b.side;
      if (b.side === 0) { if (b.felt > TIP) b.side = -1; else if (b.felt < -TIP) b.side = 1; }
      else if (b.side * b.felt > FLIP) b.side = -b.side;
      if (b.side !== was) this.events.push({e: 'tip', i: i});
      b.near = b.side === 0 ? clamp(Math.abs(b.felt) / TIP, 0, 1) : clamp(b.side * b.felt / FLIP, 0, 1);
      f = b.side === 0 ? -0.25 * b.felt / TIP : b.side * (0.8 - 0.25 * b.near);   // only for the drawing
      b.angv += ((f - b.ang) * 160 - b.angv * 16) * h; b.ang += b.angv * h;
    } else if (b.kind === 'man') {
      b.angv += (-15.42 * b.ang - 1.178 * b.angv - a / 50) * h; b.ang += b.angv * h;
      f = Math.abs(b.ang); b.near = clamp(f / FALL, 0, 1);
      if (f > SWAY && !b.swaying) { b.swaying = true; this.events.push({e: 'sway', i: i}); }
      if (f < SWAY * 0.6) b.swaying = false;
      if (f > FALL) return this.end('fell', i);
    } else if (b.kind === 'balloon') {
      b.angv += (-6.854 * b.ang - 0.314 * b.angv + a / 50) * h; b.ang += b.angv * h;
      b.near = clamp(b.ang / b.reach, 0, 1);
      if (b.ang >= b.reach && !b.touched) { b.touched = true; this.events.push({e: 'touch', i: i}); }
    }
    ok = this.good(b);
    if (ok !== b.ok) { b.ok = ok; this.events.push({e: ok ? 'ok' : 'notok', i: i}); }
  }
  // everybody has what they want: somebody rings, and the stop comes nearer, still far enough off for a soft brake
  if (this.wants && !this.cut) {
    this.held = this.v > 0 && this.bodies.every(function (b) { return b.ok; }) ? this.held + h : 0;
    if (this.held >= 0.6) {
      nv = Math.max(1000, ZONE + this.v + this.v * this.v / 90);
      if (this.left > nv + 300) { this.cut = this.left - nv; this.left = nv; this.events.push({e: 'bell'}); }
    }
  }
  if (this.left < -OVER) return this.end('past');
  this.rest = this.v === 0 && still && this.left < ZONE ? this.rest + h : 0;
  if (this.rest >= REST) {
    for (i = 0; i < this.bodies.length; i++) if (!this.bodies[i].ok) return this.end('wrong', i);
    return this.end(null);
  }
  if (this.t > this.time) this.end('time');
};

var api = {LEVELS: LEVELS, GAS: GAS, BRAKE: BRAKE, VMAX: VMAX, WIDE: WIDE, ZONE: ZONE, OVER: OVER, ROLL: ROLL, toLever: toLever,
  create: function (l) { return new World(typeof l === 'number' ? LEVELS[l] : l); }};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.World = api;
})(typeof window !== 'undefined' ? window : globalThis);
