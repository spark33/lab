// Home Time: drawing, finger, sound, flow. The rules live in world.js; every size is read from World.P.
(function () {
  'use strict';
  var Wd = window.World, P = Wd.P, EV = Wd.EVENINGS, DT = Wd.DT, WW = Wd.W, WH = Wd.H, $ = function (i) { return document.getElementById(i); };
  var cv = $('c'), c = cv.getContext('2d'), q = new URLSearchParams(location.search), TAU = Math.PI * 2;
  var INK = '#2b2f3a', CREAM = '#fff6e4', SKIN = ['#f2c9a5', '#c98d62', '#e8b48c', '#8a5a3c'];
  var SCARF = ['#8ec9e2', INK, CREAM, '#f3aebd'], COL = ['#cf3b2b', '#eaae22', '#14705f', '#7a3b86'], DARK = ['#97261b', '#b27d0c', '#0b4a3f', '#532560'];
  var PAL = [ // six flat steps from late sun to dark
    { ice: '#b7d2df', thin: '#86aec2', deep: '#6b95ab', snow: '#f4f0e6', sh: '#dcdcda', hill: '#e6dfd6', sky: '#f3c9a0' },
    { ice: '#a5c2d5', thin: '#769db5', deep: '#5c859e', snow: '#ebe5e0', sh: '#d0cfd3', hill: '#d8cfce', sky: '#eba98a' },
    { ice: '#8fadc7', thin: '#6388a5', deep: '#4c718f', snow: '#d9d5da', sh: '#bdbdca', hill: '#beb6c3', sky: '#cf8a8c' },
    { ice: '#7795b6', thin: '#507393', deep: '#3d5f7f', snow: '#bfc0d0', sh: '#a3a7be', hill: '#9f9db8', sky: '#93709a' },
    { ice: '#607ca1', thin: '#405e81', deep: '#304c6e', snow: '#a0a6c0', sh: '#858dac', hill: '#7f84a6', sky: '#5c5688' },
    { ice: '#4a6288', thin: '#30496c', deep: '#233a5a', snow: '#8089a9', sh: '#687295', hill: '#606a90', sky: '#36396b' }];
  var store = { next: 0, done: false, learnt: false, mute: false, best: {} }; // -2: the helpers changed the game, so old scores and the old lesson don't count
  try { var o = JSON.parse(localStorage.getItem('home-time-2') || '{}'); for (var kk in o) store[kk] = o[kk]; } catch (e) {}
  function save() { try { localStorage.setItem('home-time-2', JSON.stringify(store)); } catch (e) {} }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rnd(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

  // ---------- state
  var g, eve = 0, seed = 1, vis, fv, fx, hats, plus, cracks, touched, idle, clock = 0, overT, shown, shake, endV = 0, step0 = -1, fade = 1, paused = false, gripWas = 0, creakT = 0;
  var ink = document.createElement('canvas'), IS = 2.5; ink.width = WW * IS; ink.height = WH * IS; var ic = ink.getContext('2d');
  var all = document.createElement('canvas'); all.width = ink.width; all.height = ink.height; var ac = all.getContext('2d'), wearT = 0, cue = null; // ink wears away while you play; all keeps every line for the end picture
  function start(e, s) {
    eve = clamp(e | 0, 0, EV.length - 1); seed = s || 1 + (Math.random() * 1e6 | 0); g = Wd.make(eve, seed); api.world = g; api.evening = eve;
    vis = g.kids.concat([g.lead], g.big).map(function (b, i) { return { lean: 0, lx: b.x, ly: b.y, ph: i * 1.7, dir: 1, sx: 0, sy: 0, ht: -1, hop: 0, hq: 0, hd: 0, ox: 0, oy: 0, spin: 0 }; });
    fv = g.folk.map(function () { return { m: '', t: 9 }; }); fx = []; hats = []; plus = []; cracks = []; touched = false; idle = 0; overT = -1; shown = false; shake = 0; gripWas = 0; step0 = -1; fade = 1; pid = null;
    ic.clearRect(0, 0, ink.width, ink.height); ac.clearRect(0, 0, all.width, all.height); wearT = 0; cue = null; lampWas = 0; lampT = 9; $('end').className = ''; say(EV[eve].name, 1.8);
  }
  function V(b) { return vis[b === g.lead ? g.kids.length : b.big ? g.kids.length + b.big : b.id]; }
  var sayT = 0, sayKey = '';
  function say(t, secs, key) { $('say').textContent = t; $('say').className = 'on'; sayT = secs; sayKey = key || ''; }
  function hush() { $('say').className = ''; sayT = 0; sayKey = ''; }

  // ---------- where the world sits on the screen
  var W = 0, H = 0, D = 1, view = { s: 1, x: 0, y: 0 };
  function size() { W = innerWidth; H = innerHeight; D = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); look(); bgKey = ''; }
  function look() {
    var s = Math.min(W / WW, H / WH), eh = shown ? $('end').offsetHeight : 0, s2 = Math.min(W / WW, (H - eh) / WH), k = ease(endV);
    view.s = mix(s, s2, k); view.x = (W - WW * view.s) / 2; view.y = mix((H - WH * s) / 2, (H - eh - WH * s2) / 2, k);
  }
  function toWorld(e) { return { x: (e.clientX - view.x) / view.s, y: (e.clientY - view.y) / view.s }; }

  // ---------- finger
  var pid = null;
  cv.addEventListener('pointerdown', function (e) { wake(); if (pid !== null || g.over) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} var p = toWorld(e); touched = true; g.press(p.x, p.y); e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId !== pid) return; var p = toWorld(e); g.move(p.x, p.y); });
  function up(e) { if (e.pointerId !== pid) return; pid = null; g.lift(); wake(); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  ['touchstart', 'touchmove'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  ['contextmenu', 'selectstart', 'gesturestart', 'dragstart'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });

  // ---------- sound, all made here
  var A = null, out, hiss, hissF, noise;
  function wake() {
    if (A) { if (A.state === 'suspended') A.resume(); return; }
    try {
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = store.mute ? 0 : 0.5; out.connect(A.destination);
      noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var n = A.createBufferSource(); n.buffer = noise; n.loop = true; hissF = A.createBiquadFilter(); hissF.type = 'bandpass'; hissF.frequency.value = 2500; hissF.Q.value = 0.8; hiss = A.createGain(); hiss.gain.value = 0; n.connect(hissF); hissF.connect(hiss); hiss.connect(out); n.start();
    } catch (e) { A = null; }
  }
  function tone(f, t, len, vol, type, f2) { if (!A) return; var n = A.currentTime + t, o = A.createOscillator(), v = A.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + len); v.gain.setValueAtTime(0.0001, n); v.gain.linearRampToValueAtTime(vol, n + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, n + len); o.connect(v); v.connect(out); o.start(n); o.stop(n + len + 0.02); }
  function puff(f, t, len, vol, f2, type) { if (!A) return; var n = A.currentTime + t, s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = noise; b.type = type || 'bandpass'; b.Q.value = 1; b.frequency.setValueAtTime(f, n); if (f2) b.frequency.exponentialRampToValueAtTime(f2, n + len); v.gain.setValueAtTime(0.0001, n); v.gain.linearRampToValueAtTime(vol, n + Math.min(0.05, len / 4)); v.gain.exponentialRampToValueAtTime(0.0001, n + len); s.connect(b); b.connect(v); v.connect(out); s.start(n, Math.random()); s.stop(n + len + 0.02); }
  function note(i) { var S = [0, 2, 4, 7, 9]; return 330 * Math.pow(2, (S[i % 5] + 12 * Math.floor(i / 5)) / 12); }
  function muteUI() { $('mon').style.display = store.mute ? 'none' : ''; $('moff').style.display = store.mute ? '' : 'none'; $('mute').setAttribute('aria-label', store.mute ? 'Turn sound on' : 'Turn sound off'); if (A) out.gain.value = store.mute ? 0 : 0.5; }
  $('mute').onclick = function () { store.mute = !store.mute; wake(); muteUI(); save(); };

  // ---------- what the rules report
  function spray(x, y, n, v, col, dx, dy) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, s = v * (0.3 + Math.random() * 0.7); fx.push({ x: x, y: y, z: 2, vx: Math.cos(a) * s + (dx || 0), vy: Math.sin(a) * s * 0.6 + (dy || 0), vz: 40 + Math.random() * v, r: 1.4 + Math.random() * 2.4, t: 0, c: col }); } }
  function on(e) {
    var k = g.kids[e.id], v = k && vis[e.id], f = e.who !== undefined && fv[e.who];
    if (e.e === 'join') { v.hop = 1; var pr = g.line[g.line.length - 2]; if (pr) V(pr).hop = 0.7; var nt = note(g.line.length - 2 - g.big.length); tone(nt, 0, 0.35, 0.22); tone(nt * 2, 0.05, 0.25, 0.07, 'sine'); if (!store.learnt) say('Swing them round,\nlift when the line is solid', 1e9, 'lift'); }
    if (e.e === 'letgo') { puff(500 + e.v, 0, 0.25 + e.v / 1600, clamp(e.v / 1100 * (0.8 + e.n * 0.2), 0.05, 0.6), 300 + e.v * 3); for (var j = 1; j < e.n; j++) tone(note(j), j * 0.05, 0.16, 0.08, 'sine'); if (e.v > 150) spray(k.x, k.y + 8, 5, 40, '#ffffff', k.vx * 0.2, k.vy * 0.2); if (e.why === 'lift' && sayKey === 'lift') hush(); if (e.why === 'grip') tone(900, 0, 0.25, 0.08, 'sine', 1500); }
    if (e.e === 'home') {
      var F = feet(g.folk[e.who]), again = f.m === (e.soft ? 'hug' : 'fall') && f.t < 1.2; v.ht = 0; v.soft = e.soft; v.who = e.who; v.nth = e.from; v.fx = v.lx; v.fy = v.ly;
      v.slot = g.kids.filter(function (o) { return o.state === 'home' && o.who === e.who; }).length - 1; f.m = e.soft ? 'hug' : 'fall'; f.t = again ? Math.min(f.t, 0.4) : 0;
      if (e.soft) { if (!store.learnt) { store.learnt = true; save(); if (sayKey === 'lift') hush(); }
        lampWas = lampLit(); // each one of a train a note higher, and a hop from the line for each
        var up1 = note(e.from - 1) / note(0), w = (e.from - 1) * 0.07; [262, 330, 392, 523].forEach(function (h, i) { tone(h * up1, w + i * 0.03, 1, 0.12); }); if (e.from > 2) tone(1047 * up1, w + 0.12, 0.7, 0.07, 'sine');
        cheer(F, e.from, w); g.line.forEach(function (b, i) { if (i > g.big.length) { var o = V(b); if (!o.hq && !o.hop) o.hd = i * 0.04; o.hq = Math.min(4, o.hq + 1); if (e.from === 1) tone(note(i - g.big.length + 4), 0.2 + i * 0.07, 0.3, 0.09); } }); }
      else { puff(300, 0, 0.35, again ? 0.5 : 0.8, 90, 'lowpass'); spray(F.x, F.y, again ? 8 : 22, 95, CREAM); if (!again) { shake = 1; tone(700, 0.02, 0.5, 0.1, 'sine', 170); [262, 330, 392].forEach(function (h, i) { tone(h, 0.75 + i * 0.05, 0.6, 0.08); }); hats.push({ x: F.x, y: F.y, t: 0, dx: F.x > WW / 2 ? -34 : 34, i: e.who }); } } }
    if (e.e === 'wrong') { f.m = 'shake'; f.t = 0; v.spin = 1; tone(247, 0, 0.16, 0.16); tone(196, 0.19, 0.26, 0.16); }
    if (e.e === 'snow') { heap(k, v); puff(700, 0, 0.3, 0.7, 120, 'lowpass'); spray(k.x + v.ox, k.y + v.oy, 16, 80, CREAM); }
    if (e.e === 'climb') { spray(k.x + v.ox, k.y + v.oy, 8, 50, CREAM); tone(300, 0, 0.12, 0.12, 'sine', 520); }
    if (e.e === 'over') { overT = 0; pid = null; hush(); if (hiss) hiss.gain.setTargetAtTime(0, A.currentTime, 0.1); [196, 294, 392, 494].forEach(function (h, i) { tone(h, 0.5 + i * 0.12, 1.8, 0.1); }); }
  }
  // cheers light three lanterns: how many each evening wants is written on them
  var lampWas = 0, lampT = 9;
  function lampLit() { var n = g.ev.goal.filter(function (v) { return g.cheers >= v; }).length; if (n > lampWas) { lampT = 0; tone(784, 0.3, 0.9, 0.09, 'sine'); tone(1175, 0.42, 1.1, 0.07, 'sine'); } return n; }
  function lantern(k, x, y, n, lit, dark) { // paper, a wire and two caps; the number needed is on the paper
    k.fillStyle = lit ? '#ffd257' : dark ? '#3c4456' : CREAM; k.strokeStyle = INK; k.lineWidth = 1.4; k.beginPath(); k.moveTo(x - 6, y + 4); k.quadraticCurveTo(x - 12, y + 13, x - 6, y + 22); k.lineTo(x + 6, y + 22); k.quadraticCurveTo(x + 12, y + 13, x + 6, y + 4); k.closePath(); k.fill(); k.stroke();
    k.fillStyle = INK; k.fillRect(x - 5, y + 1.5, 10, 3); k.fillRect(x - 5, y + 21.5, 10, 2.6); k.fillStyle = dark && !lit ? CREAM : INK; k.font = 'bold 11px Georgia,serif'; k.textAlign = 'center'; k.fillText(n, x, y + 17);
  }
  function drawTally() {
    if (!touched || endV >= 1) return; c.globalAlpha = 1 - endV; var X = [280, 310, 340], i, y = 606, dark = step0 > 3;
    c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(258, y - 5); c.quadraticCurveTo(310, y + 7, 362, y - 5); c.stroke();
    for (i = 0; i < 3; i++) { var on = g.cheers >= g.ev.goal[i], sw = on && lampT < 1.6 ? Math.sin(lampT * 9) * 2.5 * (1 - lampT / 1.6) : 0; lantern(c, X[i] + sw, y + (i === 1 ? 1 : -1), g.ev.goal[i], on, dark); }
    c.fillStyle = INK; c.font = 'bold 13px Georgia,serif'; c.textAlign = 'right'; c.fillText(g.home + '/' + g.kids.length + ' home, ' + g.cheers + (g.cheers === 1 ? ' cheer' : ' cheers'), 356, y + 46); c.globalAlpha = 1;
  }
  function cheer(F, n, wait) { // "+1", "+2", "+3" climb away from the grown-up like stairs, never on top of each other
    var top = F.y < 110, dir = F.x > WW / 2 + 1 ? -1 : 1, x = Math.abs(F.x - WW / 2) < 70 ? F.x + dir * 38 : clamp(F.x, 28, WW - 28), y = top ? 46 : F.y - 60, i, hit = function (h) { return Math.abs(h.x - x) < 34 && Math.abs(h.y - y) < 26; };
    for (i = 0; i < 9 && plus.some(hit); i++) { x += dir * (top ? 35 : 40); if (!top) y -= 9; }
    plus.push({ x: clamp(x, 24, WW - 24), y: Math.max(y, 44), n: n, t: -wait });
  }
  function heap(k, v) { // a free place in the snow next to whoever is already in it
    var a = Math.atan2(k.y - P.cy, k.x - P.cx) * 180 / Math.PI, b0 = Wd.bank(a), b1 = Wd.bank(a + 1), dp = 1 / Math.hypot(b1.x - b0.x, b1.y - b0.y), i, x, y;
    for (i = 0; i < 12; i++) { var b = Wd.bank(a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 17 * dp); x = b.x - b0.x; y = b.y - b0.y; if (!g.kids.some(function (o) { var w = vis[o.id]; return o !== k && o.state === 'snow' && Math.hypot(o.x + w.ox - k.x - x, o.y + w.oy - k.y - y) < 15; })) break; }
    v.ox = x; v.oy = y;
  }
  function finish() {
    shown = true; var last = eve === EV.length - 1, b = store.best[eve] || {}; var was = b.cheers || 0; if (g.cheers > was) store.best[eve] = { home: g.home, cheers: g.cheers };
    if (last) store.done = true; store.next = last ? 0 : Math.max(store.next, eve + 1); save();
    $('count').textContent = g.home + ' of ' + g.kids.length + ' home, ' + g.cheers + (g.cheers === 1 ? ' cheer' : ' cheers'); var need = g.ev.goal.filter(function (v) { return v > g.cheers; })[0];
    $('tip').textContent = (need ? (need - g.cheers) + ' more ' + (need - g.cheers === 1 ? 'cheer lights' : 'cheers light') + ' the next lantern. Same colours sent home together earn more.' : 'All three lanterns lit.') + (was > g.cheers ? ' Your best is ' + was + '.' : '');
    var lc = $('lamps'), lk = lc.getContext('2d'); lk.setTransform(3, 0, 0, 3, 0, 0); lk.clearRect(0, 0, 110, 40); lk.strokeStyle = INK; lk.lineWidth = 1.2; lk.beginPath(); lk.moveTo(0, 3); lk.quadraticCurveTo(55, 14, 110, 3); lk.stroke(); g.ev.goal.forEach(function (v, i) { lantern(lk, 22 + i * 33, i === 1 ? 8 : 6, v, g.cheers >= v); });
    lc.setAttribute('aria-label', g.ev.goal.filter(function (v) { return g.cheers >= v; }).length + ' of 3 lanterns lit');
    $('word').hidden = !last; $('word').textContent = 'On Saturday the ice melted. You got everybody through the week.'; if (last && g.home < g.kids.length) $('word').textContent = 'On Saturday the ice melted, and the lines went with it.';
    $('next').hidden = last; $('days').hidden = !store.done; $('days').textContent = '';
    EV.forEach(function (ev, i) { var d = document.createElement('button'); d.textContent = ev.name.slice(0, 3); d.setAttribute('aria-label', ev.name); d.setAttribute('aria-current', i === eve); d.onclick = function () { start(i); }; $('days').appendChild(d); });
    $('end').className = 'on';
  }
  $('next').onclick = function () { start(eve + 1); }; $('again').onclick = function () { start(eve); };

  // ---------- time
  function tick(n) {
    for (var i = 0; i < n; i++) {
      g.step(); if (!touched && !g.down) g.t = 0; else touched = true; // the evening waits for the first touch
      while (g.events.length) { var ev = g.events.shift(); api.log.push(ev); on(ev); }
      if (i % 2 || i === n - 1) visuals(i % 2 ? DT * 2 : DT);
    }
    if (n) aimCue(n * DT);
    if (n) missed(n * DT);
  }
  // skating over a child with the wrong end of the line: say which hand catches (twice at most, ever)
  var missT = 0;
  function missed(dt) {
    var T = g.line[g.line.length - 1], near = !g.over && g.down && g.kids.some(function (k) { return k.state === 'loose' && !k.cool && Math.hypot(k.x - T.x, k.y - T.y) > P.joinR && g.line.some(function (b) { return Math.hypot(b.x - k.x, b.y - k.y) < 20; }); });
    missT = near ? missT + dt : missT < 0 ? Math.min(0, missT + dt) : Math.max(0, missT - dt * 0.1);
    if (missT > 0.3 && !sayKey && (store.told || 0) < 2) { missT = -4; store.told = (store.told || 0) + 1; save(); say('Only the last hand in the line\ncan catch a child', 3.5, 'catch'); }
  }
  // the cue: what aim() says right now. The faint line is eased a little; a hug or a knock-over is shown exactly, and only while it is true
  function aimCue(dt) {
    var m = g.down && !g.over ? g.aim() : null, N = 16, i;
    if (!m) { if (cue && (cue.a -= dt * 7) <= 0) cue = null; return; }
    var T = g.line[g.line.length - 1], pt = m.pts.concat([[m.x, m.y]]), sure = m.end === 'hug' || m.end === 'hard', fresh = !cue || cue.id !== T.id || !cue.live, R = sure || fresh ? 1 : 1 - Math.exp(-dt * 30);
    if (fresh) cue = { id: T.id, live: true, p: [], a: 0, end: '', t: 0 };
    for (i = 0; i <= N; i++) { var u = i / N * (pt.length - 1), j = Math.min(pt.length - 2, Math.floor(u)), x = mix(pt[j][0], pt[j + 1][0], u - j), y = mix(pt[j][1], pt[j + 1][1], u - j), q0 = cue.p[i] || (cue.p[i] = [x, y]); q0[0] += (x - q0[0]) * R; q0[1] += (y - q0[1]) * R; }
    var ex = T.x - cue.p[0][0], ey = T.y - cue.p[0][1]; cue.p.forEach(function (q0, i) { q0[0] += ex * (1 - i / N); q0[1] += ey * (1 - i / N); });
    cue.t = cue.end === m.end ? cue.t + dt : 0; cue.end = m.end; cue.who = m.who;
    if (sure) cue.a = 1; else cue.a += (clamp((Math.hypot(m.x - T.x, m.y - T.y) - 24) / 50, 0, 1) - cue.a) * Math.min(1, dt * 10);
  }
  function visuals(dt) {
    if (!g.over && touched && (wearT += dt) > 0.5) { wearT = 0; ic.globalCompositeOperation = 'destination-out'; ic.fillStyle = 'rgba(0,0,0,.055)'; ic.fillRect(0, 0, ink.width, ink.height); ic.globalCompositeOperation = 'source-over'; } // old lines wear down to a trace
    clock += dt; lampT += dt; idle = touched ? 0 : idle + dt; if (sayT < 1e8 && sayT > 0 && (sayT -= dt) <= 0) hush(); shake = Math.max(0, shake - dt * 4); fade = Math.min(1, fade + dt * 1.2);
    g.kids.concat([g.lead], g.big).forEach(function (b) {
      var v = V(b), still = b.state === 'home' || b.state === 'snow', sp = Math.hypot(b.vx, b.vy), dx = b.x - v.lx, dy = b.y - v.ly, d = Math.hypot(dx, dy);
      if (!still && d > 0.25 && d < 22) { // two lines for the eldest, one for a child, a clearer one for a child sliding home
        var gone = b.state === 'slide' || b.state === 'train', two = b === g.lead ? 1.6 : 0;
        [[ic, gone ? 0.45 : two ? 0.3 : 0.2, 0.9], [ac, gone ? 0.5 : two ? 0.17 : b.state === 'loose' ? 0.1 : 0.05, gone ? 1.1 : 0.7]].forEach(function (s) { var k = s[0]; k.strokeStyle = 'rgba(255,255,255,' + s[1] + ')'; k.lineWidth = s[2] * IS; k.lineCap = 'butt'; for (var j = two ? -1 : 1; j < 2; j += 2) { var ox = -dy / d * two * j, oy = dx / d * two * j + 9; k.beginPath(); k.moveTo((v.lx + ox) * IS, (v.ly + oy) * IS); k.lineTo((b.x + ox) * IS, (b.y + oy) * IS); k.stroke(); } });
      }
      if (d > 0.25) { v.lx = b.x; v.ly = b.y; }
      v.lean += (clamp(b.vx / 380, -1, 1) * 0.55 - v.lean) * Math.min(1, dt * 12); if (Math.abs(b.vx) > 12) v.dir = b.vx > 0 ? 1 : -1;
      v.ph += dt * (2 + Math.min(sp, 300) * 0.035); v.hop = Math.max(0, v.hop - dt * 3.2); if (v.hq && !v.hop && (v.hd -= dt) <= 0) { v.hq--; v.hop = 1; } if (!still) { v.ox *= Math.exp(-dt * 2.5); v.oy *= Math.exp(-dt * 2.5); } v.spin = Math.max(0, v.spin - dt * 1.6); v.sx += (b.vx - v.sx) * Math.min(1, dt * 9); v.sy += (b.vy - v.sy) * Math.min(1, dt * 9); if (v.ht >= 0) v.ht += dt;
    });
    fv.forEach(function (f) { f.t += dt; }); plus.forEach(function (h) { h.t += dt; }); plus = plus.filter(function (h) { return h.t < 2.2; }); hats.forEach(function (h) { h.t += dt; }); hats = hats.filter(function (h) { return h.t < 1.75; });
    fx.forEach(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 260 * dt; if (p.z < 0) { p.z = 0; p.vx *= 0.8; p.vy *= 0.8; } }); fx = fx.filter(function (p) { return p.t < 0.9; });
    // thin ice complains
    if (g.warn > 0.3 && !g.over) { var L = g.lead, c0 = cracks[cracks.length - 1]; if (!c0 || Math.hypot(c0.x - L.x, c0.y - L.y) > 26) cracks.push(crack(L.x, L.y)); creakT -= dt; if (creakT <= 0) { creakT = 0.12 + Math.random() * 0.25; puff(1400 + Math.random() * 1800, 0, 0.05, 0.3); tone(110 + Math.random() * 60, 0, 0.14, 0.09, 'sawtooth', 70); } }
    cracks.forEach(function (k) { k.t += dt; k.g = Math.min(1, k.g + dt * 5); }); cracks = cracks.filter(function (k) { return k.t < 2.2; });
    if (g.grip > 0.2 && gripWas <= 0.2) tone(620, 0, 0.12, 0.07, 'sine', 880); gripWas = g.grip;
    if (A && !g.over) { var s = Math.hypot(g.lead.vx, g.lead.vy); hiss.gain.setTargetAtTime(clamp(s / P.leadMax, 0, 1) * 0.045, A.currentTime, 0.06); hissF.frequency.setTargetAtTime(1700 + s * 5, A.currentTime, 0.06); }
    if (overT >= 0) { overT += dt; if (overT > 1.7 && !shown) finish(); }
    var to = shown ? 1 : 0; if (endV !== to) { endV = clamp(endV + (to ? dt * 2 : -dt * 4), 0, 1); look(); }
  }
  function crack(x, y) { var a0 = Math.atan2(y - P.cy, x - P.cx), R = [], i, j; for (i = 0; i < 6; i++) { var a = a0 + (i - 2.5) * 0.42 + (Math.random() - 0.5) * 0.3, px = x, py = y + 8, l = [[px, py]]; for (j = 0; j < 4; j++) { a += (Math.random() - 0.5) * 0.9; var r = 7 + Math.random() * 8; px += Math.cos(a) * r; py += Math.sin(a) * r; l.push([px, py]); } R.push(l); } return { x: x, y: y, l: R, t: 0, g: 0 }; }

  // ---------- background: snow, houses, trees, ice. Redrawn only when the light or the frame changes.
  var bg = document.createElement('canvas'), old = document.createElement('canvas'), bgKey = '';
  function pond(k, m, dy) { k.beginPath(); for (var i = 0; i <= 90; i++) { var b = Wd.bank(i * 4), x = P.cx + (b.x - P.cx) * m, y = P.cy + (b.y - P.cy) * m + (dy || 0); if (i) k.lineTo(x, y); else k.moveTo(x, y); } k.closePath(); }
  function tree(k, x, y, h, a, w, r) { var x2 = x + Math.cos(a) * h, y2 = y + Math.sin(a) * h; k.lineWidth = w; k.beginPath(); k.moveTo(x, y); k.lineTo(x2, y2); k.stroke(); if (h > 6) { tree(k, x2, y2, h * (0.6 + r() * 0.15), a - 0.35 - r() * 0.3, w * 0.62, r); tree(k, x2, y2, h * (0.6 + r() * 0.15), a + 0.3 + r() * 0.35, w * 0.62, r); } }
  function house(k, x, y, w, h, wall, p, lit, i) {
    k.fillStyle = wall; k.fillRect(x - w / 2, y - h, w, h); k.beginPath(); k.moveTo(x - w / 2, y - h); k.lineTo(x, y - h - w * 0.42); k.lineTo(x + w / 2, y - h); k.fill();
    k.strokeStyle = p.snow; k.lineWidth = 4.5; k.lineJoin = 'miter'; k.lineCap = 'butt'; k.beginPath(); k.moveTo(x - w / 2 - 3, y - h + 2); k.lineTo(x, y - h - w * 0.42 - 1); k.lineTo(x + w / 2 + 3, y - h + 2); k.stroke();
    for (var j = 0; j < 2; j++) { var on = lit > (i * 2 + j * 3) % 5; k.fillStyle = on ? '#ffd257' : '#23283a'; k.fillRect(x - w * 0.3 + j * w * 0.36, y - h * 0.72, w * 0.24, h * 0.42); k.fillStyle = wall; k.fillRect(x - w * 0.3 + j * w * 0.36 + w * 0.105, y - h * 0.72, 1.3, h * 0.42); }
  }
  function drawBg(st) {
    var k = bg.getContext('2d'), p = PAL[st], r = rnd(77), i, l = -view.x / view.s, t = -view.y / view.s, R = l + W / view.s, B = t + H / view.s;
    if (bg.width !== cv.width || bg.height !== cv.height) { bg.width = cv.width; bg.height = cv.height; }
    k.setTransform(D * view.s, 0, 0, D * view.s, view.x * D, view.y * D);
    k.fillStyle = p.sky; k.fillRect(l, t, R - l, 70 - t); k.fillStyle = p.snow; k.fillRect(l, 52, R - l, B - 52);
    k.save(); k.beginPath(); k.rect(l, t, R - l, 60 - t); k.clip(); k.fillStyle = ['#d9502f', '#d9502f', '#e8683c', '#f2a65a', '#f5e3b5', '#f5e3b5'][st]; k.beginPath(); k.arc(30, sunY(t), 11, 0, TAU); k.fill(); k.restore();
    k.fillStyle = p.hill; k.beginPath(); k.moveTo(l, 60); for (i = l; i <= R + 8; i += 8) k.lineTo(i, 42 + Math.sin(i * 0.021 + 1) * 5 + Math.sin(i * 0.05) * 2.5); k.lineTo(R + 8, 60); k.fill();
    k.fillStyle = p.snow; k.beginPath(); k.moveTo(l, 80); for (i = l; i <= R + 8; i += 8) k.lineTo(i, 55 + Math.sin(i * 0.03) * 3); k.lineTo(R + 8, 80); k.fill();
    var X = [70, 112, 268, 312], C = ['#7c4a43', '#4d6070', '#5d5a48', '#74424e']; for (i = -120; i > l - 30; i -= 130) X.push(i); for (i = 500; i < R + 30; i += 130) X.push(i);
    X.forEach(function (x, i) { house(k, x, 62 + (i % 2) * 5, 30 + (i * 7) % 9, 15 + (i * 5) % 6, C[i % 4], p, st, i); });
    k.fillStyle = p.sh; pond(k, 1.055, 3); k.fill(); k.fillStyle = p.snow; pond(k, 1.03, -1); k.fill();
    k.fillStyle = p.deep; pond(k, 1); k.fill(); k.save(); k.clip(); k.fillStyle = p.thin; pond(k, 1, 5); k.fill();
    k.strokeStyle = p.deep; k.lineWidth = 0.9; k.lineJoin = 'round'; // fine cracks in the thin ice
    for (i = 0; i < 46; i++) { var b = Wd.bank(i * 7.9 + r() * 5), m = thick() + 0.05 + r() * 0.12, x = P.cx + (b.x - P.cx) * m, y = P.cy + (b.y - P.cy) * m, a = Math.atan2(y - P.cy, x - P.cx) + (r() - 0.5) * 1.6; k.beginPath(); k.moveTo(x, y); for (var j = 0; j < 4; j++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; k.lineTo(x, y); } k.stroke(); }
    k.restore(); k.fillStyle = p.ice; pond(k, thick() + 0.035); k.fill();
    g.folk.forEach(function (f) { band(k, f, COL[f.i], 6); });
    k.fillStyle = p.sh; [[60, 640, 60], [330, 648, 70], [200, 668, 90]].forEach(function (m) { k.beginPath(); k.ellipse(m[0], m[1] + 14, m[2], 14, 0, Math.PI, 0); k.fill(); });
    var T = [[16, 118, 15], [376, 122, 14], [20, 646, 17], [370, 650, 16], [52, 656, 11]]; for (i = -50; i > l; i -= 75) T.push([i, 130 + r() * 480, 18]); for (i = 445; i < R; i += 75) T.push([i, 130 + r() * 480, 18]);
    k.strokeStyle = '#3b3340'; k.lineCap = 'round'; T.forEach(function (m) { k.fillStyle = p.sh; k.beginPath(); k.ellipse(m[0], m[1], 9, 3, 0, 0, TAU); k.fill(); tree(k, m[0], m[1], m[2], -Math.PI / 2 + (r() - 0.5) * 0.2, 3.6, r); });
  }
  function band(k, f, col, w) { k.strokeStyle = col; k.lineWidth = w; k.lineCap = 'butt'; k.beginPath(); var on = false; for (var d = f.a - 60; d <= f.a + 60; d += 0.5) { var b = Wd.bank(d); if (Math.hypot(b.x - f.x, b.y - f.y) < P.catchR) { var x = P.cx + (b.x - P.cx) * 1.018, y = P.cy + (b.y - P.cy) * 1.012; if (on) k.lineTo(x, y); else k.moveTo(x, y); on = true; } } k.stroke(); }
  function thick() { return g.ev.thick || P.thick; } // each evening may have its own
  function dusk() { return clamp(1 - g.left / g.ev.time, 0, 1); }
  function sunY(t) { return mix(Math.max(t + 15, -60), 58, Math.round(dusk() * 24) / 24); }

  // ---------- paper people. Drawn from the feet up; a child is about 26 tall.
  function hat(k, i, bare) {
    if (bare) return; k.fillStyle = i < 0 ? CREAM : COL[i];
    if (i <= 0) { k.beginPath(); k.arc(0, -21, 5.6, Math.PI, 0); k.fill(); k.fillStyle = i < 0 ? '#c9b99a' : DARK[0]; k.fillRect(-6, -22.4, 12, 2.6); if (!i) { k.beginPath(); k.arc(0, -28, 2.8, 0, TAU); k.fill(); } }
    else if (i === 1) { k.beginPath(); k.moveTo(-6, -20.5); k.lineTo(1.5, -34); k.lineTo(6, -20.5); k.fill(); k.fillStyle = INK; k.fillRect(-6, -22.6, 12, 2); }
    else if (i === 2) { k.fillRect(-4.6, -28, 9.2, 7); k.fillRect(-9.5, -23, 19, 2.8); k.fillStyle = CREAM; k.fillRect(-4.6, -24.8, 9.2, 1.7); }
    else { k.beginPath(); k.arc(0, -21, 5.6, Math.PI, 0); k.fill(); k.beginPath(); k.arc(-5, -26.5, 3, 0, TAU); k.arc(5, -26.5, 3, 0, TAU); k.fill(); k.fillRect(-6.4, -21.5, 2.8, 5.5); k.fillRect(3.6, -21.5, 2.8, 5.5); }
  }
  function coat(k, i) {
    k.fillStyle = i === -2 ? '#5d6579' : i < 0 ? INK : COL[i]; k.beginPath(); k.moveTo(-3.6, -17); k.lineTo(3.6, -17); k.lineTo(7, -5); k.lineTo(-7, -5); k.closePath(); k.fill(); if (i < 0) return;
    k.fillStyle = i === 1 ? INK : CREAM;
    if (i === 0) { k.beginPath(); k.arc(0, -12, 1, 0, TAU); k.arc(0, -8, 1, 0, TAU); k.fill(); }
    if (i === 1) { k.beginPath(); [[-3, -8], [3, -8], [0, -11.5]].forEach(function (d) { k.moveTo(d[0] + 1.1, d[1]); k.arc(d[0], d[1], 1.1, 0, TAU); }); k.fill(); }
    if (i === 2) { k.fillRect(-4.6, -13.2, 9.2, 1.6); k.fillRect(-5.8, -9, 11.6, 1.6); }
    if (i === 3) { k.fillRect(-3.4, -15, 1.5, 10); k.fillRect(1.9, -15, 1.5, 10); }
  }
  // o: i colour, s scale, rot, legs, skin, look, mouth, bare, sx/sy scarf, arms [[x,y]..] in world offsets from the shoulders
  function person(x, y, o) {
    var s = o.s || 1; c.save(); c.translate(x, y); if (!o.air) { c.fillStyle = 'rgba(25,40,70,.2)'; c.beginPath(); c.ellipse(0, 0, 7.5 * s, 2.6 * s, 0, 0, TAU); c.fill(); }
    c.translate(0, -(o.z || 0)); c.rotate(o.rot || 0); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    var l = o.leg || 0; c.strokeStyle = INK; c.lineWidth = 2.8; c.beginPath(); c.moveTo(-2.6, -6); c.lineTo(-3 - l, -0.8); c.moveTo(2.6, -6); c.lineTo(3 + l, -0.8); c.stroke();
    if (o.sx !== undefined) { var a = o.rot || 0, ax = -o.sx, ay = -o.sy, d = Math.hypot(ax, ay), n = clamp(d / 22, 3, 17), ux = d > 1 ? ax / d : 0, uy = d > 1 ? ay / d : 1; if (d < 40) { uy += (40 - d) / 25; d = Math.hypot(ux, uy); ux /= d; uy /= d; } var rx = ux * Math.cos(a) + uy * Math.sin(a), ry = -ux * Math.sin(a) + uy * Math.cos(a), w = Math.sin(clock * 13 + x * 0.1) * n * 0.18; o.scarf = function () { c.strokeStyle = o.sc || CREAM; c.lineWidth = 3; c.lineCap = 'butt'; c.beginPath(); c.moveTo(0, -14.6); c.quadraticCurveTo(rx * n * 0.5 - ry * w, -14.6 + ry * n * 0.5 + rx * w, rx * n + ry * w, -14.6 + ry * n - rx * w); c.stroke(); c.lineCap = 'round'; }; if (ry < 0.3) o.scarf(); }
    coat(c, o.i); c.strokeStyle = o.i < 0 ? '#454b5a' : DARK[o.i]; c.lineWidth = 3.2;
    (o.arms || []).forEach(function (h) { c.beginPath(); c.moveTo(h[0] < 0 ? -3.4 : 3.4, -14.5); c.lineTo(h[0], h[1]); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(h[0], h[1], 1.9, 0, TAU); c.fill(); });
    c.fillStyle = SKIN[o.skin || 0]; var hx = o.head || 0; c.save(); c.translate(hx, 0); c.beginPath(); c.arc(0, -20, 5, 0, TAU); c.fill(); if (o.bare) { c.fillStyle = '#4a3328'; c.beginPath(); c.arc(0, -21, 5.2, Math.PI, 0); c.fill(); }
    var e = (o.look || 0) * 1.4; c.fillStyle = INK; c.beginPath(); c.arc(e - 1.8, -19, 0.8, 0, TAU); c.arc(e + 1.8, -19, 0.8, 0, TAU); c.fill();
    if (o.mouth) { c.beginPath(); c.ellipse(e, -16.6, 1.3, 1.7, 0, 0, TAU); c.fill(); } else { c.strokeStyle = INK; c.lineWidth = 0.7; c.beginPath(); c.arc(e, -17.8, 1.4, 0.3, Math.PI - 0.3); c.stroke(); }
    hat(c, o.i, o.bare); c.restore(); c.strokeStyle = o.sc || SCARF[o.i]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-3.6, -14.4); c.lineTo(3.6, -14.4); c.stroke(); if (o.scarf && !(ry < 0.3)) o.scarf(); c.restore();
  }
  function feet(p) { var dx = p.x - P.cx, dy = p.y - P.cy, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; return { x: clamp(p.x + dx * 13, 24, WW - 24), y: p.y + dy * 9 + (dy + 1) * 14 }; }
  function seat(F, i) { if (Math.abs(F.x - P.cx) > 110) { var sd = F.x > P.cx ? 1 : -1; return { x: clamp(F.x + sd * (i % 2 ? -7 : 8), 12, WW - 12), y: F.y + 20 + i * 13 }; } var X = [-19, 19, -30, 30, 0, -8, 8], x = F.x + X[i % 7]; if (x < 9 || x > WW - 9) x = F.x - X[i % 7] * 1.6; return { x: x, y: F.y + 4 + (i % 7 > 3 ? 8 : 0) }; }

  function drawKid(b) {
    var v = V(b), lead = b === g.lead, big = b.big, i = lead ? -1 : big ? -2 : b.who, fy = b.y + 9, sc = lead ? 1.36 : big ? 1.18 : 0.95, sk = lead ? 2 : big ? big * 2 - 1 : (b.id * 3 + 1) % 4, sp = Math.hypot(b.vx, b.vy), off = b.state === 'slide' || b.state === 'train';
    if (b.state === 'home') {
      var F = feet(g.folk[v.who]), S = seat(F, v.slot), t = v.ht, k;
      if (v.soft) { if (t < 1.5) { k = ease(t / 0.25); var dn = ease((t - 1.15) / 0.35); person(mix(mix(v.fx, F.x + (F.x > WW / 2 ? -1 : 1) * [12, -12, 1, 21, -21][(v.nth - 1) % 5], k), S.x, dn), mix(mix(v.fy + 9, F.y + [1, 1, 7, 5, 5][(v.nth - 1) % 5], k), S.y, dn), { i: i, s: sc, skin: sk, z: (Math.sin(clamp(t / 1.3, 0, 1) * Math.PI)) * 10, rot: Math.sin(t * 9) * 0.2 * (1 - dn), leg: 2 + Math.sin(t * 14) * 1.5, air: k > 0.5 && dn < 0.8, arms: [[-9, -20], [9, -20]] }); return; } }
      else if (t < 1.9) { k = ease(t / 0.4); person(mix(mix(v.fx, S.x + (S.x - F.x) * 0.3, k), S.x, ease((t - 1.5) / 0.4)), mix(v.fy + 9, S.y, k), { i: i, s: sc, skin: sk, z: Math.sin(k * Math.PI) * 24 + (t < 1.5 ? 5 : 0), rot: t < 0.4 ? t * 14 : mix(1.75, 0, ease((t - 1.5) / 0.35)), leg: 3 + Math.sin(t * 20) * 2, mouth: t < 0.7, arms: [[-10, -19], [10, -19]], air: t < 0.4 }); return; }
      person(S.x, S.y, { i: i, s: sc, skin: sk, z: Math.abs(Math.sin(clock * 3 + b.id)) * 1.2, arms: [[-8, -8], [8, -8]] }); return;
    }
    if (b.state === 'snow') { // head first, legs up
      var wg = Math.sin(clock * 17 + b.id) * 2.6, p = PAL[step0], n = Math.min(1, b.t * 6), dx = b.x - P.cx, dy = b.y - P.cy, d = Math.hypot(dx, dy), x = b.x + v.ox + dx / d * 7, y = b.y + v.oy + dy / d * 7 + 6;
      c.save(); c.translate(x, y); c.rotate(Math.PI + Math.sin(clock * 5) * 0.12); c.scale(sc * 1.35, sc * 1.35 * n); c.translate(0, 13); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-2.6, -6 + 4); c.lineTo(-4 - wg, 7); c.moveTo(2.6, -2); c.lineTo(4 - wg, 7); c.stroke(); c.strokeStyle = '#c9d3dc'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7 - wg, 9); c.lineTo(-1 - wg, 9); c.moveTo(1 - wg, 9); c.lineTo(7 - wg, 9); c.stroke(); c.translate(0, 2); coat(c, i); c.restore();
      c.fillStyle = p.sh; c.beginPath(); c.ellipse(x, y + 3, 17, 9, 0, Math.PI, 0); c.fill(); c.fillStyle = p.snow; c.beginPath(); c.ellipse(x - 1, y + 4, 14, 8, 0, Math.PI, 0); c.fill(); c.fillRect(x - 15, y + 3.5, 28, 2.5); return;
    }
    var at = g.line.indexOf(b), tail = at > 0 && at === g.line.length - 1, grip = tail ? g.grip : 0, arms = [], fl = Math.sin(clock * 7 + (big ? big + 9 : b.id) * 2);
    if (off) { var ho = b.next || towed(b), hd = ho && ho.x < b.x ? 1 : -1; arms = !ho ? [[-11, -17 + fl * 3], [11, -17 - fl * 3]] : b.next && towed(b) ? [] : [[11 * hd, -18 + fl * 3]]; } // a train: the two ends wave their free hand
    else if (b.state === 'loose') { var T = g.line[g.line.length - 1], nr = Math.hypot(T.x - b.x, T.y - b.y) < 75; arms = nr ? [[T.x < b.x ? -11 : 11, -17 + fl], [T.x < b.x ? 7 : -7, -9]] : [[-9, -11 + fl * 1.5], [9, -11 - fl * 1.5]]; }
    else if (tail) { var pr = g.line[at - 1]; arms = [[pr.x < b.x ? 11 : -11, -13 - Math.min(6, sp / 60) + fl * (1 + grip * 4)]]; }
    else if (lead) { var nx = g.line[1], dd = nx ? (nx.x < b.x ? 1 : -1) : v.dir; arms = [[10 * dd, -14 - (g.down ? 2 : 0)]]; if (!nx) arms.push([-9 * dd, -10]); }
    person(b.x + v.ox + (grip ? Math.sin(clock * 60) * 1.6 * grip : 0), fy + v.oy, { i: i, s: sc, skin: sk, z: Math.sin(v.hop * Math.PI) * 7, rot: v.lean + (grip ? Math.sin(clock * 34) * 0.3 * grip : 0) + (b.state === 'loose' ? fl * 0.04 : 0), leg: clamp(sp / 90, 0, 2.2) * Math.sin(v.ph * 2), look: v.spin ? Math.sin(v.spin * 12) : v.dir * clamp(sp / 60, 0, 1), mouth: grip > 0.05 || (off && sp > 200), sx: v.sx, sy: v.sy, sc: lead || big ? '#c9b99a' : SCARF[i], arms: arms });
  }
  function towed(b) { for (var i = 0; i < g.kids.length; i++) if (g.kids[i].next === b) return g.kids[i]; return null; }
  function shoulder(b) { var v = V(b), h = b === g.lead ? 19.5 : b.big ? 17 : 13.5, z = Math.sin(v.hop * Math.PI) * 7; return { x: b.x + v.ox + Math.sin(v.lean) * h, y: b.y + v.oy + 9 - Math.cos(v.lean) * h - z }; }
  function drawHands(a, b, last) { var p = shoulder(a), r = shoulder(b), mx = (p.x + r.x) / 2, my = (p.y + r.y) / 2 + 1.5, w = last ? 3.4 - g.grip * 1.5 : 3.4; c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = a.who < 0 ? '#454b5a' : DARK[a.who]; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(mx, my); c.stroke(); c.strokeStyle = b.who < 0 ? '#454b5a' : DARK[b.who]; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(mx, my); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(mx, my, 2.3, 0, TAU); c.fill(); }
  function drawFolk(p) {
    var f = fv[p.i], F = feet(p), tl = g.line[g.line.length - 1], mine = tl !== g.lead && tl.who === p.i && !g.over, t = f.t, o = { i: p.i, s: 1.62, skin: (p.i * 2 + 1) % 4, arms: [[-12, -17], [12, -17]] }, w = Math.sin(clock * 9 + p.i);
    if (mine) { o.arms = [[-10, -24 + w * 3], [10, -24 - w * 3]]; o.z = Math.abs(w) * 3; }
    if (f.m === 'hug' && t < 1.3) { o.arms = [[-8, -21 - Math.sin(t / 1.3 * Math.PI) * 5], [8, -21 - Math.sin(t / 1.3 * Math.PI) * 5]]; o.z = 0; }
    if (f.m === 'shake' && t < 1.1) { o.head = Math.sin(t * 20) * 2.2; o.arms = [[-8, -8], [8, -8]]; o.look = Math.sin(t * 20); o.z = 0; }
    if (f.m === 'fall' && t < 1.9) { var sd = F.x > WW / 2 ? 1 : -1; o.rot = -sd * 1.5 * (t < 1.5 ? ease(t / 0.22) : 1 - ease((t - 1.5) / 0.4)); o.bare = t < 1.75; o.mouth = t < 1; o.leg = Math.sin(t * 16) * 2.5 * (t < 1.4 ? 1 : 0); o.arms = [[-12, -20], [12, -20]]; o.z = Math.abs(o.rot) * 5; }
    person(F.x, F.y, o);
  }

  // ---------- the cue. A dotted line: just where they'd go. A paper ribbon in the grown-up's colour: a hug. A dark broken strip with a jagged end: too fast
  function trace(p) { c.beginPath(); p.forEach(function (q0, i) { if (i) c.lineTo(q0[0], q0[1] + 9); else c.moveTo(q0[0], q0[1] + 9); }); }
  var reach = 0;
  function drawCue() {
    var n = g.over ? 0 : g.tailRun(), run = n ? g.line.slice(-n) : [], e = cue ? cue.end : '', sure = e === 'hug' || e === 'hard', col = e === 'hug' ? COL[cue.who] : INK;
    if (cue) {
      c.lineJoin = 'round'; c.globalAlpha = clamp(cue.a, 0, 1) * (sure ? 1 : 0.6);
      if (e === 'hug') { band(c, g.folk[cue.who], CREAM, 15); band(c, g.folk[cue.who], col, 10); c.lineCap = 'round'; c.lineJoin = 'round'; trace(cue.p); c.strokeStyle = CREAM; c.lineWidth = 8; c.stroke(); c.strokeStyle = col; c.lineWidth = 4.6; c.stroke(); }
      else if (e === 'hard') { c.lineCap = 'butt'; c.setLineDash([11, 7]); trace(cue.p); c.strokeStyle = CREAM; c.lineWidth = 6.6; c.stroke(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }
      else { c.lineCap = 'round'; c.setLineDash([0.1, 7]); trace(cue.p); c.strokeStyle = CREAM; c.lineWidth = 2.6; c.stroke(); c.setLineDash([]); }
      c.globalAlpha = 1;
    }
    // the reach of the last hand, only while it can really catch someone
    var T0 = g.line[g.line.length - 1], tv = Math.hypot(T0.vx || 0, T0.vy || 0), can = !g.over && g.down && tv < World.P.joinV && g.kids.some(function (q) { return q.state === 'loose' && !q.cool && (T0.who < 0 || q.who === T0.who || tv < World.P.strangeV); });
    reach += ((can && !(cue && sure) ? 1 : 0) - reach) * 0.18;
    if (reach > 0.02) { c.globalAlpha = reach * 0.42; c.fillStyle = CREAM; c.beginPath(); c.ellipse(T0.x, T0.y + 6, World.P.joinR - 7, (World.P.joinR - 7) * 0.86, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    // everyone who would go stands on one strip of paper
    if (run.length) [[CREAM, 12, 5.6, 6], sure && cue.live && g.down ? [col, 9.6, 3.8, 3] : null].forEach(function (s) { if (!s) return; c.strokeStyle = c.fillStyle = s[0]; c.lineWidth = s[3]; c.lineCap = c.lineJoin = 'round'; c.beginPath(); run.forEach(function (b, i) { if (i) c.lineTo(b.x, b.y + 9); else c.moveTo(b.x, b.y + 9); }); c.stroke(); run.forEach(function (b) { c.beginPath(); c.ellipse(b.x, b.y + 9.5, s[1], s[2], 0, 0, TAU); c.fill(); }); });
  }
  function drawMark() { // the landing mark, over the people so a grown-up never hides it
    if (!cue) return; var z = cue.p[cue.p.length - 1], x = z[0], y = z[1] + 9, e = cue.end, k = 0.7 + 0.3 * ease(cue.t / 0.09), i, a = clamp(cue.a, 0, 1);
    if (e === 'hug') { c.globalAlpha = a; [[CREAM, 10], [COL[cue.who], 7]].forEach(function (s) { c.fillStyle = s[0]; c.beginPath(); c.arc(x, y, s[1] * k, 0, TAU); c.fill(); }); }
    else if (e === 'hard') { c.globalAlpha = a; [[CREAM, 15, 8], [INK, 11.5, 5]].forEach(function (s) { c.fillStyle = s[0]; c.beginPath(); for (i = 0; i < 16; i++) { var t = i * Math.PI / 8 + 0.2, q0 = s[i % 2 ? 2 : 1] * k; c.lineTo(x + Math.cos(t) * q0, y + Math.sin(t) * q0); } c.fill(); }); }
    else { c.globalAlpha = a * 0.75; c.fillStyle = CREAM; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }

  function draw() {
    var st = clamp(Math.floor(dusk() * 6), 0, 5), key = [st, view.s.toFixed(4), view.y.toFixed(1), W, H, eve, seed, Math.round(dusk() * 24)].join(), p;
    if (key !== bgKey) { if (st !== step0 && step0 >= 0 && !shown) { old.width = bg.width; old.height = bg.height; old.getContext('2d').drawImage(bg, 0, 0); fade = 0; } step0 = st; drawBg(st); bgKey = key; $('mute').className = st > 2 ? 'late' : ''; }
    p = PAL[st]; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); if (fade < 1 && !shown) { c.globalAlpha = 1 - fade; c.drawImage(old, 0, 0); c.globalAlpha = 1; }
    var sh = shake ? Math.sin(clock * 70) * 3 * shake : 0; c.setTransform(D * view.s, 0, 0, D * view.s, (view.x + sh) * D, view.y * D);
    c.save(); pond(c, 1); c.clip(); var fin = overT < 0 ? 0 : ease(overT / 1.5); if (fin < 1) { c.globalAlpha = 1 - fin; c.drawImage(ink, 0, 0, WW, WH); } if (fin) { c.globalAlpha = fin; c.drawImage(all, 0, 0, WW, WH); } c.globalAlpha = 1;
    cracks.forEach(function (k) { c.globalAlpha = clamp((2.2 - k.t) * 1.2, 0, 1); [[INK, 1.5, 0], ['#ffffff', 0.9, -1]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); k.l.forEach(function (l) { var n = Math.ceil(k.g * (l.length - 1)); c.moveTo(l[0][0], l[0][1] + s[2]); for (var j = 1; j <= n; j++) c.lineTo(l[j][0], l[j][1] + s[2]); }); c.stroke(); }); }); c.globalAlpha = 1; c.restore();
    drawTally(); drawCue();
    var L = [], i; g.kids.forEach(function (b) { L.push([b.state === 'home' ? feet(g.folk[b.who]).y + 0.5 + V(b).slot * 0.1 : b.y + 9 + (b.state === 'snow' ? 6 : 0), drawKid, b]); }); g.big.concat(g.lead).forEach(function (b) { L.push([b.y + 9, drawKid, b]); }); g.folk.forEach(function (f) { L.push([feet(f).y, drawFolk, f]); });
    for (i = 1; i < g.line.length; i++) L.push([(g.line[i].y + g.line[i - 1].y) / 2 + 9.01, drawHands, g.line[i - 1], g.line[i], i === g.line.length - 1]);
    g.kids.forEach(function (b) { if (b.next) L.push([(b.y + b.next.y) / 2 + 9.01, drawHands, b, b.next, false]); });
    L.sort(function (a, b) { return a[0] - b[0]; }); L.forEach(function (e) { e[1](e[2], e[3], e[4]); }); drawMark();
    fx.forEach(function (f) { c.fillStyle = f.c; c.globalAlpha = f.t > 0.6 ? (0.9 - f.t) / 0.3 : 1; c.beginPath(); c.arc(f.x, f.y - f.z, f.r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    hats.forEach(function (h) { var t = clamp(h.t / 0.9, 0, 1), F = h; c.save(); c.translate(F.x + h.dx * t, F.y - 34 * (1 - t) - Math.sin(t * Math.PI) * 42); c.rotate(t * 7.2 * Math.sign(h.dx)); c.scale(1.62, 1.62); c.translate(0, 23); hat(c, h.i); c.restore(); });
    plus.forEach(function (h) { if (h.t < 0) return; c.globalAlpha = clamp((2.2 - h.t) * 3, 0, 1); c.font = 'bold ' + (21 + 2 * Math.min(h.n, 6)) + 'px Georgia,serif'; c.textAlign = 'center'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.fillStyle = CREAM; var y = h.y - 12 * ease(h.t * 3); c.strokeText('+' + h.n, h.x, y); c.fillText('+' + h.n, h.x, y); }); c.globalAlpha = 1;
    if (idle > 1.5) finger();
  }
  function finger() { // a fingertip that leads the way round
    var a = clock * 2.1, x = P.cx + Math.cos(a) * 62, y = P.cy + 40 + Math.sin(a) * 50; c.globalAlpha = clamp((idle - 1.5) * 3, 0, 1); c.strokeStyle = CREAM; c.lineWidth = 3; c.lineCap = 'butt'; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(P.cx, P.cy + 40, 62, 50, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(x, y); c.rotate(-0.35); c.fillStyle = INK; c.beginPath(); c.arc(0, 9, 12, Math.PI, 0); c.lineTo(12, 58); c.lineTo(-12, 58); c.fill(); c.fillStyle = '#f2c9a5'; c.beginPath(); c.arc(0, 9, 10, Math.PI, 0); c.lineTo(10, 48); c.lineTo(-10, 48); c.fill(); c.fillStyle = '#fbe6d3'; c.beginPath(); c.ellipse(0, 7, 5.5, 6.5, 0, 0, TAU); c.fill(); c.fillStyle = '#cf3b2b'; c.fillRect(-12, 46, 24, 14); c.restore(); c.globalAlpha = 1;
  }

  // ---------- the loop
  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (paused) return;
    if (Math.abs(dt - 1 / 60) < 0.0025) dt = 1 / 60; acc += dt; var n = Math.floor(acc / DT + 0.01); acc = Math.max(0, acc - n * DT); if (n) tick(n);
    var t0 = performance.now(); draw(); api.frames++; api.drawMs += performance.now() - t0;
  }
  var api = window.__game = { world: null, evening: 0, log: [], frames: 0, drawMs: 0, start: start, view: view, pause: function (v) { paused = v !== false; acc = 0; }, advance: function (s) { tick(Math.round(s / DT)); draw(); } };
  addEventListener('resize', size); document.addEventListener('visibilitychange', function () { if (document.hidden) { if (hiss) hiss.gain.setTargetAtTime(0, A.currentTime, 0.05); } last = performance.now(); });
  muteUI(); start(q.has('e') ? +q.get('e') : store.next, q.has('seed') ? +q.get('seed') : 0); size(); requestAnimationFrame(frame);
})();
