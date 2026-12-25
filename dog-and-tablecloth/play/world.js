/* The dog and the tablecloth: physics and levels. Plain script, sets globalThis.World. Interface: ../brief.md
   Extras beyond the brief: create(level, {equalGrip:n}) for tests; level.clothTop = y where the cloth starts. */
(function () {
  'use strict';
  const T = { l: 30, r: 360, t: 110, b: 470 };
  const GAP = 30, HANG = 60, H = 1 / 120, ITER = 8, CAP = 1400, REACH = 42;
  // grip = most px/s² the cloth can give. Pulled D px at V px/s a thing moves about min(D, grip*D²/V²).
  const KINDS = {
    roast:    { r: 28, mass: 5,   grip: 1200, food: true },
    sausages: { r: 20, mass: 2,   grip: 800, food: true },
    pudding:  { r: 15, mass: 1,   grip: 300,  food: true },
    glass:    { r: 13, mass: 0.6, grip: 75,  breaks: true },
    plate:    { r: 24, mass: 1.5, grip: 450,  breaks: true },
    candle:   { r: 12, mass: 1,   grip: 900,  breaks: true, tips: 190 },
    orange:   { r: 13, mass: 0.6, grip: 35 },
    cat:      { r: 32, mass: 9,   grip: 1e5,  cat: true }
  };
  const LEVELS = [
    { name: 'Sunday roast', hint: 'Bite the cloth. Pull slowly.', items: [{ kind: 'roast', x: 195, y: 260 }], pins: [] },
    { name: 'One glass', help: 'Quicker, and the glass stays.', items: [{ kind: 'roast', x: 230, y: 240 }, { kind: 'glass', x: 150, y: 390 }], pins: [] },
    { name: 'Between them', help: 'Not slow, not a yank. In between.', items: [{ kind: 'roast', x: 195, y: 220 }, { kind: 'glass', x: 110, y: 390 }, { kind: 'glass', x: 280, y: 390 }], pins: [] },
    { name: 'In the way', help: 'Pull from further along the edge.', items: [{ kind: 'roast', x: 195, y: 230 }, { kind: 'glass', x: 195, y: 385 }], pins: [] },
    { name: 'Candlelight', help: 'Candles hate being yanked.', items: [{ kind: 'roast', x: 230, y: 240 }, { kind: 'candle', x: 140, y: 350 }], pins: [] },
    { name: 'The cat', help: 'The cat goes where the cloth goes.', items: [{ kind: 'sausages', x: 195, y: 220 }, { kind: 'cat', x: 110, y: 380 }], pins: [] },
    { name: 'Pudding', help: 'Pudding slides sooner than a roast.', items: [{ kind: 'pudding', x: 195, y: 250 }, { kind: 'glass', x: 195, y: 385 }], pins: [] },
    { name: 'One each side', help: 'Two foods. Take your time.', items: [{ kind: 'sausages', x: 90, y: 280 }, { kind: 'pudding', x: 280, y: 295 }, { kind: 'plate', x: 225, y: 305 }], pins: [] },
    { name: 'Past the cat', items: [{ kind: 'roast', x: 195, y: 200 }, { kind: 'cat', x: 85, y: 360 }, { kind: 'glass', x: 290, y: 390 }], pins: [] },
    { name: 'One good plate', help: 'Flick the corner in first. The plate stays.', items: [{ kind: 'pudding', x: 195, y: 250 }, { kind: 'plate', x: 90, y: 380 }], pins: [] },
    { name: 'Two good plates', help: 'Both corners first. Then slowly.', items: [{ kind: 'pudding', x: 195, y: 250 }, { kind: 'plate', x: 90, y: 350 }, { kind: 'plate', x: 300, y: 350 }], pins: [] }
  ];

  function create(level, opts) {
    const L = typeof level === 'number' ? LEVELS[level] : level;
    const top = L.clothTop || T.t;
    const cols = Math.round((T.r - T.l) / GAP) + 1, rows = Math.round((T.b + HANG - top) / GAP) + 1, n = cols * rows;
    const X = new Float64Array(n), Y = new Float64Array(n), PX = new Float64Array(n), PY = new Float64Array(n);
    const VX = new Float64Array(n), VY = new Float64Array(n), W = new Float64Array(n);
    const pins = (L.pins || []).map(p => ({ x: p.x, y: p.y, r: p.r }));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i; X[k] = T.l + i * GAP; Y[k] = top + j * GAP; W[k] = 1;
    }
    for (const p of pins) {           // an elbow holds the nodes under it, at least the nearest one
      let best = 0, bd = 1e9;
      for (let k = 0; k < n; k++) { const d = Math.hypot(X[k] - p.x, Y[k] - p.y); if (d < bd) { bd = d; best = k; } if (d <= p.r) W[k] = 0; }
      W[best] = 0;
    }
    const links = [], DG = GAP * Math.SQRT2 * 1.1;   // diagonals go tight only after some shear
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i + 1 < cols) links.push([k, k + 1, GAP]);
      if (j + 1 < rows) links.push([k, k + cols, GAP]);
      if (i + 1 < cols && j + 1 < rows) { links.push([k, k + cols + 1, DG]); links.push([k + 1, k + cols, DG]); }
    }
    const m = links.length, LA = new Int32Array(m), LB = new Int32Array(m), LR = new Float64Array(m);
    const eq = opts && opts.equalGrip;
    const items = L.items.map((o, id) => ({ id, kind: o.kind, x: o.x, y: o.y, vx: 0, vy: 0, r: KINDS[o.kind].r, slip: 0, state: 'on' }));
    const grip = items.map(o => eq || KINDS[o.kind].grip), slipping = items.map(() => false), bare = items.map(() => 0), knocked = items.map(() => 0);
    let fx = 0, fy = 0, mx = 0, my = 0, ba = -1, bb = -1, acc = 0;   // finger, mouth, bitten nodes
    const w = { level: L, cloth: { cols, rows, x: X, y: Y }, items, pins, bite: null, state: 'play', why: '', events: [], time: 0 };

    w.grab = function (x, y) {
      if (w.state !== 'play') return;
      let best = 0, bd = 1e9;
      for (let k = 0; k < n; k++) {
        if (!W[k]) continue;
        const d = Math.abs(X[k] - x) + 1.5 * Math.abs(Y[k] - T.b); if (d < bd) { bd = d; best = k; }
      }
      const c = best % cols, side = x >= X[best] ? 1 : -1;
      ba = best; bb = c + side >= 0 && c + side < cols && W[best + side] ? best + side : best;
      mx = (X[ba] + X[bb]) / 2; my = (Y[ba] + Y[bb]) / 2;
      w._ox = mx - x; w._oy = my - y; fx = mx; fy = my;
      const bc = ba % cols, br = (ba / cols) | 0;        // solve outwards from the teeth
      const dist = k => Math.hypot(k % cols - bc, ((k / cols) | 0) - br);
      const s = links.map(l => { const da = dist(l[0]), db = dist(l[1]); return da <= db ? [l[0], l[1], l[2], da + db] : [l[1], l[0], l[2], da + db]; }).sort((p, q) => p[3] - q[3]);
      for (let q = 0; q < m; q++) { LA[q] = s[q][0]; LB[q] = s[q][1]; LR[q] = s[q][2]; }
      w.bite = { x: mx, y: my, pull: 0, cols: [ba % cols, bb % cols] };
    };
    w.move = function (x, y) { if (w.bite) { fx = x + w._ox; fy = y + w._oy; } };
    w.release = function () { w.bite = null; ba = bb = -1; VX.fill(0); VY.fill(0); };

    function clothStep() {
      PX.set(X); PY.set(Y);
      const cx = (X[ba] + X[bb]) / 2, cy = (Y[ba] + Y[bb]) / 2;
      const f = 1 - Math.exp(-H / 0.03);
      let dx = (fx - mx) * f, dy = (fy - my) * f; const d = Math.hypot(dx, dy), cap = CAP * H;
      if (d > cap) { dx *= cap / d; dy *= cap / d; }
      mx += dx; my += dy;
      // the cloth is limp: the mouth can move up, but the cloth only follows down and sideways
      let gx = mx - cx, gy = Math.max(0, my - cy); const g = Math.hypot(gx, gy), give = cap * (1 - w.bite.pull);
      if (g > give) { gx *= give / g; gy *= give / g; }
      X[ba] += gx; Y[ba] += gy; if (bb !== ba) { X[bb] += gx; Y[bb] += gy; }
      let strain = 0;
      for (let it = 0; it < ITER; it++) for (let q = 0; q < m; q++) {
        const a = LA[q], b = LB[q], ex = X[b] - X[a], ey = Y[b] - Y[a], r = LR[q], d2 = ex * ex + ey * ey;
        if (d2 <= r * r) continue;
        const held = a === ba || a === bb;
        const wa = W[a] * (held ? 0.03 : 0.3), wb = W[b] * (b === ba || b === bb ? 0.03 : 0.7), sum = wa + wb;
        if (!sum) continue;
        const len = Math.sqrt(d2), c = (len - r) / len / sum;
        X[a] += ex * c * wa; Y[a] += ey * c * wa; X[b] -= ex * c * wb; Y[b] -= ey * c * wb;
        if (it === ITER - 1 && len / r - 1 > strain) strain = len / r - 1;
      }
      const lag = Math.hypot(mx - (X[ba] + X[bb]) / 2, Math.max(0, my - (Y[ba] + Y[bb]) / 2));
      const p = Math.min(1, Math.max(strain / 0.35, lag / 120));
      w.bite.pull += (p - w.bite.pull) * 0.2;
      if (lag > 60) { const c = 60 / lag; mx = (X[ba] + X[bb]) / 2 + (mx - (X[ba] + X[bb]) / 2) * c; if (my > (Y[ba] + Y[bb]) / 2) my = (Y[ba] + Y[bb]) / 2 + (my - (Y[ba] + Y[bb]) / 2) * c; }
      w.bite.x = (X[ba] + X[bb]) / 2; w.bite.y = (Y[ba] + Y[bb]) / 2;
      for (let k = 0; k < n; k++) { VX[k] += ((X[k] - PX[k]) / H - VX[k]) * 0.4; VY[k] += ((Y[k] - PY[k]) / H - VY[k]) * 0.4; }
    }

    function lose(why) { if (w.state === 'play') { w.state = 'lost'; w.why = why; w.events.push({ e: 'lost' }); } }
    function smash(o, why) { o.state = 'smashed'; w.events.push({ e: 'smash', id: o.id }); lose(why); }

    function sub() {
      w.time += H;
      if (w.bite) clothStep();
      for (const o of items) {
        if (o.state !== 'on') continue;
        const K = KINDS[o.kind]; let sw = 0, cx = 0, cy = 0, nd = 1e9;
        for (let k = 0; k < n; k++) {
          const ex = X[k] - o.x, ey = Y[k] - o.y, d2 = ex * ex + ey * ey; if (d2 < nd) nd = d2;
          if (d2 < REACH * REACH) { let q = 1 - d2 / (REACH * REACH); q *= q; sw += q; cx += q * VX[k]; cy += q * VY[k]; }
        }
        const on = sw > 0.9 && nd < (o.r + 10) * (o.r + 10);   // a bunched hem beside a thing doesn't carry it
        o.on = on; o.hold = sw; if (on) { cx /= sw; cy /= sw; } else { cx = cy = 0; }
        const dx = cx - o.vx, dy = cy - o.vy, d = Math.hypot(dx, dy), g = (on ? grip[o.id] * (w.bite ? 1 : 4) : 700) * H;   // a cloth let go lies still and stops things sooner
        if (K.tips) {                                        // a jerk makes it lean, it falls only when it has leant too far
          o.lean = Math.max(0, (o.lean || 0) + (on ? Math.max(-3, (d / K.tips - 0.7) / 0.05) : -3) * H); o.strain = o.lean;
          if (o.lean > 1) { smash(o, 'candle'); continue; }
        }
        if (d <= g) { o.vx = cx; o.vy = cy; } else { o.vx += dx / d * g; o.vy += dy / d * g; }
        const s = on ? Math.min(1, Math.max(0, d - g) / 120) : 0;
        o.slip += (s - o.slip) * 0.2;
        if (o.slip > 0.5 && !slipping[o.id]) { slipping[o.id] = true; w.events.push({ e: 'slip', id: o.id }); } else if (o.slip < 0.15) slipping[o.id] = false;
        o.x += o.vx * H; o.y += o.vy * H;
        if (o.x < T.l + o.r) { o.x = T.l + o.r; if (o.vx < 0) o.vx = 0; }
        if (o.x > T.r - o.r) { o.x = T.r - o.r; if (o.vx > 0) o.vx = 0; }
        if (o.y < T.t + o.r) { o.y = T.t + o.r; if (o.vy < 0) o.vy = 0; }
        for (const p of pins) {
          const ex = o.x - p.x, ey = o.y - p.y, e = Math.hypot(ex, ey) || 1, R = o.r + p.r;
          if (e < R) { const ux = ex / e, uy = ey / e, vn = o.vx * ux + o.vy * uy; o.x = p.x + ux * R; o.y = p.y + uy * R; if (vn < 0) { o.vx -= vn * ux; o.vy -= vn * uy; } }
        }
        bare[o.id] = on || Math.hypot(o.vx, o.vy) > 4 ? 0 : bare[o.id] + H;
        if (K.food && bare[o.id] > 0.6) lose('bare');       // left on the wood, nothing can fetch it now
      }
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j]; if (a.state !== 'on' || b.state !== 'on') continue;
        const ex = b.x - a.x, ey = b.y - a.y, d = Math.hypot(ex, ey) || 1, R = a.r + b.r; if (d >= R) continue;
        const ux = ex / d, uy = ey / d, ma = KINDS[a.kind].mass, mb = KINDS[b.kind].mass, M = ma + mb, o = R - d;
        a.x -= ux * o * mb / M; a.y -= uy * o * mb / M; b.x += ux * o * ma / M; b.y += uy * o * ma / M;
        const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (vn < 0) {
          const J = -1.15 * vn * ma * mb / M; a.vx -= J / ma * ux; a.vy -= J / ma * uy; b.vx += J / mb * ux; b.vy += J / mb * uy;
          if (vn < -40 && w.time - Math.max(knocked[i], knocked[j]) > 0.15) { knocked[i] = knocked[j] = w.time; w.events.push({ e: 'knock', id: b.id }); }
          for (const c of [a, b]) if (KINDS[c.kind].tips && c.state === 'on' && J / KINDS[c.kind].mass > KINDS[c.kind].tips) smash(c, 'candle');
        }
      }
      let left = 0;
      for (const o of items) {
        if (o.state !== 'on') continue; const K = KINDS[o.kind];
        if (o.y > T.b) {
          if (K.food) { o.state = 'eaten'; w.events.push({ e: 'eaten', id: o.id }); continue; }
          if (K.cat) { smash(o, 'cat'); continue; }
          if (K.breaks) { smash(o, o.kind); continue; }
          o.state = 'smashed';                                // an orange on the floor, nobody minds
        } else if (K.food) left++;
      }
      if (!left && w.state === 'play') { w.state = 'won'; w.events.push({ e: 'won' }); }
    }
    w.step = function (dt) {
      acc += Math.min(dt, 0.1);
      while (acc >= H - 1e-9) { acc -= H; if (w.state === 'play') sub(); }
    };
    return w;
  }
  globalThis.World = { T, KINDS, LEVELS, create };
})();
