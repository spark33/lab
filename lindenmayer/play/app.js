// Every Bud: the game. Plain JS, no dependencies. engine.js decides growth; this file draws and listens.
(function () {
  'use strict';
  const E = Engine, { DIRS, key, unkey, toXY, rot, underground } = E;
  const $ = (id) => document.getElementById(id);
  const C = { paper: '#e8ebdc', ink: '#1d2b26', leaf: '#2a7038', young: '#74a860', bloom: '#d4432c', drop: '#1c69b0', faint: '#a9b0a0', stone: '#8d9489', quiet: '#56625a', nest: '#6f4b2c' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const levels = typeof Levels !== 'undefined' ? Levels : [];
  if (!levels.length) { $('name').textContent = 'No plots found'; return; }

  // ---------- saving ----------
  const STORE = 'every-bud-1';
  let save = { cards: {}, done: {}, best: {}, last: 0, pressed: [], mute: false, ended: false }; // the free plot's twig is cards.free
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) { /* storage blocked */ }
  save.pressed = Array.isArray(save.pressed) ? save.pressed.filter((p) => p && p.A && Array.isArray(p.A.stems)).slice(0, 12) : [];
  let dry = false; // URL helpers don't write progress
  function keep() { const d = dry; dry = false; store(); dry = d; } // settings are kept even from a helper link
  function store() { if (!dry) try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) { /* storage blocked */ } }

  // ---------- cards ----------
  // An editable card is an engine card plus stable ids (su per stem, bu per bud), so the plant can slide instead of blink.
  let uid = 0;
  const plain = (c) => ({ stems: c.stems.map((s) => s.slice()), buds: Object.assign({}, c.buds) });
  function dress(c) {
    c = plain(c || E.emptyCard());
    const on = { '0,0': 1 };
    c.stems = c.stems.filter((s) => on[key(s[0], s[1])] && (on[key(...E.stemEnd(s))] = 1)); // an older save may hold a loose stem
    for (const k in c.buds) if (!on[k]) delete c.buds[k];
    c.su = c.stems.map((s) => 's' + key(...E.stemEnd(s)));
    c.bu = {};
    for (const k in c.buds) c.bu[k] = 'b' + k;
    return c;
  }
  const copy = (c) => Object.assign(plain(c), { su: c.su.slice(), bu: Object.assign({}, c.bu) });
  const incoming = (c, k) => c.stems.findIndex((s) => key(...E.stemEnd(s)) === k);

  // ---------- free plot ----------
  const FREE = { id: 'free', free: true, name: 'Free plot', most: 5, days: 5, budget: 6, par: 0, text: 'No goals here. Tap a bud to turn it white.', drops: [], stones: [], nests: [], blooms: [] };
  const HEAVY = 1500, SHEET = 12; // stem copies a phone can redraw smoothly; pressed free plants kept
  const freeOpen = () => levels.length < 4 || levels[3].id in save.done;
  function lastDay(set) { // the last whole day that stays under HEAVY
    const days = E.grow(FREE, set, FREE.most - 1).history;
    for (let d = 1, n = 0; d <= FREE.most; d++) { for (const b of days[d - 1] || []) n += set[b.c] ? set[b.c].stems.length : 0; if (n > HEAVY) return d - 1; }
    return FREE.most;
  }
  const limit = () => { if (level.free) level.days = lastDay(cards); };
  const flat = (o) => JSON.stringify(['A', 'B'].map((c) => (o[c] ? [o[c].stems.map(String).sort(), Object.entries(o[c].buds).sort()] : 0)));

  // ---------- sound: one soft note a day in replays ----------
  let ac = null, played = 0;
  function wakeSound() { // browsers only allow sound after a touch or key
    if (save.mute) return;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ac = new A(); }
      if (ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) { /* play on in silence */ }
  }
  function note(d) {
    if (save.mute || !ac) return;
    try {
      if (ac.state !== 'running') return;
      const t = ac.currentTime, f = 261.63 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][(d - 1) % 8] / 12);
      for (const [k, v, len] of [[1, 0.06, 0.9], [2, 0.015, 0.4]]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
      }
      played++;
    } catch (e) { /* play on in silence */ }
  }
  for (const t of ['pointerup', 'click', 'keydown']) document.addEventListener(t, wakeSound, true);
  const mutes = [$('mute'), $('mute2')];
  function drawMute() {
    for (const b of mutes) { b.setAttribute('aria-pressed', !!save.mute); b.innerHTML = `<svg viewBox="0 0 22 18" width="22" height="18" aria-hidden="true"><path d="M1 6.5v5h3.5L9 15.5v-13L4.5 6.5z" fill="currentColor"/><path d="${save.mute ? 'M13 6l6 6M19 6l-6 6' : 'M12.5 6q2 3 0 6M15.5 3.5q4 5.5 0 11'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`; }
  }

  // ---------- state ----------
  let li = 0, level, cards, tab = 'A', day = 0, past = [], bloomed = false, bloomT = 0, plantNow, goals, drawn = false, tapped = false, helper = false, celebrating = 0;
  let playing = false, skipped = false, pin = null, edits = 0, stuck = false, stuckT = 0, presses = 0, ghosts = [];
  const slow = {}; // how often a level has shown its slow growth
  const editable = (c) => !(level.locked && level.locked[c]);
  const letters = () => (cards.B ? ['A', 'B'] : ['A']);
  const used = () => letters().filter(editable).reduce((n, c) => n + cards[c].stems.length, 0);

  // Same walk as Engine.grow, but every stem remembers which bud and which card stem it came from.
  function trace(days) {
    const stone = new Set((level.stones || []).map((p) => key(...p)));
    const segs = [], blocked = [], touched = { '0,0': 0 }, seen = new Set(), bseen = new Set();
    let buds = [{ q: 0, r: 0, h: 0, c: level.seed || 'A', id: 'o', pa: null }], real = 0;
    for (let d = 1; d <= days; d++) {
      const next = new Map();
      for (const b of buds) {
        const card = cards[b.c];
        if (!card || !card.stems.length) { next.set(key(b.q, b.r) + b.h + b.c, b); continue; }
        const alive = { '0,0': { n: 0, a: b.pa } };
        card.stems.forEach((s, i) => {
          const from = alive[key(s[0], s[1])];
          if (!from) return;
          const [oq, or] = rot(s[0], s[1], b.h), dir = (s[2] + b.h) % 6;
          const q = b.q + oq, r = b.r + or, eq = q + DIRS[dir][0], er = r + DIRS[dir][1];
          const id = q < eq || (q === eq && r < er) ? key(q, r) + '|' + key(eq, er) : key(eq, er) + '|' + key(q, r);
          const u = b.c + card.su[i];
          if (stone.has(key(eq, er)) || underground(eq, er)) {
            if (!bseen.has(id)) { bseen.add(id); blocked.push({ q, r, dir, day: d, u }); }
            return;
          }
          const a = b.id + '/' + card.su[i], loc = key(...E.stemEnd(s)), dup = seen.has(id);
          alive[loc] = { n: from.n + 1, a };
          if (!dup) { seen.add(id); real++; }
          segs.push({ a, pa: from.a, u, q, r, eq, er, dir, day: d, step: from.n, dup });
          if (!(key(eq, er) in touched)) touched[key(eq, er)] = d;
          const c = card.buds[loc];
          if (c) next.set(key(eq, er) + dir + c, { q: eq, r: er, h: dir, c, id: b.id + '.' + card.bu[loc], pa: a });
        });
      }
      buds = [...next.values()];
      if (real > 6000) break;
    }
    return { segs, blocked, touched, buds };
  }

  // ---------- garden: animated plant ----------
  const cv = $('view'), cx = cv.getContext('2d');
  let W = 0, H = 0, limbs = new Map(), tips = new Map(), dying = [], t0 = 0, dur = 0, running = false, last = 0;
  let cam = null, camTo = { x: 0, u: 30 }, zoom = 0, marks = [], hot = null, hotV = 0, hotShown = null;
  const LAG = 16;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
  const thick = (d) => 0.19 * Math.pow(0.76, d - 1);

  function regrow(ms) {
    plantNow = trace(day);
    if (calm.matches) ms = 0;
    const old = limbs, oldTips = tips;
    limbs = new Map(); tips = new Map(); dying = ms ? dying.slice(-400) : [];
    for (const s of plantNow.segs) {
      const [x, y] = toXY(s.eq, s.er), o = old.get(s.a), p = s.pa && limbs.get(s.pa);
      const fx = o ? o.x : p ? p.fx : 0, fy = o ? o.y : p ? p.fy : 0, w = thick(s.day);
      limbs.set(s.a, { s, p, fx, fy, tx: x, ty: y, x: fx, y: fy, x0: 0, y0: 0, w, k: s.step % 2 ? 1 : -1 });
    }
    for (const b of plantNow.buds) {
      const o = oldTips.get(b.id), a = b.h * Math.PI / 3;
      let f = o ? o.a : a;
      while (a - f > Math.PI) f += 2 * Math.PI;
      while (f - a > Math.PI) f -= 2 * Math.PI;
      tips.set(b.id, { b, limb: b.pa && limbs.get(b.pa), fa: f, ta: a, a: f, fs: o ? o.s : 0, s: 0 });
    }
    const now = performance.now();
    if (ms) old.forEach((o, a) => { if (!limbs.has(a) && !o.s.dup) dying.push({ x0: o.x0, y0: o.y0, x: o.x, y: o.y, w: o.w, k: o.k, day: o.s.day, t: now }); });
    t0 = now; dur = ms;
    readMarks(); frameUp(); wake();
  }

  function readMarks() {
    const end = day === level.days, ends = new Set(plantNow.buds.map((b) => key(b.q, b.r)));
    for (const m of marks) {
      const on = m.t === 'bloom' ? end && ends.has(m.k) : m.t !== 'stone' && m.k in plantNow.touched;
      if (on !== m.on) { m.on = on; m.at = performance.now(); }
    }
  }

  // Framing: fit the marks once, then step out only if the plant leaves the frame.
  function frameUp(jump) {
    if (!W) return;
    let x0 = -2.4, x1 = 2.4, y1 = 4;
    for (const m of marks) { x0 = Math.min(x0, m.x - 1); x1 = Math.max(x1, m.x + 1); y1 = Math.max(y1, m.y + 1); }
    let px0 = x0, px1 = x1, py1 = y1;
    for (const s of plantNow.segs) { const [x, y] = toXY(s.eq, s.er); if (x < px0) px0 = x; if (x > px1) px1 = x; if (y > py1) py1 = y; }
    const soil = H - soilH(), fit = (a, b, c) => Math.min(W / (b - a), soil / c, 54), base = fit(x0, x1, y1);
    const need = fit(px0 - 0.4, px1 + 0.4, py1 + 0.4);
    let k = 0;
    while (k < (level.free ? 15 : 6) && base / Math.pow(1.22, k) > need * 1.001) k++;
    if (k > zoom || k < zoom - 1 || k === 0 || jump) zoom = k; // don't bounce between two sizes
    const u = base / Math.pow(1.22, zoom), half = W / 2 / u - 0.3, lo = px1 - half, hi = px0 + half; // stay centred on the marks, pan only as far as needed
    camTo = { x: lo > hi ? (px0 + px1) / 2 : Math.max(lo, Math.min(hi, (x0 + x1) / 2)), u };
    if (jump || !cam || calm.matches) cam = Object.assign({}, camTo);
  }
  const soilH = () => Math.min(30, H * 0.09);
  const sx = (x) => W / 2 + (x - cam.x) * cam.u, sy = (y) => H - soilH() - y * cam.u;

  function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    now = Math.max(now, last);
    const dt = Math.min(50, now - last); last = now;
    let busy = false;
    limbs.forEach((l) => {
      const t = dur ? (now - t0 - (l.s.day - 1) * LAG) / dur : 1, e = ease(t);
      if (t < 1) busy = true;
      l.x = l.fx + (l.tx - l.fx) * e; l.y = l.fy + (l.ty - l.fy) * e;
      l.x0 = l.p ? l.p.x : 0; l.y0 = l.p ? l.p.y : 0;
    });
    tips.forEach((p) => {
      const e = dur ? ease((now - t0 - 60) / dur) : 1;
      if (e < 1) busy = true;
      p.a = p.fa + (p.ta - p.fa) * e; p.s = p.fs + (1 - p.fs) * e;
    });
    dying = dying.filter((d) => now - d.t < 140);
    if (dying.length) busy = true;
    const c = 1 - Math.pow(0.988, dt);
    cam.x += (camTo.x - cam.x) * c; cam.u += (camTo.u - cam.u) * c;
    if (Math.abs(cam.u - camTo.u) > 0.03 || Math.abs(cam.x - camTo.x) > 0.005) busy = true; else cam = Object.assign({}, camTo);
    const hv = hot ? 1 : 0;
    if (hot) hotShown = hot;
    hotV = calm.matches ? hv : hotV + Math.sign(hv - hotV) * Math.min(Math.abs(hv - hotV), dt / 120);
    if (hotV !== hv) busy = true;
    for (const m of marks) if (now - m.at < 420) busy = true;
    if (bloomed && now - bloomT < 1400) busy = true;
    paint(now, busy);
    if (busy) requestAnimationFrame(tick); else running = false;
  }

  const hex = (a, b, t) => '#' + [1, 3, 5].map((i) => { const p = (h) => parseInt(h.slice(i, i + 2), 16); return Math.round(p(a) + (p(b) - p(a)) * t).toString(16).padStart(2, '0'); }).join('');
  let crowd = 0; // 0 to 1: how far older growth steps back in a dense plant
  const tone = (d, n) => { n = n || level.days; const t = n > 1 ? Math.min(1, (d - 1) / (n - 1)) : 0; return hex(hex(C.leaf, C.young, t), C.paper, crowd * 0.5 * (1 - t)); };
  // one tapered, slightly bowed stem added to the current path; both ends sit exactly on lattice nodes
  function stemPath(c, ax, ay, bx, by, wa, wb, bow) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if (L < 0.4) return;
    const nx = -dy / L, ny = dx / L, mx = (ax + bx) / 2 + nx * bow * L, my = (ay + by) / 2 + ny * bow * L, wm = (wa + wb) / 2;
    c.moveTo(ax + nx * wa, ay + ny * wa);
    c.quadraticCurveTo(mx + nx * wm, my + ny * wm, bx + nx * wb, by + ny * wb);
    c.lineTo(bx - nx * wb, by - ny * wb);
    c.quadraticCurveTo(mx - nx * wm, my - ny * wm, ax - nx * wa, ay - ny * wa);
    c.closePath();
    if (wb > 0.9) { c.moveTo(bx + wb, by); c.arc(bx, by, wb, 0, 7, true); }
  }
  function limbPath(l, fat) {
    const w = l.w * cam.u / 2, n = l.s ? l.s.step : 0, min = 0.65;
    stemPath(cx, sx(l.x0), sy(l.y0), sx(l.x), sy(l.y), Math.max(min, w * Math.pow(0.95, n)) + fat, Math.max(min, w * Math.pow(0.95, n + 1.6)) + fat, 0.045 * l.k);
  }
  function fillLimbs(list, fat) { // small batches: one huge path is slow to rasterise
    for (let i = 0; i < list.length; i += 40) { cx.beginPath(); for (let j = i; j < Math.min(list.length, i + 40); j++) limbPath(list[j], fat); cx.fill(); }
  }
  function budPath(x, y, a, r) { // teardrop pointing along a (clockwise from up)
    const s = Math.sin(a), c = -Math.cos(a), at = (f, g) => [x + s * f * r - c * g * r, y + c * f * r + s * g * r];
    cx.moveTo(...at(-0.5, 0));
    cx.bezierCurveTo(...at(-0.4, 1.15), ...at(0.9, 0.95), ...at(2, 0));
    cx.bezierCurveTo(...at(0.9, -0.95), ...at(-0.4, -1.15), ...at(-0.5, 0));
  }
  function flowerPath(x, y, r, a, c) {
    c = c || cx;
    for (let i = 0; i < 5; i++) {
      const t = a + i * Math.PI * 0.4, px = x + Math.cos(t) * r * 0.58, py = y + Math.sin(t) * r * 0.58;
      c.moveTo(px + Math.cos(t) * r * 0.46, py + Math.sin(t) * r * 0.46);
      c.ellipse(px, py, r * 0.46, r * 0.36, t, 0, 7);
    }
  }

  function paint(now, moving) {
    const u = cam.u, soil = sy(0);
    cx.clearRect(0, 0, W, H);
    // lattice dots
    if (u > 9) {
      cx.fillStyle = C.faint; cx.globalAlpha = Math.min(0.75, (u - 7) / 24);
      const q0 = Math.floor((cam.x - W / 2 / u) / 0.866), q1 = Math.ceil((cam.x + W / 2 / u) / 0.866), top = soil / u, z = u > 24 ? 2 : 1.4;
      for (let q = q0; q <= q1; q++) for (let r = Math.ceil(-q / 2); r + q / 2 <= top; r++) cx.fillRect(sx(q * 0.8660254) - z / 2, sy(r + q / 2) - z / 2, z, z);
      cx.globalAlpha = 1;
    }
    // soil: a ruled line with engraver's ticks
    cx.strokeStyle = C.ink; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(0, soil + 1); cx.lineTo(W, soil + 1); cx.stroke();
    cx.lineWidth = 1; cx.beginPath();
    for (let i = 0, x = 4; x < W; i++, x += 9 + (i * 7) % 5) { const l = 4 + (i * 13) % 9; cx.moveTo(x, soil + 5); cx.lineTo(x - l * 0.7, soil + 5 + l); }
    cx.stroke();

    // plant, oldest wood last so it sits on top
    const by = [];
    limbs.forEach((l) => { if (!l.s.dup || (moving && limbs.size < 900)) (by[l.s.day] = by[l.s.day] || []).push(l); });
    const way = route1();
    cx.globalAlpha = way ? 0.4 : 1 - 0.6 * hotV;
    let many = 0; limbs.forEach((l) => { if (!l.s.dup) many++; });
    crowd = bloomed || celebrating ? 0 : Math.max(0, Math.min(1, (many - 50) / 90));
    for (let i = 1; i < by.length; i++) { const d = crowd ? i : by.length - i; if (by[d]) { cx.fillStyle = playing && d === day ? C.ink : tone(d); fillLimbs(by[d], 0); } }
    for (const d of dying) {
      const t = ease((now - d.t) / 140);
      cx.globalAlpha = 1 - t; cx.fillStyle = tone(d.day); cx.beginPath();
      limbPath({ x0: d.x0, y0: d.y0, x: d.x + (d.x0 - d.x) * t, y: d.y + (d.y0 - d.y) * t, w: d.w, k: d.k }, 0); cx.fill();
    }
    cx.globalAlpha = 1;
    if (hotV > 0) {
      cx.globalAlpha = hotV; cx.fillStyle = C.ink;
      const mine = []; limbs.forEach((l) => { if (l.s.u === hotShown && (!l.s.dup || moving)) mine.push(l); });
      fillLimbs(mine, 0.9); cx.globalAlpha = 1;
    }
    if (way) { cx.fillStyle = C.ink; fillLimbs(way, 0.9); }
    // the stem that ran into a nest
    const hit = new Set(marks.filter((m) => m.t === 'nest' && m.on).map((m) => m.k));
    if (hit.size && !way) { const bad = []; limbs.forEach((l) => { if (!l.s.dup && hit.has(key(l.s.eq, l.s.er))) bad.push(l); }); cx.fillStyle = C.ink; fillLimbs(bad, 0.8); }
    // stems cut short: a stub with a cross bar
    const cut = dur ? ease((now - t0) / dur) : 1;
    cx.globalAlpha = cut; cx.lineCap = 'round';
    for (const b of plantNow.blocked) {
      if (underground(b.q + DIRS[b.dir][0], b.r + DIRS[b.dir][1])) continue; // the soil line already says why
      const [x, y] = toXY(b.q, b.r), [dx, dy] = toXY(...DIRS[b.dir]), f = 0.3, ex = sx(x + dx * f), ey = sy(y + dy * f), n = Math.max(2.5, u * 0.11);
      cx.strokeStyle = tone(b.day); cx.lineWidth = Math.max(1.3, thick(b.day) * u * 0.8);
      cx.beginPath(); cx.moveTo(sx(x), sy(y)); cx.lineTo(ex, ey); cx.stroke();
      cx.strokeStyle = C.ink; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(ex - dy * n, ey - dx * n); cx.lineTo(ex + dy * n, ey + dx * n); cx.stroke();
    }
    cx.globalAlpha = 1;
    // buds, or flowers once solved
    const open = bloomed && day === level.days, n = tips.size, R = Math.max(7, u * 0.44) / 2; // half a goal bloom
    if (way && !bloomed) cx.globalAlpha = 0.4;
    for (const c of ['B', 'A']) {
      cx.beginPath();
      const eyes = [], spots = new Set();
      let i = 0;
      tips.forEach((p) => {
        const t = open ? (calm.matches ? 1 : ease((now - bloomT - 700 * (i / n)) / 420)) : 0; i++;
        if (p.b.c !== c) return;
        const x = sx(p.limb ? p.limb.x : 0), y = sy(p.limb ? p.limb.y : 0);
        const at = marks.length && marks.find((m) => (m.t === 'bloom' || m.t === 'drop') && m.q === p.b.q && m.r === p.b.r);
        if (at && at.t === 'bloom' && at.on) return; // the goal's own flower is open here
        if (t > 0 && !at) { const sp = key(p.b.q, p.b.r); if (spots.has(sp)) return; spots.add(sp); flowerPath(x, y, R * (0.35 + 0.65 * t), p.a + (1 - t)); eyes.push([x, y, R * 0.2 * t]); }
        else {
          budPath(x, y, p.a, Math.max(1.9, u * (level.days > 3 ? 0.13 : 0.15)) * p.s);
          if (c === 'B') { cx.strokeStyle = C.ink; cx.lineWidth = 2.2; cx.stroke(); cx.fillStyle = C.paper; cx.fill(); cx.beginPath(); } // one by one, so two on a node stay two
        }
      });
      cx.fillStyle = c === 'A' ? C.bloom : C.paper; cx.strokeStyle = c === 'A' ? C.paper : C.ink; cx.lineWidth = c === 'A' ? 0.8 : 2;
      if (c === 'B' || open) cx.stroke();
      cx.fill();
      cx.fillStyle = C.ink; cx.beginPath();
      for (const [x, y, r] of eyes) { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, 7); }
      cx.fill();
    }
    cx.globalAlpha = 1;
    for (const m of marks) drawMark(m, now); // goals stay readable however dense the plant gets
    if (way) dayNumbers(way);
  }

  // ---------- why: the route from the soil to one piece ----------
  function route1() { // the pinned piece and its parents, soil first
    if (!pin || playing || hot || !limbs.has(pin)) return null;
    const list = [];
    for (let l = limbs.get(pin); l; l = l.p) list.unshift(l);
    return list;
  }
  function dayNumbers(way) { // one beside each day's part, on the emptier side
    const pt = (l, t) => [sx(l.x0 + (l.x - l.x0) * t), sy(l.y0 + (l.y - l.y0) * t)];
    const busy = marks.map((m) => [sx(m.x), sy(m.y)]).concat(way.map((l) => pt(l, 0.5)), way.map((l) => pt(l, 1)));
    cx.font = `14px ${getComputedStyle(document.body).fontFamily}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    for (let d = 1; d <= day; d++) {
      const part = way.filter((l) => l.s.day === d);
      if (!part.length) continue;
      const l = part[part.length >> 1], [x, y] = pt(l, 0.5), a = l.s.dir * Math.PI / 3, room = (p) => Math.min(...busy.map((b) => Math.hypot(b[0] - p[0], b[1] - p[1])));
      const [nx, ny] = [1, -1].map((f) => [x + Math.cos(a) * 13 * f, y + Math.sin(a) * 13 * f]).sort((p, q) => room(q) - room(p))[0];
      cx.strokeStyle = C.paper; cx.lineWidth = 5; cx.strokeText(d, nx, ny); cx.fillStyle = C.ink; cx.fillText(d, nx, ny);
    }
  }
  const reach = (k) => { const b = plantNow.buds.find((t) => t.pa && key(t.q, t.r) === k), s = plantNow.segs.find((t) => key(t.eq, t.er) === k); return b && level.blooms.some((m) => key(...m) === k) ? b.pa : s ? s.a : null; };
  function showWhy(a, tapped) {
    pin = a;
    const c = a && limbs.get(a).s.u[0];
    if (tapped && c && c !== tab) { tab = c; drawCardTop(); }
    drawPad(); wake();
  }
  function tapGarden(e) {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = null, d = 22;
    for (const m of marks) { const t = Math.hypot(sx(m.x) - x, sy(m.y) - y); if (m.t !== 'stone' && t < d) { d = t; best = m; } }
    if (best) { const a = reach(best.k); showWhy(a, true); if (!a && best.t !== 'nest') say('Not reached yet'); return; }
    limbs.forEach((l, a) => {
      if (l.s.dup) return;
      const ax = sx(l.x0), ay = sy(l.y0), dx = sx(l.x) - ax, dy = sy(l.y) - ay, f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), t = Math.hypot(ax + dx * f - x, ay + dy * f - y);
      if (t < d - 1) { d = t; best = a; } // near a joint the older stem wins
    });
    showWhy(best, true);
  }

  function drawMark(m, now) {
    const u = cam.u, x = sx(m.x), y = sy(m.y), k = calm.matches ? 1 : ease((now - m.at) / 260), v = m.on ? k : 1 - k;
    const r = Math.max(6.5, u * 0.3);
    cx.lineWidth = 1.7; cx.lineJoin = 'round';
    if (m.t === 'drop') {
      const p = r * (1 + 0.25 * Math.sin(Math.PI * k) * (m.on ? 1 : 0));
      const drop = () => { cx.beginPath(); cx.moveTo(x, y - p * 1.35); cx.bezierCurveTo(x + p * 0.35, y - p * 0.6, x + p * 0.9, y - p * 0.2, x + p * 0.9, y + p * 0.2); cx.arc(x, y + p * 0.2, p * 0.9, 0, Math.PI); cx.bezierCurveTo(x - p * 0.9, y - p * 0.2, x - p * 0.35, y - p * 0.6, x, y - p * 1.35); cx.closePath(); };
      drop(); cx.strokeStyle = C.paper; cx.lineWidth = 6; cx.stroke(); cx.lineWidth = 1.7; cx.fillStyle = C.paper; cx.fill();
      if (v > 0) { cx.save(); drop(); cx.clip(); cx.fillStyle = C.drop; cx.fillRect(x - p * 1.5, y + p * 1.2 - p * 2.7 * v, p * 3, p * 3); cx.restore(); }
      drop(); cx.strokeStyle = C.drop; cx.stroke();
    } else if (m.t === 'stone') {
      const s = u * 0.42;
      cx.beginPath();
      for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7 + m.seed, f = s * (0.88 + 0.16 * Math.sin(m.seed * 9 + i * 2.3)); cx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * f, y + Math.sin(a) * f * 0.86); }
      cx.closePath(); cx.lineWidth = s * 0.3 + 4; cx.strokeStyle = C.paper; cx.stroke(); cx.lineWidth = s * 0.3; cx.strokeStyle = cx.fillStyle = C.stone; cx.stroke(); cx.fill();
      cx.strokeStyle = C.paper; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(x - s * 0.45, y - s * 0.2); cx.lineTo(x - s * 0.05, y - s * 0.45); cx.moveTo(x - s * 0.45, y + s * 0.12); cx.lineTo(x + s * 0.2, y - s * 0.28); cx.stroke();
    } else if (m.t === 'nest') {
      const p = Math.max(r * 1.25, m.on ? 9.5 : 0), egg = (ex, ey) => { cx.beginPath(); cx.ellipse(ex, ey, p * 0.27, p * 0.36, 0, 0, 7); };
      const bowl = () => { cx.beginPath(); cx.moveTo(-p, 0); cx.quadraticCurveTo(-p * 0.8, p * 0.85, 0, p * 0.85); cx.quadraticCurveTo(p * 0.8, p * 0.85, p, 0); cx.closePath(); };
      const eggs = m.on ? [] : [[-0.42, -0.12], [0.42, -0.12], [0, -0.26]];
      cx.save(); cx.translate(x, y);
      cx.strokeStyle = C.paper; cx.lineWidth = 6; bowl(); cx.stroke(); for (const g of eggs) { egg(g[0] * p, g[1] * p); cx.stroke(); }
      cx.strokeStyle = C.ink; cx.lineWidth = 1.7; cx.fillStyle = C.paper;
      for (const g of eggs) { egg(g[0] * p, g[1] * p); cx.fill(); cx.stroke(); }
      bowl(); cx.fillStyle = m.on ? C.nest : C.paper; cx.fill(); cx.stroke();
      cx.beginPath();
      if (m.on) { cx.strokeStyle = C.paper; cx.lineWidth = 1.6; cx.moveTo(p * 0.1, 0); cx.lineTo(-p * 0.14, p * 0.26); cx.lineTo(p * 0.16, p * 0.42); cx.lineTo(-p * 0.02, p * 0.68); } // touched: brown, cracked, empty
      else {
        cx.lineWidth = 1;
        for (const f of [0.28, 0.54]) { cx.moveTo(-p * (0.98 - f * 0.4), p * f); cx.quadraticCurveTo(0, p * (f + 0.1), p * (0.98 - f * 0.4), p * f); }
        for (const f of [-0.5, 0, 0.5]) { cx.moveTo(p * f, 0); cx.lineTo(p * f * 0.6 + p * 0.1, p * 0.8); }
      }
      cx.stroke();
      cx.restore();
    } else {
      const p = Math.max(7, u * 0.44);
      cx.beginPath(); flowerPath(x, y, p, -Math.PI / 2); cx.strokeStyle = C.paper; cx.lineWidth = 7; cx.stroke(); cx.strokeStyle = C.bloom; cx.lineWidth = 3.2; cx.stroke(); cx.fillStyle = C.paper; cx.fill(); cx.beginPath(); cx.arc(x, y, p * 0.3, 0, 7); cx.fill(); cx.beginPath(); cx.arc(x, y, Math.max(1.4, p * 0.13), 0, 7); cx.fillStyle = C.bloom; cx.fill();
      if (v > 0) { cx.beginPath(); flowerPath(x, y, p * (0.3 + 0.7 * v), -Math.PI / 2); cx.arc(x, y, p * 0.3 * v, 0, 7); cx.fillStyle = C.bloom; cx.fill(); cx.beginPath(); cx.arc(x, y, p * 0.17 * v, 0, 7); cx.fillStyle = C.ink; cx.fill(); }
    }
  }

  function size() {
    const b = $('garden').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!b.width || !b.height) return;
    W = b.width; H = b.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
    if (plantNow) { frameUp(true); wake(); }
  }

  // ---------- the card ----------
  const pad = $('pad');
  let S = 50, P0 = [0, 0], dots = [], near = '0,0', pen = null, rubber = null;
  const px = (q, r) => { const [x, y] = toXY(q, r); return [P0[0] + x * S, P0[1] - y * S]; };
  const f1 = (n) => n.toFixed(1);
  function layPad() {
    let lo = -0.5, hi = 3.5, side = 3;
    const all = [level.solution, level.locked, cards].filter(Boolean);
    for (const set of all) for (const c in set) for (const k in E.nodes(set[c])) { const [q, r] = unkey(k); lo = Math.min(lo, r + q / 2); hi = Math.max(hi, r + q / 2); side = Math.max(side, Math.abs(q)); }
    const w = $('padBox').clientWidth, tall = innerWidth >= 860 ? innerHeight * 0.55 : innerHeight * (innerWidth > innerHeight ? 0.6 : 0.37);
    const least = innerWidth > innerHeight ? Math.min(44, (innerHeight - 100) / (hi - lo + 0.95)) : 44; // on its side, leave room for the tabs and buttons
    S = Math.min(w / (side * 1.732 + 0.95), Math.max(tall / (hi - lo + 0.95), least), 72);
    const h = Math.round((hi - lo + 0.95) * S);
    pad.setAttribute('viewBox', `0 0 ${w} ${h}`); pad.style.height = h + 'px';
    P0 = [w / 2, h - (0.47 - lo) * S];
    dots = [];
    for (let q = -side; q <= side; q++) for (let r = -12; r < 20; r++) { const y = r + q / 2; if (y >= lo && y <= hi) dots.push([q, r]); }
  }
  function svgStem([ax, ay], [bx, by], wa, wb, bow, cls) {
    let d = '';
    const n = (v) => f1(v);
    stemPath({ moveTo: (x, y) => { d += `M${n(x)} ${n(y)}`; }, lineTo: (x, y) => { d += `L${n(x)} ${n(y)}`; }, quadraticCurveTo: (a, b, x, y) => { d += `Q${n(a)} ${n(b)} ${n(x)} ${n(y)}`; }, closePath: () => { d += 'Z'; }, arc() {} }, ax, ay, bx, by, wa, wb, bow);
    return `<path class="${cls}" d="${d}"/>` + (cls.startsWith('stem') ? `<circle class="${cls}" cx="${n(bx)}" cy="${n(by)}" r="${n(wb)}"/>` : '');
  }
  const svgBud = ([x, y], dir, c, r) => `<path class="b${c}" transform="translate(${f1(x)} ${f1(y)}) rotate(${dir * 60}) scale(${r})" d="M0 .5C1.15 .4 .95-.9 0-2C-.95-.9-1.15 .4 0 .5Z" vector-effect="non-scaling-stroke"/>`;
  function twig(card, at, w, b) {
    const lit = hot || (pin && limbs.has(pin) ? limbs.get(pin).s.u : null);
    const n = E.nodes(card), depth = { '0,0': 0 }, wrong = card === cards[tab] && full() ? spare().map(String) : [];
    let out = '';
    card.stems.forEach((s, i) => {
      const e = E.stemEnd(s), d = depth[key(s[0], s[1])], hotNow = lit && card.su && lit === tab + card.su[i];
      depth[key(...e)] = d + 1;
      out += svgStem(at(s[0], s[1]), at(...e), w * Math.pow(0.9, d), w * Math.pow(0.9, d + 1), 0.045 * (d % 2 ? 1 : -1), 'stem' + (hotNow ? ' hot' : '') + (wrong.includes(String(s)) ? ' spare' : ''));
    });
    for (const k in card.buds) out += svgBud(at(...unkey(k)), n[k], card.buds[k], b);
    return out;
  }
  function drawPad() {
    const card = cards[tab], lock = !editable(tab), [ox, oy] = px(0, 0), n = E.nodes(card);
    let out = '';
    if (!lock) for (const [q, r] of dots) { const k = key(q, r); if (k in n) continue; const [x, y] = px(q, r); out += `<circle class="dot" cx="${f1(x)}" cy="${f1(y)}" r="3"/>`; }
    out += `<path class="ground" d="M${f1(ox - 16)} ${f1(oy + 7)}h32M${f1(ox - 10)} ${f1(oy + 11)}l-4 5M${f1(ox)} ${f1(oy + 11)}l-4 5M${f1(ox + 10)} ${f1(oy + 11)}l-4 5"/>`;
    for (const g of ghosts) if (g.c === tab && !hasStem(g)) { const [x, y] = px(g.s[0], g.s[1]), [x2, y2] = px(...E.stemEnd(g.s)); out += `<line class="dash" x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`; }
    out += twig(card, px, 4.6, 8);
    // nodes without a bud keep a visible knuckle, so they read as tappable
    if (!lock) for (const k in n) if (k !== '0,0' && !card.buds[k]) { const [x, y] = px(...unkey(k)); out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="${C.paper}" stroke="${C.leaf}" stroke-width="2"/>`; }
    const hint = level.hint || {}, first = tab === (editable('A') ? 'A' : 'B');
    if ((li === 0 || hint.draw) && first && !helper && !drawn && !pen && !card.stems.length) {
      const [x, y] = px(0, 1), calmNow = calm.matches;
      out += calmNow ? `<line class="ghost" x1="${ox}" y1="${oy}" x2="${x}" y2="${y}" stroke-dasharray="2 10" opacity=".5"/>`
        : `<line class="ghost" x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy}" opacity="0"><animate attributeName="y2" values="${oy};${oy};${y};${y};${y}" keyTimes="0;.2;.55;.85;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.55;.55;.55;0" keyTimes="0;.2;.55;.85;1" dur="2.4s" repeatCount="indefinite"/></line>`
        + `<circle class="finger" cx="${ox}" cy="${oy}" r="17"><animate attributeName="cy" values="${oy};${oy};${y};${y};${y}" keyTimes="0;.2;.55;.85;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="r" values="24;17;17;24;24" keyTimes="0;.18;.6;.8;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.15;.65;.8;1" dur="2.4s" repeatCount="indefinite"/></circle>`;
    }
    if (hint.tap && first && !helper && !tapped && !pen && key(...hint.tap) in n) {
      const [x, y] = px(...hint.tap);
      out += `<circle class="finger tap" cx="${f1(x)}" cy="${f1(y)}" r="17">` + (calm.matches ? '' : '<animate attributeName="r" values="26;15;15;26;26" keyTimes="0;.3;.45;.7;1" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.25;.5;.7;1" dur="1.8s" repeatCount="indefinite"/>') + '</circle>';
    }
    if (!card.stems.length) out += svgBud([ox, oy], 0, tab, 9); else out += `<circle class="joint" cx="${f1(ox)}" cy="${f1(oy)}" r="5.5"/>`;
    out += '<line class="rubber" visibility="hidden"/>';
    pad.innerHTML = out; rubber = pad.lastChild;
    $('padBox').classList.toggle('locked', lock);
  }
  function drawCardTop() {
    const n = used(), t = $('tally');
    t.innerHTML = `<span>${n} of ${level.budget}</span> <span>stems</span>`;
    const tabs = $('tabs'); tabs.hidden = !cards.B;
    if (cards.B) {
      const fitAt = (c) => { // each little twig fills its 30 x 34 box
        const xy = Object.keys(E.nodes(c)).map((k) => toXY(...unkey(k))), xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys);
        const z = Math.min(20 / Math.max(b - a, 1), 23 / Math.max(hi - lo, 1), 13);
        return (q, r) => { const [x, y] = toXY(q, r); return [15 + (x - (a + b) / 2) * z, 31 - (y - lo) * z]; };
      };
      tabs.innerHTML = letters().map((c) => `<button type="button" role="tab" data-c="${c}" aria-selected="${c === tab}"><svg viewBox="0 0 30 34" aria-hidden="true"><g fill="${C.leaf}">${cards[c].stems.length ? twig(plain(cards[c]), fitAt(cards[c]), 1.3, 3.2) : svgBud([15, 22], 0, c, 6)}</g></svg>${c === 'A' ? 'Red bud' : 'White bud'}${editable(c) ? '' : ' (given)'}</button>`).join('');
    }
    $('undo').disabled = !past.length;
    $('clear').disabled = !letters().some((c) => editable(c) && cards[c].stems.length);
    if (level.free) { const got = save.pressed.some((p) => flat(p) === flat(cards)); $('press').textContent = got ? 'Pressed' : 'Press this plant'; $('press').disabled = got || !cards.A.stems.length; }
  }

  // editing
  let changed = false;
  function addStem(from, dir) {
    const card = cards[tab], k = key(...from), e = E.stemEnd([...from, dir]), ek = key(...e);
    if (!(k in E.nodes(card))) return false;
    if (used() >= level.budget) return refuse();
    if (pen) pen.was[ek] = { c: card.buds[k], id: card.bu[k] };
    const id = 'n' + (++uid);
    card.stems.push([from[0], from[1], dir]); card.su.push(id);
    if (card.buds[k]) { card.buds[ek] = card.buds[k]; card.bu[ek] = card.bu[k]; delete card.buds[k]; delete card.bu[k]; } else { card.buds[ek] = tab; card.bu[ek] = 'n' + (++uid); }
    hot = tab + id; edited(); return true;
  }
  function cutStem(k, tidy) { // remove the stem that ends at k and all that grew from it
    const card = cards[tab], i = incoming(card, k);
    if (i < 0) return;
    const gone = new Set([k]), keep = [], pk = key(card.stems[i][0], card.stems[i][1]), was = pen && pen.was[k];
    card.stems.forEach((s, j) => { const e = key(...E.stemEnd(s)); if (gone.has(key(s[0], s[1]))) gone.add(e); if (!gone.has(e)) keep.push(j); });
    card.stems = keep.map((j) => card.stems[j]); card.su = keep.map((j) => card.su[j]);
    let bud, bid; // a bud on the cut growth slides back down; bare growth leaves a bare joint
    if (was) { bud = was.c; bid = was.id; } else for (const g of gone) if (card.buds[g]) { bud = card.buds[g]; bid = card.bu[g]; break; }
    gone.forEach((g) => { delete card.buds[g]; delete card.bu[g]; });
    const leaf = !card.stems.some((s) => key(s[0], s[1]) === pk);
    if (tidy && bud && leaf && pk !== '0,0' && !card.buds[pk]) { card.buds[pk] = bud; card.bu[pk] = bid; }
    const p = incoming(card, pk); hot = p >= 0 && pen ? tab + card.su[p] : null;
    edited();
  }
  function toggleBud(k) {
    if (k === '0,0') return;
    const card = cards[tab], c = card.buds[k], next = !c ? 'A' : c === 'A' && cards.B ? 'B' : null;
    if (next) { card.buds[k] = next; card.bu[k] = card.bu[k] || 'n' + (++uid); } else { delete card.buds[k]; delete card.bu[k]; }
    edited();
  }
  let noteT = 0;
  function say(t) { $(level.free ? 'text' : 'note').textContent = t; clearTimeout(noteT); noteT = setTimeout(() => { $('note').textContent = ''; if (level.free) result(); }, level.free ? 2600 : 1600); } // the free plot's row is taken by Press
  function refuse() {
    if (pen && pen.no) return false;
    if (pen) pen.no = true;
    const t = $('tally'); t.classList.remove('no'); void t.offsetWidth; t.classList.add('no'); setTimeout(() => t.classList.remove('no'), 380);
    say(full() ? 'Remove a stem first' : `Only ${level.budget} stem${level.budget === 1 ? '' : 's'} here`);
    $('live').textContent = 'No stems left';
    return false;
  }
  function edited() {
    const end = playing || day === level.days;
    changed = true; pin = null; limit(); stopShow(); bloomed = false; result();
    if (!day || (level.free && (end || day > level.days))) day = level.days; // nothing would seem to happen on day 0
    drawDays();
    drawPad(); drawCardTop(); regrow(210);
  }
  function snapshot() { const o = {}; for (const c of letters()) o[c] = copy(cards[c]); return o; }
  let told = '';
  function settle(before) { // a stroke, tap, undo or clear is finished
    if (!changed) return false;
    changed = false;
    const real = !before || flat(before) !== flat(cards);
    if (before && real) past.push(before);
    if (past.length > 200) past.shift();
    const o = {}; for (const c of letters()) if (editable(c)) o[c] = plain(cards[c]);
    if (!dry) save.cards[level.id] = o; // a helper link leaves the save alone, in memory too
    if (real) edits++;
    judge(); drawCardTop(); store(); drawHelp();
    return real;
  }
  const look = () => { goals = level.free ? { ok: false, hitNests: [], used: used() } : E.check(level, cards); };
  function judge() {
    look();
    if (level.free) return;
    const bits = [], add = (list, miss, one, many) => { if (list && list.length) bits.push(`${list.length - miss.length} of ${list.length} ${list.length > 1 ? many : one}`); };
    add(level.drops, goals.missedDrops, 'drop', 'drops'); add(level.blooms, goals.missedBlooms, 'bloom', 'blooms');
    if (goals.hitNests.length) bits.push('a nest is touched');
    const line = goals.ok ? 'Solved' : bits.join(', ');
    if (line !== told) $('live').textContent = told = line;
    if (goals.ok) {
      const better = !(level.id in save.best) || goals.used < save.best[level.id];
      if (!dry) {
        if (better) save.best[level.id] = goals.used;
        const o = {}; for (const c of letters()) o[c] = plain(cards[c]);
        if (goals.used <= save.best[level.id]) save.done[level.id] = o; // the sheet keeps the best plant
      }
      celebrate(better);
    }
    if (!celebrating) $('next').hidden = !(level.id in save.done);
  }

  const stems = (n) => `${n} stem${n === 1 ? '' : 's'}`;
  function result() { // the line under the title, and Try again when fewer stems would do
    const on = bloomed && goals && goals.ok, over = on && goals.used > level.par;
    $('text').textContent = !on ? (level.free && level.days < level.most ? `Full grown on day ${level.days}. Fewer buds grow for longer.` : level.text || '') : over ? `Solved with ${stems(goals.used)}. It can be done with ${level.par}.` : `Solved with ${stems(goals.used)}, the fewest possible.`;
    $('again').hidden = !over;
    if (Math.abs($('garden').clientHeight - H) > 1) size();
  }

  function retry() { bloomed = false; $('again').hidden = true; wake(); } // the twig and the line stay until the next edit

  // ---------- help when stuck ----------
  const hasStem = (g) => cards[g.c].stems.some((s) => String(s) === String(g.s));
  const unseen = () => letters().filter(editable).flatMap((c) => level.solution[c].stems.map((s) => ({ c, s }))).filter((g) => !hasStem(g) && !ghosts.some((h) => h.c === g.c && String(h.s) === String(g.s)));
  const spare = () => letters().filter(editable).flatMap((c) => cards[c].stems.filter((s) => !level.solution[c].stems.some((g) => String(g) === String(s)))); // stems the answer doesn't have
  const full = () => ghosts.length > 0 && !level.free && used() >= level.budget && spare().length > 0;
  function drawHelp() {
    const on = !helper && !level.free && !(level.id in save.done) && (stuck || edits >= 12);
    $('hint').hidden = !on; $('skip').hidden = !on || (presses < 2 && unseen().length > 0);
  }
  function hintNow() {
    const g = unseen()[0]; presses++;
    if (g) { ghosts.push(g); if (g.c !== tab) { tab = g.c; drawCardTop(); } drawPad(); $('live').textContent = 'One more stem is shown on the card'; }
    if (full()) { say('Remove a stem first'); $('live').textContent = 'Remove a stem first. The faded ones are not needed.'; } else if (!g) say(ghosts.some((h) => !hasStem(h)) || spare().length ? 'That is every stem' : 'Now check the buds');
    drawHelp();
  }

  // ---------- solved: pause, regrow from seed, flower ----------
  let timers = [];
  function stopShow() { timers.forEach(clearTimeout); timers = []; if (celebrating || playing) { celebrating = 0; playing = false; setDay(level.days, 0, true); $('next').hidden = !(level.id in save.done); } }
  function finish() { timers.forEach(clearTimeout); timers = []; celebrating = 0; setDay(level.days, 0, true); bloomed = true; bloomT = performance.now() - 5000; $('next').hidden = false; result(); wake(); }
  function celebrate(full) {
    hot = null;
    if (calm.matches) return finish();
    const at = (ms, f) => timers.push(setTimeout(f, ms)), flower = (t) => { at(t, () => { bloomed = true; bloomT = performance.now(); wake(); }); at(t + 1000, () => { celebrating = 0; timers = []; $('next').hidden = false; result(); }); };
    celebrating = 1;
    if (!full) { setDay(level.days, 200, true); return flower(300); }
    at(520, () => setDay(0, 160, true));
    const step = level.days > 5 ? 380 : 460;
    for (let d = 1; d <= level.days; d++) at(520 + 330 + (d - 1) * step, () => { setDay(d, step * 0.85, true); note(d); });
    flower(520 + 330 + level.days * step + 60);
  }

  function play(loud) { // grow from seed, each day's new copies dark; silent when a stroke starts it
    stopShow(); pin = pin && limbs.has(pin) ? pin : null;
    if (calm.matches) return setDay(level.days, 0, true);
    const step = loud ? 350 : 260, end = loud ? level.days : Math.max(1, ...trace(level.days).segs.map((s) => s.day)); // after a stroke, stop once nothing more grows
    playing = true; setDay(0, 0, true);
    for (let d = 1; d <= end; d++) timers.push(setTimeout(() => { setDay(d, Math.min(240, step), true); if (loud) note(d); }, 120 + (d - 1) * step));
    timers.push(setTimeout(() => { playing = false; timers = []; setDay(level.days, 0, true); wake(); }, 120 + end * step));
  }

  // ---------- days ----------
  function setDay(d, ms, auto) {
    d = Math.max(0, Math.min(level.days, d));
    if (!auto) stopShow();
    if (d === day && auto) { if (!ms && dur) { dur = 0; wake(); } return; }
    if (d === day) return;
    day = d; drawDays(); regrow(ms === undefined ? 240 : ms);
  }
  function drawDays() { [...$('days').querySelectorAll('button')].forEach((b, i) => { b.setAttribute('aria-pressed', i === day); b.disabled = i > level.days; }); }
  function layDays() {
    $('days').innerHTML = '<span class="lab" aria-hidden="true">Day</span>' + Array.from({ length: (level.most || level.days) + 1 }, (_, i) => `<button type="button" aria-label="Day ${i}">${i}</button>`).join('');
  }

  // ---------- pointer ----------
  function spot(e) { const b = pad.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function closest(p, list) { let best = null, d = 1e9; for (const n of list) { const t = far(p, px(...n)); if (t < d) { d = t; best = n; } } return { n: best, d }; }
  function stemAt(p, wide) { // a tap in the middle of a stem
    const card = cards[tab]; let hit = -1, d = wide || 14;
    card.stems.forEach((s, i) => {
      const a = px(s[0], s[1]), b = px(...E.stemEnd(s)), t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (S * S);
      if (t < 0.27 || t > 0.73) return;
      const e = far(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      if (e < d) { d = e; hit = i; }
    });
    return hit;
  }
  const joints = () => Object.keys(E.nodes(cards[tab])).map(unkey);
  function pick(p) { // what a tap here means: a joint wins, a stem only near its middle
    const c = closest(p, joints());
    return c.d <= Math.min(24, S * 0.42) ? { joint: c.n } : { stem: stemAt(p) };
  }
  const lightAt = (t) => { const card = cards[tab], i = t.joint ? incoming(card, key(...t.joint)) : t.stem; return i >= 0 ? tab + card.su[i] : null; };
  function startAt(p) { // the joint a drag from here grows from
    const all = joints(), c = closest(p, all);
    if (c.d <= Math.max(24, S * 0.5)) return c.n;
    const o = px(...closest(p, dots).n);
    return closest(p, all.filter((n) => far(px(...n), o) < S * 1.05)).n;
  }
  let pulseT = 0;
  function pulse() { // show where a stem can start
    $('over').innerHTML = joints().map((n) => { const [x, y] = px(...n); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="16"/>`; }).join('');
    clearTimeout(pulseT); pulseT = setTimeout(() => { $('over').innerHTML = ''; }, 700);
  }
  function light(h) { if (h !== hot) { hot = h; drawPad(); wake(); } }

  function down(e) {
    if (pen || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    if (celebrating) finish();
    const p = spot(e), on = pick(p);
    pen = { id: e.pointerId, start: p, at: p, cur: startAt(p), on, moved: false, was: {}, before: snapshot(), nests: goals.hitNests.map(String) };
    hot = lightAt(on); drawPad(); wake();
  }
  function move(e) {
    if (!pen || e.pointerId !== pen.id) return;
    e.preventDefault();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of list.length ? list : [e]) {
      const p = spot(ev), n = Math.max(1, Math.ceil(far(p, pen.at) / 6)), a = pen.at;
      for (let i = 1; i <= n; i++) drag([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]);
      pen.at = p;
    }
    if (pen.cur && editable(tab) && pen.moved) {
      const a = px(...pen.cur), d = far(pen.at, a), f = d > S * 0.8 ? S * 0.8 / d : 1;
      const set = { x1: a[0], y1: a[1], x2: a[0] + (pen.at[0] - a[0]) * f, y2: a[1] + (pen.at[1] - a[1]) * f, visibility: used() < level.budget && d > 8 ? 'visible' : 'hidden' };
      for (const k in set) rubber.setAttribute(k, set[k]);
    }
  }
  function drag(p) {
    if (!pen.moved && far(p, pen.start) > 9) { pen.moved = true; if (!editable(tab)) say('This card is given'); else if (!pen.cur) pulse(); }
    if (!pen.moved || !pen.cur || !editable(tab)) return;
    const c = closest(p, dots);
    if (c.d > S * 0.44) return;
    for (let i = 0; i < 4 && key(...c.n) !== key(...pen.cur); i++) {
      const goal = px(...c.n);
      let dir = 0, d = 1e9;
      DIRS.forEach((v, j) => { const t = far(goal, px(pen.cur[0] + v[0], pen.cur[1] + v[1])); if (t < d) { d = t; dir = j; } });
      if (!hop(dir)) return;
    }
  }
  function hop(dir) {
    const card = cards[tab], from = pen.cur, to = [from[0] + DIRS[dir][0], from[1] + DIRS[dir][1]], n = E.nodes(card), tk = key(...to);
    if (!dots.some((d) => d[0] === to[0] && d[1] === to[1])) return false;
    if (!(tk in n)) { if (!addStem(from, dir)) return false; pen.cur = to; return true; }
    pen.cur = to; pen.no = false;
    const i = incoming(card, key(...from));
    if (i >= 0 && key(card.stems[i][0], card.stems[i][1]) === tk) cutStem(key(...from), true);
    else { const j = incoming(card, tk); light(j >= 0 ? tab + card.su[j] : null); }
    return true;
  }
  function up(e) {
    if (!pen || e.pointerId !== pen.id) return;
    const p = pen; pen = null; let real = false;
    const n0 = Object.values(p.before).reduce((t, c) => t + c.stems.length, 0);
    if (e.type === 'pointercancel') { if (changed) settle(p.before); }
    else {
      if (!p.moved) {
        if (!editable(tab)) say('This card is given');
        else if (p.on.stem >= 0) cutStem(key(...E.stemEnd(cards[tab].stems[p.on.stem])), true);
        else if (p.on.joint && key(...p.on.joint) !== '0,0') { tapped = true; toggleBud(key(...p.on.joint)); }
        else pulse();
      }
      real = settle(p.before);
    }
    if (cards[tab].stems.length) drawn = true;
    hot = null;
    const nest = real && !goals.ok && goals.hitNests.find((n) => !p.nests.includes(String(n)));
    if (nest) showWhy(reach(key(...nest))); else { drawPad(); wake(); }
    if (real && p.moved && li >= 0 && li < 2 && !goals.ok && used() > n0 && (slow[li] || 0) < 2) { slow[li] = (slow[li] || 0) + 1; play(); }
  }
  // any touch stops the growth
  document.addEventListener('pointerdown', () => { skipped = playing; if (playing) stopShow(); }, true);
  // while a stroke is down, every button waits
  document.addEventListener('click', (e) => { if (pen) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  pad.addEventListener('lostpointercapture', up);
  pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move);
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('#pad,#garden')) e.preventDefault(); });
  $('garden').addEventListener('click', (e) => { if (celebrating) finish(); else if (!skipped) tapGarden(e); });

  // ---------- buttons ----------
  function undo() { if (!past.length || pen) return; const b = past.pop(); for (const c in b) cards[c] = b[c]; hot = null; edited(); settle(null); }
  function clear() { if ($('clear').disabled || pen) return; const b = snapshot(); for (const c of letters()) if (editable(c)) cards[c] = dress(); hot = null; edited(); settle(b); }
  const go = (i) => { i = (i + levels.length) % levels.length; if (location.hash === '#level=' + (i + 1)) open(i); else location.hash = 'level=' + (i + 1); };
  const onward = () => (li === levels.length - 1 ? showPlots(!save.ended && level.id in save.done) : go(li + 1));
  let bring = null; // a pressed plant on its way back to the free plot
  const goFree = (p) => { bring = p || null; if (location.hash === '#free') route(); else location.hash = 'free'; };
  function pressFree() {
    if (pen || $('press').disabled) return;
    if (save.pressed.length >= SHEET) { say(`The sheet holds ${SHEET}. Remove one first.`); $('live').textContent = $('text').textContent; return; }
    save.pressed.push({ n: Math.max(0, ...save.pressed.map((p) => p.n || 0)) + 1, A: plain(cards.A), B: plain(cards.B) });
    store(); drawCardTop(); say('Pressed. Find it under All plots.'); $('live').textContent = 'Pressed';
  }
  $('press').onclick = pressFree;
  for (const b of mutes) b.onclick = () => { save.mute = !save.mute; if (!save.mute) wakeSound(); drawMute(); keep(); };
  $('again').onclick = retry; $('hint').onclick = hintNow; $('skip').onclick = onward; $('play').onclick = () => play(true); $('undo').onclick = undo; $('clear').onclick = clear; $('next').onclick = onward;
  $('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.c; hot = null; drawPad(); drawCardTop(); $('tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); } };
  $('days').onclick = (e) => { const b = e.target.closest('button'); if (b) setDay([...$('days').querySelectorAll('button')].indexOf(b)); };
  addEventListener('keydown', (e) => {
    if (pen) return;
    if (e.key === 'Escape' && !$('plots').hidden) return hidePlots();
    if (!$('plots').hidden || (e.altKey && e.key !== 'z')) return;
    const k = e.key.toLowerCase();
    if (k === 'z') { e.preventDefault(); undo(); } else if (e.metaKey || e.ctrlKey) return;
    else if (k === 'arrowleft' || k === '[') setDay(day - 1); else if (k === 'arrowright' || k === ']') setDay(day + 1);
    else if (k === 'n' && !$('next').hidden) $('next').click();
  });

  // ---------- all plots ----------
  const BEAT = 600; // ms a day when a pressed plant grows again
  let tiles = [], beats = [], turning = false;
  function lay(t) { // measure one tile and its plant
    const c = t.c, b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    t.g = c.getContext('2d'); t.w = b.width; t.h = b.height; c.width = Math.round(t.w * d); c.height = Math.round(t.h * d); t.g.setTransform(d, 0, 0, d, 0, 0);
    if (!t.set) return;
    const p = t.p = t.p || E.grow(t.lv, t.set);
    let x0 = -0.5, x1 = 0.5, y1 = 1;
    t.days = Array.from({ length: t.lv.days + 1 }, () => ({ list: [], deep: 1 }));
    for (const s of p.segs) { const a = toXY(s.q, s.r), e = toXY(s.q + DIRS[s.dir][0], s.r + DIRS[s.dir][1]), o = t.days[s.day]; x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y1 = Math.max(y1, e[1]); o.list.unshift([a, e, s]); o.deep = Math.max(o.deep, s.step + 1); }
    const u = t.u = Math.min((t.w - 34) / (x1 - x0), (t.h - 40) / y1, 30), top = (t.h - y1 * u) / 2;
    t.X = (x) => t.w / 2 + (x - (x0 + x1) / 2) * u; t.Y = (y) => t.h - top - y * u;
  }
  function drawTile(t, at) { // at: days since the seed; past the last day the flowers open
    const { g, w, h, u, X, Y, p } = t;
    g.clearRect(0, 0, w, h);
    if (!t.set) { // unsolved: a seed, outlined
      const x = w / 2, y = h * 0.6, k = 17;
      g.strokeStyle = C.quiet; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(x, y - k * 1.5); g.bezierCurveTo(x + k, y - k * 0.5, x + k * 0.9, y + k * 0.6, x, y + k * 0.6); g.bezierCurveTo(x - k * 0.9, y + k * 0.6, x - k, y - k * 0.5, x, y - k * 1.5); g.stroke();
      g.beginPath(); g.moveTo(x, y - k * 1.5); g.quadraticCurveTo(x + k * 0.3, y - k * 0.6, x, y - k * 0.1); g.stroke();
      return;
    }
    const n = t.lv.days, open = ease((at - n) / 0.8);
    at = Math.max(0, at); crowd = 0;
    for (let d = n; d > 0; d--) {
      const { list, deep } = t.days[d], f = Math.min(1, (at - d + 1) / 0.85) * deep;
      if (f <= 0) continue;
      g.fillStyle = tone(d, n);
      const r = Math.max(0.6, thick(d) * u / 2);
      for (let i = 0; i < list.length; i += 40) {
        g.beginPath();
        for (const [a, e, s] of list.slice(i, i + 40)) { const v = Math.min(1, f - s.step); if (v > 0) stemPath(g, X(a[0]), Y(a[1]), X(a[0] + (e[0] - a[0]) * v), Y(a[1] + (e[1] - a[1]) * v), r, Math.max(0.55, r * 0.93), 0.045 * (s.step % 2 ? 1 : -1)); }
        g.fill();
      }
    }
    const R = Math.max(3, Math.min(8, u * 0.36)), k = Math.floor(at), x = at - k;
    const each = (buds, f) => { const spots = {}; for (const b of buds || []) spots[key(b.q, b.r)] = b; for (const s in spots) { const b = spots[s], [bx, by] = toXY(b.q, b.r); f(b, X(bx), Y(by)); } };
    if (at < n) { for (const [buds, z] of [[p.history[k], 1 - x / 0.3], [p.history[k + 1], (x - 0.7) / 0.3]]) if (z > 0) each(buds, (b, bx, by) => {
      g.beginPath(); g.arc(bx, by, Math.max(2, R * 0.5) * Math.min(1, z), 0, 7);
      if (b.c === 'B') { g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke(); }
      g.fillStyle = b.c === 'B' ? C.paper : C.bloom; g.fill();
    }); } else each(p.buds, (b, bx, by) => {
      const r = R * (0.5 + 0.5 * open);
      g.beginPath(); flowerPath(bx, by, r, b.h * Math.PI / 3 - Math.PI / 2, g);
      if (b.c === 'B') { g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke(); }
      g.fillStyle = b.c === 'B' ? C.paper : C.bloom; g.fill();
      g.beginPath(); g.arc(bx, by, r * 0.2, 0, 7); g.fillStyle = C.ink; g.fill();
    });
    // the paper strip that holds the stem to the sheet
    const roots = p.segs.filter((s) => !s.q && !s.r), lean = roots.length === 1 ? roots[0].dir * Math.PI / 3 : 0, along = Math.min(u * 0.4, 10);
    g.save(); g.translate(X(0) + Math.sin(lean) * along, Y(0) - Math.cos(lean) * along); g.rotate(lean - 0.12); g.fillStyle = C.paper; g.strokeStyle = C.ink; g.lineWidth = 1; g.fillRect(-13, -3.5, 26, 7); g.strokeRect(-13, -3.5, 26, 7); g.restore();
  }
  function pressAll() { for (const t of tiles) { lay(t); drawTile(t, t.from ? 0 : 99); } }
  function growTiles(list, wait) { // pressed plants grow from seed again, together
    beats.forEach(clearTimeout); beats = [];
    list = list.filter((t) => t.set);
    if (calm.matches || !list.length) return;
    const now = performance.now() + (wait || 0);
    for (const t of list) { t.from = now; drawTile(t, 0); }
    for (let d = 1; d <= Math.max(...list.map((t) => t.lv.days)); d++) beats.push(setTimeout(() => note(d), (wait || 0) + (d - 0.75) * BEAT));
    if (!turning) { turning = true; requestAnimationFrame(turn); }
  }
  function turn(now) {
    turning = false;
    for (const t of tiles) {
      if (!t.from) continue;
      const at = (now - t.from) / BEAT, b = t.c.getBoundingClientRect();
      if (at > t.lv.days + 0.8) { t.from = 0; drawTile(t, 99); continue; }
      turning = true;
      if (b.bottom > 0 && b.top < innerHeight) drawTile(t, at); // tiles out of sight only keep time
    }
    if (turning) requestAnimationFrame(turn);
  }
  function restTiles() { beats.forEach(clearTimeout); beats = []; for (const t of tiles) t.from = 0; }

  const tri = '<svg class="tri" viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M1 1v12l10-6z" fill="currentColor"/></svg>', seen = '<canvas aria-hidden="true"></canvas>';
  function freeTile(p) { // a pressed free plant: the picture grows it, two buttons open or remove it
    const name = `Free plant ${p.n || ''}`.trim(), li = document.createElement('li');
    li.innerHTML = `<button type="button" class="pic" aria-label="${calm.matches ? 'Open' : 'Grow'} ${name}">${seen}${calm.matches ? '' : tri}</button><div class="cap"><span class="t">${name}</span><span class="two"><button type="button" class="open" aria-label="Open ${name}">Open</button><button type="button" class="drop" aria-label="Remove ${name}">Remove</button></span></div>`;
    const t = { c: li.querySelector('canvas'), lv: Object.assign({}, FREE, { days: lastDay(p) }), set: p };
    li.querySelector('.pic').onclick = () => (calm.matches ? goFree(p) : growTiles([t]));
    li.querySelector('.open').onclick = () => goFree(p);
    li.querySelector('.drop').onclick = () => {
      const at = save.pressed.indexOf(p), gone = document.createElement('li');
      if (at < 0) return;
      save.pressed.splice(at, 1); keep(); tiles = tiles.filter((x) => x !== t); drawSum();
      gone.className = 'gone'; gone.innerHTML = `<span>${name} removed</span><button type="button" aria-label="Undo, keep ${name}">Undo</button>`;
      gone.querySelector('button').onclick = () => { save.pressed.splice(Math.min(at, save.pressed.length), 0, p); keep(); t.from = 0; tiles.push(t); gone.replaceWith(li); lay(t); drawTile(t, 99); drawSum(); li.querySelector('.drop').focus({ preventScroll: true }); $('live').textContent = `${name} is back`; };
      li.replaceWith(gone); gone.querySelector('button').focus({ preventScroll: true }); $('live').textContent = `${name} removed`;
    };
    tiles.push(t);
    return li;
  }
  function drawSum() {
    const done = levels.filter((l) => l.id in save.done), left = levels.length - done.length, end = levels[levels.length - 1].id in save.done;
    $('sum').textContent = left ? (end ? `This is what you grew. ${left} plot${left === 1 ? ' is' : 's are'} not grown yet.` : `${done.length} of ${levels.length} plants pressed.`) : done.every((l) => save.best[l.id] <= l.par) ? 'Every plant pressed, each with the fewest stems.' : 'Every plant pressed. This is what you grew.';
    $('growAll').hidden = calm.matches || !(done.length || save.pressed.length);
    $('toFree').hidden = !freeOpen();
  }
  function showPlots(ending) {
    if (celebrating) finish(); else stopShow();
    restTiles(); tiles = [];
    $('plots').hidden = false; $('app').inert = true; drawSum();
    const grid = $('grid'); grid.innerHTML = '';
    levels.forEach((l, i) => {
      const got = l.id in save.done, best = save.best[l.id], how = !got ? 'Not grown yet' : best <= l.par ? `${stems(best)}, the fewest` : `${stems(best)}, ${l.par} possible`, two = got && !calm.matches, li2 = document.createElement('li');
      const cap = `<span class="t"><span class="n">${i + 1}</span><span class="name"></span></span><span class="how">${how}</span>`, here = i === li ? 'aria-current="true"' : '';
      // a pressed plant is two buttons: the picture grows it again, the caption opens the plot
      li2.innerHTML = two ? `<button type="button" class="pic">${seen}${tri}</button><button type="button" class="got cap" data-i="${i}" ${here}><span class="go" aria-hidden="true">Open</span>${cap}</button>` : `<button type="button" class="${got ? 'got' : ''}" data-i="${i}" ${here}>${seen}${cap}</button>`;
      li2.querySelector('.name').textContent = l.name;
      const t = { c: li2.querySelector('canvas'), lv: l, set: save.done[l.id] };
      if (two) { li2.querySelector('.pic').setAttribute('aria-label', `Grow ${l.name} again`); li2.querySelector('.pic').onclick = () => growTiles([t]); li2.querySelector('.cap').setAttribute('aria-label', `Open plot ${i + 1}, ${l.name}. ${how}`); }
      tiles.push(t); grid.append(li2);
    });
    const f = document.createElement('li'), on = freeOpen();
    f.innerHTML = `<button type="button" id="freeTile" class="${on ? 'got' : ''}" ${on ? '' : 'disabled'} ${level.free ? 'aria-current="true"' : ''}>${seen}<span class="t"><span class="name">Free plot</span></span><span class="how">${on ? 'Draw anything' : 'Opens when plot 4 is solved'}</span></button>`;
    tiles.push({ c: f.querySelector('canvas') }); grid.append(f); f.querySelector('button').onclick = () => goFree();
    for (const p of save.pressed) grid.append(freeTile(p));
    $('plots').scrollTop = 0; pressAll();
    $('closePlots').focus({ preventScroll: true });
    if (ending === true) { save.ended = true; store(); growTiles(tiles, 350); }
  }
  function hidePlots() { restTiles(); $('plots').hidden = true; $('app').inert = false; $('plotsBtn').focus({ preventScroll: true }); }
  $('plotsBtn').onclick = () => showPlots(); $('closePlots').onclick = hidePlots; $('growAll').onclick = () => growTiles(tiles); $('toFree').onclick = () => goFree();
  $('grid').onclick = (e) => { const b = e.target.closest('button[data-i]'); if (b) { hidePlots(); go(+b.dataset.i); } };

  // ---------- opening a plot ----------
  function open(i, how) {
    timers.forEach(clearTimeout); timers = []; celebrating = 0; playing = false; pin = null; edits = presses = 0; ghosts = []; stuck = false;
    clearTimeout(stuckT); stuckT = setTimeout(() => { stuck = true; drawHelp(); }, 90000);
    const free = i === 'free';
    li = free ? -1 : Math.max(0, Math.min(levels.length - 1, i)); level = free ? FREE : levels[li]; dry = !!how; pen = null; hot = null; hotV = 0; changed = false;
    const mine = how ? level.solution : save.cards[level.id] || {}, two = free || !!((level.solution && level.solution.B) || (level.locked && level.locked.B));
    cards = {};
    for (const c of two ? ['A', 'B'] : ['A']) cards[c] = dress((level.locked && level.locked[c]) || mine[c]);
    tab = editable('A') ? 'A' : 'B';
    if (how === 'twig') { const c = cards[tab], s = c.stems[c.stems.length - 1]; if (s) cutStem0(c, key(...E.stemEnd(s))); }
    past = []; bloomed = drawn = tapped = false; helper = !!how; told = ''; clearTimeout(noteT);
    const back = free && bring; bring = null;
    if (back) { const was = snapshot(); for (const c of ['A', 'B']) cards[c] = dress(back[c]); if (flat(was) !== flat(cards)) past.push(was); save.cards.free = { A: plain(cards.A), B: plain(cards.B) }; }
    limit(); day = level.days; zoom = 0; $('over').innerHTML = '';
    marks = [];
    const put = (t, list) => (list || []).forEach(([q, r], j) => { const [x, y] = toXY(q, r); marks.push({ t, q, r, k: key(q, r), x, y, on: false, at: -1e4, seed: q * 1.7 + r * 0.9 + j }); });
    put('stone', level.stones); put('nest', level.nests); put('drop', level.drops); put('bloom', level.blooms);
    $('num').hidden = free; $('press').hidden = !free; $('num').textContent = li + 1; $('name').textContent = level.name; $('text').textContent = level.text || ''; $('note').textContent = '';
    cv.setAttribute('aria-label', free ? 'The garden, no goals' : `The garden: ${['drops', 'stones', 'nests', 'blooms'].filter((k) => (level[k] || []).length).map((k) => `${level[k].length} ${level[k].length === 1 ? k.slice(0, -1) : k}`).join(', ')}`);
    layDays(); drawDays(); drawCardTop(); layPad(); drawPad();
    limbs = new Map(); tips = new Map(); dying = []; cam = null; plantNow = trace(day);
    size(); regrow(how ? 0 : 320); frameUp(true);
    look();
    $('next').hidden = !(level.id in save.done);
    if (how === 'solve' ? goals.ok : !how && goals.ok) { bloomed = true; bloomT = performance.now() - (how ? 5000 : 0); $('next').hidden = false; }
    result(); drawHelp();
    if (past.length && used0(past[0])) say('Undo brings back the twig you had.');
    if (!how) { if (!free) save.last = li; store(); }
  }
  const used0 = (o) => o.A.stems.length + (o.B ? o.B.stems.length : 0);
  function cutStem0(c, k) { const i = incoming(c, k); c.stems.splice(i, 1); c.su.splice(i, 1); delete c.buds[k]; delete c.bu[k]; }
  function route() {
    const h = new URLSearchParams(location.hash.slice(1)), n = parseInt(h.get('level'), 10);
    if (!$('plots').hidden) hidePlots();
    if (pen) { const p = pen; pen = null; settle(p.before); } // finish the stroke on the card it belongs to
    if (h.has('free') && freeOpen()) return open('free');
    open(n ? n - 1 : save.last || 0, h.has('solve') ? 'solve' : h.has('twig') ? 'twig' : '');
  }
  addEventListener('hashchange', route);
  let rs = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { layPad(); drawPad(); size(); if (!$('plots').hidden) pressAll(); }); });
  drawMute();

  window.EveryBud = { // for tests
    get segs() { return plantNow.segs.filter((s) => !s.dup).length; }, get used() { return used(); }, get ok() { return E.check(level, cards).ok; }, get card() { return plain(cards[tab]); }, get level() { return level; },
    get busy() { return running || !!celebrating || playing; }, get bloomed() { return bloomed; }, get S() { return S; }, get steps() { return past.length; }, get tab() { return tab; }, get playing() { return playing; }, get days() { return level.days; }, get notes() { return played; }, get sound() { return ac && ac.state; }, get growing() { return tiles.filter((t) => t.from).length; }, get save() { return JSON.parse(JSON.stringify(save)); },
    get trace() { const w = route1(); return w && w.map((l) => [l.s.q, l.s.r, l.s.dir, l.s.day]); },
    spot(q, r) { const b = cv.getBoundingClientRect(), [x, y] = toXY(q, r); return [b.left + sx(x), b.top + sy(y)]; }, // a garden node on screen
    same() { const a = trace(level.days).segs.filter((s) => !s.dup).map((s) => [s.q, s.r, s.dir, s.day, s.step].join()).join(';'), b = E.grow(level, cards).segs.map((s) => [s.q, s.r, s.dir, s.day, s.step].join()).join(';'); return a === b; },
    at(q, r) { const b = pad.getBoundingClientRect(), p = px(q, r); return [b.left + p[0], b.top + p[1]]; },
  };
  route();
})();
