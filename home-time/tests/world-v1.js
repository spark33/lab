// Home Time: the rules, no drawing. Runs in a browser and in node. Deterministic for a given seed and finger path.
(function (root) {
  'use strict';
  var DT = 1 / 120, W = 390, H = 664;
  var P = {                 // everything worth tuning
    cx: 195, cy: 336, rx: 172, ry: 262, pow: 2.5,   // pond outline (superellipse)
    thick: 0.70,            // the leader can't leave this fraction of the pond: thin ice beyond
    link: 25,               // arm's length between two skaters
    leadMax: 210, leadAcc: 2500,   // the leader's top speed and pull
    drag: 0.35,             // slowing of anyone in the line, per second
    slideDrag: 0.50, slideStop: 300, // slowing of someone who has let go
    gripV: 760, gripT: 0.12,       // the last one loses their grip above this speed for this long
    joinR: 30,              // a loose child this near the last one takes their hand
    catchR: 40,             // a grown-up's reach along the bank
    lean: 3.0, leanArc: 1.2,       // a sliding child leans towards their own grown-up: turn (rad/s), if already roughly facing them (rad)
    hardV: 380,             // arriving faster than this bowls the grown-up over
    snowT: 3.5              // seconds stuck in a snowbank
  };
  // Grown-ups stand on the bank at angle a (degrees, 0 = right, 90 = bottom). kids: which grown-up (index) each child belongs to.
  var EVENINGS = [
    { name: 'Monday',    time: 75, thick: 0.70, stop: 150,  folk: [270],            kids: [0, 0, 0, 0] },
    { name: 'Tuesday',   time: 85, thick: 0.60, stop: 200,  folk: [215, 330],       kids: [0, 1, 0, 1, 0, 1] },
    { name: 'Wednesday', time: 95, thick: 0.54, stop: 250,  folk: [270, 30, 150],   kids: [0, 1, 2, 0, 1, 2, 0, 1] },
    { name: 'Thursday',  time: 100, thick: 0.49, stop: 300, folk: [200, 320, 90],   kids: [0, 0, 1, 1, 2, 2, 0, 1, 2] },
    { name: 'Friday',    time: 110, thick: 0.46, stop: 300, folk: [230, 310, 50, 130], kids: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3] }
  ];
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pw(v) { return P.pow === 2.5 ? v * v * Math.sqrt(v) : Math.pow(v, P.pow); }
  function radial(x, y) { // 1 on the bank, 0 in the middle
    return Math.pow(pw(Math.abs((x - P.cx) / P.rx)) + pw(Math.abs((y - P.cy) / P.ry)), 1 / P.pow);
  }
  function bank(deg) { var a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), r = 1 / radial(P.cx + dx, P.cy + dy); return { x: P.cx + dx * r, y: P.cy + dy * r }; }

  function make(evening, seed) {
    var ev = typeof evening === 'object' ? evening : EVENINGS[evening], rand = rng(seed || 1), i;
    if (ev.thick) P.thick = ev.thick; if (ev.stop) P.slideStop = ev.stop; // each evening may have its own thin-ice line; read P.thick after make()
    var g = { ev: ev, t: 0, left: ev.time, over: false, home: 0, hugs: 0, cheers: 0, events: [], down: false, tx: P.cx, ty: P.cy + 40, warn: 0, grip: 0 };
    g.folk = ev.folk.map(function (a, i) { var b = bank(a); return { i: i, a: a, x: b.x, y: b.y, busy: 0 }; });
    g.lead = body(P.cx, P.cy + 40, -1); g.lead.w = 0.12; g.line = [g.lead];
    g.kids = [];
    for (i = 0; i < ev.kids.length; i++) {
      var a = rand() * 6.283, r = 0.25 + (Math.min(0.65, P.thick - 0.05) - 0.25) * Math.sqrt(rand()), k = body(P.cx + Math.cos(a) * P.rx * r, P.cy + Math.sin(a) * P.ry * r, ev.kids[i]);
      k.id = i; k.state = 'loose'; k.w = 1; k.wander = rand() * 6.283; g.kids.push(k);
    }
    g.step = function () { step(g, rand); };
    // press(x,y), move(x,y), lift(): the only three things a finger can do
    g.press = function (x, y) { g.down = true; g.tx = x; g.ty = y; };
    g.move = function (x, y) { if (g.down) { g.tx = x; g.ty = y; } };
    g.lift = function () { if (!g.down) return; g.down = false; g.tx = g.lead.x; g.ty = g.lead.y; letGo(g, 'lift'); };
    return g;
  }
  function body(x, y, who) { return { x: x, y: y, px: x, py: y, vx: 0, vy: 0, who: who, state: 'line', cool: 0, t: 0 }; }
  function letGo(g, why) {
    if (g.line.length < 2) return;
    var k = g.line.pop(); k.state = 'slide'; k.from = g.line.length; k.cool = 0.9; k.t = 0; g.grip = 0;
    g.events.push({ e: 'letgo', why: why, id: k.id, v: Math.hypot(k.vx, k.vy) });
  }
  function step(g, rand) {
    if (g.over) return;
    g.t += DT; g.left = Math.max(0, g.ev.time - g.t);
    var L = g.lead, line = g.line, i, j, k, d, dx, dy, f;
    // leader: skates towards the finger, eases off when there
    var wx = 0, wy = 0;
    if (g.down) { dx = g.tx - L.x; dy = g.ty - L.y; d = Math.hypot(dx, dy) || 1; f = Math.min(P.leadMax, d * 7); wx = dx / d * f; wy = dy / d * f; }
    dx = wx - L.vx; dy = wy - L.vy; d = Math.hypot(dx, dy) || 1; f = Math.min(d, P.leadAcc * DT * (g.down ? 1 : 0.35));
    L.vx += dx / d * f; L.vy += dy / d * f;
    for (i = 0; i < line.length; i++) { k = line[i]; if (i) { f = Math.exp(-P.drag * DT); k.vx *= f; k.vy *= f; } k.px = k.x; k.py = k.y; k.x += k.vx * DT; k.y += k.vy * DT; }
    for (j = 0; j < 14; j++) {
      for (i = 1; i < line.length; i++) {
        var a = line[i - 1], b = line[i]; dx = b.x - a.x; dy = b.y - a.y; d = Math.hypot(dx, dy) || 0.001;
        if (d > P.link) { f = (d - P.link) / d / (a.w + b.w); a.x += dx * f * a.w; a.y += dy * f * a.w; b.x -= dx * f * b.w; b.y -= dy * f * b.w; }
      }
      for (i = 0; i < line.length; i++) for (var m = i + 1; m < line.length; m++) { // nobody stands on anybody
        dx = line[m].x - line[i].x; dy = line[m].y - line[i].y; d = Math.hypot(dx, dy) || 0.001;
        if (d < 15) { f = (d - 15) / d / (line[i].w + line[m].w) * 0.5; line[i].x += dx * f * line[i].w; line[i].y += dy * f * line[i].w; line[m].x -= dx * f * line[m].w; line[m].y -= dy * f * line[m].w; }
      }
      keep(L, P.thick);
      for (i = 1; i < line.length; i++) keep(line[i], 0.97);
    }
    g.warn = radial(L.x, L.y) > P.thick - 0.01 ? Math.min(1, g.warn + DT * 5) : Math.max(0, g.warn - DT * 3);
    for (i = 0; i < line.length; i++) { k = line[i]; k.vx = (k.x - k.px) / DT; k.vy = (k.y - k.py) / DT; }
    // the last one's grip
    if (line.length > 1) { k = line[line.length - 1]; if (Math.hypot(k.vx, k.vy) > P.gripV) { g.grip += DT / P.gripT; if (g.grip >= 1) letGo(g, 'grip'); } else g.grip = Math.max(0, g.grip - DT * 4); }
    var tail = line[line.length - 1], busy = 0;
    for (i = 0; i < g.kids.length; i++) {
      k = g.kids[i]; k.cool = Math.max(0, k.cool - DT); k.t += DT;
      if (k.state === 'loose') {
        busy++; k.wander += (rand() - 0.5) * 6 * DT; f = radial(k.x, k.y);
        var sx = Math.cos(k.wander) * 13, sy = Math.sin(k.wander) * 13;
        if (f > Math.min(0.62, P.thick - 0.05)) { dx = P.cx - k.x; dy = P.cy - k.y; d = Math.hypot(dx, dy); sx = dx / d * 34; sy = dy / d * 34; }
        k.vx += (sx - k.vx) * 2 * DT; k.vy += (sy - k.vy) * 2 * DT; k.x += k.vx * DT; k.y += k.vy * DT;
        if (!k.cool && Math.hypot(k.x - tail.x, k.y - tail.y) < P.joinR) { k.state = 'line'; line.push(k); tail = k; g.grip = 0; g.events.push({ e: 'join', id: k.id }); }
      } else if (k.state === 'slide') {
        busy++; lean(g, k); d = Math.hypot(k.vx, k.vy) || 0.001; f = Math.max(0, d * Math.exp(-P.slideDrag * DT) - P.slideStop * DT) / d; k.vx *= f; k.vy *= f; k.x += k.vx * DT; k.y += k.vy * DT;
        if (radial(k.x, k.y) >= 1) arrive(g, k); else if (d < 30) k.state = 'loose';
      } else if (k.state === 'snow') { busy++; if (k.t > P.snowT) { k.state = 'loose'; k.cool = 0; k.vx = (P.cx - k.x) * 0.3; k.vy = (P.cy - k.y) * 0.3; g.events.push({ e: 'climb', id: k.id }); } }
      else if (k.state === 'line') busy++;
    }
    if (!busy || g.left <= 0) { g.over = true; g.events.push({ e: 'over', home: g.home, of: g.kids.length, left: g.left }); }
  }
  function lean(g, k) { // speed stays the same, only the direction bends
    var p = g.folk[k.who], a = Math.atan2(p.y - k.y, p.x - k.x) - Math.atan2(k.vy, k.vx); a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > P.leanArc) return;
    a = Math.max(-P.lean * DT, Math.min(P.lean * DT, a)); var c = Math.cos(a), s = Math.sin(a), vx = k.vx; k.vx = vx * c - k.vy * s; k.vy = vx * s + k.vy * c;
  }
  function keep(b, lim) { if (Math.abs(b.x - P.cx) / P.rx + Math.abs(b.y - P.cy) / P.ry <= lim) return; var r = radial(b.x, b.y); if (r > lim) { b.x = P.cx + (b.x - P.cx) * lim / r; b.y = P.cy + (b.y - P.cy) * lim / r; } }
  function arrive(g, k) {
    var v = Math.hypot(k.vx, k.vy), best = null, bd = 1e9; g.folk.forEach(function (p) { var d = Math.hypot(p.x - k.x, p.y - k.y); if (d < bd) { bd = d; best = p; } });
    k.t = 0;
    if (bd < P.catchR && best.i === k.who) { k.state = 'home'; g.home++; var soft = v <= P.hardV; if (soft) { g.hugs++; g.cheers += k.from; } k.x = best.x; k.y = best.y; g.events.push({ e: 'home', id: k.id, who: best.i, v: v, soft: soft, from: k.from }); }
    else if (bd < P.catchR) { k.vx = (P.cx - k.x) * 0.55; k.vy = (P.cy - k.y) * 0.55; k.x += k.vx * DT * 3; k.y += k.vy * DT * 3; k.cool = 0.6; k.state = 'loose'; g.events.push({ e: 'wrong', id: k.id, who: best.i }); }
    else { k.state = 'snow'; k.sv = v; var r = radial(k.x, k.y); k.x = P.cx + (k.x - P.cx) * 0.995 / r; k.y = P.cy + (k.y - P.cy) * 0.995 / r; g.events.push({ e: 'snow', id: k.id, v: v }); }
  }
  root.World = { make: make, P: P, EVENINGS: EVENINGS, DT: DT, W: W, H: H, radial: radial, bank: bank };
})(typeof module !== 'undefined' ? module.exports : window);
