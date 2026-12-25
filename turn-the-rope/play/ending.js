// The last scene: everybody under one long rope. Not a level and not in world.js: nobody can trip, so there are no habits' timers here.
// Each jump is steered by the rope's own angle and speed, so a body is always up when the rope passes the bottom.
// Same outside as a World (finger, step, phi, speed, clean, trips, state, events, skippers), so drawing and scripts read it the same way.
(function (root) {
  // u: place along the rope, c: how far through the jump when the rope passes (small = late jumper, big = early), A: seconds in the air, P: height
  var WHO = [ // in the order they join
    { kind: 'easy', u: 0.45, c: 0.5, A: 0.5, P: 0.85 }, { kind: 'nervous', u: 0.54, c: 0.68, A: 0.6, P: 1 }, { kind: 'doubter', u: 0.635, c: 0.33, A: 0.5, P: 0.8 },
    { kind: 'puffer', u: 0.35, c: 0.38, A: 0.42, P: 0.55 }, { kind: 'showoff', u: 0.9, c: 0.52, A: 0.75, P: 1.35 }, { kind: 'dreamer', u: 0.725, c: 0.5, A: 0.72, P: 0.95 },
    { kind: 'stiff', u: 0.815, c: 0.58, A: 0.42, P: 0.5 }, { kind: 'hopper', u: 0.245, c: 0.5, A: 0.36, P: 0.65 }, { kind: 'goose', u: 0.1, c: 0.45, A: 0.7, P: 0.95 }];
  var REST = 14, ZONE = 50, VMIN = 140, VMAX = 900, ACC = 5000; // ZONE: from here to the feet the rope no longer stops, it swings through at VMIN or quicker
  function wrap(a) { a %= 360; return a > 180 ? a - 360 : a <= -180 ? a + 360 : a; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function Party() {
    this.party = true; this.level = { id: 10, name: 'The long rope', hint: 'They all follow your rope now', need: 0 }; this.state = 'ready'; this.clean = 0; this.trips = 0; this.events = []; this.goose = null; this.mid = null; this.all = false;
    this.pos = REST; this.speed = 0; this.f = null; this.tgt = this.from = REST; this.vf = 0; this.held = 0; this.atRest = true;
    this.bodies = WHO.map(function (o, i) { return { kind: o.kind, o: o, state: i < 2 ? 'stand' : 'wait', t: 0, T: 0, h: 0, walk: i < 2 ? 1 : 0, u: 0, k: 1, over: false, decided: null, looks: 0, tired: 0 }; });
    this.skippers = this.bodies.slice(0, 8); this.guest = this.bodies[8];
  }
  Party.prototype = {
    get phi() { return clamp(360 - this.pos, 0, 360); },
    finger: function (a) {
      if (a == null) { this.f = null; return; }
      if (this.f == null) { this.tgt = this.from = this.pos + wrap(a - this.pos); this.vf = 0; this.held = 0; } else { var d = wrap(a - this.f); this.tgt += d; this.held += d; } this.f = a;
    },
    step: function (dt) {
      if (!(dt > 0)) return; var n = Math.ceil(dt / 0.004 - 1e-9), h = dt / n, m = (this.tgt - this.from) / n, i;
      for (i = 0; i < n; i++) { this.from += m; this.rope(h, m / h); for (var k = 0; k < 9; k++) this.body(this.bodies[k], h); }
      this.from = this.tgt;
    },
    rope: function (h, raw) {
      if (this.state === 'ready') { if (this.f == null || Math.abs(this.held) < 8) return; this.state = 'play'; }
      var want, e, me = this;
      if (this.f == null) want = this.pos < 180 ? clamp((REST - this.pos) * 7, -420, 0) : Math.max(this.speed, 420); // let go: it falls back behind the heels, or swings through once more
      else if (this.atRest && Math.abs(this.held) < 8) want = 0;
      else {
        this.vf += (raw - this.vf) * Math.min(1, h / 0.03); e = this.from - this.pos; if (e > 360) { e -= 360; this.tgt -= 360; this.from -= 360; } else if (e < -360) { e += 360; this.tgt += 360; this.from += 360; }
        want = this.vf + Math.sign(e) * Math.min(Math.abs(e) * 14, Math.sqrt(1.4 * ACC * Math.abs(e)));
      }
      this.speed += clamp(clamp(want, -VMAX, VMAX) - this.speed, -ACC * h, ACC * h);
      if (this.pos > 360 - ZONE || this.pos < REST) this.speed = Math.max(this.speed, this.pos < REST ? 240 : VMIN);
      var low = this.pos >= REST; this.pos += this.speed * h; if (low && this.pos < REST) { this.pos = REST; this.speed = 0; this.atRest = this.f == null; } if (this.pos > REST + 10) this.atRest = false;
      if (this.pos < 360) return;
      this.pos -= 360; this.tgt -= 360; this.from -= 360; this.clean++; this.bodies.forEach(function (s) { if (s.state === 'air') s.over = true; });
      this.events.push({ e: 'slap' }, { e: 'clean' });
      this.bodies.some(function (s) { if (s.state !== 'wait') return false; s.state = 'walk'; s.t = 0; me.events.push({ e: 'join', kind: s.kind }); return true; });
    },
    body: function (s, h) {
      var o = s.o, phi = 360 - this.pos, zone = phi <= ZONE, v = zone ? Math.max(this.speed, VMIN) : this.speed, T = v > 1 ? phi / v : 99, A = Math.min(o.A, 0.8 * 360 / Math.max(v, 1)), lead = o.c * A, r; s.t += h;
      if (s.state === 'wait') return;
      if (s.state === 'walk') { // runs in while the rope is away, quicker if the rope is quick
        s.walk += h * Math.max(1 / 0.6, (1 - s.walk) / Math.max(0.01, T - lead - 0.03)); if (s.walk < 1) return; s.walk = 1; s.state = 'stand'; s.t = 0;
        if (s === this.guest) { this.all = true; this.events.push({ e: 'all' }); }
      }
      if (s.state === 'air') {
        if (s.over) r = this.pos < REST && s.u > 0.8 ? 0 : 1 / s.A; // the rope is past: come down, but not onto it
        else if (s.u < o.c) r = Math.max((o.c - s.u) / Math.max(T, h), 1 / (o.A * 1.4)); // be at o.c of the jump just when the rope is at the feet
        else r = 1 / (o.A * 1.4);
        if (!s.over && zone && s.u > o.c) r = s.u > 0.86 ? 5 : Math.min(r, (0.85 - s.u) / Math.max(T, h)); // rope hung back: hold on, or touch down and go again
        s.u += Math.max(0, r) * h; s.h = 4 * s.u * (1 - s.u) * s.k; if (s.u < 1) return; s.state = 'land'; s.t = 0; s.T = 0.14; s.h = 0;
      }
      if (T <= lead) { s.state = 'air'; s.t = 0; s.T = s.A = A; s.u = 0; s.over = false; s.k = o.P * Math.max(0.5, A / o.A); return; }
      if (s.state === 'land') { if (s.t >= s.T) { s.state = 'stand'; s.t = 0; } return; }
      var near = T <= lead + 0.14; if (near && s.state === 'stand') { s.state = 'windup'; s.t = 0; s.T = 0.14; } else if (!near && s.state === 'windup') { s.state = 'stand'; s.t = 0; }
    }
  };
  root.Ending = { create: function () { return new Party(); } };
})(window);
