// Everyone's Standing: drawing, finger, sound, level flow. The rules are in world.js.
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, cv = $('c'), g = cv.getContext('2d');
  var q = new URLSearchParams(location.search), TEST = q.get('test') === '1', LV = World.LEVELS;
  var INK = '#2a211c', PAPER = '#f4ead6', WALL = '#fffaee', RED = '#c8452a', MUST = '#e2ab45', TAN = '#d9bd8e', BROWN = '#8a5a3c', ORANGE = '#ee7c1c', SKINS = ['#f0c9a0', '#b97a50', '#e3ae82', '#8c5638'];
  var FLOOR = 398, LX = 195, LY = 560, THROW = 80, W = 390, H = 664, S = 1, ox = 0, oy = 0;
  var w, level = 0, t = 0, dist = 0, left0 = 0, pitch = 0, pv = 0, jolt = 0, vis = [], people = [], say = null, endT = 0, shown = false, quiet = 0, pid = null, x0 = 0, push = 0, shake = 0, muted = false;
  // the street's inks: day, and dusk for the ending
  var DAY = { paper: PAPER, hill: '#ead7b2', must: MUST, wall: WALL, red: RED, tan: TAN, brown: BROWN, tree: '#a9a05a', lamp: MUST, hot: RED }, DUSK = { paper: '#b9abb6', hill: '#a08fa0', must: '#b88a55', wall: '#cbbab0', red: '#96463b', tan: '#a08b7e', brown: '#6b4a3c', tree: '#75734f', lamp: '#ffd873', hot: '#8a2312', dark: '#66566a' }, K = DAY;
  var GAME = window.GAME = { start: start, level: 0, w: null };
  function start(i) {
    var all = i === LV.length; level = all ? i : ((i % LV.length) + LV.length) % LV.length; w = all ? Ending.create() : World.create(level); K = all ? DUSK : DAY; // one past the last level: the ending
    document.body.style.background = K.paper; document.querySelector('meta[name=theme-color]').content = K.paper; $('again').hidden = all; $('next').textContent = all ? 'Drive again' : 'Next';
    GAME.w = w; GAME.level = level;
    t = 0; dist = 0; glide = 0; left0 = w.left; pitch = pv = jolt = shake = 0; say = null; endT = 0; shown = false; quiet = 0; pid = null; push = 0; sound(0);
    vis = w.bodies.map(function () { return { fall: 0, roll: 0, ang: 0, sq: 0, ok: 0, px: null, brace: 0 }; });
    $('name').textContent = w.level.name; $('hint').textContent = w.hint || w.level.hint || ''; $('end').hidden = true; cast();
  }
  // who wants what, and where they sit
  function cast() {
    people = []; w.bodies.forEach(function (b, i) {
      if (!Array.isArray(b.goal)) return; var a = b.goal[0], c = b.goal[1], k = a + '_' + c, p = people.filter(function (p) { return p.k === k; })[0];
      if (p) { p.of.push(i); return; }
      var x = a <= 25 ? 30 : c >= 325 ? 322 : (a + c) / 2; if (b.kind === 'crate' && c >= 325) x = 306;
      people.push({ k: k, a: a, b: c, x: x, of: [i], who: String(b.who || ''), look: b.who || (b.kind === 'crate' ? 'farmer' : a <= 25 ? 'woman' : 'boy'), lit: 0 });
    });
  }
  // ---- pen: colour printed a little off the line, line thicker on one side
  function ink(l) { g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.lineWidth = l || 2.4; g.stroke(); g.save(); g.translate(.8, .7); g.lineWidth = (l || 2.4) * .7; g.stroke(); g.restore(); }
  function fill(c) { g.save(); g.translate(1.3, .9); g.fillStyle = c; g.fill(); g.restore(); }
  function blob(p, c, l) { // smooth closed shape through points
    var n = p.length; g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (var i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); if (c) fill(c); if (l !== 0) ink(l);
  }
  function poly(p, c, l) { g.beginPath(); p.forEach(function (a, i) { g[i ? 'lineTo' : 'moveTo'](a[0], a[1]); }); g.closePath(); if (c) fill(c); if (l !== 0) ink(l); }
  function ball(x, y, r, c, l) { g.beginPath(); g.ellipse(x, y, r, r * .97, 0, 0, 7); if (c) fill(c); if (l !== 0) ink(l); }
  function line(p, l) { g.beginPath(); p.forEach(function (a, i) { g[i ? 'lineTo' : 'moveTo'](a[0], a[1]); }); ink(l); }
  function dot(x, y, r) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function limb(x1, y1, x2, y2, bend, wd, c) { // bent arm or leg
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1; mx += -dy / d * bend; my += dx / d * bend;
    g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.strokeStyle = INK; g.lineWidth = wd + 4.4; g.stroke(); g.strokeStyle = c; g.lineWidth = wd; g.stroke();
  }
  function text(s, x, y, z, al, c) { g.font = '600 ' + z + 'px Rockwell,"Bookman Old Style",Bookman,"DejaVu Serif",Georgia,serif'; g.textAlign = al || 'center'; g.fillStyle = c || INK; g.fillText(s, x, y); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function near(b) { return cl(b.near || 0, 0, 1); }
  // face: lx, ly = where it looks (-1..1); m = mouth 'o' 'smile' 'flat' 'worry' 'shut'
  function face(x, y, lx, ly, m) {
    var ex = lx * 3.2, ey = ly * 1.8;
    if (m === 'shut') { g.lineWidth = 1.7; g.strokeStyle = INK; g.beginPath(); g.arc(x - 5, y - 1, 2.6, .2, 2.9); g.moveTo(x + 7.6, y); g.arc(x + 5, y - 1, 2.6, .2, 2.9); g.stroke(); }
    else { dot(x - 4.4 + ex, y - 2 + ey, 1.9); dot(x + 4.4 + ex, y - 2 + ey, 1.9); }
    g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); var mx = x + ex * .8, my = y + 5.4;
    if (m === 'o') { g.ellipse(mx, my + .6, 2.8, 3.8, 0, 0, 7); g.fillStyle = INK; g.fill(); } else if (m === 'smile') g.arc(mx, my - 3, 5, .25, 2.9); else if (m === 'worry') g.arc(mx, my + 4, 4.4, 3.6, 5.8); else { g.moveTo(mx - 3, my); g.lineTo(mx + 3, my); } g.stroke();
    if (m === 'o' || m === 'worry') { g.beginPath(); g.moveTo(x - 7.5 + ex, y - 6); g.lineTo(x - 2.5 + ex, y - 8); g.moveTo(x + 7.5 + ex, y - 6); g.lineTo(x + 2.5 + ex, y - 8); g.stroke(); }
  }
  // ---- street behind, exactly as fast as the bus
  function wrap(x, n) { return ((x % n) + n) % n; }
  function street(L, R) {
    var i, x, P = 1080, off = dist; g.fillStyle = K.paper; g.fillRect(L, -400, R - L, 1600);
    g.fillStyle = K.hill; g.beginPath(); g.moveTo(L, 352); for (x = L; x <= R + 12; x += 12) { var u = x + off * .25; g.lineTo(x, 262 + 20 * Math.sin(u / 97) + 9 * Math.sin(u / 41)); } g.lineTo(R + 12, 352); g.fill();
    for (var k = Math.floor((L + off - 200) / P); k * P - off < R + 100; k++) {
      var b = k * P - off;
      house(b + 40, 118, 128, K.must, 0); tree(b + 212, 1); house(b + 290, 96, 100, K.wall, 1); tree(b + 440, .8); tree(b + 492, 1.15); house(b + 560, 140, 112, K.red, 2); lamp(b + 742); tree(b + 806, .95); house(b + 870, 104, 134, K.tan, 3); lamp(b + 1030);
    }
    g.fillStyle = K.tan; g.fillRect(L, 384, R - L, 48); g.fillStyle = '#5d4a3f'; g.fillRect(L, 432, R - L, 40); g.fillStyle = K.paper; g.fillRect(L, 472, R - L, 900);
    line([[L - 5, 432], [R + 5, 432]], 2.4); line([[L - 5, 472], [R + 5, 472]], 3);
    g.fillStyle = K.paper; for (x = L - wrap(off + L, 74); x < R; x += 74) g.fillRect(x, 459, 34, 4);
    if (w.party) { Ending.out(L, R); return; }
    // the stretch where the bus must stand: its nose has to be inside
    var e = 382 + w.left, s = e - (w.zone || 400); if (s < R && e > L) { g.fillStyle = MUST; g.fillRect(s, 434, e - s, 9); for (x = s; x < e; x += 25) line([[x, 434], [x + 7, 443]], 1.6); line([[e, 433], [e, 471]], 5); }
    if (e > L - 60 && e < R + 60) stopSign(e + 14);
  }
  function house(x, wd, h, c, k) {
    if (x > ox0 + 60 || x + wd < oxL - 60) return; h += 52; var y = 386 - h;
    poly([[x, 386], [x + 1, y], [x + wd, y + 2], [x + wd - 1, 386]], c); poly([[x - 7, y + 2], [x + wd * (k % 2 ? .3 : .5), y - 34], [x + wd * (k % 2 ? .7 : .5), y - 34], [x + wd + 7, y + 2]], k === 0 ? K.red : K.brown);
    for (var i = 0; i < 3; i++) { var a = x + 12 + i * (wd - 24) / 3; poly([[a, y + 16], [a + 17, y + 15], [a + 17, y + 39], [a, y + 40]], K.dark ? (i === [1, 0, 2, 1][k] || k === 1 && i === 2 ? K.lamp : K.dark) : c === WALL ? TAN : WALL, 1.8); line([[a + 8.5, y + 16], [a + 8.5, y + 39]], 1.1); }
  }
  function tree(x, s) { if (x > ox0 + 60 || x < oxL - 60) return; limb(x, 386, x, 290, 2, 6, K.brown); g.save(); g.translate(0, -54); blob([[x - 27 * s, 330], [x - 25 * s, 294], [x - 6 * s, 268], [x + 18 * s, 276], [x + 30 * s, 306], [x + 21 * s, 336], [x, 344]], K.tree); line([[x - 8, 304], [x - 3, 311], [x + 1, 303]], 1.5); line([[x + 7, 322], [x + 11, 327], [x + 15, 320]], 1.5); g.restore(); }
  function lamp(x) { if (x > ox0 + 60 || x < oxL - 60) return; line([[x, 386], [x, 236], [x + 15, 230]], 3.4); ball(x + 19, 233, 6, K.lamp, 2); }
  function stopSign(x, s) { line([[x, 433], [x, 300]], 4.4); poly([[x - 21, 262], [x + 23, 260], [x + 24, 302], [x - 20, 303]], RED, 3); text(s || 'BUS', x + 1.5, 281, 14, 'center', WALL); text('STOP', x + 1.5, 296, 12, 'center', WALL); }
  var ox0 = 390, oxL = 0;
  // ---- the bus
  function wheel(x) { ball(x, 434, 25, '#4a3a31', 3.4); ball(x, 434, 11, TAN, 2.4); g.save(); g.translate(x, 434); g.rotate(dist / 25); for (var i = 0; i < 5; i++) { g.rotate(Math.PI * .4); dot(6.4, 0, 1.7); } g.restore(); }
  var WIN = [[34, 58], [104, 68], [184, 68], [264, 60]];
  function busBack() {
    g.beginPath(); // shell with real holes for the windows
    g.moveTo(9, 186); g.quadraticCurveTo(9, 161, 34, 160); g.lineTo(350, 158); g.quadraticCurveTo(374, 159, 378, 190); g.lineTo(384, 300); g.lineTo(385, 424); g.lineTo(8, 425); g.closePath();
    WIN.forEach(function (p) { hole(p[0], 200, p[1], 74); }); hole(338, 200, 30, 92); g.fillStyle = RED; g.fill('evenodd');
    g.beginPath(); g.moveTo(20, 194); g.quadraticCurveTo(20, 174, 38, 173); g.lineTo(346, 172); g.quadraticCurveTo(364, 173, 367, 194); g.lineTo(371, 401); g.lineTo(19, 401); g.closePath(); WIN.forEach(function (p) { hole(p[0], 200, p[1], 74); }); hole(338, 200, 30, 92); g.fillStyle = WALL; g.fill('evenodd');
    WIN.concat([[338, 30]]).forEach(function (p, i) { poly([[p[0], 200], [p[0] + p[1], 199], [p[0] + p[1] + (i === 4 ? 2 : 0), i === 4 ? 292 : 274], [p[0] + 1, i === 4 ? 291 : 275]], null, 2.4); });
    line([[22, 188], [366, 187]], 2); // rail, with straps that hang the way the bus pushes
    for (var i = 0; i < 5; i++) { var x = [63, 138, 218, 294, 353][i], a = strap; g.save(); g.translate(x, 188); g.rotate(-a); line([[0, 0], [0, 14]], 2); g.beginPath(); g.moveTo(0, 13); g.lineTo(6, 24); g.lineTo(-6, 24); g.closePath(); ink(2); g.restore(); }
    line([[21, 300], [369, 299]], 1.3); g.fillStyle = '#ecd9b4'; g.fillRect(20, 301, 350, 78); g.fillStyle = BROWN; g.fillRect(19, 380, 352, 22); line([[20, 379], [370, 379]], 1.8);
  }
  function hole(x, y, a, b) { g.moveTo(x, y); g.lineTo(x, y + b); g.lineTo(x + a, y + b); g.lineTo(x + a, y); g.closePath(); }
  function busFront() {
    g.beginPath(); g.moveTo(8, 402); g.lineTo(382, 402); g.lineTo(386, 426); g.lineTo(7, 426); g.closePath(); fill(RED); ink(3);
    g.beginPath(); g.moveTo(9, 424); g.lineTo(9, 186); g.quadraticCurveTo(9, 161, 34, 160); g.lineTo(350, 158); g.quadraticCurveTo(374, 159, 378, 190); g.lineTo(384, 300); g.lineTo(385, 424); ink(3.6);
    line([[20, 401], [20, 194]], 2.2); line([[371, 401], [367, 194]], 2.2); ball(380, 392, 6, MUST, 2.2); g.fillStyle = MUST; g.fillRect(24, 411, 340, 4);
    if ((w.lev || 0) < -.08) { ball(8, 392, 6, ORANGE, 2.2); line([[-1, 384], [-7, 380]], 2); line([[-2, 392], [-9, 392]], 2); line([[-1, 400], [-7, 404]], 2); }
  }
  function seat(x) { blob([[x - 21, 302], [x + 21, 301], [x + 23, 346], [x - 22, 347]], RED); poly([[x - 23, 345], [x + 24, 344], [x + 24, 356], [x - 23, 357]], RED); line([[x - 17, 357], [x - 17, 380]], 3); line([[x + 18, 357], [x + 18, 380]], 3); }
  function reach(p) { // a mat on the floor as wide as their reach
    var a = p.a + 20, b = p.b + 20, on = p.lit > .5; g.fillStyle = on ? RED : MUST; g.fillRect(a, 384, b - a, 13); line([[a, 384], [b, 384]], 1.6); line([[a, 380], [a, 401]], 3); line([[b, 380], [b, 401]], 3); for (var x = a + 10; x < b - 4; x += 12) line([[x, 388], [x - 3, 394]], 1.1);
  }
  function burst(x, y, r) { for (var i = 0; i < 9; i++) { var a = Math.PI * (1.08 + i * .105), k = r + (i % 2) * 5 + Math.sin(t * 9 + i) * 1.5; line([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (k + 8), y + Math.sin(a) * (k + 8)]], 2); } }
  // someone sitting who wants the thing; hands go to it
  function wanter(p) {
    var i = p.of[0], best = 1e9; p.of.forEach(function (j) { var d = Math.abs(bx(w.bodies[j], j) - p.x); if (!w.bodies[j].ok && d < best) { best = d; i = j; } }); var b = w.bodies[i], tx = bx(b, i), dx = tx - p.x, lx = cl(dx / 90, -1, 1), lit = p.lit, lean = -acc() * 7, wom = p.look === 'woman', far = p.look === 'farmer', girl = p.look === 'girl', c = wom ? BROWN : far || girl ? MUST : '#a9a05a', sk = SKINS[wom ? 1 : far ? 2 : girl ? 3 : 0];
    var hop = lit > .5 ? Math.abs(Math.sin(t * 7)) * 5 : 0, hx = p.x + lean + lx * 5, hy = 293 - hop, sy = 322 - hop, imp = Math.sin(t * 6 + p.x) * (lit ? 0 : 2.5);
    seat(p.x); if (lit > .5) burst(hx, hy, 23);
    limb(p.x - 7, 350, p.x - 9 + Math.sin(t * 4) * 3, 377, 3, 7, wom ? RED : INK); limb(p.x + 7, 350, p.x + 9 - Math.sin(t * 4) * 3, 377, -3, 7, wom ? RED : INK);
    var ax = p.x + cl(dx, -32, 32), ay = b.kind === 'crate' ? 346 : 354, arm = function (s) { limb(p.x + s * 10 + lean, sy, ax + s * 6, ay - s * imp, dx > 0 ? -4 : 4, 6, c); ball(ax + s * 6, ay + 2 - s * imp, 4, sk, 2); }, sd = dx > 0 ? 1 : -1;
    if (lit <= .5) arm(-sd); // the far arm goes behind the body
    blob([[p.x - 14, 352], [p.x - 12 + lean * .6, sy - 9], [p.x + 12 + lean * .6, sy - 9], [p.x + 14, 352]], c);
    if (lit > .5) { limb(p.x - 11 + lean, sy, p.x - 22, sy - 24 + imp, -5, 6, c); limb(p.x + 11 + lean, sy, p.x + 22, sy - 24 - imp, 5, 6, c); ball(p.x - 22, sy - 26, 4, sk, 2); ball(p.x + 22, sy - 26, 4, sk, 2); }
    else arm(sd);
    if (wom) ball(hx - lx * 6, hy - 11, 8, INK, 2); if (girl) { ball(hx - 14, hy - 6, 6, INK, 1); ball(hx + 14, hy - 6, 6, INK, 1); } ball(hx, hy, 14, sk);
    if (wom) blob([[hx - 15, hy - 3], [hx - 13, hy - 17], [hx + 13, hy - 17], [hx + 15, hy - 3], [hx + 6, hy - 10], [hx - 6, hy - 10]], INK, 1.4);
    else if (girl) blob([[hx - 13, hy - 4], [hx - 8, hy - 16], [hx + 8, hy - 16], [hx + 13, hy - 4], [hx, hy - 9]], INK, 1); else if (far) { poly([[hx - 21, hy - 8], [hx + 21, hy - 9], [hx + 11, hy - 12], [hx + 9, hy - 22], [hx - 9, hy - 22], [hx - 11, hy - 12]], TAN); } else { blob([[hx - 14, hy - 5], [hx - 11, hy - 17], [hx + 11, hy - 18], [hx + 14, hy - 5]], RED); line([[hx + lx * 6, hy - 6], [hx + lx * 20, hy - 5]], 4); }
    face(hx, hy + 1, lx, lit > .5 ? 0 : .7, lit > .5 ? 'smile' : shake > .3 ? 'o' : quiet > 5 ? 'worry' : 'flat'); p.hx = hx; p.hy = hy;
    if (lit <= .5 && !(say && say.t > 0)) want(p, hx, hy - (far ? 45 : 39));
  }
  function want(p, x, y) { // what they are thinking of
    var two = p.of.length > 1, q = two ? 21 : 15, hen = w.bodies[p.of[0]].kind === 'crate'; x = cl(x, 24 + q, 366 - q); blob([[x - q, y - 8], [x, y - 15], [x + q, y - 8], [x + q, y + 7], [x, y + 13], [x - q, y + 7]], WALL, 2); ball(x - 1, y + 17, 2, WALL, 1.4);
    if (hen) { blob([[x - 7, y + 7], [x - 6, y - 4], [x, y - 8], [x + 6, y - 4], [x + 7, y + 7]], WALL, 1.6); line([[x - 3, y - 8], [x - 1, y - 11], [x + 1, y - 8], [x + 3, y - 11]], 2); poly([[x + 6, y - 3], [x + 11, y - 1], [x + 6, y + 1]], MUST, 1.2); dot(x + 2, y - 3, 1.2); }
    else (two ? [-8, 8] : [0]).forEach(function (o) { ball(x + o, y - 1, 6, ORANGE, 1.6); });
  }
  function acc() { return cl((w.a || 0) / 250, -1, 1); }
  var strap = 0, sv = 0, DEF = { man: 215, balloon: 105, sleeper: 175, pram: 125 };
  function bx(b, i) { return 20 + (isFinite(b.x) && b.x !== null ? b.x : DEF[b.kind] || 150); }
  // ---- loose things
  function orange(b, v, i) {
    var x = bx(b, i), n = near(b), tr = b.moving ? 0 : n > .5 ? (n - .5) * 4 * Math.sin(t * 60 + i) : 0, r = 11; x = cl(x, 32, 358); g.fillStyle = '#5b3a27'; g.beginPath(); g.ellipse(x + 2, FLOOR + 1, 12, 2.6, 0, 0, 7); g.fill();
    g.save(); g.translate(x + tr, FLOOR - r - Math.abs(tr) * .5); g.rotate(v.roll + tr * .06); ball(0, 0, r, ORANGE, 2.6); blob([[-1, -8], [6, -12], [9, -7], [3, -5]], '#a9a05a', 1.6); dot(-3, 3, 1); dot(3, 4, 1); dot(-5, -2, 1); g.restore();
    if (!b.moving && n > .55) ticks(x, FLOOR - 28, n);
  }
  function ticks(x, y, n) { var k = 3 + n * 4; line([[x - 8, y + 4], [x - 10 - k * .5, y + 4 - k]], 1.8); line([[x, y + 1], [x, y - k]], 1.8); line([[x + 8, y + 4], [x + 10 + k * .5, y + 4 - k]], 1.8); }
  function crate(b, v, i) {
    var x = cl(bx(b, i), 42, 348), n = near(b), up = b.moving ? 1 : cl((n - .3) * 2, 0, 1), sk = b.moving ? Math.sin(t * 34) * 1.2 : n > .6 ? Math.sin(t * 50) * (n - .5) * 2 : 0, d = -acc() * 3;
    g.save(); g.translate(x + sk, FLOOR); poly([[-21 + d, -34], [21 + d, -34], [21, 0], [-21, 0]], '#6d4630');
    var hy = -34 - up * 14; g.save(); g.translate(d, 0); blob([[-6, -14], [-5, hy - 8], [2, hy - 13], [8, hy - 8], [9, -14]], WALL, 2.2); poly([[-1, hy - 10], [0, hy - 17], [3, hy - 12], [6, hy - 17], [7, hy - 9]], RED, 1.6); var f = (w.v || 0) > 0 ? 1 : -1; poly([[8, hy - 6], [15, hy - 3 - up * 2], [8, hy - 1]], MUST, 1.6); dot(4, hy - 5, up > .5 ? 2.2 : 1.5); g.restore();
    for (var k = 0; k < 3; k++) { var y = -29 + k * 11.5, a = d * (1 - k / 3); poly([[-23 + a, y], [23 + a, y - 1], [23 + a, y + 7], [-23 + a, y + 8]], TAN, 2); } line([[-18 + d, -30], [-18, 0]], 3); line([[18 + d, -30], [18, 0]], 3); g.restore();
    if (!b.moving && n > .6) ticks(x + 25, FLOOR - 40, n);
  }
  function pram(b, v, i) {
    var x = cl(bx(b, i), 46, 344), woke = v.woke, bob = Math.sin(v.roll * 2) * .8, a = v.ang; g.save(); g.translate(x, FLOOR - 8); if (v.flip) g.scale(-1, 1); ball(-15, 0, 8, WALL, 2.4); ball(15, 0, 8, WALL, 2.4); [-15, 15].forEach(function (k) { g.save(); g.translate(k, 0); g.rotate(v.roll * 1.4); line([[-6, 0], [6, 0]], 1.4); line([[0, -6], [0, 6]], 1.4); g.restore(); });
    g.translate(0, bob); g.rotate(a); line([[-14, -4], [12, -16]], 2.4); line([[14, -4], [-12, -16]], 2.4); line([[22, -36], [34, -50], [39, -48]], 3);
    blob([[-15, -30], [-14, -48], [6, -50], [14, -36], [10, -26]], WALL, 2); ball(4, -40 - (woke ? 5 : 0), 9, SKINS[0], 2.2); face(4, -40 - (woke ? 5 : 0), 0, 0, woke ? 'o' : 'shut'); if (woke) { for (var k = 0; k < 3; k++) { var u = wrap(t * 1.6 + k / 3, 1); ball(-4 - u * 16, -44 - Math.sin(u * 3) * 10, 2, WALL, 1.4); ball(14 + u * 16, -44 - Math.sin(u * 3) * 10, 2, WALL, 1.4); } }
    g.beginPath(); g.moveTo(-27, -32); g.quadraticCurveTo(-27, -62, 0, -60); g.lineTo(-4, -32); g.closePath(); fill(RED); ink(2.4); line([[-14, -57], [-14, -33]], 1.4); g.beginPath(); g.moveTo(-27, -33); g.lineTo(25, -33); g.quadraticCurveTo(24, -12, 0, -12); g.quadraticCurveTo(-26, -12, -27, -33); g.closePath(); fill(MUST); ink(2.6); g.restore();
    if (!woke) { for (var z = 0; z < 2; z++) { var s = wrap(t * .45 + z * .5, 1); g.globalAlpha = 1 - s; text('z', x + 14 + s * 12, FLOOR - 58 - s * 26, 11 + s * 6); g.globalAlpha = 1; } }
  }
  function man(b, v, i) {
    var x = bx(b, i), n = near(b), a = v.fall ? v.dir * (.35 + (1.5 - .35) * Math.min(1, v.fall * v.fall * 7)) : b.ang || 0, dir = a >= 0 ? 1 : -1, sway = !v.fall && Math.abs(a) > .1, k = cl((Math.abs(a) - .07) / .2, 0, 1), lift = v.fall ? 0 : k * 7, down = v.fall > .4;
    g.save(); g.translate(x + dir * 9 * k, FLOOR - (down ? 7 : 0)); g.rotate(a); g.translate(-dir * 9 * k, 0); // turns over the toes or the heels
    var bend = n * 5; [[-7, -1], [7, 1]].forEach(function (f) { var up = (dir > 0) === (f[0] < 0) ? lift : lift * .45, st = f[0] * (1 + n * .7); if (down) up = 8 + Math.sin(t * 14 + f[0]) * 5; limb(f[0] * .7, -52, st, -8 - up, f[1] * -bend, 8, '#6d4630'); g.save(); g.translate(st, -3 - up * .8); g.rotate(dir * lift * .05); blob([[-7, -4], [6, -5], [11, 1], [9, 4], [-7, 4]], INK, 1); g.restore(); });
    blob([[-13, -48], [-14, -72], [-11, -96], [11, -96], [14, -72], [13, -48], [0, -44]], MUST); line([[0, -92], [0, -50]], 1.4); dot(4, -78, 1.5); dot(4, -66, 1.5); poly([[-4, -95], [4, -95], [1, -78], [-2, -78]], RED, 1.6);
    // arms: hang, brace against the push, then wheel
    var sp = t * (13 + n * 9), L = 30; [-1, 1].forEach(function (s, j) { var sx = s * 11, sy = -90, hx, hy; if (down) { hx = sx + s * 24; hy = sy - 16 + Math.sin(t * 11 + j) * 6; } else if (sway || v.fall) { var q = sp + j * Math.PI; hx = sx + s * 9 + Math.cos(q) * L * .85; hy = sy + Math.sin(q) * L; } else { var br = cl(v.brace + n * 1.5, 0, 1); hx = sx + s * (5 + br * 21); hy = sy + 34 - br * 20 + Math.sin(t * 2 + j) * 1.2; } limb(sx, sy, hx, hy, s * (sway ? 3 : -6), 7, MUST); ball(hx, hy, 4.4, SKINS[2], 2);
      if (sway && !down) { g.beginPath(); g.arc(sx + s * 9, sy, L + 7, sp + j * 3.14 - 1.1, sp + j * 3.14 - .35); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(); } });
    var hd = -a * .6; g.translate(0, -108); g.rotate(v.fall ? 0 : hd); ball(0, 0, 14, SKINS[2]); face(0, 1, sway ? -dir : cl((look() - x) / 120, -1, 1), sway ? 1 : .5, down ? 'worry' : v.fall || n > .5 ? 'o' : sway ? 'worry' : 'flat'); blob([[-7, 4], [0, 1], [7, 4], [0, 7]], INK, .5);
    var hat = v.fall ? Math.min(1, v.fall * 2) : 0; g.translate(-dir * hat * 4, -12 - k * 3 - hat * 13); g.rotate(k * dir * -.2 - hat * .5); blob([[-12, 1], [-10, -13], [10, -13], [12, 1]], BROWN); line([[-18, 1], [18, 0]], 4.4); g.restore();
    if (!v.fall && sway) { var hx = x + Math.sin(a) * 108, u = wrap(t * 1.8, 1); ball(hx - dir * (17 + u * 9), FLOOR - 122 + u * 10, 2.2, WALL, 1.5); }
  }
  function look() { for (var i = 0; i < w.bodies.length; i++) { var k = w.bodies[i].kind; if (k !== 'man' && k !== 'sleeper') return bx(w.bodies[i], i); } return 195; }
  var STR = 104;
  function balloon(b, v, i) {
    var x = bx(b, i), a = b.ang || 0, ty = 372, gx = x + Math.sin(.95) * STR + 18, r = 19, hx = x + Math.sin(a) * STR, hy = ty - Math.cos(a) * STR, lit = v.ok, n = near(b), lean = -acc() * 6, touch = b.ok || lit > .5;
    // the girl stands on her seat and stretches
    seat(gx + 34); var bx2 = gx + 36, sy = 296, nx = hx + 10, ny = hy + 8, d = Math.hypot(nx - bx2, ny - sy) || 1, ln = Math.min(d, touch ? 34 : 25), hop = touch ? Math.abs(Math.sin(t * 8)) * 4 : n > .5 ? Math.abs(Math.sin(t * 10)) * 3 : 0;
    if (touch) burst(bx2 + lean, 276 - hop, 24); limb(bx2 - 5, 326, bx2 - 6, 343, 0, 6, SKINS[3]); limb(bx2 + 5, 326, bx2 + 6, 343, 0, 6, SKINS[3]); blob([[bx2 - 15, 332], [bx2 - 7 + lean * .4, 290 - hop], [bx2 + 7 + lean * .4, 290 - hop], [bx2 + 15, 332]], RED);
    var ux = (nx - bx2) / d, uy = (ny - sy) / d; limb(bx2 + 7, 302, bx2 + 20, 318, -4, 5, RED); ball(bx2 + lean - 13, 272 - hop, 6, INK, 1); ball(bx2 + lean + 13, 272 - hop, 6, INK, 1); ball(bx2 + lean, 276 - hop, 13, SKINS[3]); blob([[bx2 + lean - 13, 272 - hop], [bx2 + lean - 8, 261 - hop], [bx2 + lean + 8, 261 - hop], [bx2 + lean + 13, 272 - hop], [bx2 + lean, 267 - hop]], INK, 1); face(bx2 + lean, 278 - hop, cl((hx - bx2) / 60, -1, 1), hy < 280 ? -.5 : .3, touch ? 'smile' : n > .5 ? 'o' : 'flat');
    limb(bx2 - 7, 300 - hop, bx2 - 7 + ux * ln, 300 + uy * ln - hop, 4, 5, RED); ball(bx2 - 7 + ux * (ln + 3), 300 + uy * (ln + 3) - hop, 4, SKINS[3], 2);
    // suitcase and balloon
    poly([[x - 17, FLOOR - 24], [x + 17, FLOOR - 25], [x + 18, FLOOR], [x - 17, FLOOR]], TAN); line([[x - 5, FLOOR - 25], [x - 4, FLOOR - 31], [x + 5, FLOOR - 31], [x + 6, FLOOR - 25]], 2.4); line([[x - 9, FLOOR - 24], [x - 9, FLOOR]], 1.6); line([[x + 10, FLOOR - 24], [x + 10, FLOOR]], 1.6);
    var ex = hx - Math.sin(a) * r * 1.25, ey = hy + Math.cos(a) * r * 1.25; g.beginPath(); g.moveTo(x, ty - 5); g.quadraticCurveTo((x + ex) / 2 - (b.angv || 0) * 7, (ty + ey) / 2 + 4, ex, ey); ink(1.5); g.save(); g.translate(hx, hy); g.rotate(a); blob([[-r, -4], [-r * .85, -r * 1.1], [r * .85, -r * 1.1], [r, -4], [r * .45, r * .95], [0, r * 1.2], [-r * .45, r * .95]], MUST); poly([[0, r * 1.02], [4, r * 1.35], [-4, r * 1.35]], MUST, 1.8); line([[-9, -9], [-6, -14]], 2); g.restore();
  }
  function sleeper(b, v, i) {
    var x = bx(b, i), n = near(b), sd = b.side || 0, gs = typeof b.goal === 'number' ? b.goal : 0, wob = n > .5 ? Math.sin(t * 22) * (n - .5) * .5 : Math.sin(t * 1.6) * .03, a = v.ang + wob, ok = b.ok && sd === gs && sd !== 0, nx = x + gs * 45;
    if (gs) { // the one whose shoulder it should be, patting it
      seat(nx); var pat = ok ? 0 : Math.abs(Math.sin(t * 5)) * 6; limb(nx - 6, 350, nx - 7, 377, 2, 7, INK); limb(nx + 6, 350, nx + 7, 377, -2, 7, INK); if (ok && !b.calm) burst(nx + gs * 4, 290, 22); blob([[nx - 14, 352], [nx - 13, 312], [nx + 13, 312], [nx + 14, 352]], '#a9a05a'); limb(nx + gs * 10, 320, nx - gs * 9, 311 - pat, gs * 13, 6, '#a9a05a'); ball(nx - gs * 9, 310 - pat, 4, SKINS[1], 2); ball(nx + gs * 5, 292, 13, SKINS[1]); blob([[nx + gs * 5 - 14, 293], [nx + gs * 5 - 12, 277], [nx + gs * 5 + 12, 276], [nx + gs * 5 + 14, 292], [nx + gs * 5 + 5, 283]], BROWN, 2); face(nx + gs * 5, 294, -gs, 0, ok ? 'smile' : sd === -gs ? 'worry' : 'flat');
    }
    seat(x); limb(x - 7, 350, x - 12, 377, 2, 7, '#6d4630'); limb(x + 7, 350, x + 12, 377, -2, 7, '#6d4630'); blob([[x - 16, 353], [x - 14, 312], [x + 14, 312], [x + 16, 353], [x, 356]], TAN); limb(x - 12, 320, x - 1, 342, 7, 6, TAN); limb(x + 12, 320, x + 2, 343, -7, 6, TAN);
    g.save(); g.translate(x, 313); g.rotate(a); ball(0, -17, 14, SKINS[0]); face(0, -16, 0, 0, 'shut'); blob([[-14, -20], [-11, -31], [11, -31], [14, -20], [0, -25]], WALL, 2); g.restore(); if (n > .6 && Math.abs(v.ang) < 2) ticks(x + Math.sin(a) * 32, 313 - Math.cos(a) * 34, n);
    var s = wrap(t * .4, 1); g.globalAlpha = 1 - s; text('z', x + Math.sin(a) * 30 + 16 + s * 8, 276 - s * 20, 12 + s * 6); g.globalAlpha = 1;
  }
  function bubble() {
    if (!say || say.t <= 0) return; g.font = '600 14px Rockwell,"Bookman Old Style",Bookman,"DejaVu Serif",Georgia,serif'; var wd = g.measureText(say.s).width / 2 + 11, x = cl(say.x, 24 + wd, 366 - wd), y = say.y || 226; poly([[x - wd, y - 14], [x + wd, y - 15], [x + wd + 1, y + 12], [cl(say.x + 7, x - wd + 14, x + wd - 4), y + 12], [cl(say.x, x - wd + 4, x + wd - 8), y + 23], [cl(say.x - 5, x - wd + 3, x + wd - 14), y + 12], [x - wd, y + 13]], WALL, 2.2); text(say.s, x, y + 4, 14);
  }
  function speak(s, x, d, y) { if (say && say.t > 0 && !d) return; say = { s: s, x: x, t: d || 1.5, y: y }; }
  // ---- road strip, lever, needle
  function strip() {
    var a = 30, b = 352, y = 141, T = left0 || 1, f = function (l) { return b - (b - a) * cl(l / T, -.045, 1.02); }, zx = f(w.zone || 400), nx = f(w.left + glide), i;
    g.fillStyle = MUST; g.fillRect(zx, y - 6, b - zx, 12); line([[a, y], [b, y]], 2.2); line([[zx, y - 7], [zx, y + 7]], 2.2); line([[b, y + 7], [b, y - 13]], 2.6); poly([[b - 9, y - 25], [b + 10, y - 26], [b + 10, y - 12], [b - 9, y - 12]], RED, 2); text('STOP', b + .5, y - 15.5, 6.6, 'center', WALL);
    poly([[nx - 21, y - 13], [nx - 1, y - 13], [nx, y + 3], [nx - 21, y + 3]], RED, 2); ball(nx - 16, y + 4, 2.8, INK, 1); ball(nx - 5, y + 4, 2.8, INK, 1);
    if (w.a < -8 && w.v > 20 && w.state === 'play') { var to = w.left - w.v * w.v / -w.a / 2; ball(f(to), y, 6, to > (w.zone || 400) ? WALL : to < -World.OVER ? RED : '#a9a05a', 2.4); }  // where this much brake would stop the bus
    var T0 = w.time < 60 || w.time - w.t < 15 ? w.time : 0; if (T0) text(Math.max(0, Math.ceil(T0 - w.t)) + ' s left', a, y - 18, 13, 'left', T0 - w.t < 8 ? RED : INK);
  }
  function lever() {
    var l = cl(w.lev || 0, -1, 1), p = pid === null ? 0 : push, a = l * .72; g.globalAlpha = 1;
    line([[LX - THROW - 14, LY + 40], [LX + THROW + 14, LY + 40]], 3); for (var i = -4; i <= 4; i++) line([[LX + i * 22, LY + 35], [LX + i * 22, LY + (i ? 45 : 50)]], i ? 1.6 : 3);
    text('brake', LX - THROW - 52, LY + 45, 17, 'center', l < -.05 ? K.hot : INK); text('gas', LX + THROW + 46, LY + 45, 17, 'center', l > .05 ? K.hot : INK);
    ['orange', 'crate'].forEach(function (k) { if (!w.bodies.some(function (b) { return b.kind === k; })) return; var s = World.ROLL[k].stick;   // from here on it slides
      [World.toLever(s), World.toLever(-s)].forEach(function (z) { z = LX + z * 88; if (k === 'orange') ball(z, LY + 57, 5, ORANGE, 1.8); else poly([[z - 5, LY + 52], [z + 5, LY + 52], [z + 5, LY + 62], [z - 5, LY + 62]], TAN, 1.8); }); });
    if (Math.abs(l) > .03) { g.fillStyle = l > 0 ? MUST : RED; g.fillRect(LX, LY + 30, l * 88, 9); }
    var kx = LX + l * 88, ky = LY - 26 + Math.abs(l) * 10; limb(LX, LY + 38, kx, ky, l * -9, 7, TAN); blob([[LX - 20, LY + 48], [LX - 17, LY + 29], [LX + 17, LY + 29], [LX + 20, LY + 48]], BROWN); ball(kx, ky, pid === null ? 21 : 24, RED, 3.2); line([[kx - 9, ky - 7], [kx - 4, ky - 11]], 2.4);
    if (w.state === 'ready' && !(w.v > 0) && t > .3) { var u = Math.sin(t * 3) * 5; line([[LX + 40 + u, LY - 30], [LX + 72 + u, LY - 30]], 3); line([[LX + 62 + u, LY - 39], [LX + 73 + u, LY - 30], [LX + 62 + u, LY - 21]], 3); }
    var sx = 336, sy = 516, v = cl((w.v || 0) / 400, 0, 1.05), q = Math.PI * (1 + v); g.beginPath(); g.arc(sx, sy, 25, Math.PI, 0); g.closePath(); fill(WALL); ink(2.4); for (i = 0; i < 5; i++) { var z = Math.PI * (1 + i / 4); line([[sx + Math.cos(z) * 20, sy + Math.sin(z) * 20], [sx + Math.cos(z) * 24, sy + Math.sin(z) * 24]], 1.4); } line([[sx, sy - 1], [sx + Math.cos(q) * 18, sy - 1 + Math.sin(q) * 18]], 2.8); g.beginPath(); g.arc(sx, sy, 22, Math.PI * 1.88, 0); g.strokeStyle = RED; g.lineWidth = 5; g.stroke(); text(w.v > 390 ? 'top speed' : 'speed', sx, sy + 15, 12);
  }
  // ---- one picture
  function draw() {
    var r = window.devicePixelRatio || 1; g.setTransform(r * S, 0, 0, r * S, r * ox, r * oy); oxL = -ox / S - 2; ox0 = oxL + cv.width / r / S + 4; street(oxL, ox0);
    g.save(); g.translate(195, 420); g.rotate(-pitch); g.translate(-195, -420 + jolt); busBack();
    if (w.party) Ending.inside(); people.forEach(reach); people.forEach(wanter); var order = { sleeper: 0, balloon: 1, man: 2, pram: 3, crate: 4, orange: 5 }, ix = (w.party ? [] : w.bodies).map(function (b, i) { return i; }).sort(function (a, b) { return order[w.bodies[a].kind] - order[w.bodies[b].kind]; });
    ix.forEach(function (i) { ({ orange: orange, crate: crate, pram: pram, man: man, balloon: balloon, sleeper: sleeper })[w.bodies[i].kind](w.bodies[i], vis[i], i); }); busFront(); bubble(); g.restore(); wheel(82); wheel(306);
    if (brakeDust > .05) for (var i = 0; i < 3; i++) { var u = wrap(t * 2 + i / 3, 1); ball(60 - u * 26, 454 - u * 9, 3 + u * 4, WALL, 1.5); }
    if (w.party) Ending.strip(); else strip(); if (!shown) lever();
  }
  var glide = 0, brakeDust = 0, LOSE = { fell: '"I was still standing up!"', past: '"That was my stop!"', time: '"I am late, late, late!"', baby: '"Who woke the baby?"' };
  var OW = ['Easy!', 'Whoa!', 'I say!', 'Steady on!'], ow = 0;
  function whyText() {
    if (w.party) return Ending.last; if (w.state === 'won') { return ['Everyone got what they wanted.', 'A very good stop.', 'Still standing. Thank you, driver.'][level % 3]; }
    if (w.why !== 'wrong') return LOSE[w.why] || 'Again?';
    var b = w.bodies[w.who] || w.bodies.filter(function (b) { return !b.ok; })[0] || w.bodies[0], at; if (b.kind === 'sleeper') return b.side ? '"He is asleep on the wrong shoulder!"' : '"He is not asleep on my shoulder yet!"'; if (b.kind === 'balloon') return '"I never touched the balloon!"'; if (b.kind === 'pram') return '"The pram is still rolling!"';
    if (Array.isArray(b.goal) && Math.min(Math.abs(b.x - b.goal[0]), Math.abs(b.x - b.goal[1])) < 50) return b.kind === 'crate' ? '"The hen is just out of my reach!"' : '"The orange is just out of my reach!"';
    at = b.x < 90 ? 'at the back' : b.x > 260 ? 'at the front' : 'in the middle'; return b.kind === 'crate' ? '"My hen is still ' + at + '!"' : '"My orange is ' + at + '!"';
  }
  function update(dt) {
    t += dt; quiet += dt; var v0 = w.v; w.lever(pid === null || shown ? 0 : push); w.step(dt);
    if (w.party) { dist = w.dist; if ($('hint').textContent !== w.hint) $('hint').textContent = w.hint; } else dist = left0 - w.left - (w.cut || 0); glide *= Math.exp(-dt * 4); var ta = (w.a || 0) / 250 * .02; pv += ((ta - pitch) * 90 - pv * 9) * dt; pitch += pv * dt; sv += (((w.a || 0) / 520 - strap) * 60 - sv * 4) * dt; strap += sv * dt; jolt = (w.v > 8 ? Math.sin(dist / 19) * .7 * Math.min(1, w.v / 200) : 0) + shake * Math.sin(t * 60) * 2; shake = Math.max(0, shake - dt * 3); brakeDust = w.v > 30 && w.a < -150 ? 1 : Math.max(0, brakeDust - dt * 4);
    w.bodies.forEach(function (b, i) {
      var v = vis[i], x = bx(b, i); if (v.px === null) v.px = x; v.roll += (x - v.px) / (b.kind === 'pram' ? 11 : 11); v.px = x; v.brace += (Math.min(1, Math.abs(w.a || 0) / 130) - v.brace) * Math.min(1, dt * 9); v.ok += ((b.ok ? 1 : 0) - v.ok) * Math.min(1, dt * 8); if (v.fall) v.fall += dt;
      if (b.kind === 'sleeper') { var to = (b.side || 0) * .85 + (b.side ? 0 : cl(b.ang || 0, -.35, .35)); v.ang += (to - v.ang) * Math.min(1, dt * 9); } if (b.kind === 'pram') v.ang += (cl(-(w.a || 0) / 1400, -.12, .12) - v.ang) * Math.min(1, dt * 8);
    });
    people.forEach(function (p) { var ok = p.of.every(function (i) { return w.bodies[i].ok && !w.bodies[i].moving; }); p.lit += ((ok ? 1 : 0) - p.lit) * Math.min(1, dt * 10); if (ok) quiet = Math.min(quiet, 2); });
    var ev = w.events || []; w.events = []; ev.forEach(function (e) {
      var b = w.bodies[e.i], v = vis[e.i], x = b ? bx(b, e.i) : 195, h = cl((e.hit || 60) / 160, .15, 1);
      if (e.e === 'say') speak(e.s, e.x, e.d, 183); else if (e.e === 'door') thump(.35, 120); else if (e.e === 'wall') { thump(h, b && b.kind === 'orange' ? 150 : 80); if (h > .5) shake = h * .6; } else if (e.e === 'sway') { speak(OW[ow++ % 4], x); } else if (e.e === 'slip') { if (b.kind === 'crate') { creak(); speak('Buk-buk?', x, 0, w.party && 183); } } else if (e.e === 'fell') { fall(e.i); } else if (e.e === 'baby') { if (v) v.woke = 1; cry(); speak('WAAAH!', x, 3); } else if (e.e === 'touch') { ding(880); speak('Got it!', x + 118); } else if (e.e === 'ok') ding(660); else if (e.e === 'tip') thump(.2, 200); else if (e.e === 'bell') { glide = w.cut; ding(990); ding(740, .18); speak('Next stop, please!', people.length ? people[0].x : 195, 1.8); } else if (e.e === 'rest' && b) { people.forEach(function (p) { if (p.of.indexOf(e.i) < 0 && b.x >= p.a && b.x <= p.b) speak('That one is not mine!', p.x); }); } else if (e.e === 'won') { ding(660); ding(880, .14); ding(1100, .28); }
    });
    if (w.state === 'lost' && w.why === 'fell') fall(w.who >= 0 ? w.who : w.bodies.findIndex(function (b) { return b.kind === 'man'; })); if (w.state === 'lost' && w.why === 'baby') { var pr = w.bodies.findIndex(function (b) { return b.kind === 'pram'; }); if (pr >= 0) vis[pr].woke = 1; }
    if (w.state === 'play' && quiet > 7 && people.length) { quiet = 0; var p = people[Math.floor(t) % people.length], k = w.bodies[p.of[0]].kind; if (p.lit < .5) speak(k === 'crate' ? 'My hen, please!' : p.of.length > 1 ? 'Both of them!' : 'My orange!', p.x); }
    if (say) say.t -= dt;
    if (w.state === 'won' || w.state === 'lost') { endT += dt; if (endT > 1.2 && !shown) { shown = true; $('msg').textContent = whyText(); $('next').hidden = w.state !== 'won'; $('end').hidden = false; } }
    sound(dt);
  }
  function fall(i) { var v = vis[i]; if (!v || v.fall) return; v.fall = .01; v.dir = (w.bodies[i].ang || 0) >= 0 ? 1 : -1; setTimeout(function () { thump(1, 60); }, 300); }
  // ---- sound, only after a touch
  var A = null, out, hum, hum2, hg, sq, sg, rl, rg, noise;
  function wake() {
    if (A) { if (A.state === 'suspended') A.resume(); return; } var K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { A = new K(); } catch (x) { return; }
    out = A.createGain(); out.gain.value = muted ? 0 : .5; out.connect(A.destination); noise = A.createBuffer(1, A.sampleRate, A.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; hg = A.createGain(); hg.gain.value = 0; hum = A.createOscillator(); hum.type = 'sawtooth'; hum2 = A.createOscillator(); hum2.type = 'triangle'; hum.connect(lp); hum2.connect(lp); lp.connect(hg); hg.connect(out); hum.start(); hum2.start();
    sq = A.createOscillator(); sq.type = 'triangle'; sg = A.createGain(); sg.gain.value = 0; sq.connect(sg); sg.connect(out); sq.start();
    rl = A.createBufferSource(); rl.buffer = noise; rl.loop = true; var bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 2; rg = A.createGain(); rg.gain.value = 0; rl.connect(bp); bp.connect(rg); rg.connect(out); rl.start();
  }
  function sound() {
    if (!A || !w) return; var n = A.currentTime, v = w.v || 0, f = 38 + v * .13 + Math.max(0, w.lev || 0) * 14, over = shown ? .35 : 1, ro = 0; w.bodies.forEach(function (b) { if (b.kind !== 'balloon' && b.kind !== 'man' && b.moving) ro = Math.max(ro, Math.min(1, Math.abs(b.v || 0) / 150)); });
    hum.frequency.setTargetAtTime(f, n, .08); hum2.frequency.setTargetAtTime(f * 1.5, n, .08); hg.gain.setTargetAtTime((.1 + Math.max(0, w.lev || 0) * .1) * over, n, .08); sq.frequency.setTargetAtTime(1250 + v * 1.1 + Math.sin(t * 40) * 25, n, .03); sg.gain.setTargetAtTime(v > 12 && w.a < -90 ? .022 * Math.min(1, -w.a / 220) : 0, n, .05); rg.gain.setTargetAtTime(ro * .35 * over, n, .05);
  }
  function tone(f0, f1, len, vol, type, at) { if (!A) return; var n = A.currentTime + (at || 0), o = A.createOscillator(), k = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + len); k.gain.setValueAtTime(0.0001, n); k.gain.linearRampToValueAtTime(vol, n + .012); k.gain.exponentialRampToValueAtTime(.0008, n + len); o.connect(k); k.connect(out); o.start(n); o.stop(n + len + .03); }
  function thump(h, f) { tone(f * 1.6, f * .6, .16, .5 * h); }
  function ding(f, at) { tone(f, f * .995, .5, .16, 'sine', at); }
  function creak() { tone(190, 330, .12, .07, 'sawtooth'); tone(260, 170, .14, .06, 'sawtooth', .13); }
  function cry() { for (var i = 0; i < 3; i++) tone(620, 380, .38, .1, 'triangle', i * .45); }
  // ---- finger
  function at(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / S, (e.clientY - r.top - oy) / S]; }
  cv.addEventListener('pointerdown', function (e) { wake(); var p = at(e); if (p[1] < 440 || pid !== null || shown) return; pid = e.pointerId; x0 = p[0]; push = 0; try { cv.setPointerCapture(pid); } catch (x) {} e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId === pid) push = cl((at(e)[0] - x0) / THROW, -1, 1); });
  function lift(e) { if (e.pointerId === pid) { pid = null; push = 0; } }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  addEventListener('blur', function () { pid = null; push = 0; });
  $('again').onclick = $('over').onclick = function () { wake(); start(level); }; $('next').onclick = function () { wake(); start(w.party ? 0 : level + 1); };
  $('mute').onclick = function () { muted = !muted; this.textContent = muted ? 'Sound' : 'Mute'; wake(); if (A) out.gain.value = muted ? 0 : .5; };
  document.addEventListener('visibilitychange', function () { if (A) document.hidden ? A.suspend() : A.resume(); });
  function size() {
    var r = window.devicePixelRatio || 1, a = innerWidth, b = innerHeight; cv.width = a * r; cv.height = b * r; cv.style.width = a + 'px'; cv.style.height = b + 'px'; S = Math.min(a / W, b / H); ox = (a - W * S) / 2; oy = (b - H * S) * .6 + 22 * S;
    var Z = Math.max(1, S); $('ui').style.zoom = Z; $('ui').style.width = W * S / Z + 'px'; $('end').style.top = (oy + 484 * S) / Z + 'px'; $('top').style.top = oy > 80 ? 'max(' + ((oy - 22 * S) * .6 / Z) + 'px, env(safe-area-inset-top))' : ''; if (w) draw();
  }
  GAME.pen = { g: g, C: { INK: INK, WALL: WALL, RED: RED, MUST: MUST, TAN: TAN, BROWN: BROWN, GREEN: '#a9a05a', SKINS: SKINS, kerb: DUSK.tan }, ink: ink, blob: blob, poly: poly, ball: ball, line: line, limb: limb, text: text, face: face, seat: seat, stopSign: stopSign,
    orange: orange, crate: crate, pram: pram, sleeper: sleeper, street: function () { street(oxL, ox0); }, vis: function (i) { return vis[i]; }, w: function () { return w; }, t: function () { return t; } }; // for ending.js
  addEventListener('resize', size); start((parseInt(q.get('level'), 10) || 1) - 1); size();
  window.TICK = function (dt) { update(dt); draw(); }; GAME.box = function () { return [ox, oy, S]; };
  if (!TEST) { var last = 0; requestAnimationFrame(function f(n) { var dt = Math.min(.05, (n - last) / 1000 || 0); last = n; update(dt); draw(); requestAnimationFrame(f); }); }
})();
