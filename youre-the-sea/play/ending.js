// The ending: the same beach at dusk. Not a level and not in world.js: nothing can be lost here.
// Same edge as World (constants, slide back, fast), plus people. Beats: 1 the castle is offered, 2 the toddler comes to the water, 3 everyone waves and the sea waves back.
(function (root) {
  'use strict';
  var DT = 1 / 120, FAST = 160, SLOW = 145, TAU = .08, VMAX = 600, SLIDE = 60, MIN = 5, CAP = 440; // the water never climbs as far as the towels
  var CX = 195, CY = 300, WAIT = 170, HOME = 533, LAMPS = [54, 101, 148, 195, 242, 289, 336];
  var HINT = { offer: 'The castle is yours now. Go and get it.', out: 'Now go back out.', look: 'Look who’s coming.', toes: 'He wants to meet you. Slowly, up to his toes.', again: 'Gently. He’s coming back.', wave: 'They’re all waving. Wave back: up and down.', won: 'Good night, sea.' };
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  function create() {
    var w = { level: { id: 12, name: 'Evening', hint: HINT.offer, bodies: [] }, party: true, edge: 40, v: 0, fast: false, wet: 40, high: 40, t: 0, clock: 0, state: 'ready', why: '', who: -1, events: [], bodies: [],
      beat: 1, hint: HINT.offer, idle: 0, cheer: 0, castle: 0, splash: 9, lamps: LAMPS.map(function () { return 0; }), lit: 0, say: null,
      builder: { x: 152, y: CY, go: 0 }, tod: { x: 140, y: HOME, st: 'hand', vy: 0, hop: 0, toe: 0, hops: 0, to: 0 } };
    var want = null, f = 40, acc = 0, up = false, down = false, dir = 0, ext = 0, due = 0, since = 9, after = 0;
    function ev(e) { w.events.push({ e: e }); }
    function talk(who, s, d) { w.say = { who: who, s: s, d: d }; }
    w.finger = function (y) {
      if (y === null || y === undefined) { if (want !== null) f = w.edge; want = null; return; }
      want = f = Math.max(MIN, y > CAP ? CAP + (y - CAP) * .12 : y);
      if (w.state === 'ready') w.state = 'play';
    };
    function sub() {
      var rest = w.state === 'won' ? 172 : w.beat === 3 ? 125 : 40, b = w.builder, k = w.tod, E, d, i;
      w.clock += DT; if (w.state === 'play') w.t += DT;
      if (want === null) f += cl(rest - f, -SLIDE * DT, SLIDE * DT);
      w.v = cl((f - w.edge) / TAU, -VMAX, VMAX); E = w.edge += w.v * DT; up = w.v > (up ? SLOW : FAST); down = -w.v > (down ? SLOW : FAST); w.fast = up || down;
      w.wet = Math.max(E, w.wet - 12 * DT); w.high = Math.max(w.high, E);
      w.idle = Math.abs(w.v) < 12 ? w.idle + DT : 0; w.cheer = Math.max(0, w.cheer - DT); w.splash += DT; k.hop = Math.max(0, k.hop - DT);
      if (w.say) { w.say.d -= DT; if (w.say.d <= 0) w.say = null; }
      // the builder steps aside, and keeps ahead of deep water
      if (w.clock > .7 && b.go < 1) { if (b.go === 0) talk('builder', 'It’s yours now. Go on.', 5); b.go = Math.min(1, b.go + DT / .5); b.x = 152 - 36 * b.go; }
      b.vy = cl((E > CY + 20 ? E - 14 : CY) - b.y, -90 * DT, 460 * DT); b.y += b.vy;
      if (w.beat === 2 && w.tod.st === 'hand' && w.idle > 3 && !w.say) talk('builder', 'And back out!', 2);
      if (w.beat === 1) {
        if (E > CY) { if (!w.touched) { w.touched = true; w.say = null; ev('wet'); } if (up && w.castle < .8) { if (w.splash > 1) w.splash = 0; } w.castle = Math.min(1, w.castle + DT * (up ? 5 : .75)); }
        if (w.castle >= 1) { w.beat = 2; w.cheer = 1.7; ev('ok'); talk('builder', 'What a wave!', 1.8); w.hint = HINT.out; }
        else if (w.idle > 4 && !w.say) talk('builder', 'Go on. Take it!', 2);
      } else if (w.beat === 2) toddler(k, E);
      else { // the sea waves: every way up and every way down with the finger lights two lamps; left alone for 4 s they come on by themselves
        d = cl(E - 12, 152, 460) - k.y; k.vy = cl(d, -120 * DT, 460 * DT) / DT; k.y += k.vy * DT;
        if (dir) ext = dir > 0 ? Math.max(ext, E) : Math.min(ext, E);
        if (dir <= 0 && E > ext + 32) { dir = 1; ext = E; if (want !== null) due = 2; } else if (dir >= 0 && E < ext - 32) { dir = -1; ext = E; if (want !== null) due = 2; }
        since += DT; if (w.state === 'play' && w.lit < LAMPS.length && (due > 0 && since > .25 || w.idle > 4 && since > 1.2)) { due = Math.max(0, due - 1); since = 0; w.lit++; ev('hop'); }
        if (w.lit === LAMPS.length && w.state === 'play') { after += DT; if (after > .6) { w.state = 'won'; w.hint = HINT.won; w.cheer = 1.2; ev('won'); } }
      }
      for (i = 0; i < w.lit; i++) w.lamps[i] = Math.min(1, w.lamps[i] + DT / .25);
      k.x = 140 + 68 * cl((HOME - k.y) / 200, 0, 1);
    }
    function toddler(k, E) {
      var y = k.y, to;
      if (k.st === 'hand') { if (w.v < -5 || E < CY - 40) { k.st = 'walk'; w.hint = HINT.look; } else return; }
      if (k.st === 'back') { // a fast one: a laughing hop back, then he comes again
        y = Math.min(HOME, Math.max(y + 230 * DT * (y < k.to || y < E + 26 ? 1 : 0), Math.min(E + 4, HOME)));
        if (y >= k.to && y > E + 20 && w.v < 40 && k.hop <= 0) { k.st = 'walk'; }
      } else {
        to = Math.max(WAIT, E + 62); if (y > to) y = Math.max(to, y - 135 * DT);
        if (y <= to + 1 && k.st === 'walk') { k.st = 'wait'; w.hint = HINT.toes; talk('tod', 'Come here, sea!', 2.4); }
        if (k.st === 'wait' && w.idle > 3 && !w.say) talk('tod', 'My toes! Here!', 1.8);
        if (up && y - E < 40 && k.hops < 3) { k.st = 'back'; k.hops++; k.hop = .7; k.to = y + 45; k.toe = 0; w.hint = HINT.again; ev('run'); talk('tod', ['Ha! Too fast!', 'Ha ha! Again!', 'Again! Again!'][k.hops - 1], 1.5); }
        else if (E >= y - 5) {
          k.toe += DT; if (E > y + 8) y = E - 8;
          if (k.toe > .3) { k.st = 'stay'; w.beat = 3; w.cheer = 1.4; w.hint = HINT.wave; ext = E; since = -.4; ev('ok'); talk('tod', 'It tickles!', 2.2); }
        }
      }
      k.vy = (y - k.y) / DT; k.y = y;
    }
    w.step = function (dt) { acc += dt; while (acc >= DT - 1e-9) { acc -= DT; sub(); } };
    return w;
  }

  // ---- drawing, with game.js's pen and its own evening inks
  var SKY = '#eda684', SAND = '#c3a09a', DAMP = '#a98690', WET = '#8b6f85', SHADE = '#957683', SEA = '#27406a', SEA2 = '#5675a0', FOAM = '#f7e6d2', RED = '#c23b34', YEL = '#eeb045', INK = '#1d2340', WOOD = '#6d4148', POOL = '#dfbd96', SKIN = '#cf8a62', SKIN2 = '#8f5240', PLUM = '#73507e';
  var Q, g, E, P, Ln, Cv, at, Y, t, w, L, R, T, B;
  function wrap(y, c, s) { if (y >= B) return; g.fillStyle = c; g.beginPath(); g.moveTo(L, B); for (var x = L; x <= R + 6; x += 6) g.lineTo(x, y + Q.wob(x, s)); g.lineTo(R + 6, B); g.fill(); }
  function under(y) { return y > Y(w.edge) + 3; }
  function near(x) { var k = 0; LAMPS.forEach(function (l, i) { if (Math.abs(l - x) < 40) k = Math.max(k, w.lamps[i]); }); return k; }
  function back() {
    g.fillStyle = SKY; g.fillRect(L, T, R - L, 160 - T); E(318, 98 + Math.min(20, w.clock * .7), 36, 36, RED);
    var c = [RED, SEA, YEL, POOL, PLUM, SEA2], i, k, n = Math.ceil((195 - L) / 47) + 1;
    for (i = -n; i < n; i++) {
      var x = 199 + i * 47, m = ((i % 6) + 6) % 6, a = c[m], h = 38 + (m % 3) * 3, y = 132 - h, lit = near(x + 19) > .5;
      P([x, 133, x + .6, y, x + 38, y + .8, x + 37.4, 133], a); for (k = 0; k < 4; k++) P([x + 4 + k * 9.4, 133, x + 4 + k * 9.4, y, x + 7.6 + k * 9.4, y, x + 7.6 + k * 9.4, 133], m === 3 ? PLUM : SHADE);
      P([x + 12, 133, x + 12, y + 14, x + 26, y + 14, x + 26, 133], lit ? YEL : INK); if (lit) Ln([x + 19, y + 14, x + 19, 133], INK, 1.6);
      P([x - 4, y + 2, x + 19, y - 17, x + 42, y + 2], INK); 
    }
    g.fillStyle = FOAM; g.fillRect(L, 132, R - L, 7); g.fillStyle = PLUM; g.fillRect(L, 139, R - L, 9); for (k = Math.floor(L / 26); k * 26 < R; k++) { g.fillStyle = INK; g.fillRect(k * 26 + (k % 2 ? 2 : 0), 141.5, 13, 1.6); }
  }
  function lamp(x, k) {
    if (k > 0) E(x, 98, 13 * k, 13 * k, FOAM); Ln([x, 132, x, 106], INK, 3); P([x - 6, 106, x - 7.5, 93, x + 7.5, 93, x + 6, 106], k > .4 ? YEL : SEA2); P([x - 9.5, 93, x, 86, x + 9.5, 93], INK); Ln([x - 6, 106, x + 6, 106], INK, 2);
  }
  function sand() {
    var i, x, y, z; g.fillStyle = SAND; g.fillRect(L, 148, R - L, B - 148); g.fillStyle = SHADE; g.fillRect(L, 148, R - L, 5);
    LAMPS.forEach(function (l, i) { var k = w.lamps[i]; if (k > 0) E(l, 159, 21 * k, 6 * k, POOL); });
    for (i = 0; i < 260; i++) { x = L + Q.rnd(i) * (R - L); y = 156 + Q.rnd(i + 500) * (B - 156); z = .7 + Q.rnd(i + 900) * .9; g.fillStyle = i % 5 ? SHADE : FOAM; g.fillRect(x, y, z * 1.5, z); }
    if (w.high > w.edge + 2) wrap(Y(w.high), DAMP, 3); if (w.wet > w.edge + 2) wrap(Y(w.wet), WET, 5); // smooth and dark where the water has been
    if (w.high > w.edge + 6) for (x = L + 5; x < R; x += 19) if (Q.rnd(x | 0) > .35) Cv(x, Y(w.high) + Q.wob(x, 3), x + 5, Y(w.high) + Q.wob(x + 5, 3) - 2.5, x + 10, Y(w.high) + Q.wob(x + 10, 3), FOAM, 1.5);
  }
  function sea() { // the water as in game.js, in the evening inks
    var e = Y(w.edge), i, x, y, r, yy, up = w.v >= 0, f = Math.floor(t * 14);
    if (w.fast && !up) for (x = Math.floor(L / 11) * 11; x < R; x += 11) { i = x / 11 + 300; Ln([x + Q.rnd(i + 3) * 6, e - 5, x + Q.rnd(i + 3) * 6 + 1, e - 21 - Q.rnd(i) * 46], i % 3 ? FOAM : SEA2, 1.4 + Q.rnd(i + 9) * 1.8); }
    wrap(e, SEA, t);
    if (!w.fast) {
      for (i = 0; i < 150; i++) { x = L + (i * .618034 + Q.rnd(i) * .06) % 1 * (R - L); y = e + 20 + i * 4.6; if (y > B) break; var d = 5 + Q.rnd(i + 77) * 9, m = Math.sin(t * 1.2 + i) * 2; Cv(x - d + m, y, x + m, y - 3.6, x + d + m, y, SEA2, 1.8); }
      g.lineCap = 'round'; [[0, FOAM, 2.6, 0, 1], [9, SEA2, 1.5, 20, 1.2]].forEach(function (l) { g.strokeStyle = l[1]; g.lineWidth = l[2]; g.beginPath(); for (x = L; x <= R + 6; x += 6) g[x > L ? 'lineTo' : 'moveTo'](x, e + l[0] + Q.wob(x + l[3], t) * l[4]); g.stroke(); });
    } else {
      for (x = Math.floor(L / 13) * 13; x < R; x += 13) for (i = 0; i < 6; i++) { var h = x * 7.1 + i * 31, len = 34 + Q.rnd(h) * 60, off = e + 22 + i * 92 + Q.rnd(h + 5) * 60, xx = x + Q.rnd(h + 8) * 10, th = 1.2 + Q.rnd(h + 2) * 2.2; if (off > B) break; P(up ? [xx - th, off, xx + th, off, xx, off + len] : [xx - th, off + len, xx + th, off + len, xx, off], i < 2 && Q.rnd(h + 4) > .45 ? FOAM : SEA2); }
      g.fillStyle = FOAM; g.beginPath(); for (x = Math.floor(L / 8) * 8; x < R + 8; x += 8) { i = x / 8 + 200; r = 6 + Q.rnd(i + f % 5 * 17) * 6; yy = e + Q.wob(x, t) + (up ? 5 : 3) + Q.rnd(i + 50) * 5; g.moveTo(x + r, yy); g.arc(x, yy, r, 0, 7); }
      for (x = Math.floor(L / 17) * 17; x < R + 8; x += 17) { i = x / 17 + 400; r = 3 + Q.rnd(i + f % 4 * 9) * 5; yy = e + 19 + Q.rnd(i + 5) * 9; g.moveTo(x + r * 1.7, yy); g.ellipse(x, yy, r * 1.7, r * .8, 0, 0, 7); } g.fill();
      if (up) for (x = L + 6; x < R; x += 15) { i = Math.round(x) + f % 6 * 31; if (Q.rnd(i) > .3) E(x + Q.rnd(i + 1) * 10, e - 10 - Q.rnd(i + 2) * 13, 1.2 + Q.rnd(i + 3) * 1.6, 1.2 + Q.rnd(i + 3) * 1.6, FOAM); }
    }
  }
  function cap(y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(0, y, r, Math.PI, 0); g.fill(); }
  function person(x, y, s, o) { // feet at x,y; the same build as man() in game.js
    var r = o.run, a = r === undefined ? 0 : Math.sin(r) * 6, b = r === undefined ? 0 : Math.max(0, Math.cos(r)) * 5, c = r === undefined ? 0 : Math.max(0, -Math.cos(r)) * 5, h = o.arms, uw = under(y), j = o.jump || 0;
    if (!uw) at(x, y, 0, s, function () { E(6, 1, 13, 4, SHADE); });
    at(x, y - j, 0, s, function () {
      Ln([-3.5, -13, -4.5 - a * .4, -1 - b], o.skin, 5); Ln([3.5, -13, 4.5 + a * .4, -1 - c], o.skin, 5); if (o.behind) o.behind();
      Ln([-6, -24, h[0], h[1]], o.sleeve || o.skin, 4.6); Ln([6, -24, h[2], h[3]], o.sleeve || o.skin, 4.6); if (o.sleeve) { E(h[0], h[1], 2.5, 2.5, o.skin); E(h[2], h[3], 2.5, 2.5, o.skin); }
      P([-7.5, -26, 7.5, -26, 8.5, -10, -8.5, -10], o.top); if (o.pants) P([-8, -15, 8, -15, 8.8, -8, 1, -8, 0, -11, -1, -8, -8.8, -8], o.pants); if (o.stripe) [0, 5].forEach(function (i) { P([-7.8, -23 + i, 7.8, -23 + i, 7.9, -20.8 + i, -7.9, -20.8 + i], o.stripe); });
      if (o.over) o.over(); if (o.hair) o.hair(); E(0, -33, 8.2, 8.4, o.skin); if (o.hat) o.hat(); Q.face(0, -32, o); if (o.front) o.front();
    });
    if (uw) at(x, y, 0, s, function () { E(0, 0, 13, 5, SEA); Cv(-13, 0, 0, 7, 13, 0, FOAM, 1.8); });
  }
  function ball(x, y, r, c, a) { at(x, y, a, 1, function () { E(0, 0, r, r, FOAM); for (var i = 0; i < 3; i++) { g.fillStyle = i === 1 ? SEA : c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * 2.094, i * 2.094 + 1.15); g.fill(); } E(0, 0, r * .22, r * .22, FOAM); }); }
  function lantern(x, y, on) { E(x + 3, y + 1, 9, 3, SHADE); P([x - 5, y, x - 5, y - 11, x + 5, y - 11, x + 5, y], on ? YEL : FOAM); Ln([x - 6, y, x + 6, y], INK, 2.4); Ln([x - 6, y - 11, x + 6, y - 11], INK, 2.4); Cv(x - 4, y - 12, x, y - 19, x + 4, y - 12, INK, 1.6); }
  function towel(x, y, c) { P([x - 25, y - 8, x + 25, y - 8, x + 28, y + 7, x - 28, y + 7], c); for (var i = 0; i < 4; i++) P([x - 19 + i * 12, y - 8, x - 14 + i * 12, y - 8, x - 14.5 + i * 13, y + 7, x - 20 + i * 13, y + 7], FOAM); }
  // arms for everybody: cheering, waving at the sea, or their own pose
  function pose(i, own) { var s = t * 9 + i * 1.7, z = Math.sin(s) * 3; if (w.cheer > 0) return [-13, -44 + z, 13, -44 - z]; if (w.beat === 3) return [own[0], own[1], 15 + Math.sin(t * 6 + i) * 6, -43]; return own; }
  function hop(i) { return w.cheer > 0 ? Math.abs(Math.sin(t * 8 + i * 1.3)) * 7 * Math.min(1, w.cheer * 2) : 0; }
  function mouth() { return w.cheer > 0 || w.beat === 3 || w.say && w.say.who === 'tod' ? 'smile' : 'flat'; }
  function castle(x, y, k) {
    var c = '#d08e58', d = '#94593f'; if (k >= 1) return;
    var uw = under(y - 8); at(x, y + 4, 0, 1, function () {
      E(6, 2, 27 + k * 6, 7, uw ? INK : SHADE); if (uw) Cv(-29 - k * 5, 3, 0, 15, 29 + k * 5, 3, FOAM, 2); g.save(); g.beginPath(); g.rect(-50, -70, 100, 74); g.clip(); g.translate(0, k * 20); g.scale(1 + k * .3, 1 - k * .7);
      function tw(x, y, a, h) { P([x - a, y, x - a + 1.5, y - h, x + a - 1.5, y - h, x + a, y], c); P([x + a * .3, y, x + a * .3, y - h, x + a - 1.5, y - h, x + a, y], d); for (var i = 0; i < 3; i++) { g.fillStyle = i === 2 ? d : c; g.fillRect(x - a + 1 + i * (a * 2 - 2) / 3, y - h - 4, (a * 2 - 2) / 4.4, 5); } }
      tw(0, -2, 9.5, 27); P([-22, 3, -22, -11, 22, -11, 22, 3], c); P([10, 3, 10, -11, 22, -11, 22, 3], d); tw(-19, 4, 7.5, 21); tw(19, 4, 7.5, 21); g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 4.4, Math.PI, 0); g.lineTo(4.4, 3); g.lineTo(-4.4, 3); g.fill();
      Ln([0, -32, k * 14, -45], INK, 1.8); P([k * 14, -45, 12 + k * 14, -41, k * 14, -37], RED); g.restore();
    });
  }
  function builder() {
    var b = w.builder, bk = w.beat === 1 && w.idle > 2, m = b.vy > .2, gone = w.beat > 1, z = Math.sin(t * 7) * 4, own = gone ? [-13, -13, 14, -36 + z] : b.go > .9 ? [-13, -12, 22, bk ? -24 + z : -20] : [-13, -12, 12, -16], a = w.cheer > 0 ? [-13, -13, 13, -44 + z] : gone && w.beat === 3 ? pose(6, own) : own;
    person(b.x, Y(b.y), .98, { skin: SKIN2, top: YEL, pants: SEA, arms: a, run: b.go > 0 && b.go < 1 || m ? t * 15 : undefined, jump: bk ? Math.abs(Math.sin(t * 7)) * 4 : hop(6), lx: gone ? 0 : .8, ly: gone ? .8 : .2, m: 'smile', hair: function () { E(-9, -38, 4.6, 4.6, INK); E(9, -38, 4.6, 4.6, INK); }, hat: function () { cap(-34.5, 8.6, INK); },
      front: function () { P([a[0] - 6, a[1] + 1, a[0] + 6, a[1] + 1, a[0] + 4.5, a[1] + 11, a[0] - 4.5, a[1] + 11], RED); Cv(a[0] - 5.5, a[1] + 1, a[0], a[1] - 7, a[0] + 5.5, a[1] + 1, INK, 1.4); if (gone) { Ln([a[2], a[3] + 3, a[2] + 2, a[3] - 14], INK, 1.8); P([a[2] + 2, a[3] - 14, a[2] + 13, a[3] - 10, a[2] + 1.4, a[3] - 6], RED); } } });
  }
  function toddler() {
    var k = w.tod, mv = Math.abs(k.vy) > 5, hand = k.st === 'hand', wait = k.st === 'wait', stay = k.st === 'stay', z = Math.sin(t * 9) * 4, bk = wait && w.idle > 1.6;
    person(k.x, Y(k.y) + (hand ? 0 : 2), .88, { skin: SKIN, top: RED, pants: FOAM, run: mv ? t * 14 : stay || bk ? t * 9 : undefined, jump: k.hop > 0 ? Math.abs(Math.sin(k.hop * 9)) * 9 : stay && !mv ? Math.abs(Math.sin(t * 7)) * 3 : 0,
      arms: hand ? w.cheer > 0 ? [-14, -26, 13, -42 + z] : [-14, -26, 10, -13] : k.hop > 0 || stay ? [-15, -37 + z, 15, -37 - z] : bk ? [-12, -14, 15, -27 + z] : wait ? [-12, -20, 12, -20] : [-13, -17 + z / 2, 13, -17 - z / 2], ly: 1.3, lx: hand ? .6 : 0, m: hand && w.cheer <= 0 ? 'flat' : 'smile',
      hat: function () { E(0, -37, 12.5, 4.6, YEL); cap(-37, 7.6, YEL); P([-7.6, -38.5, 7.6, -38.5, 7.8, -36.5, -7.8, -36.5], RED); } });
    if (k.hop > 0 || stay && w.fast) [-1, 1].forEach(function (s) { Ln([k.x + s * 13, Y(k.y) - 3, k.x + s * 19, Y(k.y) - 12], FOAM, 2.6); });
  }
  function crowd() { // everybody, at the wall
    var y = Y(HOME), look = function (x) { return cl(((w.beat === 1 ? CX : w.tod.x) - x) / 90, -.9, .9); }, m = mouth(), hand = w.tod.st === 'hand', a, z = Math.sin(t * 6) * 5, ch = w.cheer > 0;
    towel(66, 243, PLUM); lantern(66, 241, w.lit > 0); towel(300, 243, RED); lantern(300, 241, w.lit > 4);
    // the fisherman on his box
    at(36, y, 0, 1.06, function () {
      E(6, 1, 15, 5, SHADE); P([-9, 0, -9, -11, 9, -11, 9, 0], WOOD); Ln([-9, -5.5, 9, -5.5], INK, 1.2); Ln([-4, -12, -7, -4, -7, 2], INK, 5.4); Ln([4, -12, 7, -4, 7, 2], INK, 5.4);
      if (ch) { Ln([-6, -24, -12, -41 + z / 2], SEA, 5); Ln([6, -24, 12, -41 - z / 2], SEA, 5); } else { Ln([-6, -24, -7, -12], SEA, 5); if (w.beat === 3) Ln([6, -24, 14 + z, -42], SEA, 5); else Ln([6, -24, 7, -12], SEA, 5); }
      P([-8, -27, 8, -27, 9, -10, -9, -10], SEA); E(0, -34, 8, 8.2, SKIN); g.fillStyle = FOAM; g.beginPath(); g.arc(0, -32, 8.4, .1, Math.PI - .1); g.fill(); Q.face(0, -35, { lx: look(36), ly: .8, m: m }); P([-12, -37, 12, -37, 7, -45, -7, -45], YEL);
    });
    a = hand ? pose(1, [-10, -12, 16, -22]) : pose(1, w.beat === 2 ? [-10, -12, 5, -20] : [-10, -12, 10, -12]); if (hand) { a = a.slice(); a[2] = 16; a[3] = -22; }
    person(108, y, 1.08, { skin: SKIN, top: SEA2, pants: SEA2, arms: a, jump: hand ? 0 : hop(1), lx: hand ? .5 : look(108), ly: .9, m: m, hair: function () { E(0, -35, 10.4, 10, INK); }, hat: function () { cap(-35, 8.8, INK); E(0, -45, 4.6, 4, INK); } });
    // the sunbather, in a cardigan, her towel round her
    person(218, y, 1.08, { skin: SKIN2, sleeve: PLUM, top: PLUM, arms: pose(2, [-3, -17, 4, -15]), jump: hop(2), lx: look(218), ly: .8, m: m, over: function () { P([-9, -14, 9, -14, 11, -3, -11, -3], YEL); [-6, 0, 6].forEach(function (i) { P([i - 1.5, -14, i + 1.5, -14, i * 1.15 + 1.6, -3, i * 1.15 - 1.6, -3], FOAM); }); Ln([0, -26, 0, -14], FOAM, 1.4); }, hat: function () { cap(-34.5, 8.9, FOAM); [-4, 0, 4].forEach(function (i) { E(i, -39, 1.2, 1.2, RED); }); } });
    a = ch ? [-9, -44, 9, -44] : pose(3, [-15, -17, 8, -13]); person(280, y, 1.06, { skin: SKIN, top: YEL, stripe: RED, pants: INK, arms: a, jump: hop(3), lx: look(280), ly: .8, m: m, hair: function () { E(-10, -33, 3.6, 5, INK); E(10, -33, 3.6, 5, INK); }, hat: function () { cap(-34.5, 8.6, INK); }, front: function () { if (ch) ball(0, -54, 10, YEL, t * 3); else ball(-15, -14, 10, YEL, .4); } });
    a = ch ? [-9, -44, 9, -44] : pose(4, [-15, -17, 8, -13]); person(342, y, 1.06, { skin: SKIN, top: SEA, stripe: FOAM, pants: INK, arms: a, jump: hop(4), lx: look(342), ly: .8, m: m, hat: function () { cap(-34.5, 8.6, INK); P([-8.6, -35, -8, -31, -5.5, -35], INK); }, front: function () { if (ch) ball(0, -54, 10, RED, -t * 3); else ball(-15, -14, 10, RED, .4); } });
  }
  function afloat() { // the boat with its lamp, the turtles' heads
    var e = Y(w.edge), b = Math.sin(t * 1.7) * 1.6; w.float = Math.max(e + 32, Math.min(e + 46, w.float === undefined ? e + 34 : w.float + (e + 34 - w.float) * .12));
    at(326, w.float + b, Math.sin(t * 1.3) * .05, .84, function () { Cv(-20, 14, -19, -14, -3, -35, SEA2, 2.4); Cv(20, 14, 19, -14, 3, -35, SEA2, 2.4); Q.smallBoat(); Ln([0, 4, 0, -22], INK, 2.4); P([-5, -22, -5, -33, 5, -33, 5, -22], YEL); Ln([-6, -22, 6, -22], INK, 2); Ln([-6, -33, 6, -33], INK, 2); });
    [[56, 30, 1], [98, 38, .62]].forEach(function (q, i) { at(q[0], w.float - 34 + q[1] + Math.sin(t * 2 + i * 2) * 1.8, 0, q[2], function () {
      g.fillStyle = YEL; g.beginPath(); g.arc(-7, 5, 13, Math.PI, 0); g.fill(); P([-13, 0, -7, -5, -1, 0, -7, 4], INK); E(12, -3, 6.6, 7, INK); E(10, -5, 1.4, 1.6, FOAM); E(15, -5, 1.4, 1.6, FOAM); if (w.beat === 3 || w.cheer > 0) { var z = Math.sin(t * 8 + i) * .4; E(24, -6, 3.4, 8, INK, .5 + z); } P([-24, 5, 30, 5, 26, 12, -20, 12], SEA); Cv(-24, 5, 2, 10, 28, 5, FOAM, 2); }); });
  }
  function splash() { var k = w.splash / .75, i, a, r; if (k >= 1) return; for (i = 0; i < 16; i++) { a = -Math.PI * (.06 + i / 15 * .88); r = (26 + Q.rnd(i) * 44) * Math.sqrt(k); E(CX + Math.cos(a) * r, Y(CY) - 8 + Math.sin(a) * r * 1.3 + k * k * 34, 4.4 * (1 - k) + 1, 4.4 * (1 - k) + 1, i % 4 ? FOAM : SEA2); } }
  function bubble() {
    if (!w.say) return; var k = w.say.who === 'tod' ? w.tod : w.builder, y = Y(k.y) - (k === w.builder && w.beat > 1 ? 76 : 66), x, n; g.font = '700 14px Futura,"Century Gothic","Avenir Next","URW Gothic",Jost,"Trebuchet MS",sans-serif'; g.textAlign = 'center'; n = g.measureText(w.say.s).width / 2 + 10; x = cl(k.x + (w.say.who === 'tod' ? 0 : 10), (w.say.who === 'tod' ? 146 : 14) + n, 376 - n);
    P([k.x - 5, y + 9, k.x + 6, y + 9, k.x + 1, y + 18], FOAM); P([x - n, y - 14, x + n, y - 14, x + n, y + 11, x - n, y + 11], FOAM); g.fillStyle = INK; g.fillText(w.say.s, x, y + 3.5);
  }
  function draw() {
    Q = root.GAME.pen; g = Q.g; E = Q.E; P = Q.P; Ln = Q.Ln; Cv = Q.Cv; at = Q.at; Y = Q.Y; t = Q.t(); w = Q.w(); var b = Q.box(), h = document.getElementById('hint'); L = b[0]; R = b[1]; T = b[2]; B = b[3]; if (h.textContent !== w.hint) h.textContent = w.hint;
    back(); LAMPS.forEach(function (x, i) { lamp(x, w.lamps[i]); }); sand(); sea(); afloat(); crowd(); castle(CX, Y(CY), w.castle); 
    if (w.tod.y > w.builder.y) { toddler(); builder(); } else { builder(); toddler(); } splash(); bubble();
  }
  root.Ending = { last: 'Same time tomorrow?', create: create, draw: draw };
})(window);
