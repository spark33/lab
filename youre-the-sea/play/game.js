// You're the Sea: drawing, finger, sound, level flow. The rules are in world.js.
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, cv = $('c'), g = cv.getContext('2d');
  var q = new URLSearchParams(location.search), TEST = q.get('test') === '1', LV = World.LEVELS;
  // the inks
  var SAND = '#f1d9a5', DAMP = '#e3c48b', WET = '#cfa86c', SHADE = '#c39c60', SEA = '#0f6673', SEA2 = '#2f8389', SKY = '#b9d8cf', FOAM = '#fdf6e3', RED = '#d8432a', YEL = '#f0b02f', INK = '#17303a', SKIN = '#d28d5b', SKIN2 = '#a05c38', WOOD = '#8f4f30';
  var W = 390, H = 664, S = 1, ox = 0, oy = 0, L = 0, R = 390, T = 0, B = 664, K = 490 / 600;
  var w, level = 0, t = 0, vis = [], wetT = [], pid = null, y0 = 0, e0 = 0, endT = 0, stuckT = 0, shown = false, muted = false;
  var GAME = window.GAME = { start: start, level: 0, w: null, box: function () { return [ox, oy, S]; } };
  function Y(y) { return 640 - y * K; }
  window.EDGE_Y = function (y) { return oy + Y(y) * S; };
  function start(i) {
    var all = i === LV.length && window.Ending; level = all ? i : ((i % LV.length) + LV.length) % LV.length; w = all ? Ending.create() : World.create(level); // one past the last level: the ending
    GAME.w = w; GAME.level = level;
    t = 0; calm = 0; endT = 0; stuckT = 0; $('stuck').hidden = true; shown = false; pid = null; wetT = []; for (var k = 0; k <= 120; k++) wetT.push(-99);
    vis = w.bodies.map(function (b) { return { y: b.y, lit: 0, hop: 0, spin: 0, turn: 0, sink: 0, slump: 0 }; });
    var l = w.level || LV[level]; $('name').textContent = l.name; $('hint').textContent = level < 5 || w.party ? l.hint || '' : ''; $('end').hidden = true;
  }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(n) { var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  // the line of the water: never more than 4 px from the true height
  function wob(x, s) { return 2.3 * Math.sin(x / 31 + s * .9) + 1.5 * Math.sin(x / 13.7 - s * 1.3); }
  // ---- pen: flat shapes, no outlines
  function P(p, c) { g.fillStyle = c; g.beginPath(); for (var i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); g.fill(); }
  function E(x, y, a, b, c, r) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, 7); g.fill(); }
  function Ln(p, c, l) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (var i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); }
  function Cv(x1, y1, cx, cy, x2, y2, c, l) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke(); }
  function at(x, y, r, s, f) { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); f(); g.restore(); }
  function under(x, y) { return Y(y) > Y(w.edge) + 3; }
  // ---- the back: sky, huts, sea wall
  function back() {
    g.fillStyle = SKY; g.fillRect(L, T, R - L, 160 - T);
    E(318, 96, 36, 36, YEL);
    var c = [RED, SEA, YEL, FOAM, RED, SEA2], i, k, n = Math.ceil((195 - L) / 47) + 1;
    for (i = -n; i < n; i++) {
      var x = 195 + i * 47 + 4, m = ((i % 6) + 6) % 6, a = c[m], h = 38 + (m % 3) * 3, y = 132 - h, wd = 38;
      P([x, 133, x + .6, y, x + wd, y + .8, x + wd - .6, 133], a);
      for (k = 0; k < 4; k++) P([x + 4 + k * 9.4, 133, x + 4 + k * 9.4, y, x + 7.6 + k * 9.4, y, x + 7.6 + k * 9.4, 133], a === FOAM ? RED : FOAM);
      P([x + 12, 133, x + 12, y + 14, x + 26, y + 14, x + 26, 133], INK);
      P([x - 4, y + 2, x + wd / 2, y - 17, x + wd + 4, y + 2], a === RED ? INK : a === FOAM ? SEA : RED); E(x + wd / 2, y - 5, 2.4, 2.4, FOAM);
    }
    g.fillStyle = FOAM; g.fillRect(L, 132, R - L, 7); g.fillStyle = SEA2; g.fillRect(L, 139, R - L, 9);
    for (k = Math.floor(L / 26); k * 26 < R; k++) { g.fillStyle = INK; g.fillRect(k * 26 + (k % 2 ? 2 : 0), 141.5, 13, 1.6); }
    g.fillStyle = SHADE; g.fillRect(L, 148, R - L, 5);
  }
  function band(y, c, s) { if (y >= B) return; g.fillStyle = c; g.beginPath(); g.moveTo(L, B); for (var x = L; x <= R + 6; x += 6) g.lineTo(x, y + wob(x, s)); g.lineTo(R + 6, B); g.fill(); }
  function wetTo(age) { // highest place that was under water less than `age` seconds ago
    for (var k = 120; k >= 0; k--) { var a = t - wetT[k]; if (a < age) { var up = k < 120 ? t - wetT[k + 1] : 99; return (k + (up > 90 ? 0 : cl((age - a) / Math.max(.01, up - a), 0, 1))) * 5; } } return -20;
  }
  function sand() {
    g.fillStyle = SAND; g.fillRect(L, 152, R - L, B - 152);
    var e = w.edge, a = Math.max(e, wetTo(7)), b = Math.max(e, wetTo(3.2));
    if (a > e + 2) { band(Y(a), DAMP, 3); }
    if (b > e + 2) { band(Y(b), WET, 5); }
    // print grain, shells
    for (var i = 0; i < 260; i++) { var x = L + rnd(i) * (R - L), y = 156 + rnd(i + 500) * (B - 156), z = .7 + rnd(i + 900) * .9; g.fillStyle = i % 5 ? SHADE : FOAM; g.fillRect(x, y, z * 1.5, z); }
    for (i = 0; i < 7; i++) { x = 14 + rnd(i + 40) * 362; y = 190 + i * 52 + rnd(i + 70) * 20; Cv(x - 3, y, x, y - 5, x + 3, y, SHADE, 1.6); }
    if (a > e + 6) for (x = L + 5; x < R; x += 19) if (rnd(x | 0) > .35) Cv(x, Y(a) + wob(x, 3), x + 5, Y(a) + wob(x + 5, 3) - 2.5, x + 10, Y(a) + wob(x + 10, 3), FOAM, 1.5);
  }
  function sea() {
    var e = Y(w.edge), s = t, i, x, y, fast = w.fast, up = w.v >= 0;
    // running back: the sand above is combed by the water leaving it
    if (fast && !up) for (x = Math.floor(L / 11) * 11; x < R; x += 11) { i = x / 11 + 300; var ln = 16 + rnd(i) * 46; y = e - 5; Ln([x + rnd(i + 3) * 6, y, x + rnd(i + 3) * 6 + 1, y - ln], i % 3 ? FOAM : SEA2, 1.4 + rnd(i + 9) * 1.8); }
    band(e, SEA, s);
    // the water: calm little marks when slow, long streaks along its way when fast
    if (!fast) for (i = 0; i < 150; i++) {
      x = L + (i * .618034 + rnd(i) * .06) % 1 * (R - L); y = e + 20 + i * 4.6; if (y > B) continue;
      var d = 5 + rnd(i + 77) * 9, m = Math.sin(t * 1.2 + i) * 2; Cv(x - d + m, y, x + m, y - 3.6, x + d + m, y, SEA2, 1.8);
    } else for (x = Math.floor(L / 13) * 13; x < R; x += 13) for (i = 0; i < 6; i++) {
      var h = x * 7.1 + i * 31, len = 34 + rnd(h) * 60, off = e + 22 + i * 92 + rnd(h + 5) * 60, xx = x + rnd(h + 8) * 10; if (off > B) break;
      var th = 1.2 + rnd(h + 2) * 2.2, c = i < 2 && rnd(h + 4) > .45 ? FOAM : SEA2; P(up ? [xx - th, off, xx + th, off, xx, off + len] : [xx - th, off + len, xx + th, off + len, xx, off], c);
    }
    // the edge
    if (!fast) {
      g.strokeStyle = FOAM; g.lineCap = 'round'; g.lineWidth = 2.6; g.beginPath(); for (x = L; x <= R + 6; x += 6) g[x > L ? 'lineTo' : 'moveTo'](x, e + wob(x, s)); g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = SEA2; g.beginPath(); for (x = L; x <= R + 6; x += 6) g[x > L ? 'lineTo' : 'moveTo'](x, e + 9 + wob(x + 20, s * .8) * 1.2); g.stroke();
    } else {
      var f = Math.floor(t * 14);
      g.fillStyle = FOAM; g.beginPath();
      for (x = Math.floor(L / 8) * 8; x < R + 8; x += 8) { i = x / 8 + 200; var r = 6 + rnd(i + f % 5 * 17) * 6, yy = e + wob(x, s) + (up ? 5 : 3) + rnd(i + 50) * 5; g.moveTo(x + r, yy); g.arc(x, yy, r, 0, 7); }
      for (x = Math.floor(L / 17) * 17; x < R + 8; x += 17) { i = x / 17 + 400; r = 3 + rnd(i + f % 4 * 9) * 5; yy = e + 19 + rnd(i + 5) * 9; g.moveTo(x + r * 1.7, yy); g.ellipse(x, yy, r * 1.7, r * .8, 0, 0, 7); }
      g.fill();
      for (x = Math.floor(L / 23) * 23; x < R; x += 23) { i = x / 23 + 700; E(x + rnd(i) * 12, e + 8 + rnd(i + 2 + f % 5) * 7, 2 + rnd(i + 4) * 4, 1.6 + rnd(i + 6) * 1.5, SEA); }
      if (up) for (x = L + 6; x < R; x += 15) { i = Math.round(x) + f % 6 * 31; if (rnd(i) > .3) E(x + rnd(i + 1) * 10, e - 10 - rnd(i + 2) * 13, 1.2 + rnd(i + 3) * 1.6, 1.2 + rnd(i + 3) * 1.6, FOAM); }
    }
  }
  // ---- people. Feet at 0,0; about 44 high; o.arms = hands [lx,ly,rx,ry]
  function face(x, y, o) {
    var lx = o.lx || 0, ly = o.ly || 0, m = o.m || 'flat'; E(x - 3 + lx * 2, y + ly, 1.25, 1.5, INK); E(x + 3 + lx * 2, y + ly, 1.25, 1.5, INK);
    var mx = x + lx * 2, my = y + 4.2 + ly * .5;
    if (m === 'o') E(mx, my + .5, 1.9, 2.5, INK); else if (m === 'smile') { g.fillStyle = INK; g.beginPath(); g.arc(mx, my - 1.2, 3.4, 0, Math.PI); g.fill(); } else if (m === 'sad') Cv(mx - 2.6, my + 1.6, mx, my - 1.6, mx + 2.6, my + 1.6, INK, 1.4); else Ln([mx - 2, my, mx + 2, my], INK, 1.4);
  }
  function shadow(a, b) { g.save(); g.globalAlpha = 1; E(6, 1, a, b, SHADE); g.restore(); }
  function man(o) {
    var sk = o.skin || SKIN, r = o.run, a = r === undefined ? 0 : Math.sin(r) * 6, b = r === undefined ? 0 : Math.max(0, Math.cos(r)) * 5, c = r === undefined ? 0 : Math.max(0, -Math.cos(r)) * 5, h = o.arms, f = o.wetFeet;
    if (!f) shadow(13, 4);
    Ln([-3.5, -13, -4.5 - a * .4, -1 - b], sk, 5); Ln([3.5, -13, 4.5 + a * .4, -1 - c], sk, 5);
    if (o.behind) o.behind();
    Ln([-6, -24, h[0], h[1]], sk, 4.6); Ln([6, -24, h[2], h[3]], sk, 4.6);
    P([-7.5, -26, 7.5, -26, 8.5, -10, -8.5, -10], o.top); if (o.pants) P([-8, -15, 8, -15, 8.8, -8, 1, -8, 0, -11, -1, -8, -8.8, -8], o.pants);
    if (o.stripe) for (var i = 0; i < 2; i++) P([-7.8, -23 + i * 5, 7.8, -23 + i * 5, 7.9, -20.8 + i * 5, -7.9, -20.8 + i * 5], o.stripe);
    if (o.hairBack) o.hairBack();
    E(0, -33, 8.2, 8.4, sk); if (o.hat) o.hat(); if (!o.away) face(0, -32, o);
    if (f) { E(0, 0, 13, 5, SEA); Cv(-13, 0, 0, 7, 13, 0, FOAM, 1.8); }
  }
  function glad(y, k) { if (k <= 0) return; for (var i = 0; i < 5; i++) { var a = -Math.PI * (.14 + i * .18), r = 15, z = 15 + 8 * k; Ln([Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * z, y + Math.sin(a) * z], RED, 2.4); } }
  var calm = 0; // after a quiet moment they say again what they want
  function wish(x, y, f, ok) { if (ok || w.state !== 'ready' && calm < 2.5) return; var b = Math.sin(t * 3) * 1.2; at(x, y + b, 0, 1, function () { P([-3, 11, 5, 11, 0, 18], FOAM); E(0, 0, 15, 13, FOAM); f(); }); }
  var alt = false; // the second ball and its girl
  function beachball(r, a) { var RED = alt ? YEL : '#d8432a';
    E(0, 0, r, r, FOAM); g.save(); g.rotate(a); for (var i = 0; i < 3; i++) { g.fillStyle = i === 1 ? SEA : RED; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * 2.094, i * 2.094 + 1.15); g.fill(); } E(0, 0, r * .22, r * .22, FOAM); g.restore();
  }
  function boy(b, v) {
    var x = b.x + 21, y = Y(b.goal), ok = b.ok, close = !ok && Math.abs(b.y - b.goal) < 90 && w.state !== 'ready', j = ok ? Math.abs(Math.sin(t * 8)) * 6 * v.lit : close ? Math.abs(Math.sin(t * 7)) * 3 : 0, wv = Math.sin(t * 4) * 2;
    var lost = w.state === 'lost', d = b.y < b.goal ? 1 : -1;
    at(x, y - j, 0, 1.14, function () {
      man({ skin: SKIN, top: alt ? YEL : SEA, stripe: alt ? RED : FOAM, pants: INK, arms: ok ? [-9, -45, 9, -45] : [-20, -26 + wv + d * 5, -15, -15 + wv + d * 4], lx: ok ? 0 : -.9, ly: ok ? 0 : d, m: ok ? 'smile' : lost ? 'sad' : close ? 'o' : 'flat', wetFeet: under(x, b.goal), hat: function () { g.fillStyle = INK; g.beginPath(); g.arc(0, -34.5, 8.6, Math.PI, 0); g.fill(); P([-8.6, -35, -8, -31, -5.5, -35], INK); if (alt) { E(-10, -33, 3.6, 5, INK); E(10, -33, 3.6, 5, INK); } } });
      if (ok) at(0, -54, 0, 1, function () { beachball(11, v.spin); });
      
    });
    if (ok) at(x, y, 0, 1, function () { glad(-62, v.lit); });
    wish(x - 2, y - 68, function () { beachball(8, .4); }, ok);
  }
  function ball(b, v) {
    if (b.ok) return; var y = Y(b.y), bob = b.riding ? Math.sin(t * 7) * 2 : 0;
    at(b.x, y - 6 + bob, 0, 1, function () {
      if (b.riding) { Cv(-17, 7, 0, 15, 17, 7, FOAM, 2.4); } else E(6, 9, 13, 4, v.sink > .3 ? '#a98149' : SHADE);
      beachball(12, v.spin);
      if (!b.riding && v.sink > .05) { E(0, 12, 13, 5 * v.sink, WET); Cv(-16, 8, 0, 17, 16, 8, '#a98149', 2.2); }
    });
  }
  function turtle(b, v) {
    var home = b.ok, y = Y(home ? v.y : b.y), uw = under(b.x, b.y), dig = b.held && !home, pad = b.mood === 'paddling', fl = pad ? Math.sin(t * 22) * .85 : home || b.riding ? Math.sin(t * 6) * .5 : Math.sin(t * 2) * .12, near = cl(b.near || 0, 0, 1);
    function one(z, k) {
      if (!home && k) { E(4, 4, 17, 13, uw ? INK : SHADE); }
      [[-13, 7, .7], [13, 7, -.7], [-11, -10, -.6], [11, -10, .6]].forEach(function (a, i) { E(a[0] * (dig ? 1.15 : 1), a[1], 9 - (i > 1 ? 2.5 : 0), 3.8, INK, -a[2] + (i % 2 ? fl : -fl)); });
      E(0, dig ? 16 : 18, 5.6, 6.4, INK); E(-2.2, dig ? 18 : 20, 1.2, 1.2, FOAM); E(2.2, dig ? 18 : 20, 1.2, 1.2, FOAM);
      E(0, 0, 14, 15.5, YEL); P([0, -8, 6.5, -4, 6.5, 4, 0, 8, -6.5, 4, -6.5, -4], INK); P([0, -5.6, 4.4, -2.8, 4.4, 2.8, 0, 5.6, -4.4, 2.8, -4.4, -2.8], YEL);
      Ln([0, -8, 0, -14], INK, 1.6); Ln([0, 8, 0, 14], INK, 1.6); Ln([6.5, -4, 12, -7], INK, 1.6); Ln([-6.5, -4, -12, -7], INK, 1.6); Ln([6.5, 4, 12, 7], INK, 1.6); Ln([-6.5, 4, -12, 7], INK, 1.6);
    }
    at(b.x, y - 2 + (home ? Math.sin(t * 3) * 1.5 : 0), 0, 1, function () { one(1, 1); if (dig) { var c1 = uw ? SEA2 : SHADE, c2 = uw ? FOAM : '#a98149'; E(-19, 11, 6, 4, c1, .5); E(19, 11, 6, 4, c1, -.5); Cv(-25, 6, -22, 16, -14, 17, c2, 2.2); Cv(25, 6, 22, 16, 14, 17, c2, 2.2); }
      if (pad) { [-9, 0, 9].forEach(function (a, i) { Ln([a, -20 - i % 2 * 3, a, -31 - i % 2 * 3], '#a98149', 2.4); }); [-1, 1].forEach(function (s) { var z = Math.sin(t * 22 + s) * 3; Ln([s * 25, 4 + z, s * 30, z], '#a98149', 2.2); Ln([s * 24, 11 - z, s * 30, 12 - z], '#a98149', 2.2); }); } if (near > .3 && !dig && !home) Ln([-20, -6, -23, -10], INK, 1.8); if (home) glad(-6, v.lit); });
    at(b.x + (home ? 26 : 0), Y(6) + 8 + Math.sin(t * 2.4) * 2, Math.PI * (home ? 1.5 : 1), .52, function () { var h = home; home = true; dig = false; one(1, 0); home = h; });
  }
  function hull(f) { g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(17, -14, 14, 20); g.quadraticCurveTo(0, 25, -14, 20); g.quadraticCurveTo(-17, -14, 0, -30); g.closePath(); f(); }
  function groove(b) { at(b.x, Y(b.goal), 0, 1, function () { g.lineWidth = 2.6; hull(function () { g.fillStyle = Math.abs(b.y - b.goal) <= 35 ? YEL : under(b.x, b.goal) ? SEA2 : SHADE; g.fill(); }); g.setLineDash([5, 5]); g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 1.8; g.scale(1.13, 1.1); hull(function () { g.stroke(); }); g.setLineDash([]); }); }
  function smallBoat() { hull(function () { g.fillStyle = RED; g.fill(); }); g.save(); g.scale(.74, .78); hull(function () { g.fillStyle = FOAM; g.fill(); }); g.scale(.82, .86); hull(function () { g.fillStyle = WOOD; g.fill(); }); g.restore(); P([-10, -7, 10, -7, 10.6, -2, -10.6, -2], FOAM); P([-10.5, 8, 10.5, 8, 10.4, 13, -10.4, 13], FOAM); }
  function boat(b, v) {
    var near = cl(b.near || 0, 0, 1), y = Y(b.y), fl = b.riding, a = fl ? Math.sin(t * 5) * .07 : Math.sin(t * 16) * .11 * (near > .35 ? near : 0);
    at(b.x, y, a, 1, function () {
      if (!fl) { g.save(); g.translate(6, 3); hull(function () { g.fillStyle = under(b.x, b.y) ? INK : SHADE; g.fill(); }); g.restore(); } else { Cv(-20, 14, -19, -14, -3, -35, FOAM, 2.4); Cv(20, 14, 19, -14, 3, -35, FOAM, 2.4); }
      smallBoat(); Ln([11, -4, 17, 12], INK, 2.4);
      if (!fl && near > .35) { Cv(-22, -8, -25, 0, -22, 8, INK, 2); Cv(22, -8, 25, 0, 22, 8, INK, 2); }
    });
  }
  function fisher(b, v) {
    var x = b.x + (b.x > 350 ? -31 : 31), y = Y(b.goal) + 8, ok = b.ok, s = x > b.x ? -1 : 1, d = b.y < b.goal ? 1 : -1, close = !ok && w.state === 'play' && Math.abs(b.y - b.goal) < 90;
    at(x, y, 0, 1, function () {
      if (!under(x, b.goal)) shadow(15, 5); P([-9, 0, -9, -11, 9, -11, 9, 0], WOOD); Ln([-9, -5.5, 9, -5.5], INK, 1.2);
      Ln([-4, -12, -7, -4, -7, 2], INK, 5.4); Ln([4, -12, 7, -4, 7, 2], INK, 5.4);
      if (ok) { Ln([-6, -24, -12, -40 + Math.sin(t * 12) * 2], RED, 5); Ln([6, -24, 12, -40 - Math.sin(t * 12) * 2], RED, 5); } else if (close) { Ln([-6 * s, -24, -7 * s, -12], RED, 5); Ln([6 * s, -24, 19 * s, -25 + d * 5], RED, 5); } else { Ln([6 * s, -24, 13 * s, -14], RED, 5); Ln([-6 * s, -24, -7 * s, -12], RED, 5); }
      P([-8, -27, 8, -27, 9, -10, -9, -10], RED); E(0, -34, 8, 8.2, SKIN); g.fillStyle = FOAM; g.beginPath(); g.arc(0, -32, 8.4, .1, Math.PI - .1); g.fill();
      face(0, -35, { lx: ok ? 0 : s * .9, ly: ok ? 0 : d, m: ok ? 'smile' : w.state === 'lost' ? 'sad' : close ? 'o' : 'flat' }); P([-12, -37, 12, -37, 7, -45, -7, -45], YEL);
      if (under(x, b.goal)) { E(0, 0, 14, 5, SEA); Cv(-14, 0, 0, 7, 14, 0, FOAM, 1.8); } if (ok) glad(-34, v.lit);
    });
    wish(x - s * 2, y - 64, function () { at(0, 1, 0, .36, smallBoat); }, ok);
  }
  function kid(b, o) { man({ skin: SKIN, top: RED, pants: FOAM, arms: o.arms, run: o.run, lx: o.lx, ly: o.ly, m: o.m, away: o.away, wetFeet: o.wet, hat: function () { E(0, -37, 12.5, 4.6, YEL); g.fillStyle = YEL; g.beginPath(); g.arc(0, -37, 7.6, Math.PI, 0); g.fill(); P([-7.6, -38.5, 7.6, -38.5, 7.8, -36.5, -7.8, -36.5], RED); } }); }
  function mum(b, v) {
    var ok = b.ok, x = b.x - (ok ? 9 : 0), y = Y(b.goal) - (ok ? 6 : 15), close = !ok && Math.abs(b.y - b.goal) < 110;
    at(x, y, 0, 1.06, function () {
      man({ skin: SKIN, top: SEA, pants: SEA, arms: ok ? [-9, -13, 17, -19] : [-25, -27, 25, -27], ly: ok ? .6 : .8, m: ok || close ? 'smile' : w.state === 'lost' ? 'o' : 'flat', wetFeet: under(x, b.goal + 15), hairBack: function () { E(0, -35, 10.4, 10, INK); }, hat: function () { g.fillStyle = INK; g.beginPath(); g.arc(0, -35, 8.8, Math.PI, 0); g.fill(); E(0, -45, 4.6, 4, INK); } });
      if (!ok) { var s = Math.sin(t * 2.4) * 1.5; P([-26, -27, 26, -27, 24 + s, -3, 8, -1, -8, -3, -24 + s, -1], FOAM); for (var i = 0; i < 4; i++) P([-21 + i * 12.5, -27, -16 + i * 12.5, -27, -16 + i * 12 + s, -2.4, -20 + i * 12 + s, -2.4], RED); Ln([-26, -27, 26, -27], FOAM, 3); E(-26, -27, 3, 3, SKIN); E(26, -27, 3, 3, SKIN); }
    });
    if (ok) at(x + 20, Y(b.goal) - 2, 0, .9, function () { P([-13, -25, 13, -25, 14, 0, -14, 0], FOAM); for (var i = 0; i < 3; i++) P([-10 + i * 8, -25, -6 + i * 8, -25, -6 + i * 8.4, 0, -10.4 + i * 8.4, 0], RED); E(0, -31, 8, 8, SKIN); E(0, -36, 12, 4.4, YEL); g.fillStyle = YEL; g.beginPath(); g.arc(0, -36, 7.4, Math.PI, 0); g.fill(); face(0, -30, { m: 'smile' }); });
    if (ok) at(x, y - 16, 0, 1.2, function () { glad(-30, v.lit); });
  }
  function toddler(b, v) {
    if (b.ok) return; var y = Y(b.y), sp = b.vy || 0, near = cl(b.near || 0, 0, 1), caught = w.state === 'lost' && w.why === 'caught';
    if (caught) { at(b.x, y + 2, 0, .96, function () { kid(b, { arms: [-15, -36, 15, -36], m: 'o', wet: true }); [-1, 1].forEach(function (s) { Ln([s * 16, -4, s * 22, -13], FOAM, 3); Ln([s * 11, -2, s * 13, -14], FOAM, 2.4); }); }); return; }
    at(b.x, y + 2, sp > 5 ? Math.sin(t * 16) * .06 : 0, .96, function () {
      if (sp > 5) { kid(b, { run: t * 17, arms: [-14, -33 + Math.sin(t * 17) * 4, 14, -33 - Math.sin(t * 17) * 4], lx: 1.3, ly: 1.4, m: 'smile' }); Ln([-9, 5, -12, 12], SHADE, 2.6); Ln([0, 7, 0, 15], SHADE, 2.6); Ln([9, 5, 12, 12], SHADE, 2.6); }
      else if (sp < -5) kid(b, { run: t * 12, arms: [-12, -13, 12, -13], ly: 1.4, m: 'smile' });
      else kid(b, { arms: near > .5 ? [-14, -29, 14, -29] : [-9, -13, 10, -14], ly: 1.4, lx: Math.sin(t * 1.5) * .5, m: near > .5 ? 'o' : 'flat' });
    });
  }
  function shade(o, c) { // a parasol, o = 0 folded .. 1 open; the foot of the pole at 0,16
    Ln([0, 16, 0, -14], INK, 2.6); var a = 4.5 + 20.5 * o, h = 27 - 10 * o, y = -8 + (1 - o) * 7, n = o < .3 ? 2 : 6; for (var i = 0; i < n; i++) { g.fillStyle = i % 2 ? c || FOAM : RED; g.beginPath(); g.moveTo(0, y - 1); g.ellipse(0, y, a, h, 0, Math.PI + i * Math.PI / n, Math.PI + (i + 1) * Math.PI / n); g.fill(); } if (n === 2) Ln([-4, y - 7, 4, y - 9], INK, 1.8); E(0, y - h - 1, 2.2, 2.2, INK);
  }
  function parasol(b, v) { var o = v.open || 0; at(b.x + (b.x > 340 ? -14 : 20), Y(b.goal) - 16, 0, 1, function () { E(5 + 4 * o, 15, 7 + 15 * o, 3 + 3 * o, SHADE); shade(o); }); }
  function bather(b, v) {
    var y = Y(v.y), near = cl(b.near || 0, 0, 1), hop = v.hop > 0 || b.mood === 'hopping', cross = w.state === 'lost' && w.why === 'parasol', wet = under(b.x, v.y);
    function towel() { P([-31, -7, 29, -8, 31, 8, -29, 9], YEL); for (var i = 0; i < 5; i++) P([-25 + i * 12, -7.2, -20 + i * 12, -7.3, -18.5 + i * 12, 8.5, -23.5 + i * 12, 8.6], FOAM); }
    at(b.x, y, 0, 1, function () {
      if (hop || cross) { var z = hop ? Math.abs(Math.sin(t * 9)) * 9 : 0; g.translate(0, -z); if (hop) { g.save(); g.translate(0, 3); g.scale(.8, .6); towel(); g.restore(); } man({ skin: SKIN2, top: RED, pants: RED, run: hop ? t * 20 : undefined, arms: hop ? [-15, -36, 15, -36] : [-11, -13, 11, -13], m: hop ? 'o' : 'sad', hat: function () { g.fillStyle = FOAM; g.beginPath(); g.arc(0, -34.5, 8.9, Math.PI, 0); g.fill(); [-4, 0, 4].forEach(function (a) { E(a, -39, 1.2, 1.2, RED); }); } }); return; }
      E(5, 5, 32, 9, wet ? INK : SHADE); towel(); if (wet) { Cv(-30, 10, 0, 17, 30, 9, FOAM, 2.4); }
      var sk = b.soak || 0, up = near > .3 ? near * 13 + (sk ? 5 + Math.sin(t * 26) * 2.5 : 0) : 0; Ln([7, -2, 17, -3 - up * .6, 25, -1 - up], SKIN2, 4.8); Ln([7, 2, 17, 2 - up * .5, 25, 4 - up], SKIN2, 4.8);
      P([-10, -7, 8, -5.5, 9, 5, -10, 6], RED); Ln([-8, -5, -15, -12, -21, -8], SKIN2, 4); E(-18, -1, 7.8, 7.8, SKIN2); g.fillStyle = FOAM; g.beginPath(); g.arc(-18.5, -1, 8.5, Math.PI * .55, Math.PI * 1.45); g.fill(); P([-18, -5.5, -12.6, -5, -12.6, -1.6, -18, -1.8], INK); P([-18, 1, -12.6, .8, -12.6, 4, -18, 4.2], INK);
      if (up) { Ln([30, -6 - up, 33, -11 - up], INK, 1.8); Ln([31, 1 - up, 36, 0 - up], INK, 1.8); }
    });
    wish(b.x, y - 34, function () { at(0, 5, 0, .46, function () { shade(1, YEL); }); }, b.ok || hop || v.open > 0 || w.state === 'lost');
  }
  function castle(b, v) {
    var uw = under(b.x, b.y - 8), n = b.wets || 0, c = '#c4762f', d = '#8a4a1f'; at(b.x + (n === 1 && (b.near || 0) > .05 && w.state === 'play' ? Math.sin(t * 40) * 1.6 : 0), Y(b.y) + 4, 0, 1, function () {
      E(6, 2, 27, 7, uw ? INK : SHADE); if (uw) Cv(-29, 3, 0, 15, 29, 3, FOAM, 2);
      if (n >= 2) { E(0, 0, 24, 6, d); E(-4, -3, 14, 4.5, c); Ln([10, 0, 20, -7], INK, 1.8); P([20, -7, 27, -2, 18, -1], RED); return; }
      function tw(x, y, a, h) { P([x - a, y, x - a + 1.5, y - h, x + a - 1.5, y - h, x + a, y], c); P([x + a * .3, y, x + a * .3, y - h, x + a - 1.5, y - h, x + a, y], d); for (var i = 0; i < 3; i++) { g.fillStyle = i === 2 ? d : c; g.fillRect(x - a + 1 + i * (a * 2 - 2) / 3, y - h - 4, (a * 2 - 2) / 4.4, 5); } }
      if (n === 1) { // one wave gone through it: right tower down, front cracked, flag over
        tw(0, -2, 9.5, 20); g.fillStyle = d; g.beginPath(); g.moveTo(8, 6); g.quadraticCurveTo(12, -9, 20, -7); g.quadraticCurveTo(29, -5, 33, 6); g.fill(); P([-22, 3, -20, -8, 9, -11, 12, 3], c); tw(-19, 4, 7.5, 16);
        g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 4.4, Math.PI, 0); g.lineTo(4.4, 3); g.lineTo(-4.4, 3); g.fill(); Ln([-9, -11, -6, -6, -10, -2, -8, 3], INK, 1.7); Ln([5, -20, 2, -15, 5, -11], INK, 1.7); Ln([0, -24, 9, -36], INK, 1.8); P([9, -36, 19, -28, 6, -31], RED); return; }
      tw(0, -2, 9.5, 27); P([-22, 3, -22, -11, 22, -11, 22, 3], c); P([10, 3, 10, -11, 22, -11, 22, 3], d); tw(-19, 4, 7.5, 21); tw(19, 4, 7.5, 21); g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 4.4, Math.PI, 0); g.lineTo(4.4, 3); g.lineTo(-4.4, 3); g.fill(); Ln([0, -32, 0, -45], INK, 1.8); P([0, -45, 12, -41, 0, -37], RED);
    });
  }
  function ring(b, s) { // round the one it is about; if the thing is far out in the water, round the person who waits for it
    var x = b.x, y = Y(b.y) - 13; if (y > 575 && b.goal !== null) { x += b.kind === 'ball' ? 21 : b.kind === 'boat' ? b.x > 350 ? -31 : 31 : 0; y = Y(b.goal) - 18; }
    g.strokeStyle = RED; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, 37, 35, -.2, -1.2, -1.2 + 6.6 * cl(s / .35, 0, 1)); g.stroke();
  }
  function draw() {
    var d = Math.min(2.5, window.devicePixelRatio || 1); g.setTransform(d * S, 0, 0, d * S, d * ox, d * oy); if (w.party) return Ending.draw(); back(); sand();
    w.bodies.forEach(function (b) { if (b.kind === 'boat' && !b.ok) groove(b); }); sea(); w.bodies.forEach(function (b) { if (b.kind === 'boat' && !b.ok && under(b.x, b.goal)) groove(b); });
    var l = []; w.bodies.forEach(function (b, i) { var v = vis[i], k = b.kind, two = k === 'ball' && w.bodies.findIndex(function (c) { return c.kind === 'ball'; }) !== i, add = function (y, f) { l.push([y, function () { alt = two; f(b, v); alt = false; }]); };
      if (k === 'ball') { add(b.goal + 2, boy); add(b.y, ball); } else if (k === 'turtle') add(b.y, turtle); else if (k === 'boat') { add(b.goal, fisher); add(b.y + 6, boat); } else if (k === 'toddler') { add(b.goal + 16, mum); add(b.y, toddler); } else if (k === 'bather') { add(b.goal + 20, parasol); add(v.y, bather); } else if (k === 'castle') add(b.y, castle); });
    l.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (a) { a[1](); });
    if (w.state === 'lost' && w.bodies[w.who]) ring(w.bodies[w.who], endT); else if (w.state === 'play' && w.stuck >= 0 && stuckT > .35) ring(w.bodies[w.stuck], stuckT - .35);
    if (w.state === 'play' && w.t > 50) { g.fillStyle = INK; g.font = '700 30px Futura,"Century Gothic","URW Gothic","Trebuchet MS",sans-serif'; g.textAlign = 'center'; E(195, 176, 21, 21, FOAM); g.fillStyle = INK; g.fillText(Math.max(0, Math.ceil(60 - w.t)), 195, 187); }
  }
  var WHY = { caught: 'Mum! It got my feet!', castle: 'That took me all morning.', parasol: 'Right. I’m going home.', time: 'Too late. The tide has turned.' };
  var CANT = { ball: 'I can’t reach it, and the castle can’t take another wave.', turtle: 'He’s too far up, and the castle can’t take another wave.', boat: 'My boat’s stopped short, and the castle can’t take another wave.', far: 'My boat’s too far up, and the castle can’t take another wave.', out: 'My boat’s out at sea, and the castle can’t take another wave.', toddler: 'He won’t come up to me, and the castle can’t take another wave.', bather: 'I’m not in my shade, and the castle can’t take another wave.' };
  function strip(dt) { // a try that can't be won any more: say so, let them play on
    var on = w.state === 'play' && w.stuck >= 0; stuckT = on ? stuckT + dt : stuckT; on = on && stuckT > .35;
    if (on && $('stuck').hidden) { var b = w.bodies[w.stuck]; $('why').textContent = CANT[b.kind !== 'boat' ? b.kind : b.y > b.goal ? 'far' : b.y < 60 ? 'out' : 'boat']; } if ($('stuck').hidden === on) $('stuck').hidden = !on;
  }
  function update(dt) {
    t += dt; w.step(dt); calm = w.state === 'play' && w.edge < 80 ? calm + dt : 0;
    for (var k = 0; k <= 120 && k * 5 <= w.edge; k++) wetT[k] = t;
    w.events.forEach(function (e) { var v = vis[e.i]; if (e.e === 'ok') { if (v) v.lit = 1; note(660, 0); note(880, .09); } else if (e.e === 'hop') { if (v) v.hop = .7; note(300, 0); note(420, .08); } else if (e.e === 'left') { note(330, 0); if (level === 1 && w.bodies[e.i].kind === 'turtle') $('hint').textContent = 'That was too gentle to carry him out.'; } else if (e.e === 'grip') note(180, 0); else if (e.e === 'go') note(440, 0); else if (e.e === 'run') { note(740, 0); note(800, .06); } else if (e.e === 'wet') note(130, 0); else if (e.e === 'touch') note(520, 0); else if (e.e === 'stuck') { note(247, .8); note(208, .95); } else if (e.e === 'won') [523, 659, 784, 1047].forEach(function (f, i) { note(f, .15 + i * .1); }); else if (e.e === 'lost') { note(262, .05); note(196, .25); } });
    w.events.length = 0;
    w.bodies.forEach(function (b, i) { var v = vis[i]; v.lit = Math.max(0, v.lit - dt * .8); v.spin += (b.vy || 0) * dt / 14; v.sink = b.riding ? 0 : b.held || w.state !== 'ready' && w.wet > b.y ? Math.min(1, v.sink + dt * 3) : v.sink; if (Math.abs(b.y - v.y) > 3 && b.kind === 'bather') v.hop = Math.max(v.hop, .12); v.hop = Math.max(0, v.hop - dt); if (b.kind === 'bather') v.open = cl((v.open || 0) + (Math.abs(b.y - b.goal) < 10 && b.mood !== 'hopping' ? dt : -dt) * 4, 0, 1); v.y += ((b.kind === 'turtle' && b.ok ? Math.min(b.y, w.edge - 20) : b.y) - v.y) * Math.min(1, dt * 7); });
    if (w.state === 'won' || w.state === 'lost') { endT += dt; if (!shown && endT > (w.state === 'won' ? 1.3 : .9)) finish(); }
    strip(dt); sound();
  }
  function finish() {
    shown = true; pid = null; w.finger(null); var won = w.state === 'won', last = level === LV.length - 1, b = w.bodies[w.who];
    $('msg').textContent = w.party ? Ending.last : won ? last ? 'That’s the whole beach. Everybody’s happy.' : 'Everybody’s happy.' : WHY[w.why] || 'Not this time.'; $('next').hidden = !won; $('next').textContent = w.party ? 'First beach' : last ? 'One more thing' : 'Next'; $('again').textContent = 'Again';
    $('end').className = !won && b && Y(b.y) > 500 ? 'high' : ''; $('end').hidden = false;
  }
  // ---- sound, only after a touch: surf is noise that follows the speed of the edge
  var A = null, surf, filt, out;
  function wake() {
    if (A) { if (A.state === 'suspended') A.resume(); return; } var C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C(); } catch (x) { return; }
    out = A.createGain(); out.gain.value = muted ? 0 : 1; out.connect(A.destination); var n = A.sampleRate * 3, bf = A.createBuffer(1, n, A.sampleRate), d = bf.getChannelData(0), p = 0; for (var i = 0; i < n; i++) { p = p * .82 + (Math.random() * 2 - 1) * .3; d[i] = p; }
    var s = A.createBufferSource(); s.buffer = bf; s.loop = true; filt = A.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 400; surf = A.createGain(); surf.gain.value = 0; s.connect(filt); filt.connect(surf); surf.connect(out); s.start();
  }
  function sound() { if (!A) return; var v = Math.abs(w.v), n = A.currentTime; surf.gain.setTargetAtTime(.05 + Math.min(.4, v / 900) + (w.fast ? .1 : 0), n, .08); filt.frequency.setTargetAtTime(350 + v * 6 + (w.fast ? 1200 : 0), n, .08); }
  function note(f, d) { if (!A) return; var o = A.createOscillator(), a = A.createGain(), n = A.currentTime + d; o.type = 'triangle'; o.frequency.value = f; a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(.13, n + .012); a.gain.exponentialRampToValueAtTime(.001, n + .28); o.connect(a); a.connect(out); o.start(n); o.stop(n + .3); }
  // ---- finger: the edge moves by as much as the finger does
  cv.addEventListener('pointerdown', function (e) { wake(); if (pid !== null || w.state === 'won' || w.state === 'lost') return; pid = e.pointerId; y0 = e.clientY; e0 = w.edge; w.finger(e0); try { cv.setPointerCapture(pid); } catch (x) {} e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId !== pid) return; var a = e0 + (y0 - e.clientY) / (S * K), c = cl(a, 0, 600); e0 += c - a; w.finger(c); });
  function lift(e) { if (e.pointerId === pid) { pid = null; w.finger(null); } }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('again').onclick = $('over').onclick = $('retry').onclick = function () { wake(); start(level); }; $('next').onclick = function () { wake(); start(w.party ? 0 : level + 1); };
  $('mute').onclick = function () { muted = !muted; if (out) out.gain.value = muted ? 0 : 1; this.textContent = muted ? 'Sound on' : 'Mute'; };
  function size() {
    var vw = innerWidth, vh = innerHeight, d = Math.min(2.5, window.devicePixelRatio || 1); S = Math.min(vw / W, vh / H); ox = (vw - W * S) / 2; oy = (vh - H * S) * .4;
    cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; L = -ox / S - 6; R = (vw - ox) / S + 6; T = -oy / S - 2; B = (vh - oy) / S + 8; $('ui').style.width = Math.min(vw, W * S) + 'px'; if (w) draw();
  }
  GAME.pen = { g: g, Y: Y, E: E, P: P, Ln: Ln, Cv: Cv, at: at, face: face, man: man, glad: glad, smallBoat: smallBoat, beachball: beachball, note: note, cl: cl, rnd: rnd, wob: wob,
    ink: { SAND: SAND, DAMP: DAMP, WET: WET, SHADE: SHADE, SEA: SEA, SEA2: SEA2, SKY: SKY, FOAM: FOAM, RED: RED, YEL: YEL, INK: INK, SKIN: SKIN, SKIN2: SKIN2, WOOD: WOOD }, box: function () { return [L, R, T, B]; }, t: function () { return t; }, w: function () { return w; } }; // for ending.js
  addEventListener('resize', size); start((parseInt(q.get('level'), 10) || 1) - 1); size();
  window.TICK = function (dt) { update(dt); draw(); };
  if (!TEST) { var last = 0; requestAnimationFrame(function f(n) { var dt = Math.min(.05, (n - last) / 1000 || 0); last = n; update(dt); draw(); requestAnimationFrame(f); }); }
})();
