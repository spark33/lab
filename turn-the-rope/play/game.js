// You Turn the Rope: drawing, finger, sound, level flow. The rules live in world.js.
(function () {
  var $ = function (i) { return document.getElementById(i); }, cv = $('c'), c = cv.getContext('2d'), TAU = Math.PI * 2, RAD = Math.PI / 180;
  var q = new URLSearchParams(location.search), TEST = q.get('test') === '1', LV = World.LEVELS;
  var INK = '#2b2530', CHALK = '#f6eedd', ROPE = '#f0371f', TAR = '#5d5866', TARD = '#46424e', WALL = '#e3bd86', WALLD = '#d2a76d', SKY = '#f6dcae', SKIN = '#f0b893', WOOD = '#c98a4b';
  var COL = { easy: '#3fa277', nervous: '#f3bd31', dreamer: '#5b93d6', stiff: '#a9845c', hopper: '#35b8b4', puffer: '#ec93ab', doubter: '#a37fd0', showoff: '#f6eedd' };
  var RX = 195, RY = 548, RR = 78, BIG = 1.43, RAX = 75, JUMP = 34;
  var W, H, S, ox, oy, D, w, level = 0, vis, dir, dirSet, pid = null, lastA = null, startA = null, touched, clock = 0, hit = null, endT, auto, gv, puffs, marks, flop = 0, droop = 0, finA = 0, shake = 0, trail = [];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function noise(i) { var s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

  // ---- level flow
  function kept() { return w && w.state === 'lost' && w.mid && (w.mid.state === 'on' || w.from0) ? LV[level].mid.at - 1 : 0; } // clean turns a lost go leaves you
  function start(i, from) {
    var all = i === LV.length; level = all ? i : ((i % LV.length) + LV.length) % LV.length; w = all ? Ending.create() : World.create(level, from); GAME.w = w; GAME.level = level; droop = 0; // one past the last level: the ending
    var L = w.level, n = w.skippers.length;
    vis = w.skippers.map(function (s, k) { return { u: n === 1 ? 0.5 : n === 2 ? [0.29, 0.71][k] : 0.2 + 0.6 * k / (n - 1), bend: 0, look: 0, h: 0, puff: 0, ph: k * 1.9, mark: null }; }); if (all) w.skippers.forEach(function (s, k) { vis[k].u = s.o.u; });
    dir = 1; dirSet = false; pid = null; lastA = startA = null; touched = false; hit = null; endT = 0; auto = null; puffs = []; flop = 0; finA = 0; trail = []; gv = { x: -0.25, side: 1, on: false, walk: 0 };
    $('name').textContent = (all ? '' : (level + 1) + '. ') + L.name.charAt(0).toUpperCase() + L.name.slice(1); $('first').hidden = true; $('hint').textContent = L.hint || ''; $('end').hidden = true;
  }
  var GAME = window.GAME = { start: start, level: 0, w: null };
  $('next').onclick = function () { wake(); start(level + 1); }; $('again').onclick = function () { wake(); start(level, kept()); }; $('over').onclick = function () { wake(); start(level); }; $('first').onclick = function () { wake(); start(0); };

  function size() {
    var iw = innerWidth, ih = innerHeight; W = Math.min(iw, Math.max(320, ih * 0.68)); if (iw < 520) W = iw; H = ih; D = Math.min(3, devicePixelRatio || 1);
    S = Math.min(W / 390, H / 664); ox = (W - 390 * S) / 2; oy = (H - 664 * S) * 0.6;
    $('stage').style.width = W + 'px'; $('stage').style.left = Math.floor((iw - W) / 2) + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    $('end').style.top = (oy + 492 * S) + 'px';
  }
  addEventListener('resize', function () { size(); draw(); });

  // ---- finger: only its angle round the ring centre counts
  function raw(e) { var r = cv.getBoundingClientRect(), x = (e.clientX - r.left - ox) / S - RX, y = (e.clientY - r.top - oy) / S - RY; return { a: Math.atan2(-x, y) / RAD, y: y + RY, r: Math.hypot(x, y) }; } // clockwise from the bottom
  function wrap(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  function give(a) { finA = a; w.finger(((dir * a) % 360 + 360) % 360); }
  cv.addEventListener('pointerdown', function (e) {
    wake(); e.preventDefault(); if (pid !== null || !$('end').hidden || w.state === 'won' || w.state === 'lost') return; var p = raw(e); if (p.y < 430) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} startA = lastA = p.a; finA = p.a; if (dirSet) give(p.a);
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid) return; var p = raw(e); if (p.r < 12) return; lastA = p.a; finA = p.a;
    if (!dirSet) { var d = wrap(p.a - startA); if (Math.abs(d) < 5) return; dir = d > 0 ? 1 : -1; dirSet = true; touched = true; }
    give(p.a);
  });
  function lift(e) { if (e.pointerId !== pid) return; pid = null; w.finger(null); }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  ['contextmenu', 'selectstart', 'gesturestart', 'dragstart'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
  cv.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // ---- sound, from the first touch
  var A = null, out, nb, wg, wf, mute = false;
  $('mute').onclick = function () { mute = !mute; this.textContent = mute ? 'Unmute' : 'Mute'; wake(); if (out) out.gain.value = mute ? 0 : 0.5; };
  function wake() {
    if (A) { if (A.state === 'suspended') A.resume(); return; } var K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    try { A = new K(); } catch (e) { return; } out = A.createGain(); out.gain.value = mute ? 0 : 0.5; out.connect(A.destination);
    nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = A.createBufferSource(); s.buffer = nb; s.loop = true; wf = A.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = 1.6; wg = A.createGain(); wg.gain.value = 0; s.connect(wf); wf.connect(wg); wg.connect(out); s.start();
  }
  function tone(f, t, len, vol, type, f2) { if (!A) return; var n = A.currentTime + t, o = A.createOscillator(), v = A.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + len); v.gain.setValueAtTime(0.0001, n); v.gain.linearRampToValueAtTime(vol, n + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, n + len); o.connect(v); v.connect(out); o.start(n); o.stop(n + len + 0.02); }
  function burst(f, t, len, vol, type) { if (!A) return; var n = A.currentTime + t, s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = nb; b.type = type || 'bandpass'; b.frequency.value = f; v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(0.0001, n + len); s.connect(b); b.connect(v); v.connect(out); s.start(n, Math.random()); s.stop(n + len + 0.02); }
  function honk(t) { tone(330, t, 0.16, 0.16, 'sawtooth', 250); tone(495, t, 0.14, 0.08, 'square', 370); }
  function slap() { burst(1900, 0, 0.07, 0.8); burst(300, 0, 0.09, 0.6, 'lowpass'); }

  function on(e) {
    if (e.e === 'cue') { vis[e.i].mark = w.skippers[e.i].decided; vis[e.i].markT = 0; }
    if (e.e === 'slap') { slap(); shake = 0.12; }
    if (e.e === 'clean' && w.party) tone([392, 440, 494, 587, 659, 587, 494, 440][(w.clean - 1) % 8], 0.02, 0.22, 0.08);
    else if (e.e === 'clean') tone([392, 440, 494, 587, 659, 784, 880][Math.min(6, w.clean - 1)] || 392, 0.02, 0.22, 0.1);
    if (e.e === 'trip') { hit = { i: e.i, why: e.why, say: e.say, free: e.free, t: 0, gx: gooseX() }; if (e.why === 'goose') gv.run = true; burst(500, 0, 0.12, 0.7, 'lowpass'); tone(240, 0.05, 0.3, 0.14, 'triangle', 130); if (e.why === 'goose') { honk(0.05); honk(0.3); } }
    if (e.e === 'flop') { flop = 1; hit = { i: -1, why: 'flop', t: 0 }; tone(260, 0, 0.5, 0.1, 'triangle', 150); tone(210, 0.04, 0.5, 0.1, 'triangle', 125); }
    if (e.e === 'goose' || e.e === 'join' && e.kind === 'goose') { honk(0); honk(0.24); }
    if (e.e === 'all') { $('name').textContent = 'Everybody and the goose.'; $('hint').textContent = 'Turn all you like.'; $('first').hidden = false; [523, 659, 784].forEach(function (f, i) { tone(f, 0.15 + i * 0.13, 0.4, 0.1); }); }
    if (e.e === 'gooseGone') honk(0.1);
    if (e.e === 'sign' && e.kind === 'bird') [0.1, 0.24, 0.38].forEach(function (t) { tone(2100, t, 0.07, 0.05, 'sine', 2700); });
    if (e.e === 'change') { tone(587, 0.12, 0.18, 0.08); tone(880, 0.24, 0.3, 0.08); }
    if (e.e === 'won') { auto = { phi: 360, v: 330 }; endT = 0; [523, 659, 784].forEach(function (f, i) { tone(f, 0.15 + i * 0.13, 0.4, 0.1); }); }
    if (e.e === 'lost') { endT = 0; [0.5, 0.68, 0.86, 1.04].forEach(function (t) { tone(1320, t, 0.35, 0.1, 'sine'); tone(1980, t, 0.2, 0.05, 'sine'); }); }
  }

  function tick(dt) {
    clock += dt; w.step(dt); var ev = w.events.splice(0); ev.forEach(on);
    if (hit) { hit.t += dt; if (w.state === 'play' || w.state === 'ready') { hit = null; flop = 0; } }
    shake = Math.max(0, shake - dt);
    if (auto) { auto.phi -= auto.v * dt; if (auto.phi <= 0) { auto.phi += 360; slap(); } }
    w.skippers.forEach(function (s, i) {
      var v = vis[i], b = 0, h = s.h || 0, st = s.state, bh = mid('bird', 'on') && s.kind === 'nervous', hands = mid('hands', 'on'), deep = bh ? 1.05 : hands ? 0.8 : s.kind === 'showoff' ? (s.next === 'big' ? 1.15 : 0.45) : s.kind === 'stiff' ? 0.6 : 0.8;
      if (auto) { var tt = ((180 - auto.phi) / 330); tt = auto.phi < 90 || auto.phi > 300 ? (auto.phi < 90 ? (90 - auto.phi) : 90 + 360 - auto.phi) / 150 : -1; h = tt >= 0 ? 4 * tt * (1 - tt) : 0; st = tt >= 0 ? 'air' : auto.phi < 150 ? 'windup' : 'stand'; b = st === 'windup' ? 0.7 : 0; v.bend += (b - v.bend) * Math.min(1, dt * 18); }
      else { if (st === 'windup') b = deep * ease(s.t / (bh || hands ? s.T * 0.9 : Math.min(0.22, Math.max(0.05, s.T * 0.8)))); else if (st === 'land') b = 0.55 * (1 - ease(s.t / Math.max(0.08, s.T || 0.15))); v.bend += (b - v.bend) * Math.min(1, dt * (st === 'windup' ? 60 : 24)); }
      if (v.st === 'air' && st !== 'air' && st !== 'caught') { burst(130, 0, 0.13, w.party ? 0.3 : 0.9, 'lowpass'); v.puff = 0; }
      v.st = st; v.h = h; if (hands) v.u += ([0.37, 0.59][i] - v.u) * Math.min(1, dt * 6); if (v.markT !== undefined) v.markT += dt;
      if (s.kind === 'puffer' && !w.mid && !auto && st !== 'air' && st !== 'wait') { v.puff -= dt; if (v.puff < 0) { v.puff = mix(0.8, 0.4, s.tired || 0); puffs.push({ i: i, t: 0 }); } }
      v.mark = s.decided;
    });
    puffs = puffs.filter(function (p) { p.t += dt; return p.t < 1; });
    if (w.party) { var slow = w.f != null && w.phi > 130 && w.phi < 230 && Math.abs(w.speed) < 100; droop += ((slow ? 1 : 0) - droop) * Math.min(1, dt * (slow ? 9 : 16)); }
    if (w.goose) {
      var g = w.goose, go = g.state === 'crossing'; if (gv.on && gv.x >= 1 && !go) { gv.on = false; gv.side = -gv.side; } if (!gv.on) { gv.on = true; gv.x = -0.16; }
      if (go) gv.x = Math.max(gv.x, g.x); else if (!hit && gv.x < 0) gv.x = Math.min(0, gv.x + dt * 0.35); else if (!hit && gv.x > 0) gv.x = Math.max(0, gv.x - dt * 0.9);
      if (go || (!hit && gv.x !== 0)) gv.walk += dt * 11;
    }
    else if (gv.on) { gv.x += dt * (gv.run ? 1.1 : 0.6); gv.walk += dt * (gv.run ? 26 : 11); if (gv.x > 1.25) { gv.on = gv.run = false; gv.side = -gv.side; } }
    if (A && wg) { var sp = auto ? 330 : Math.abs(w.speed || 0), moving = auto || w.state === 'play' || w.state === 'ready'; wg.gain.setTargetAtTime(moving ? clamp(sp / 900, 0, 1) * (0.45 + 0.35 * Math.cos((auto ? auto.phi : w.phi) * RAD)) : 0, A.currentTime, 0.03); wf.frequency.setTargetAtTime(260 + sp * 1.5, A.currentTime, 0.04); }
    if (w.state === 'won' || w.state === 'lost') { endT += dt; if (endT > (w.state === 'won' ? 1.8 : 1.3) && $('end').hidden) finish(); }
  }
  function finish() {
    var won = w.state === 'won', last = level === LV.length - 1; pid = null; $('end').hidden = false; $('next').hidden = !won; $('again').className = won ? '' : 'alone';
    $('next').textContent = 'Next'; $('msg').textContent = won ? (last ? 'Six clean turns. Now everybody.' : (LV[level].need === 7 ? 'Seven' : 'Six') + ' clean turns.') : kept() ? 'Three trips. You keep ' + ['', 'one turn', 'two turns', 'three turns'][kept()] + '.' : 'Three trips. There goes the bell.';
  }

  // ---- places: u runs along the rope from your hand (0) to the lamp post (1)
  function at(u) { return { x: mix(42, 366, u), y: mix(440, 280, u), s: (w.party ? 1.08 : BIG) * mix(1.16, 0.68, u) }; }
  function spot(i, s) { // in the ending the others wait by the wall and run in
    var p = at(s.o.u), k = ease(s.walk), a = { x: 156 - (i - 2) * 23, y: 273 + i % 2 * 4, s: 0.56 }; return { x: mix(a.x, p.x, k), y: mix(a.y, p.y, k), s: mix(a.s, p.s, k) };
  }
  function theta() { if (auto) return 360 - auto.phi; return hit && !flop ? 0 : 360 - w.phi; }
  function ropeAt(u, th) {
    var p = at(u), f = 1 - Math.pow(Math.abs(2 * u - 1), w.party ? 14 : 4), a = th * RAD, r = RAX * p.s;
    var sag = droop > 0.02; if (flop && hit || sag) { var k = sag ? droop : ease(hit.t / 0.18), top = 0; vis.forEach(function (v, i) { if (sag && w.skippers[i].walk < 1) return; var d = Math.abs(u - v.u); top = Math.max(top, (tall(i) + 1) * (1 - Math.pow(Math.min(1, d / 0.32), 1.6) * 0.55)); }); if (f < 0.75) top = mix(RAX, top, f / 0.75); if (sag) return { x: p.x - dir * Math.sin(a) * r * f * (1 - k), y: mix(p.y - r + Math.cos(a) * r * f, p.y - top * p.s, k) }; return { x: p.x + Math.sin(u * 23) * 3, y: p.y - mix(RAX * 2, top, k) * p.s }; }
    return { x: p.x - dir * Math.sin(a) * r * f, y: p.y - r + Math.cos(a) * r * f + (f > 0.8 ? -1 : 0) };
  }
  function mid(k, st) { return !!w.mid && w.mid.kind === k && w.mid.state === st; }
  function tall(i) { return w.skippers[i].kind === 'nervous' && mid('bird', 'on') ? 138 : w.party && w.skippers[i].kind === 'nervous' ? 110 : w.skippers[i].kind === 'hopper' ? 80 : w.skippers[i].kind === 'puffer' ? 84 : 101; }
  function rope(u0, u1, th, width, col) { c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); var n = Math.max(3, Math.round(Math.abs(u1 - u0) * 40)); for (var i = 0; i <= n; i++) { var p = ropeAt(mix(u0, u1, i / n), th); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.stroke(); }

  // ---- cut paper
  function poly(k, P, col, seed, j) { j = j === undefined ? 0.9 : j; k.fillStyle = col; k.beginPath(); P.forEach(function (p, i) { var x = p[0] + (noise(seed + i) - 0.5) * 2 * j, y = p[1] + (noise(seed + i + 50) - 0.5) * 2 * j; if (i) k.lineTo(x, y); else k.moveTo(x, y); }); k.closePath(); k.fill(); }
  function blob(k, x, y, a, b, col, seed) { var P = [], n = a > 9 ? 15 : 10; for (var i = 0; i < n; i++) { var t = i / n * TAU, r = 1 + (noise(seed + i) - 0.5) * 0.09; P.push([x + Math.cos(t) * a * r, y + Math.sin(t) * b * r]); } poly(k, P, col, seed, 0); }
  function limb(P, wd, col) { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.stroke(); }
  function chalk(P, wd, a) { c.globalAlpha = a === undefined ? 1 : a; limb(P, wd, CHALK); c.globalAlpha = 1; }

  function person(i) {
    var s = w.skippers[i], v = vis[i], K = s.kind, p = w.party ? spot(i, s) : at(v.u), z = p.s * (K === 'hopper' ? 0.8 : 1), st = v.st || s.state, run = st === 'walk', happy = !!auto || !!w.party && (st === 'air' || run), calm = (st === 'stand' || st === 'wait') && !happy, t = clock + v.ph, col = COL[K], sd = i * 100 + K.length * 7;
    var caught = hit && hit.i === i, wind = K === 'puffer' && mid('wind', 'on'), breath = K === 'puffer' && mid('wind', 'sign') && !happy, onHead = K === 'nervous' && mid('bird', 'on'), hands = mid('hands', 'on'), reach = mid('hands', 'sign') && !happy, big = K === 'showoff' && s.next === 'big' && (st === 'stand' || st === 'land') && !hit && !happy, sw = 0, bend = v.bend, h = v.h, air = st === 'air', tuck = air ? Math.min(1, h * 1.6) : 0, up = 0, lean = 0, sink = 0, shUp = 0, toe = 0;
    if (K === 'hopper' && calm && !hit && !hands) up = Math.abs(Math.sin(t * 7)) * 5; if (K === 'nervous' && calm && !onHead) { toe = 9; shUp = 6; lean = Math.sin(t * 31) * 0.5; } if (K === 'easy' && calm) lean = Math.sin(t * 1.7) * 2;
    if (K === 'puffer' && !happy && !air && !w.mid) { bend = Math.max(bend, 0.3); sink = 15 + (s.tired || 0) * 5 + Math.sin(t * 5) * 1.6; } if (K === 'stiff') { lean = -4; sink = 2; } if (caught) lean = Math.sin(hit.t * 16) * 5 * Math.max(0, 1 - hit.t);
    if (big) { lean = -2; shUp = 3; } if (wind && calm && !hit) up = Math.abs(Math.sin(t * 9)) * 7; if (K === 'nervous' && calm && mid('bird', 'sign')) bend = Math.max(bend, 0.35);
    if (breath && !caught) { sw = ease(1 - (s.tired || 0)); if (!s.tired && calm) up = Math.abs(Math.sin(t * 7)) * 4; shUp = sw * 6; } // one huge breath in, over and over
    if (run) up = Math.abs(Math.sin(s.walk * 9)) * 7;
    // the shadow stays on the ground and shrinks
    var hp = h * JUMP * (K === 'showoff' && s.next !== 'big' && !happy ? 0.8 : 1) + up; c.save(); c.translate(p.x, p.y); c.scale(z, z); c.fillStyle = TARD; c.globalAlpha = 1; var sd0 = 25 * (1 - clamp(hp / JUMP, 0, 1) * 0.55); c.beginPath(); c.ellipse(0, 0, sd0, sd0 * 0.27, 0, 0, TAU); c.fill();
    c.translate(0, -hp); if (wind) c.scale(1 + bend * 0.12 - h * 0.05, 1 - bend * 0.07 + h * 0.07); var hy = -42 + bend * 19 - toe + 0, fy = -tuck * 7, sh = hy - 30 + sink + bend * 3, hx = lean * 1.3, sx = lean;
    var trousers = { easy: SKIN, nervous: '#3c4d6b', dreamer: '#38405c', stiff: '#4a4038', hopper: SKIN, puffer: '#7b3f58', doubter: '#40385a', showoff: '#33303c' }[K];
    // legs and shoes
    var out1 = K === 'doubter' && calm ? (Math.sin(t * 2.6) > -0.2 ? ease(Math.sin(t * 2.6) * 1.5 + 0.3) : 0) : 0;
    [-1, 1].forEach(function (k) { var fx = k * 9 + (k > 0 ? out1 * 14 : 0), f = fy - (k > 0 ? Math.sin(out1 * Math.PI) * 3 : 0); limb([[k * 5.5, hy], [k * (8 + bend * 9 + tuck * 5) + (k > 0 ? out1 * 6 : 0), (hy + f) / 2 - 2], [fx, f - 5 - toe]], 8, trousers); if (K === 'hopper' || K === 'easy') limb([[fx, f - 9], [fx, f - 5]], 8, CHALK);
      if (toe) { limb([[fx, f - 15], [fx, f - 9]], 6, SKIN); poly(c, [[fx - 4 - k * 1.5, f - 13], [fx - k * 1.5, f - 9], [fx + 5, f - 8], [fx + 5, f], [fx - 5, f], [fx - 5, f - 8]], INK, sd + k, 0.2); } else poly(c, [[fx - 5 - (k < 0 ? 4 : 0), f], [fx - 5, f - 7], [fx + 5, f - 7], [fx + 5 + (k > 0 ? 4 : 0), f]], INK, sd + k, 0.4); });
    // back arm first for grandpa and the dreamer
    var hand = function (x, y) { blob(c, x, y, 4, 4, SKIN, sd); }, sl = col, L, R, SY = sh + 5 - shUp;
    if (w.party && (air || run)) { L = [[-17, SY + 9], [-22, SY + 2 - h * 6]]; R = [[17, SY + 9], [22, SY + 2 - h * 6]]; }
    else if (happy || air) { L = [[-20, SY + (air ? 0 : 10)], [-25, SY - (air ? 13 : -18)]]; R = [[20, L[0][1]], [25, L[1][1]]]; }
    else if (st === 'windup' || bend > 0.4 && K !== 'puffer') { L = [[-20, SY + 9], [-25, SY + 22]]; R = [[20, SY + 9], [25, SY + 22]]; }
    else if (K === 'nervous') { L = [[-17, SY + 13], [-5, SY + 5]]; R = [[17, SY + 13], [5, SY + 5]]; }
    else if (K === 'dreamer') { L = [[-19, SY + 13], [-8, SY + 25]]; R = [[19, SY + 13], [8, SY + 25]]; }
    else if (K === 'puffer') { L = [[-21, SY + 9], [-12, hy + 17]]; R = [[21, SY + 9], [12, hy + 17]]; }
    else if (K === 'showoff') { L = [[-24, SY + 9], [-12, hy - 1]]; R = [[24, SY + 9], [12, hy - 1]]; }
    else if (K === 'doubter') { L = [[-19, SY + 13], [-16, SY + 26]]; R = [[21, SY + 8], [21, SY - 8]]; }
    else { L = [[-17, SY + 13], [-16, SY + 27]]; R = [[17, SY + 13], [16, SY + 27]]; }
    if (K === 'stiff' && !air && !happy) R = [[24, SY + 13], [10, hy - 4]];
    if (wind && calm) { L = [[-22, SY + 7], [-25, SY - 8]]; R = [[22, SY + 7], [25, SY - 8]]; }
    if (breath) { L = [[-21 - sw * 8, SY + 11], [-19 - sw * 11, SY + 25 - sw * 5]]; R = [[21 + sw * 8, SY + 11], [19 + sw * 11, SY + 25 - sw * 5]]; }
    if (onHead && !happy) { L = [[-21, SY + 7], [-32, SY + 9]]; R = [[21, SY + 7], [32, SY + 9]]; }
    if (big) { L = [[-25, SY + 9], [-12, hy - 1]]; R = [[20, SY - 17], [25, SY - 40 + Math.sin(t * 9) * 1.5]]; }
    if (caught) { L = [[-22, SY + 2], [-29, SY - 12]]; R = [[22, SY + 2], [29, SY - 12]]; }
    if (reach && K === 'hopper' && !caught) L = [[-20, SY - 14], [-27 + Math.sin(t * 9) * 3, SY - 36]];
    if (hands) { var M = held(), mx = (M.x - p.x) / z, my = (M.y - p.y) / z + hp; if (K === 'stiff') R = [[(11 + mx) / 2, (SY + my) / 2 + 3], [mx, my]]; else L = [[(mx - 11) / 2, (SY + my) / 2 + 3], [mx, my]]; }
    var behind = K === 'dreamer' && calm, dr = function (k, a) { limb([[k * 11 + sx, SY], a[0], a[1]], 7, K === 'showoff' ? '#33303c' : sl); hand(a[1][0], a[1][1]); };
    if (behind) { dr(-1, L); dr(1, R); } if (K === 'stiff' && !air && !happy) dr(1, R);
    if (big) limb([R[1], [R[1][0] + 1.5, R[1][1] - 11]], 3.4, SKIN); // one finger at the sky
    // body
    if (K === 'easy') poly(c, [[-11 + sx, sh], [11 + sx, sh], [11, hy - 6], [19, hy + 11], [-19, hy + 11], [-11, hy - 6]], col, sd, 0.8);
    else if (breath || big) { var cw = big ? 5 : sw * 9; poly(c, [[-13 + sx, sh + 1 - shUp], [-6 + sx, sh - 2], [6 + sx, sh - 2], [13 + sx, sh + 1 - shUp], [14 + cw, mix(sh, hy, 0.4)], [12 + cw * 0.3, hy + 3], [-12 - cw * 0.3, hy + 3], [-14 - cw, mix(sh, hy, 0.4)]], col, sd, 0.8); }
    else poly(c, [[-13 + sx, sh + 1 - shUp], [-6 + sx, sh - 2], [6 + sx, sh - 2], [13 + sx, sh + 1 - shUp], [12, hy + 3], [-12, hy + 3]], col, sd, 0.8);
    if (K === 'hopper') poly(c, [[-12, hy - 5], [12, hy - 5], [15, hy + 9], [1, hy + 9], [0, hy + 4], [-1, hy + 9], [-15, hy + 9]], '#5c4636', sd + 3, 0.5);
    if (K === 'showoff') [0.25, 0.6].forEach(function (f) { limb([[-10, mix(sh, hy, f)], [10, mix(sh, hy, f)]], 4, '#33303c'); });
    if (K === 'stiff') { limb([[sx, sh + 2], [0, hy + 1]], 1.6, INK); blob(c, 4, mix(sh, hy, 0.45), 1.4, 1.4, INK, 1); blob(c, 3.5, mix(sh, hy, 0.75), 1.4, 1.4, INK, 2); }
    if (!behind) { dr(-1, L); if (!(K === 'stiff' && !air && !happy)) dr(1, R); }
    // head
    if (onHead && !happy) limb([[0, sh - 6], [0, sh + 1]], 8, SKIN);
    var hY = sh - 14 - (onHead && !happy ? 5 : 0) - sw * 2, r = K === 'hopper' ? 15 : 13.5, lx = 0, ly = 0; var tilt = 0; if (K === 'dreamer' && !hit && !happy) { lx = 1.3; ly = -1.7; hx += 2; tilt = 0.16; if (w.mid) { var B = birdAt(); lx = clamp((B.x - p.x) / 60, -1.1, 1.1); ly = mid('bird', 'on') ? -0.2 : -1.7; tilt = lx * 0.15; hx += lx * 2 - 2; } }
    if (K === 'nervous' && w.mid && w.mid.kind === 'bird') { ly = -1.8; if (!onHead) lx = clamp((birdAt().x - p.x) / 70, -1, 1); }
    if (reach) { lx = K === 'stiff' ? 1.3 : -1.1; ly = K === 'stiff' ? 1 : -1.2; tilt = K === 'stiff' ? 0.2 : -0.14; if (K === 'stiff') { hx += 4; } } if (breath) { ly = -0.8; tilt = -0.1 * sw; }
    if (hit && hit.i >= 0 && !caught) { lx = vis[hit.i].u < v.u ? -1 : 1; ly = 0.4; } if (caught) ly = 1; if (hit && hit.i === 'goose') lx = -1;
    c.save(); c.translate(hx, hY); if (tilt) c.rotate(tilt);
    if (K === 'easy') { var sway = Math.sin(t * 1.7) * 2 - h * 6; poly(c, [[-9, -9], [-22, -9 + sway], [-26, 5 + sway], [-19, 9 + sway], [-14, -1]], '#7a3d22', sd, 0.8); } if (K === 'doubter') poly(c, [[-15, -8], [15, -8], [19, 13], [9, 11], [-9, 11], [-19, 13]], '#352a26', sd, 0.6);
    blob(c, 0, 0, r, r, SKIN, sd + 9);
    if (K === 'easy') poly(c, [[-14, -1], [-13, -11], [-5, -16], [6, -16], [13, -10], [14, -2], [6, -8], [-6, -8]], '#7a3d22', sd, 0.6);
    if (K === 'nervous') poly(c, [[-14, -2], [-15, -12], [-10, -13], [-9, -20], [-3, -15], [2, -22], [5, -15], [12, -18], [12, -11], [15, -3], [9, -8], [-8, -8]], '#352a26', sd, 0.5);
    if (K === 'dreamer') poly(c, [[-15, 7], [-15, -8], [-7, -16], [6, -16], [14, -8], [14, 0], [8, -8], [-7, -6], [-10, 8]], '#e0a44a', sd, 0.6);
    if (K === 'stiff') { poly(c, [[-14, 2], [-15, -5], [-10, -5], [-11, 3]], '#efe7da', sd); poly(c, [[14, 2], [15, -5], [10, -5], [11, 3]], '#efe7da', sd); poly(c, [[-15, -5], [-13, -14], [0, -18], [13, -14], [15, -5], [19, -3], [-13, -4]], '#5b5348', sd, 0.5); }
    if (K === 'hopper') poly(c, [[-15, -4], [-14, -13], [-4, -18], [8, -17], [15, -10], [15, -3], [5, -8], [2, -5], [-4, -9]], '#b5552c', sd, 0.7);
    if (K === 'puffer') { blob(c, 0, -15, 7, 6, '#4a2c22', sd); poly(c, [[-14, -2], [-12, -12], [0, -16], [12, -12], [14, -2], [0, -9]], '#4a2c22', sd, 0.6); }
    if (K === 'doubter') poly(c, [[-14, 0], [-13, -11], [0, -16], [13, -11], [14, 0], [9, -6], [-9, -6]], '#352a26', sd, 0.5);
    if (K === 'showoff') { poly(c, [[-14, -5], [-12, -14], [0, -19], [14, -16], [14, -5]], '#2f2622', sd, 0.6); limb([[-13, -6], [13, -6]], 3.6, '#5b93d6'); }
    // face
    var ey = 0.5 + ly * 2, wide = K === 'nervous' || caught || (air && !happy && K !== 'showoff'); if (happy) { [-5, 5].forEach(function (x) { c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(x, 1.5, 2.6, Math.PI + 0.2, -0.2); c.stroke(); }); }
    else [-5, 5].forEach(function (x) { if (wide) { blob(c, x + lx, ey, 4, 4.6, '#fffaf0', 5); blob(c, x + lx * 2.6, ey + ly, 1.6, 1.8, INK, 6); } else blob(c, x + lx * 3.4, ey, 1.9, 2.2, INK, 6); });
    if (breath) [-1, 1].forEach(function (k) { blob(c, k * 10.5, 5.5, 4 + sw * 2.5, 3.6 + sw * 2, '#e8866f', 3); }); else if (K === 'puffer' && !wind || happy) { blob(c, -9, 6, 3.4, 2.6, '#d94f45', 3); blob(c, 9, 6, 3.4, 2.6, '#d94f45', 4); }
    if (K === 'stiff') poly(c, [[-7, 8], [-3, 4.5], [0, 5.5], [3, 4.5], [7, 8], [0, 7.5]], '#efe7da', sd, 0.3);
    else if (happy || wind && !caught && !flop) { c.fillStyle = INK; c.beginPath(); c.arc(0, 5, 4, 0, Math.PI); c.fill(); }
    else if (caught || flop || K === 'puffer') blob(c, lx * 2, 8, 2.4, 2.6, INK, 8);
    else if (K === 'nervous') limb([[-3, 8], [-1, 7], [1, 8.4], [3, 7.4]], 1.4, INK);
    else if (K === 'doubter') limb([[-2, 8], [3, 6.8]], 1.6, INK);
    else { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(lx * 3, 4, 3.6, 0.35, Math.PI - 0.35); c.stroke(); }
    c.restore();
    if (K === 'doubter' && !happy && !caught && !air) { var n = Math.min(2, s.looks || 0); for (var f = 0; f < n; f++) limb([[20 + f * 3.5, SY - 10], [19 + f * 6, SY - 19]], 2.8, SKIN); }
    if (breath && s.tired > 0 && !air) [-0.5, 0, 0.5].forEach(function (a, k) { var q = 46 - ((clock * 1.6 + k * 0.33) % 1) * 22; limb([[hx + Math.cos(a) * q, hY + 7 + Math.sin(a) * q], [hx + Math.cos(a) * (q - 9), hY + 7 + Math.sin(a) * (q - 9)]], 2.8, CHALK); });
    if (onHead) birdie(hx, hY - 27 - (caught ? 9 : 0), 0.8, 1, !!caught);
    if (caught) { c.lineWidth = 3.4; c.strokeStyle = ROPE; [-6, -10].forEach(function (y, k) { c.beginPath(); c.ellipse(0, y, 16 - k * 2, 3.6, k ? 0.08 : -0.06, 0, TAU); c.stroke(); }); }
    c.restore();
    puffs.forEach(function (f) { if (f.i !== i) return; var a = f.t; c.globalAlpha = 1 - a * a * a; blob(c, p.x + (21 + a * 20) * z, p.y - (56 + a * 12) * z, (3.5 + a * 6) * z, (3 + a * 4.5) * z, CHALK, 12); c.globalAlpha = 1; });
  }
  // where grandpa's and Tom's hands meet
  function held() { var x = 0, y = 0; vis.forEach(function (v, i) { var p = at(v.u), z = p.s * (w.skippers[i].kind === 'hopper' ? 0.8 : 1); x += p.x / 2 + (i ? -3 : 3); y += (p.y - (v.h * JUMP + 53 - v.bend * 22) * z) / 2; }); return { x: x, y: y }; }
  // the doubter's two looks, over the rope: empty, then filled
  function looks() {
    w.skippers.forEach(function (s, i) { if (s.kind !== 'doubter' || auto || w.party) return; var p = at(vis[i].u), n = s.jumped ? 2 : s.looks || 0;
      for (var m = 0; m < 2; m++) { var X = p.x + (34 + m * 16) * p.s, P = [[X + 1, p.y - 22 * p.s], [X - 1, p.y + 2]]; limb(P, 13 * p.s, INK); limb(P, 9.5 * p.s, COL.doubter); if (m >= n) limb(P, 6.2 * p.s, TARD); } });
  }
  function watchThis() {
    w.skippers.forEach(function (s, i) { if (s.kind !== 'showoff' || s.next !== 'big' || hit || auto || s.state !== 'stand' && s.state !== 'land') return; var p = at(vis[i].u), fs = Math.max(15, 13 / S), x, y = p.y - 128 * p.s, bh = fs + 14, bw;
      c.font = '600 ' + fs + 'px "Trebuchet MS","Gill Sans",Verdana,sans-serif'; bw = c.measureText('Watch this!').width + 20; x = p.x - 22 * p.s - bw; poly(c, [[x, y + 2], [x + bw, y], [x + bw - 1, y + bh - 6], [x + bw + 10, y + bh + 9], [x + bw - 16, y + bh], [x + 2, y + bh]], '#fffaf0', 77, 0.6); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Watch this!', x + bw / 2, y + bh / 2 + 1); });
  }

  function gooseX() { return gv.side > 0 ? mix(352, -10, gv.x) : mix(38, 400, gv.x); }
  function goose() {
    if (!gv.on && !w.party) return; var sd = gv.side, x = gooseX(), y = 412, st = Math.sin(gv.walk), z = 1.05, hitG = hit && hit.why === 'goose', G = w.party && w.guest, fly = gv.run;
    if (G) { var gp = spot(8, G); x = gp.x; y = gp.y; z = gp.s * 0.8; sd = -1; fly = G.state === 'air'; st = fly ? Math.sin(G.u * 21) : G.state === 'walk' ? Math.sin(G.walk * 26) : 0; }
    c.save(); c.translate(x, y); c.fillStyle = TARD; c.beginPath(); c.ellipse(0, 0, 21, 5, 0, 0, TAU); c.fill(); c.scale(-sd * z, z); if (G) c.translate(0, -G.h * JUMP); else if (gv.run) c.translate(0, -7 - Math.abs(st) * 7); c.rotate(st * 0.06);
    limb([[-3, -12], [-3 + st * 5, -1], [2 + st * 5, -1]], 3, '#ef8f2e'); limb([[4, -12], [4 - st * 5, -1], [9 - st * 5, -1]], 3, '#ef8f2e');
    poly(c, [[-27, -27], [-17, -25], [-6, -31], [8, -29], [16, -20], [11, -10], [-3, -7], [-15, -11]], '#fffaf0', 31, 0.6); limb([[11, -22], [16, -36], [14, -48]], 7.5, '#fffaf0'); blob(c, 16, -50, 6.5, 5.5, '#fffaf0', 4);
    poly(c, [[21, -53], [32, -50], [21, -47]], '#ef8f2e', 3, 0.3); if (hitG) poly(c, [[21, -47], [30, -43], [20, -45]], '#ef8f2e', 3, 0.3); blob(c, 18, -51.500, 1.3, 1.5, INK, 2); if (fly) poly(c, [[7, -25], [-6, -22], [-24, -26 - st * 24], [-12, -29 - st * 26], [2, -30 - st * 10]], '#e6dcc9', 33, 0.5); else limb([[-13, -21], [-3, -17], [5, -20]], 1.8, '#cfc4b2'); c.restore();
  }

  function back(x0, x1, y0, y1) {
    c.fillStyle = SKY; c.fillRect(x0, y0, x1 - x0, 300 - y0); // far end of the lane, sky and roofs
    poly(c, [[x0, 86], [40, 78], [120, 96], [196, 100], [196, 262], [x0, 262]], WALL, 3, 1); poly(c, [[196, 128], [236, 112], [286, 132], [286, 262], [196, 262]], '#edcb97', 9, 1); poly(c, [[286, 92], [x1, 74], [x1, 262], [286, 262]], WALLD, 14, 1);
    [[14, 132], [98, 138]].forEach(function (p, i) { poly(c, [[p[0], p[1]], [p[0] + 40, p[1]], [p[0] + 40, p[1] + 50], [p[0], p[1] + 50]], '#fbe9bf', 20 + i, 1); limb([[p[0] + 20, p[1]], [p[0] + 20, p[1] + 50]], 2.5, WALLD); limb([[p[0] - 3, p[1] + 52], [p[0] + 43, p[1] + 52]], 5, WALLD); });
    poly(c, [[222, 186], [256, 186], [256, 262], [222, 262]], '#7f9d8a', 24, 1); blob(c, 250, 226, 2, 2, INK, 1); [[60, 205], [76, 211], [160, 112], [170, 222], [306, 150], [322, 156], [300, 230], [20, 226]].forEach(function (p, i) { poly(c, [[p[0], p[1]], [p[0] + 13, p[1]], [p[0] + 13, p[1] + 6], [p[0], p[1] + 6]], i > 3 && i < 7 ? '#c39658' : WALLD, 60 + i, 0.8); });
    c.fillStyle = TAR; c.beginPath(); c.moveTo(x0, 262); for (var x = x0; x <= x1 + 12; x += 12) c.lineTo(x, 262 + noise(x) * 2); c.lineTo(x1, y1); c.lineTo(x0, y1); c.closePath(); c.fill();
    // long light on the ground, chalk hopscotch far back
    poly(c, [[x0, 285], [x1, 268], [x1, 292], [x0, 330]], '#686270', 40, 1); chalk([[22, 288], [60, 284], [64, 296], [24, 301], [22, 288]], 1.8, 0.5); chalk([[60, 284], [96, 281], [102, 292], [64, 296]], 1.8, 0.5);
    // the lamp post holds the far end
    var e = at(1); blob(c, e.x + 6, e.y + 1, 17, 4, TARD, 3); limb([[e.x + 6, e.y - 1], [e.x + 6, 108]], 7, '#3f4a4a'); limb([[e.x + 6, e.y - 2], [e.x + 6, e.y - 18]], 11, '#3f4a4a'); poly(c, [[e.x - 4, 104], [e.x + 16, 104], [e.x + 12, 84], [e.x, 84]], '#fbe9bf', 5, 0.6); limb([[e.x - 5, 82], [e.x + 17, 82]], 5, '#3f4a4a');
  }
  function birdAt() {
    if (mid('bird', 'sign')) { var a = w.mid.t * 2.6; return { x: 196 + Math.cos(a) * 92, y: 142 + Math.sin(a) * 34, side: Math.sin(a) > 0 ? 1 : -1, fly: true }; }
    if (mid('bird', 'on')) { var p = at(vis[0].u); return { x: p.x, y: p.y - 125 * p.s, on: true }; } return { x: 304, y: 90 + (Math.sin(clock * 3) > 0.7 ? -2 : 0), side: 1 };
  }
  function birdie(x, y, k, side, fly) { // looks to the left when side is 1
    var f = Math.sin(clock * 24); c.save(); c.translate(x, y); c.scale(k * side, k); if (!fly) { limb([[-2, 7], [-3, 12]], 1.6, INK); limb([[3, 7], [2, 12]], 1.6, INK); } else poly(c, [[-4, -3], [6, -3], [15, -4 - f * 18], [7, -8 - f * 20]], '#5a5262', 12, 0.4);
    poly(c, [[-14, -6], [-21, -3], [-13, -1]], '#ef8f2e', 4, 0.2); poly(c, [[15, -6], [5, -2], [-1, -9], [-9, -7], [-16, -3], [-9, -1], [-4, 7], [5, 6]], INK, 9, 0.4); blob(c, -7, -4, 1.4, 1.4, CHALK, 1); if (fly) poly(c, [[-3, 0], [6, 0], [12, -2 - f * 22], [2, -4 - f * 24]], INK, 13, 0.4); c.restore();
  }
  function bird() { var b = birdAt(); if (!b.on) birdie(b.x, b.y, b.fly ? 1.25 : 1, b.side, b.fly); }

  function draw() {
    if (!w) return; c.setTransform(D * S, 0, 0, D * S, ox * D, oy * D); var x0 = -ox / S - 2, x1 = (W - ox) / S + 2, y0 = -oy / S - 2, y1 = (H - oy) / S + 2, th = theta(), i;
    c.clearRect(x0, y0, x1 - x0, y1 - y0); back(x0, x1, y0, y1); if (w.skippers.some(function (s) { return s.kind === 'dreamer'; })) bird();
    // clean turns are strokes of chalk
    for (i = 0; i < w.level.need; i++) chalk([[22 + i * 12 + noise(i) * 2, 436], [20 + i * 12 + noise(i + 9) * 3, 458]], 4, i < w.clean ? 1 : 0.2);
    for (i = 0; i < Math.min(3, w.trips); i++) { chalk([[22 + i * 18, 470], [32 + i * 18, 481]], 2.8, 0.8); chalk([[32 + i * 18, 470], [22 + i * 18, 481]], 2.8, 0.8); }
    if (hit && hit.free) { c.fillStyle = CHALK; c.font = '600 ' + Math.max(16, 14 / S) + 'px "Trebuchet MS","Gill Sans",Verdana,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('That one', 22, 500); c.fillText('was free', 22, 520); }
    // rope's own shadow
    if (!(flop && hit)) { c.strokeStyle = TARD; c.lineWidth = 3; c.beginPath(); for (i = 0; i <= 24; i++) { var u = 0.16 + 0.78 * i / 24, a = ropeAt(u, th), g = at(u); if (i) c.lineTo(a.x, g.y + 1); else c.moveTo(a.x, g.y + 1); } c.stroke(); }
    var sp = auto ? 330 : hit ? 0 : w.speed || 0; if (Math.abs(sp) > 240) [3, 2, 1].forEach(function (k) { rope(0.08, 0.92, th - sp * 0.018 * k, 5 - k, 'rgba(240,55,31,' + (0.42 - k * 0.1) + ')'); });
    if (w.party) { for (i = 7; i > 1; i--) if (w.skippers[i].walk < 0.6) person(i); if (w.guest.walk < 0.6) goose(); }
    // from far to near, so the rope goes behind one and before the next
    var o = vis.map(function (v, k) { return k; }).filter(function (k) { return !w.party || w.skippers[k].walk >= 0.6; }).sort(function (a, b) { return vis[b].u - vis[a].u; }), from = 1; o.forEach(function (k) { rope(from, vis[k].u, th, 4.2, ROPE); from = vis[k].u; person(k); });
    var gu = w.party ? w.guest.o.u : 0.18; if ((w.party ? w.guest.walk >= 0.6 : gv.on) && from > gu) { rope(from, gu, th, 4.6, ROPE); from = gu; goose(); } rope(from, 0, th, 5, ROPE);
    // your end of the rope
    var p = ropeAt(0, th), ca = th * RAD, hx = p.x - dir * Math.sin(ca) * 7 - 4, hy = p.y + Math.cos(ca) * 7; limb([[x0 - 20, hy + 62], [hx - 12, hy + 12]], 24, '#4f6d8f'); limb([[hx - 10, hy + 9], [hx + 14, hy - 5]], 8, WOOD); blob(c, hx - 2, hy + 3, 12, 11, SKIN, 7); limb([[hx - 1, hy - 5], [hx + 7, hy + 5]], 5, '#e0a27c'); limb([[hx + 14, hy - 5], [p.x, p.y]], 4, ROPE);
    looks(); watchThis(); if (hit) bubble(); if ($('end').hidden) ring(th);
  }

  function bubble() {
    var t = hit.say ? hit.say : hit.why === 'late' ? "I'd already landed!" : hit.why === 'soon' ? "I wasn't up yet!" : hit.why === 'goose' ? 'Honk!' : 'Ohh, too slow up there.', i = hit.i >= 0 && vis[hit.i] ? hit.i : 0, p = at(vis[i].u), px = p.x, py = p.y - (tall(i) + 14) * p.s;
    if (hit.why === 'goose') { px = hit.gx; py = 346; }
    var fs = Math.max(17, 14.500 / S); c.font = '600 ' + fs + 'px "Trebuchet MS","Gill Sans",Verdana,sans-serif'; var bw = c.measureText(t).width + 26, bh = fs + 20, x = clamp(px - bw / 2, 8, 382 - bw), y = Math.max(74, py - bh - 10), k = ease(hit.t / 0.12);
    if (k < 0.3) return; poly(c, [[x, y + 3], [x + bw * 0.5, y], [x + bw, y + 2], [x + bw - 2, y + bh], [px + 9, y + bh], [px, y + bh + 13], [px - 7, y + bh], [x + 2, y + bh - 1]], '#fffaf0', 71, 0.8); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + bw / 2, y + bh / 2 + 1);
  }

  function ringP(a, r) { return [RX - Math.sin(a * RAD) * r, RY + Math.cos(a * RAD) * r]; } // a clockwise from the bottom
  function arc(a0, a1, r) { var P = [], n = Math.ceil(Math.abs(a1 - a0) / 6); for (var i = 0; i <= n; i++) P.push(ringP(mix(a0, a1, i / n), r + (noise(i + r) - 0.5) * 1.4)); return P; }
  function ring(th) {
    var pale = w.lift && w.state === 'play'; chalk(arc(0, 360, RR), 3.4, pale ? 0.25 : 0.75); // pale: the old touch is still down
    // two shoes at the bottom: that is where the feet are
    [-1, 1].forEach(function (k) { chalk([[RX + k * 6, RY + RR + 11], [RX + k * 7, RY + RR + 18]], 6, 0.8); });
    vis.forEach(function (v, i) { if (v.mark == null) return; var same = vis.some(function (o, k) { return k < i && o.mark === v.mark; }), a = dir * (360 - v.mark), r0 = RR + (same ? 25 : 7), r1 = r0 + 14, fresh = clamp(1 - (v.markT || 0) / 0.25, 0, 1), P = ringP(a, r0 - 4), q1 = ringP(a - 6, r1 + fresh * 5), q2 = ringP(a + 6, r1 + fresh * 5); poly(c, [P, q1, q2], INK, 1, 0); limb([P, q1, q2, P], 4.500, INK); poly(c, [P, q1, q2], COL[w.skippers[i].kind], 1, 0); });
    var ra = dir * th, rp = ringP(ra, RR - 4), a = pid !== null && !auto ? finA : ra; if (pale) { c.fillStyle = CHALK; c.font = '600 ' + Math.max(16, 14 / S) + 'px "Trebuchet MS","Gill Sans",Verdana,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Lift, then', RX, RY - 10); c.fillText('turn', RX, RY + 11); } else { limb([[RX, RY], rp], 4, ROPE); blob(c, RX, RY, 6, 6, CHALK, 3); }
    if (!touched) { var b = 26 + Math.sin(clock * 3) * 4, e = b + 62; chalk(arc(b, e, RR + 26), 4, 1); var t = ringP(e + 7, RR + 26); chalk([ringP(e - 6, RR + 17), t, ringP(e - 6, RR + 35)], 4, 1); }
    var m = ringP(a, RR); c.save(); if (pale) c.globalAlpha = 0.5; c.translate(m[0], m[1]); c.rotate(a * RAD); limb([[0, -19], [0, 17]], 12, WOOD); limb([[-4, -14], [4, -14]], 2, '#99622f'); c.rotate(-a * RAD); var up = 1; blob(c, 0, 0, 19, 17, SKIN, 7); [-8, -1, 6].forEach(function (y) { limb([[-10, y], [4, y - 1]], 5.5, '#e0a27c'); }); limb([[12, 9], [6, -9]], 7, SKIN); c.restore();
  }

  size(); start(q.get('level') ? parseInt(q.get('level'), 10) - 1 : 0);
  if (TEST) { window.TICK = function (dt) { tick(dt); draw(); }; draw(); }
  else { var last = 0; requestAnimationFrame(function f(t) { var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; tick(dt); draw(); requestAnimationFrame(f); }); }
})();
