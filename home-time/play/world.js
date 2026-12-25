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
    gripV: 1050, gripT: 0.15,       // the last one loses their grip above this speed for this long
    joinR: 44,              // a loose child this near the last one takes their hand
    joinV: 300,             // but not if that hand is whipping past faster than this (so nobody grabs on in mid-swing)
    strangeV: 160,          // a child of another colour only takes a slow hand, so the order stays the player's choice
    near: 34,               // brothers and sisters start this close together (0 = anywhere)
    helpers: 2, helpW: 0.5, // the big ones: always in the line behind the leader, never let go. helpW: how easily they are tugged about (a child is 1)
    heavy: 0,               // no free distance for a longer train: how far they slide comes from the swing alone
    grace: 0.30,            // once the line has been solid, a lift this many seconds later still sends them home
    gateR: 26,              // let go this close to their own grown-up and they're taken in (only at the moment of letting go, or weak slides would count too)
    catchR: 40,             // a grown-up's reach along the bank
    lean: 4.0, leanArc: 1.2,       // a sliding child leans towards their own grown-up: turn (rad/s), if already roughly facing them (rad)
    hardV: 480,             // arriving faster than this bowls the grown-up over
    snowT: 3.5              // seconds stuck in a snowbank
  };
  // stop: how fast sliding children slow down (px/s per s). High enough that a straight pull (210 px/s) falls short of the bank and only a swing gets there.
  // goal: the cheers that light the three lanterns.
  // Grown-ups stand on the bank at angle a (degrees, 0 = right, 90 = bottom). kids: which grown-up (index) each child belongs to.
  var EVENINGS = [
    { name: 'Monday',    goal: [3, 6, 10], time: 65, thick: 0.68, stop: 500,  folk: [270],            kids: [0, 0, 0, 0] },
    { name: 'Tuesday',   goal: [3, 7, 12], time: 75, thick: 0.62, stop: 680,  folk: [215, 330],       kids: [0, 1, 0, 1, 0, 1] },
    { name: 'Wednesday', goal: [4, 9, 14], time: 75, thick: 0.60, stop: 620,  folk: [270, 30, 150],   kids: [0, 1, 2, 0, 1, 2, 0, 1] },
    { name: 'Thursday',  goal: [5, 10, 16], time: 75, thick: 0.58, stop: 570, folk: [200, 320, 90],   kids: [0, 0, 1, 1, 2, 2, 0, 1, 2] },
    { name: 'Friday',    goal: [6, 13, 20], time: 90, thick: 0.56, stop: 540, folk: [230, 310, 50, 130], kids: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3] }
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
    g.lead = body(P.cx, P.cy + 40, -1); g.lead.w = 0.12; g.line = [g.lead]; g.big = [];
    for (i = 0; i < P.helpers; i++) { var h = body(P.cx + (i + 1) * P.link * 0.8, P.cy + 40, -1); h.w = P.helpW; h.big = i + 1; g.big.push(h); g.line.push(h); }
    g.kids = [];
    var lim = Math.min(0.65, P.thick - 0.05), first = {};
    for (i = 0; i < ev.kids.length; i++) {
      var k = null, best = -1, sib = P.near ? first[ev.kids[i]] : null;
      for (var c = 0; c < 12; c++) { // of a dozen spots, take the one with most room round it; brothers and sisters look near the first of them
        var a = rand() * 6.283, r = 0.25 + (lim - 0.25) * Math.sqrt(rand()), x = P.cx + Math.cos(a) * P.rx * r, y = P.cy + Math.sin(a) * P.ry * r, room = Math.max(0, Math.hypot(x - g.line[g.line.length - 1].x, y - g.line[g.line.length - 1].y) - 30);
        if (sib) { x = sib.x + Math.cos(a) * P.near; y = sib.y + Math.sin(a) * P.near; room = Math.max(0, Math.hypot(x - g.line[g.line.length - 1].x, y - g.line[g.line.length - 1].y) - 30); }
        g.kids.forEach(function (q) { room = Math.min(room, Math.hypot(q.x - x, q.y - y)); }); if (radial(x, y) > lim) room = 0;
        if (room > best) { best = room; k = body(x, y, ev.kids[i]); }
        if (!P.near) break;
      }
      if (!first[ev.kids[i]]) first[ev.kids[i]] = k;
      k.id = i; k.state = 'loose'; k.w = 1; k.wander = rand() * 6.283; g.kids.push(k);
    }
    g.step = function () { step(g, rand); };
    // press(x,y), move(x,y), lift(): the only three things a finger can do
    g.press = function (x, y) { g.down = true; g.tx = x; g.ty = y; };
    g.move = function (x, y) { if (g.down) { g.tx = x; g.ty = y; } };
    g.lift = function () { if (!g.down) return; g.down = false; g.tx = g.lead.x; g.ty = g.lead.y; letGo(g, 'lift'); };
    g.aim = function () { var a = aim(g), t = g.line[g.line.length - 1]; if (a && a.end === 'hug' && !a.kind && g.down) g.good = { id: t.id, t: g.t, vx: t.vx, vy: t.vy }; return a; }; // whatever has been shown is promised
    g.tailRun = function () { return tailRun(g); };
    return g;
  }
  function body(x, y, who) { return { x: x, y: y, px: x, py: y, vx: 0, vy: 0, who: who, state: 'line', cool: 0, t: 0 }; }
  function letGo(g, why) {
    if (!tailRun(g)) return;
    // lifting lets go of the last child and everyone next to them in the same colour: they go as a train. A lost grip is one child only.
    var n = why === 'lift' ? tailRun(g) : 1, k = g.line[g.line.length - 1], b, prev = null, i, a = aim(g); g.grip = 0; g.good = null;
    if (a && a.kind) { k.vx = a.kind.vx; k.vy = a.kind.vy; } // a touch late: go the way the line still shows
    for (i = 0; i < n; i++) { b = g.line.pop(); b.state = i ? 'train' : 'slide'; b.nth = i + 1; b.mass = n; b.cool = 0.9; b.t = 0; b.next = null; if (prev) prev.next = b; prev = b; }
    g.events.push({ e: 'letgo', why: why, id: k.id, n: n, v: Math.hypot(k.vx, k.vy) });
  }
  function tailRun(g) { var l = g.line, i = l.length - 1, n = 0; if (l[i].who < 0) return 0; while (i > 0 && l[i].who === l[l.length - 1].who) { n++; i--; } return n; }
  function pull(g, k) { // the rest of a train is towed by the hand in front
    for (var a = k, b = k.next; b; a = b, b = b.next) { var dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 0.001, x = b.x, y = b.y; if (d > P.link) { b.x += dx * (d - P.link) / d; b.y += dy * (d - P.link) / d; } b.vx = (b.x - x) / DT; b.vy = (b.y - y) / DT; }
  }
  function scatter(k, vx, vy) { for (var b = k.next; b; ) { var q = b.next; b.state = 'loose'; b.cool = 0.6; b.vx = vx; b.vy = vy; b.next = null; b = q; } k.next = null; }
  // where the last child would end up if the finger lifted now. Changes nothing.
  function aim(g) {
    if (!tailRun(g) || g.over) return null;
    var t = g.line[g.line.length - 1], o = path(g, t, t.vx, t.vy), b = g.good;
    if (o.end !== 'hug' && b && b.id === t.id && g.t - b.t <= P.grace) return promise(g, t, b) || o;
    return o;
  }
  // The line was solid a moment ago and the tail has swung on since. The same speed from here may miss, so turn it towards their grown-up, as little as will do.
  function promise(g, t, b) {
    var v = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx), f = g.folk[t.who], da = Math.atan2(f.y - t.y, f.x - t.x) - a, S = [1, 1.15, 0.85, 1.35, 0.7, 1.6], i, j, q, c;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    for (i = 0; i < S.length; i++) for (j = i ? 2 : 0; j <= 4; j += i ? 2 : 1) { c = a + da * j / 4; q = path(g, t, Math.cos(c) * v * S[i], Math.sin(c) * v * S[i]); if (q.end === 'hug') { q.kind = { vx: Math.cos(c) * v * S[i], vy: Math.sin(c) * v * S[i] }; return q; } }
    for (v = 120, a += da; v < 900; v *= 1.12) { q = path(g, t, Math.cos(a) * v, Math.sin(a) * v); if (q.end === 'hug') { q.kind = { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; return q; } } // straight at them, just fast enough
    return null;
  }
  function path(g, t, vx, vy) {
    var k = { x: t.x, y: t.y, vx: vx, vy: vy, who: t.who }, pts = [[k.x, k.y]], i, d, f, out = { who: t.who, n: tailRun(g), pts: pts, end: 'stop' };
    for (i = 1; i < 600; i++) {
      lean(g, k); d = Math.hypot(k.vx, k.vy) || 0.001; f = Math.max(0, d * Math.exp(-P.slideDrag * DT) - P.slideStop / (1 + P.heavy * (out.n - 1)) * DT) / d; k.vx *= f; k.vy *= f; k.x += k.vx * DT; k.y += k.vy * DT;
      if (i % 6 === 0) pts.push([k.x, k.y]);
      if (radial(k.x, k.y) >= 1 || i === 1 && atGate(g, k)) { var n = near(g, k); out.v = d * f; out.end = n.d >= P.catchR ? 'snow' : n.p.i !== k.who ? 'wrong' : d * f <= P.hardV ? 'hug' : 'hard'; break; }
      if (d * f < 30) break;
    }
    out.x = k.x; out.y = k.y; return out;
  }
  function atGate(g, k) { var p = g.folk[k.who]; return Math.hypot(p.x - k.x, p.y - k.y) < P.gateR; } // let go at their own grown-up's feet: they're taken in, however slow
  function near(g, k) { var best = null, bd = 1e9; g.folk.forEach(function (p) { var d = Math.hypot(p.x - k.x, p.y - k.y); if (d < bd) { bd = d; best = p; } }); return { p: best, d: bd }; }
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
    if (tailRun(g)) { k = line[line.length - 1]; if (Math.hypot(k.vx, k.vy) > P.gripV) { g.grip += DT / P.gripT; if (g.grip >= 1) letGo(g, 'grip'); } else g.grip = Math.max(0, g.grip - DT * 4); }
    var tail = line[line.length - 1], busy = 0;
    if (P.grace && g.down && tailRun(g) && (g.beat = (g.beat || 0) + 1) % 3 === 0 && path(g, tail, tail.vx, tail.vy).end === 'hug') g.good = { id: tail.id, t: g.t, vx: tail.vx, vy: tail.vy };
    var lit = g.good && g.good.id === tail.id && g.t - g.good.t <= P.grace, tv = Math.hypot(tail.vx, tail.vy), grab = g.down && tv < P.joinV;
    for (i = 0; i < g.kids.length; i++) {
      k = g.kids[i]; k.cool = Math.max(0, k.cool - DT); k.t += DT;
      if (k.state === 'loose') {
        busy++; k.wander += (rand() - 0.5) * 6 * DT; f = radial(k.x, k.y);
        var sx = Math.cos(k.wander) * 13, sy = Math.sin(k.wander) * 13;
        if (f > Math.min(0.62, P.thick - 0.05)) { dx = P.cx - k.x; dy = P.cy - k.y; d = Math.hypot(dx, dy); sx = dx / d * 34; sy = dy / d * 34; }
        k.vx += (sx - k.vx) * 2 * DT; k.vy += (sy - k.vy) * 2 * DT; k.x += k.vx * DT; k.y += k.vy * DT;
        if (grab && !k.cool && (tail.who < 0 || k.who === tail.who || tv < P.strangeV) && Math.hypot(k.x - tail.x, k.y - tail.y) < P.joinR && !(lit && k.who !== tail.who)) { // nobody of another colour pushes in while the line is solid
          k.state = 'line'; line.push(k); if (lit) g.good.id = k.id; tail = k; g.grip = 0; g.events.push({ e: 'join', id: k.id }); }
      } else if (k.state === 'slide') {
        busy++; lean(g, k); d = Math.hypot(k.vx, k.vy) || 0.001; f = Math.max(0, d * Math.exp(-P.slideDrag * DT) - P.slideStop / (1 + P.heavy * (k.mass - 1)) * DT) / d; k.vx *= f; k.vy *= f; k.x += k.vx * DT; k.y += k.vy * DT;
        if (k.next) pull(g, k);
        if (radial(k.x, k.y) >= 1 || k.t < DT * 1.5 && atGate(g, k)) arrive(g, k); else if (d * f < 30) { k.state = 'loose'; scatter(k, k.vx, k.vy); }
      } else if (k.state === 'snow') { busy++; if (k.t > P.snowT) { k.state = 'loose'; k.cool = 0; k.vx = (P.cx - k.x) * 0.3; k.vy = (P.cy - k.y) * 0.3; g.events.push({ e: 'climb', id: k.id }); } }
      else if (k.state === 'line' || k.state === 'train') busy++;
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
    var v = Math.hypot(k.vx, k.vy), nr = near(g, k), best = nr.p, bd = nr.d, q = k.next, hx = k.x, hy = k.y;
    k.t = 0; k.next = null;
    if (bd < P.catchR && best.i === k.who) { k.state = 'home'; g.home++; var soft = v <= P.hardV; if (soft) { g.hugs++; g.cheers += k.nth; } k.x = hx = best.x; k.y = hy = best.y; g.events.push({ e: 'home', id: k.id, who: best.i, v: v, soft: soft, from: k.nth }); }
    else if (bd < P.catchR) { k.vx = (P.cx - k.x) * 0.55; k.vy = (P.cy - k.y) * 0.55; k.x += k.vx * DT * 3; k.y += k.vy * DT * 3; k.cool = 0.6; k.state = 'loose'; k.next = q; scatter(k, k.vx, k.vy); q = null; g.events.push({ e: 'wrong', id: k.id, who: best.i }); }
    else { k.state = 'snow'; k.sv = v; var r = radial(k.x, k.y); k.x = P.cx + (k.x - P.cx) * 0.995 / r; k.y = P.cy + (k.y - P.cy) * 0.995 / r; g.events.push({ e: 'snow', id: k.id, v: v }); }
    if (q) { var dx = hx - q.x, dy = hy - q.y, d = Math.hypot(dx, dy) || 1; q.state = 'slide'; q.t = 0; v = Math.max(v, 40 + 1.25 * Math.sqrt(2 * P.slideStop * d)); q.vx = dx / d * v; q.vy = dy / d * v; } // the next one follows into the same arms, or the same snow
  }
  root.World = { make: make, P: P, EVENINGS: EVENINGS, DT: DT, W: W, H: H, radial: radial, bank: bank };
})(typeof module !== 'undefined' ? module.exports : window);
