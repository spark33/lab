// The last bus: a free ride home with everybody on board. Not a level and not in world.js: nothing can be lost here.
// Same push, speed and rolling as a World, and the same outside (lever, step, v, a, lev, left, state, events, bodies), so game.js treats it alike.
// The drawing at the bottom uses game.js's own pen (GAME.pen). Positions of people are screen px (bus inside 20..370), bodies' x is world px like in world.js.
(function (root) {
  'use strict';
  var SIGN = [2000, 4700, 7700], LIGHT = [1, 1.12, 1.25], H = 1 / 120, DOOR = 218, KERB = 346, NEAR = 700;
  var HINT = ['Take everyone home. Stop at each bus stop.', 'On to the next bus stop.', 'One more stop, with the orange.'];
  // who leaves at which stop: when they set off, which window they wave from, what they say
  var OFF = [
    [{ who: 'woman', at: .4, to: 290, say: 'Still asleep. Thank you.' }, { who: 'farmer', at: 2.2, to: 122, say: 'The hen liked it too.' }, { who: 'man', at: 4.2, to: 233, say: 'I can stand anywhere now.' }],
    [{ who: 'sleeper', at: .4, to: 122 }, { who: 'neighbour', at: .6, to: 154, say: 'I\'ll see him home.' }, { who: 'girl', at: 3.5, to: 282, say: 'The balloon says bye.' }, { who: 'boy', at: 5.6, to: 218, say: 'You can have the orange.' }]];
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function toPush(p) { return p > -.5 ? p * World.GAS : -World.GAS / 2 + (p + .5) * 2 * (World.BRAKE - World.GAS / 2); } // as in world.js

  function Party() {
    this.party = true; this.level = { id: 9, name: 'The last bus' }; this.state = 'ready'; this.why = null; this.who = -1; this.events = []; this.hint = HINT[0];
    this.v = this.a = this.lev = this.t = this.dist = this.want = this.push = this.rest = this.bank = this.idle = 0; this.k = 0; this.left = SIGN[0]; this.zone = 0; this.time = 1e9;
    this.phase = 'drive'; this.sc = 0; this.last = 0; this.door = 0; this.signs = SIGN;
    var b = function (kind, x) { return { kind: kind, x: x, v: 0, ang: 0, angv: 0, near: 0, moving: false, side: 0, ok: false, goal: null, felt: 0 }; };
    this.orange = b('orange', 130); this.crate = b('crate', 226); this.pram = b('pram', 311); this.balloon = b('balloon', 0); this.sleeper = b('sleeper', 75);
    this.sleeper.side = this.sleeper.goal = -1; this.sleeper.ok = this.sleeper.calm = true;
    this.bodies = [this.orange, this.crate, this.pram, this.balloon, this.sleeper];
    this.folk = [['boy', 144], ['man', 176], ['girl', 211], ['farmer', 246], ['woman', 281], ['neighbour', 50], ['sleeper', 95]].map(function (f) {
      return { look: f[0], x: f[1], home: f[1], y: 398, ang: 0, angv: 0, felt: 0, st: f[0] === 'neighbour' || f[0] === 'sleeper' ? 'seat' : 'in', u: 0, step: 0, wx: 0 };
    });
  }
  function gone(b) { b.kind = 'gone'; b.v = 0; b.moving = false; }
  Party.prototype = {
    lever: function (p) { p = cl(+p || 0, -1, 1); this.want = toPush(p); if (this.state === 'ready' && this.phase === 'drive' && p > .02) this.state = 'play'; },
    step: function (dt) { this.bank += dt; while (this.bank > H - 1e-9) { this.bank -= H; this.sub(H); } },
    person: function (look) { return this.folk.filter(function (f) { return f.look === look; })[0]; },
    sub: function (h) {
      var me = this, want = this.want, m = LIGHT[this.k], nv, a; this.t += h;
      if (this.phase !== 'drive' || this.state !== 'play') want = 0;
      else {
        if (want > 0) want *= m;                                                    // an emptier bus is quicker off the mark
        if (this.left < -100) want = Math.min(want, -130);                          // past the sign it settles by itself
        else if (this.v < 45 && this.left < 450 && want <= 0) want = Math.min(want, -60);
      }
      this.push += cl(want - this.push, -1250 * h, 1250 * h); this.lev = World.toLever(this.push > 0 ? this.push / m : this.push);
      nv = this.phase === 'drive' && this.state === 'play' ? cl(this.v + this.push * h, 0, World.VMAX) : 0; a = this.a = (nv - this.v) / h; this.v = nv; this.dist += nv * h; this.left = SIGN[this.k] - this.dist;
      this.roll(this.orange, 0, 350, h); if (this.crate.kind === 'crate') this.roll(this.crate, 24, this.pram.kind === 'pram' ? this.pram.x - 52 : 326, h);
      var p = this.pram, x, b = this.balloon;                                       // the pram is held by its handle, so it only rocks to and fro
      if (p.kind === 'pram') { p.v += (-a - 22 * (p.x - 311) - 7 * p.v) * h; p.x = cl(p.x + p.v * h, 291, 323); p.moving = Math.abs(p.v) > 4; }
      b.angv += (-6.854 * b.ang - .7 * b.angv + a / 50) * h; b.ang += b.angv * h;
      this.sleeper.felt += (a - this.sleeper.felt) * h / .35;
      this.folk.forEach(function (f, i) {                                          // the line sways like seaweed: the push runs along it, and each pulls the next
        var q = me.folk[i - 1], pull = q && f.st === 'in' && q.st === 'in' ? 9 * (q.ang - f.ang) : 0, on = f.st === 'in' ? a : 0;
        f.felt += (on - f.felt) * h / (.03 + .05 * i); f.angv += (-20 * f.ang - 4 * f.angv - f.felt / 50 + pull) * h; f.ang = cl(f.ang + f.angv * h, -.36, .36);
        if (f.st === 'in') { x = cl(f.home - f.x, -45 * h, 45 * h); f.x += x; f.step = x ? f.step + h * 9 : 0; }
      });
      if (this.phase === 'stop') { this.stop(h); return; }
      this.door = cl(this.door + (this.phase === 'done' ? h : -h) / .35, 0, 1); if (this.phase === 'done') return; // the last stop opens its doors too
      this.idle = this.v === 0 && this.state === 'play' && this.left >= NEAR ? this.idle + h : 0;
      if (this.idle > 2.5) { this.idle = -4; if (this.k < 2) this.events.push({ e: 'say', s: 'A little further, please.', x: this.person('boy').x, d: 2 }); }
      this.rest = this.v === 0 && this.state === 'play' && this.left < NEAR && (this.k < 2 || !this.orange.moving) ? this.rest + h : 0;
      if (this.rest < .6) return;
      this.rest = 0; if (this.k === 2) { this.phase = 'done'; this.state = 'won'; this.hint = 'The last stop.'; this.events.push({ e: 'door' }); this.events.push({ e: 'won' }); return; }
      this.phase = 'stop'; this.sc = 0; this.hint = 'Good night! The bus waits until everyone is off.'; this.events.push({ e: 'door' });
    },
    roll: function (b, lo, hi, h) { // as in world.js, but a wall never hurts
      var r = World.ROLL[b.kind], a = this.a, f = -a * r.share, was = b.moving, drag = r.drag * (this.v === 0 ? 2.5 : 1), nw, hit;
      if (b.v === 0) { if (Math.abs(a) > r.stick) b.v = (f - Math.sign(f) * r.drag) * h; } else { nw = b.v + (f - Math.sign(b.v) * drag) * h; b.v = nw * b.v < 0 && Math.abs(a) <= r.stick ? 0 : nw; }
      b.x += b.v * h; if (b.x < lo || b.x > hi) { b.x = cl(b.x, lo, hi); hit = Math.abs(b.v); if (hit > 8) this.events.push({ e: 'wall', i: this.bodies.indexOf(b), hit: hit }); b.v = hit > 20 ? -.25 * b.v : 0; }
      b.moving = b.v !== 0; if (b.moving && !was && b.x > lo && b.x < hi) this.events.push({ e: 'slip', i: this.bodies.indexOf(b) });
      b.near = b.moving ? 1 : cl(Math.abs(a) / r.stick, 0, 1);
    },
    stop: function (h) { // door open, some get off one after the other and wave from outside, door shut
      var me = this, all = true; this.sc += h;
      OFF[this.k].forEach(function (o) {
        var f = me.person(o.who), d; if (me.sc < o.at) { all = false; return; }
        if (f.st === 'in' || f.st === 'seat') {
          f.st = 'walk';
          if (o.who === 'farmer') { f.cx = me.crate.x + 20 - f.x; gone(me.crate); } if (o.who === 'woman') { f.cx = me.pram.x + 20 - f.x; gone(me.pram); } if (o.who === 'sleeper') gone(me.sleeper);
        }
        f.carry = Math.min(1, (f.carry || 0) + h / .35);
        if (f.st === 'out' || f.st === 'there') f.up = Math.min(1, (f.up || 0) + h / .4);
        if (f.st === 'there') return; all = false; f.step += h * 11;
        if (f.st === 'walk') { d = DOOR - f.x; f.x += cl(d, -140 * h, 140 * h); if (Math.abs(d) < 1) f.st = 'step'; }
        else if (f.st === 'step') { f.u += h / .45; f.y = 398 + (KERB - 398) * Math.min(1, f.u); if (f.u >= 1) f.st = 'out'; }
        else { d = o.to - f.x; f.x += cl(d, -150 * h, 150 * h); if (Math.abs(d) < 1) { f.st = 'there'; f.step = 0; f.wx = f.x + me.dist; me.last = me.sc; if (o.say) me.events.push({ e: 'say', s: o.say, x: f.x, d: o.who === 'boy' ? 2.4 : 1.8 }); } }
      });
      this.door = Math.min(1, this.sc / .35); if (!all || this.sc < this.last + (this.want > 0 ? 1.4 : this.k ? 3.1 : 2.4)) return; // gas already held: off as soon as the last word is read
      this.phase = 'drive'; this.state = 'ready'; this.k++; this.left = SIGN[this.k] - this.dist; this.hint = HINT[this.k]; this.events.push({ e: 'door' });
      if (this.k === 1) { this.person('boy').home = 174; this.person('girl').home = 211; }
    }
  };

  // ---- drawing
  var P, C, g; function pen() { P = root.GAME.pen; C = P.C; g = P.g; }
  var LOOK = {
    man: { c: 'MUST', leg: '#6d4630', sk: 2 }, farmer: { c: 'MUST', leg: '#2a211c', sk: 2 }, woman: { c: 'BROWN', leg: '#c8452a', sk: 1 }, neighbour: { c: 'GREEN', leg: '#2a211c', sk: 1 }, sleeper: { c: 'TAN', leg: '#6d4630', sk: 0 },
    boy: { c: 'GREEN', leg: '#2a211c', sk: 0, kid: 1 }, girl: { c: 'RED', leg: '#8c5638', sk: 3, kid: 1 }
  };
  function hip(f, x, y) { var n = LOOK[f.look].kid ? 34 : 50; return [x + Math.sin(f.ang * .6) * n, y - Math.cos(f.ang * .6) * n]; }
  function shoulder(f, x, y, s) { var q = hip(f, x, y), b = f.ang * 1.2, n = LOOK[f.look].kid ? 25 : 40; return [q[0] + Math.cos(b) * s * 10 + Math.sin(b) * n, q[1] + Math.sin(b) * s * 10 - Math.cos(b) * n]; }
  function arm(f, x, y, s, tx, ty, bend) { var L = LOOK[f.look], q = shoulder(f, x, y, s); P.limb(q[0], q[1], tx, ty, bend, L.kid ? 5 : 6.5, C[L.c]); P.ball(tx, ty, 4, C.SKINS[L.sk], 2); }
  function hang(f, x, y, s) { var q = shoulder(f, x, y, s), n = LOOK[f.look].kid ? 21 : 33; arm(f, x, y, s, q[0] + s * 5 - f.ang * 40, q[1] + n, s * -4); }
  function body(f, x, y, lx, mouth) {
    var L = LOOK[f.look], kid = L.kid, q = hip(f, x, y), a = f.ang, sw = f.step ? Math.sin(f.step) : 0, top = kid ? -42 : -58, r = kid ? 13 : 14, w = f.look;
    [-1, 1].forEach(function (s) { var fx = x + s * 7 + s * sw * 7, up = Math.max(0, s * sw) * 5; P.limb(q[0] + s * 5, q[1], fx, y - 7 - up, a * 12, kid ? 6 : 7.5, L.leg); P.blob([[fx - 7, y - 7 - up], [fx + 6, y - 8 - up], [fx + 10, y - 2 - up], [fx + 8, y + 1 - up], [fx - 7, y + 1 - up]], C.INK, 1); });
    g.save(); g.translate(q[0], q[1]); g.rotate(a * 1.2);
    if (w === 'girl') P.blob([[-16, 8], [-8, -28], [8, -28], [16, 8]], C.RED); else if (kid) P.blob([[-12, 4], [-12, -12], [-9, -31], [9, -31], [12, -12], [12, 4], [0, 7]], C[L.c]);
    else if (w === 'woman') P.blob([[-17, 10], [-13, -20], [-10, -46], [10, -46], [13, -20], [17, 10]], C.BROWN); else P.blob([[-13, 3], [-14, -22], [-11, -46], [11, -46], [14, -22], [13, 3], [0, 7]], C[L.c]);
    if (w === 'man') { P.line([[0, -42], [0, 0]], 1.4); P.poly([[-4, -45], [4, -45], [1, -28], [-2, -28]], C.RED, 1.6); } if (w === 'farmer') { P.line([[-7, -44], [-7, 0]], 2.4); P.line([[7, -44], [7, 0]], 2.4); }
    g.translate(0, top); g.rotate(-a * .7 + (w === 'sleeper' ? (f.st === 'there' ? .35 : -.35) : 0));
    if (w === 'woman') P.ball(-lx * 6, -11, 8, C.INK, 2); if (w === 'girl') { P.ball(-13, -6, 6, C.INK, 1); P.ball(13, -6, 6, C.INK, 1); }
    P.ball(0, 0, r, C.SKINS[L.sk]);
    if (w === 'woman') P.blob([[-15, -3], [-13, -17], [13, -17], [15, -3], [6, -10], [-6, -10]], C.INK, 1.4); else if (w === 'girl') P.blob([[-13, -4], [-8, -15], [8, -15], [13, -4], [0, -9]], C.INK, 1);
    else if (w === 'farmer') P.poly([[-20, -8], [20, -9], [11, -12], [9, -22], [-9, -22], [-11, -12]], C.TAN); else if (w === 'boy') { P.blob([[-13, -5], [-11, -16], [11, -17], [13, -5]], C.RED); P.line([[lx * 6, -6], [lx * 19, -5]], 4); }
    else if (w === 'man') { P.blob([[-12, -11], [-10, -25], [10, -25], [12, -11]], C.BROWN); P.line([[-17, -11], [17, -12]], 4.4); } else P.blob([[-14, -3], [-11, -15], [11, -16], [14, -3], [5, -8]], w === 'sleeper' ? C.WALL : C.BROWN, 2);
    P.face(0, 1, w === 'sleeper' ? 0 : lx, w === 'sleeper' ? 0 : .5, w === 'sleeper' ? 'shut' : mouth); if (w === 'man') P.blob([[-7, 4], [0, 1], [7, 4], [0, 6]], C.INK, .5); g.restore();
  }
  function balloon(hx, hy, a, n) { // string from a hand
    var r = 17, x = hx + Math.sin(a) * n, y = hy - Math.cos(a) * n, b = P.w().balloon; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + x) / 2 - b.angv * 6, (hy + y) / 2 + 4, x - Math.sin(a) * r * 1.2, y + Math.cos(a) * r * 1.2); P.ink(1.5);
    g.save(); g.translate(x, y); g.rotate(a); P.blob([[-r, -4], [-r * .85, -r * 1.1], [r * .85, -r * 1.1], [r, -4], [r * .45, r * .95], [0, r * 1.2], [-r * .45, r * .95]], C.MUST); P.poly([[0, r * 1.02], [4, r * 1.35], [-4, r * 1.35]], C.MUST, 1.8); P.line([[-8, -8], [-5, -12]], 2); g.restore();
  }
  function thing(kind, x, y) { g.save(); g.translate(x - 170, y - 398); P[kind]({ kind: kind, x: 150, near: .55, moving: false }, { roll: 0, ang: 0, flip: kind === 'pram' }, 0); g.restore(); }
  function mover(f, x) { // someone on the way out, or outside
    var there = f.st === 'there', w = P.w(), up = 25 * (f.up || 0), y = f.y - (f.look === 'girl' ? up : f.look === 'boy' ? up * (1 - w.door) : 0), t = P.t(), e = f.carry || 0, q, hx, s;
    if (f.st !== 'walk') y += 18 * cl(1.3 - Math.abs(x - DOOR) / 34, 0, 1) * w.door * (f.st === 'step' ? f.u : 1); // in the doorway you see their feet: on the pavement, not on its far edge
    q = shoulder(f, x, y, 1);
    if (f.look === 'girl') balloon(q[0] + 14, q[1] + 2, there ? .12 + Math.sin(t * 1.3) * .06 : -.1, there ? 46 : 82);
    body(f, x, y, there ? 0 : cl((DOOR - x) / 40, -1, 1), 'smile');
    if (f.look === 'farmer') { hx = x + f.cx * (1 - e) + 28 * e; thing('crate', hx, y - 44 * e); arm(f, x, y, 1, hx - 8, y - 50 * e - 8, -4); }
    else if (f.look === 'woman') { hx = x + f.cx * (1 - e) + 46 * e; thing('pram', hx, y - up); arm(f, x, y, 1, hx - 35, y - 55 - up, -4); }
    else if (f.look === 'girl') arm(f, x, y, 1, q[0] + 14, q[1] + 2, -3);
    else if (f.look === 'neighbour') {
      s = w.person('sleeper'); if (there) { arm(f, x, y, -1, s.wx - w.dist + 8, s.y - 86, 3); arm(f, x, y, 1, q[0] + 13 + Math.sin(t * 7) * 5, q[1] - 25, 5); return; }
      if (s.st === f.st) arm(f, x, y, 1, s.x - 8, s.y - 86, 3); else hang(f, x, y, 1);
    } else hang(f, x, y, 1);
    if (!there || f.look === 'sleeper') { hang(f, x, y, -1); return; }
    q = shoulder(f, x, y, -1); arm(f, x, y, -1, q[0] - 12 + Math.sin(t * 7 + x) * 5, q[1] - 26, -5);
  }
  // behind the bus: kerb, signs, those who got off
  function out(L, R) {
    pen(); var w = P.w(); w.signs.forEach(function (s, k) {
      var x = 382 + s - w.dist, a = Math.max(L, x - 1100), b = Math.min(R, x + 1200); if (a < b) { g.fillStyle = C.kerb; g.fillRect(a, KERB, b - a, 44); P.line([[a, KERB], [b, KERB]], 2.2); }
      if (x > L - 60 && x < R + 60) { g.save(); g.translate(0, -46); P.line([[x + 14, 465], [x + 14, 400]], 4.4); P.stopSign(x + 14, k === 2 ? 'LAST' : 'BUS'); g.restore(); }
    });
    w.folk.forEach(function (f) { var x = f.st === 'there' ? f.wx - w.dist : f.x; if ((f.st === 'step' || f.st === 'out' || f.st === 'there') && x > L - 90 && x < R + 60) mover(f, x); });
  }
  function door(w) {
    var d = w.door, k = 34 * (1 - d);
    if (d > 0) { g.save(); g.beginPath(); g.rect(184, 276, 68, 103); g.clip(); P.street(); g.restore(); }
    if (k > 1) { P.poly([[184, 277], [184 + k, 277], [184 + k, 379], [184, 379]], C.TAN, 1.8); P.poly([[252 - k, 277], [252, 277], [252, 379], [252 - k, 379]], C.TAN, 1.8); }
    P.line([[184, 274], [184, 379]], 2.4); P.line([[252, 274], [252, 379]], 2.4);
  }
  function inside() {
    pen(); var w = P.w(), t = P.t(), ox = w.orange.x + 20, row = w.folk.filter(function (f) { return f.st === 'in'; });
    door(w);
    if (w.sleeper.kind === 'sleeper') P.sleeper(w.sleeper, { ang: -.8 - cl(w.sleeper.felt / 250, -.35, .15) + Math.sin(t * 1.6) * .03, ok: 0 }, 4); else { P.seat(50); P.seat(95); }
    w.folk.forEach(function (f) { if (f.st === 'walk') mover(f, f.x); });
    var girl = w.person('girl'), q; if (girl.st === 'in') { q = shoulder(girl, girl.x, 398, -1); balloon(q[0] - 5, q[1] + 4, cl(w.balloon.ang * .6, -.6, .6), 92); }
    row.forEach(function (f) { if (f.look !== 'girl') hang(f, f.x, 398, -1); });
    row.forEach(function (f) { body(f, f.x, 398, cl((ox - f.x) / 120, -1, 1), 'smile'); });
    if (girl.st === 'in') arm(girl, girl.x, 398, -1, q[0] - 5, q[1] + 4, 3);
    row.forEach(function (f, i) {
      var n = row[i + 1], s; if (f.look === 'woman' && w.pram.kind === 'pram') { arm(f, f.x, 398, 1, w.pram.x + 20 - 36, 342, -4); return; }
      if (!n || n.x - f.x > 62) { hang(f, f.x, 398, 1); return; } s = shoulder(n, n.x, 398, -1); arm(f, f.x, 398, 1, s[0] + 1, s[1] + (LOOK[f.look].kid && !LOOK[n.look].kid ? 14 : 3), 3);
    });
    if (w.pram.kind === 'pram') { P.vis(2).flip = true; P.pram(w.pram, P.vis(2), 2); } if (w.crate.kind === 'crate') P.crate(w.crate, P.vis(1), 1); P.orange(w.orange, P.vis(0), 0);
  }
  function strip() { // the whole way home, with its three stops
    pen(); var w = P.w(), a = 30, b = 340, y = 141, f = function (d) { return a + (b - a) * cl(d / SIGN[2], 0, 1.06); }, nx = f(w.dist), hx; P.line([[a, y], [b + 14, y]], 2.2);
    SIGN.forEach(function (s, k) { var x = f(s); P.line([[x, y + 7], [x, y - 13]], 2.6); P.poly([[x - 10, y - 25], [x + 11, y - 26], [x + 11, y - 12], [x - 10, y - 12]], C.RED, 2); P.text(k === 2 ? 'LAST' : 'STOP', x + .5, y - 15.5, 6.6, 'center', C.WALL); });
    P.poly([[nx - 21, y - 13], [nx - 1, y - 13], [nx, y + 3], [nx - 21, y + 3]], C.RED, 2); P.ball(nx - 16, y + 4, 2.8, C.INK, 1); P.ball(nx - 5, y + 4, 2.8, C.INK, 1);
    if (w.a < -8 && w.v > 20) { hx = w.dist + w.v * w.v / -w.a / 2; P.ball(f(hx), y, 6, hx > SIGN[w.k] - NEAR ? C.GREEN : C.WALL, 2.4); }
  }
  root.Ending = { create: function () { return new Party(); }, out: out, inside: inside, strip: strip, last: 'Everybody is home. The orange is yours.' };
})(window);
