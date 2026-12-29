/* Where They Fall: the rules. Pure, seeded, fixed step, no DOM. Node bots and the browser run this same file.
   State is plain JSON, so a run can be saved between waves. */
(function (root) {
'use strict';
const W = 11, H = 15, N = W * H, DT = 1 / 30, GATE = 5, DOOR = 14 * W + 5;
const RIDGE = 4, CAP = 12;

/* numbers that were tuned with the bots live here */
const T = {
  digBase: 34, digPer: 1, digTower: 5,          // steps a ridge costs to dig: base + per heft (+ if a tower stands on it)
  crumble: 2,                                  // heft left when a ridge has been dug through
  reach: [0, 3.6, 4.9, 6.2],                   // how far a mark may be from its tower, by ridge height
  high: [0, 1, 1.35, 1.7],                     // damage by ridge height
  walls: [4, 8, 12],                           // rows of the three stone walls
  hp: 1.15, windows: 10, maxUp: 3, grow: 1, first: 1,
  giantHeft: 5, giantCrush: 60, slickTime: 25, slick: 0.6, gap: 0.6, pace: 0.88, life: 0.5,
  fellR: 1.6, fellHit: .3,                      // a ridge the player brings down: how near it hits, and the share of full health per level
  joltR: 1.6, joltHit: .3, joltBig: .06, joltStun: .6,   // a body pile that becomes a ridge jolts everyone this near: a shell plate, a share of full health, a stagger
  bury: .5,                                    // a tower whose flag is buried (it stands on a ridge made of bodies) shoots at this share of its pace, until the flag moves to open ground
  mix: .5,                                     // extra damage for each OTHER kind of tower (bow, sling, hook, frost, kiln) that has already touched the creature
  hold: 5,                                     // how many times slings and hooks can move one creature; after that it keeps its feet and only takes the hit (work/round-end.md)
  most: 5, late: .06,                          // most lamps one wave can put out; whoever gets in after that costs nothing. In return, extra health per wave from wave 7 to 15 (work/round-lamps.md)
  prey: 3, tough: 1.35, toughFrom: 6, ask: 6,     // damage of a tower on the creature it beats (PREY); extra health of those creatures from that wave on; ask: from the cards before that wave on, one card is always a tower that beats something in it (0 = never)
  plate: 9, guard: [1, .3, .08, .02], shellAt: [1, 4, 9],   // steps walked per shell plate lost; share of a hit that gets through 0..3 plates; first wave with 1, 2, 3 plates
};
const TOWERS = {
  bow:   { r: 1.6, dmg: 12, cd: 0.42, fly: 15, splash: 0.7, rim: 0.4 },
  sling: { r: 1.6, dmg: 7.5, cd: 1.7,  fly: 8, splash: 0.6, push: 0.8, rim: 0.35, rest: 3.5 },
  hook:  { r: 1.8, dmg: 19,  cd: 1.3, fly: 18, splash: 0.65, rim: 0.25 },
  frost: { r: 1.6, slow: 0.5 },
  kiln:  { r: 1.6, dmg: 3.4, cd: 1.35, fly: 7, splash: 0.85, rim: 0.42, burn: 1 },
  drum:  { r: 2.3, beat: 1.5 }
};
const KINDS = {
  pebble:  { hp: 11,  v: 1.15, heft: 1, in: 1, size: 0.2 },
  boulder: { hp: 62,  v: 0.85, heft: 4, in: 2, size: 0.36, dig: 2 },
  slime:   { bare: 1, hp: 24,  v: 1.35, heft: 0, in: 1, size: 0.24 },
  moth:    { bare: 1, hp: 9,  v: 1.15, heft: 0, in: 1, size: 0.22, fly: 1 },
  seed:    { hp: 17,  v: 1.0,  heft: 1, in: 1, size: 0.2 },
  mole:    { bare: 1, hp: 15,  v: 0.95, heft: 2, in: 1, size: 0.24, under: 1 },
  giant:   { hp: 300, v: 0.5,  heft: 0, in: 4, size: 0.62, dig: 5, big: 1 }
};
/* which tower beats which creature. Pebbles and giants have no such tower */
const PREY = { moth: 'bow', boulder: 'sling', mole: 'hook', slime: 'kiln', seed: 'kiln' };
const UPS = ['heavy', 'quick', 'wide', 'twin', 'earth'];
const LAND = ['spade', 'cairn', 'lamp'];
const canUp = (type, up) => up === 'wide' || !(type === 'frost' || type === 'drum');

/* groups: [kind, how many, first at (s), seconds between] */
const WAVES = [
  [['pebble', 8, 0, 1]],
  [['pebble', 7, 0, .6], ['pebble', 7, 11, .6]],         // two groups: the first buries the flag, the second finds out
  [['pebble', 16, 0, .6], ['boulder', 3, 5, 2.6]],
  [['slime', 9, 0, .9], ['pebble', 20, 3, .5]],
  [['pebble', 18, 0, .7], ['giant', 1, 4, 1]],
  [['moth', 5, 2, 1.4], ['pebble', 26, 0, .6]],
  [['seed', 16, 0, .7], ['boulder', 7, 4, 1.8]],
  [['mole', 6, 0, 1.6], ['pebble', 36, 3, .45]],
  [['slime', 20, 0, .6], ['boulder', 8, 4, 1.6], ['moth', 6, 8, 1.2]],
  [['seed', 22, 0, .6], ['giant', 1, 3, 1], ['mole', 5, 9, 1.6]],
  [['pebble', 56, 0, .35]],
  [['boulder', 18, 0, 1], ['moth', 10, 4, 1.2]],
  [['slime', 28, 0, .5], ['seed', 22, 5, .55], ['mole', 6, 0, 1.6]],
  [['pebble', 40, 0, .42], ['boulder', 10, 3, 1.5], ['moth', 8, 10, 1.2], ['mole', 5, 6, 1.8]],
  [['pebble', 46, 0, .5], ['giant', 2, 3, 11], ['boulder', 10, 8, 1.8]]
];
function waveDef(n) {
  if (n <= WAVES.length) return WAVES[n - 1];
  const k = 1 + (n - 15) * .12, base = [[13, 11], [14, 12], [15, 9], [11, 12], [13, 14]][(n - 16) % 5], out = [];
  base.forEach((b, i) => WAVES[b - 1].forEach(g => out.push([g[0], g[0] === 'giant' ? g[1] : Math.round(g[1] * k * .75), g[2] + i * 7, g[3] * .85])));
  return out;
}
const hpAt = (kind, n) => T.life * KINDS[kind].hp * Math.pow(T.hp, n - 1) * (n > 6 ? Math.pow(1 + T.late, Math.min(n, 15) - 6) : 1) * (n > 15 ? Math.pow(1.07, n - 15) : 1) * (PREY[kind] && n >= T.toughFrom ? T.tough : 1);

const X = i => i % W, Y = i => (i / W) | 0, at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
const cellOf = (x, y) => Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)));
function rnd(s) { let t = s.rng = (s.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const level = (s, c) => s.heft[c] < RIDGE ? 0 : Math.min(3, (s.heft[c] / RIDGE) | 0);

/* the ground: # old stone wall (no way through, nobody can build on it), o knoll (a tower can stand there from the start).
   Three walls cross the field. Each has a short way through near the middle and a long way at one end, so four bodies in the
   right gap turn a 15 step road into a 25 step one. Where the gaps and knolls are changes from run to run. */
function makeMap(s, first) {
  const g = Array.from({ length: H }, () => Array(W).fill('.')), pick = a => a[Math.floor(rnd(s) * a.length)], side0 = first ? 0 : rnd(s) < .5 ? 0 : 1;
  let prev = 5; const mids = [];
  T.walls.forEach((y, i) => { const left = (i + side0) % 2 === 0, mid = first ? [5, 4, 6][i] : pick([3, 4, 5, 6, 7].filter(x => Math.abs(x - prev) <= 2)), far = left ? 0 : 10; prev = mid; mids.push(mid);
    for (let x = 0; x < W; x++) if (x !== mid && x !== far) g[y][x] = '#'; });
  const k = first ? [[4, 2], [6, 6], [4, 10]] : mids.map((m, i) => [Math.max(1, Math.min(9, m + pick([-2, -1, 1, 2]))), [2, 6, 10][i]]);
  k.forEach(p => { g[p[1]][p[0]] = 'o'; });
  return g.map(r => r.join(''));
}
function create(seed, opt) {
  opt = opt || {};
  const s = { v: 1, seed: seed | 0, rng: (seed * 2654435761) | 0, opt, wave: 0, phase: 'ready', t: 0, clock: 0,
    heft: Array(N).fill(0), rock: Array(N).fill(0), dug: Array(N).fill(0), slick: Array(N).fill(0), seeds: Array(N).fill(0),
    towers: [], cr: [], shots: [], queue: [], hand: [], offer: null, lit: T.windows, id: 1, ver: 1, ev: [], mothX: 5,
    stat: { killed: 0, lost: 0, got: {}, longest: 0 } };
  s.map = opt.map || makeMap(s, opt.first); s.map.forEach((r, y) => [...r].forEach((q, x) => { const c = at(x, y); if (q === '#') s.rock[c] = 2; else if (q === 'o') { s.rock[c] = 1; s.heft[c] = RIDGE; } }));
  refresh(s);
  if (!opt.bare) addTower(s, 'bow', s.rock.reduce((a, r, c) => r === 1 ? a.concat(c) : a, [])[T.first]);
  nextUp(s);
  return s;
}
function nextUp(s) { s.mothX = 1 + Math.floor(rnd(s) * 9); }

/* ---- the road: one distance field for walkers, one for moles. Costs are always finite, so nothing can be stuck. ---- */
const DX = [0, 1, -1, 0, 1, -1, 1, -1], DY = [1, 0, 0, -1, 1, 1, -1, -1];
function digCost(s, c, heft) {
  const h = (heft || s.heft)[c]; if (h < RIDGE) return 0;
  return (T.digBase + T.digPer * h) * (1 - s.dug[c]) + (s.tw && s.tw[c] ? T.digTower : 0);
}
function field(s, under, heft) {
  heft = heft || s.heft;
  const dist = new Array(N).fill(1e9), next = new Array(N).fill(-1), done = new Uint8Array(N), hp = [], hc = [];
  const push = (d, c) => { let i = hp.length; hp.push(d); hc.push(c); while (i) { const p = (i - 1) >> 1; if (hp[p] < d || (hp[p] === d && hc[p] <= c)) break; hp[i] = hp[p]; hc[i] = hc[p]; i = p; } hp[i] = d; hc[i] = c; };
  const pop = () => { const c = hc[0], d = hp.pop(), k = hc.pop(), n = hp.length; if (n) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= n) break; if (j + 1 < n && (hp[j + 1] < hp[j] || (hp[j + 1] === hp[j] && hc[j + 1] < hc[j]))) j++; if (d < hp[j] || (d === hp[j] && k <= hc[j])) break; hp[i] = hp[j]; hc[i] = hc[j]; i = j; } hp[i] = d; hc[i] = k; } return c; };
  const wall = c => !under && (s.rock[c] || heft[c] >= RIDGE);
  dist[DOOR] = 0; push(0, DOOR);
  while (hp.length) {
    const c = pop(); if (done[c]) continue; done[c] = 1;
    if (!under && s.rock[c]) continue;                    // nobody walks through a rock knoll, but one can walk off it
    const x = X(c), y = Y(c), enter = under ? 0 : digCost(s, c, heft);
    for (let k = 0; k < 8; k++) {                         // k: from the neighbour p into c
      const p = at(x + DX[k], y + DY[k]); if (p < 0 || done[p]) continue;
      if (k > 3 && (wall(at(x + DX[k], y)) || wall(at(x, y + DY[k])) || wall(c))) continue;
      const d = dist[c] + enter + (k > 3 ? 1.42 : 1) + (Math.abs(X(p) - 5) * 1e-4);
      if (d < dist[p] - 1e-9) { dist[p] = d; next[p] = c; push(d, p); }
    }
  }
  return { dist, next };
}
function refresh(s) { s.ver++; s.tw = Array(N).fill(0); for (const t of s.towers) s.tw[t.c] = t.id; s.f = field(s, 0); s.fu = field(s, 1); s.rd = null; }
function road(s, f) { const out = [GATE]; let c = GATE, n = 0; while (c !== DOOR && n++ < N) { c = f.next[c]; out.push(c); } return out; }
const roadOf = s => s.rd || (s.rd = road(s, s.f));

/* ---- earth ---- */
function drop(s, c, n, why) {
  if (n <= 0) return;
  if (s.opt.vanish) { s.ev.push({ k: 'body', c, n: 0 }); return; }
  let left = n, guard = 0;
  while (left > 1e-6 && guard++ < 40) {
    if (c === GATE || c === DOOR || s.rock[c] === 2 || s.heft[c] >= CAP) {     // the gate, the door and a full ridge shed earth to the lowest cell beside them
      let b = -1, bh = 99; for (let k = 0; k < 8; k++) { const q = at(X(c) + DX[k], Y(c) + DY[k]); if (q < 0 || q === GATE || q === DOOR || s.rock[q] === 2) continue; if (s.heft[q] < bh) { bh = s.heft[q]; b = q; } }
      if (b < 0 || bh >= CAP) return; c = b;
    }
    const was = level(s, c), put = Math.min(left, CAP - s.heft[c]); s.heft[c] += put; left -= put; if (s.heft[c] < RIDGE || was === 0) s.dug[c] = 0;
    s.ev.push({ k: 'earth', c, n: put, why }); if (level(s, c) > was) { s.ev.push({ k: 'rise', c, l: level(s, c), why }); s.need = 1; if (!was && why === 'body' && T.joltR) (s.jolts = s.jolts || []).push({ c, t: .34 }); }
  }
}
/* new ground only: a ridge that just gets taller doesn't jolt, so the flag has to move on to do it again */
function jolt(s, c) {
  let n = 0; for (const o of s.cr) { if (o.dead || o.hid || o.pull || KINDS[o.kind].fly || Math.hypot(o.x - X(c), o.y - Y(c)) > T.joltR) continue; n++;
    if (o.sh) { o.sh--; o.gone = 0; s.ev.push({ k: 'crack', id: o.id, x: o.x, y: o.y, left: o.sh }); } if (o.age < 75) o.stun = Math.max(o.stun, KINDS[o.kind].big ? .2 : T.joltStun); hurt(s, o, o.max * (KINDS[o.kind].big ? T.joltBig : T.joltHit), null, 0, 1); }
  s.stat.jolted = (s.stat.jolted || 0) + n; s.ev.push({ k: 'jolt', c, n });
}
/* once a wave the player can bring a bare ridge down on whoever is beside it. It costs the whole ridge, and what has been dug away no longer falls on anyone (work/round-midwave.md) */
const canFell = (s, c) => s.phase === 'wave' && s.fellN !== s.wave && canStand(s, c) && !s.rock[c];
const under = (s, c) => s.cr.filter(o => !o.dead && !o.hid && !o.pull && !KINDS[o.kind].fly && Math.hypot(o.x - X(c), o.y - Y(c)) <= T.fellR);
function fell(s, c) {
  if (!canFell(s, c)) return false; const l = under(s, c), k = T.fellHit * level(s, c) * (1 - s.dug[c]);
  s.fellN = s.wave; s.heft[c] = 0; s.dug[c] = 0; s.seeds[c] = 0; s.ev.push({ k: 'felled', c, n: l.length });
  for (const o of l) { if (o.sh) { o.sh--; o.gone = 0; s.ev.push({ k: 'crack', id: o.id, x: o.x, y: o.y, left: o.sh }); } if (o.age < 75) o.stun = Math.max(o.stun, KINDS[o.kind].big ? .2 : T.joltStun); hurt(s, o, o.max * k * (KINDS[o.kind].big ? .2 : 1), null, 0, 1); }
  refresh(s); return true;
}
function crumble(s, c) {
  s.heft[c] = T.crumble; s.dug[c] = 0; s.seeds[c] = 0; const i = s.towers.findIndex(t => t.c === c);
  if (i >= 0) { const t = s.towers[i]; s.towers.splice(i, 1); s.stat.lost++; s.ev.push({ k: 'fell', c, type: t.type, id: t.id }); }
  s.ev.push({ k: 'crumble', c }); s.need = 1; if (s.log) s.log.dug++;
}

/* ---- towers ---- */
const reachOf = (s, t) => T.reach[level(s, t.c)] || T.reach[1];
const buried = (s, t) => { const c = cellOf(t.mx, t.my); return t.type !== 'drum' && t.type !== 'frost' && !s.rock[c] && s.heft[c] >= RIDGE; };
const radiusOf = t => TOWERS[t.type].r + .7 * (t.up.wide || 0);
/* a flag stands on a cell, because that cell is where the bodies go. Not on a wall, the gate or the door. */
function clampMark(s, t, x, y) {
  const tx = X(t.c), ty = Y(t.c), R = reachOf(s, t); let dx = x - tx, dy = y - ty; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
  let b = t.c, bd = 1e9; for (let c = 0; c < N; c++) { if (s.rock[c] === 2 || c === GATE || c === DOOR || Math.hypot(X(c) - tx, Y(c) - ty) > R + 1e-6) continue; const q = Math.hypot(X(c) - tx - dx, Y(c) - ty - dy); if (q < bd) { bd = q; b = c; } }
  return [X(b), Y(b)];
}
function defaultMark(s, c) {
  let b = c, bd = 1e9; for (const r of roadOf(s)) { if (r === GATE || r === DOOR) continue; const d = Math.hypot(X(r) - X(c), Y(r) - Y(c)); if (d < bd - 1e-9) { bd = d; b = r; } }
  return [X(b), Y(b)];
}
function addTower(s, type, c) {
  const t = { id: s.id++, type, c, mx: 0, my: 0, cd: .3, up: {}, kills: 0, tgt: 0, beat: 1 };
  s.towers.push(t); refresh(s); const m = defaultMark(s, c), q = clampMark(s, t, m[0], m[1]); t.mx = q[0]; t.my = q[1]; if (type === 'drum') { t.mx = X(c); t.my = Y(c); }
  beats(s); s.ev.push({ k: 'built', c, type, id: t.id }); return t;
}
function beats(s) { for (const t of s.towers) { t.beat = 1; for (const d of s.towers) if (d.type === 'drum' && d !== t && Math.hypot(X(d.c) - X(t.c), Y(d.c) - Y(t.c)) <= radiusOf(d)) t.beat = Math.max(t.beat, 1) * (t.beat > 1 ? 1.15 : TOWERS.drum.beat); } }
function moveMark(s, id, x, y) { const t = s.towers.find(t => t.id === id); if (!t || t.type === 'drum') return false; const q = clampMark(s, t, x, y); t.mx = q[0]; t.my = q[1]; return true; }
const canStand = (s, c) => c >= 0 && s.heft[c] >= RIDGE && !s.tw[c] && s.rock[c] !== 2;
const power = t => { const u = t.up; return { dmg: Math.pow(1.9, u.heavy || 0) * Math.pow(1.2, u.earth || 0), cd: Math.pow(1.22, u.heavy || 0) * Math.pow(.66, u.quick || 0) }; };

/* ---- hand and cards ---- */
function canUse(s, item, c) {
  if (c < 0 || c >= N) return false;
  if (item.kind === 'tower') return canStand(s, c);
  if (item.kind === 'up') { const t = s.towers.find(t => t.c === c); return !!t && canUp(t.type, item.type) && ups(t) < T.maxUp && !(item.type === 'twin' && t.up.twin); }
  if (item.type === 'lamp') return true;
  if (c === GATE || c === DOOR || s.rock[c] === 2) return false;
  if (item.type === 'spade') return s.heft[c] > 0 && !s.rock[c] && !s.tw[c];
  return s.heft[c] < CAP;                                  // cairn
}
const ups = t => Object.values(t.up).reduce((a, b) => a + b, 0);
function use(s, i, c) {
  const it = s.hand[i]; if (!it || !canUse(s, it, c)) return false; s.hand.splice(i, 1);
  if (it.kind === 'tower') addTower(s, it.type, c);
  else if (it.kind === 'up') { const t = s.towers.find(t => t.c === c); t.up[it.type] = (t.up[it.type] || 0) + 1; beats(s); s.ev.push({ k: 'upped', c, id: t.id, type: it.type }); }
  else if (it.type === 'lamp') { s.lit = Math.min(T.windows, s.lit + 2); s.ev.push({ k: 'lamp' }); }
  else if (it.type === 'spade') { s.heft[c] = 0; s.dug[c] = 0; s.seeds[c] = 0; s.ev.push({ k: 'spade', c }); refresh(s); }
  else { const v = s.opt.vanish; s.opt.vanish = 0; drop(s, c, 2 * RIDGE, 'cairn'); s.opt.vanish = v; refresh(s); }
  return true;
}
function deal(s) {
  const pick = a => a[Math.floor(rnd(s) * a.length)], ban = s.opt.ban || [], have = k => s.towers.some(t => t.type === k), ok = o => !ban.includes(o.type) && !out.some(q => q.type === o.type);
  const out = [], tow = () => ({ kind: 'tower', type: pick(['bow', 'bow', 'sling', 'hook', 'frost', 'kiln', 'drum']) }), up = () => ({ kind: 'up', type: pick(UPS) });
  const land = () => ({ kind: 'land', type: s.lit < T.windows && rnd(s) < .45 ? 'lamp' : pick(['spade', 'cairn', 'cairn']) });
  const add = f => { for (let i = 0; i < 60; i++) { const o = f(); if (!ok(o)) continue; if (o.type === 'drum' && s.towers.length < 3) continue; if (o.type === 'frost' && s.wave < 2) continue; if (o.kind === 'up' && !s.towers.some(t => canUp(t.type, o.type) && ups(t) < T.maxUp && !(o.type === 'twin' && t.up.twin))) continue; out.push(o); return; } };
  if (s.wave === 1) { add(() => ({ kind: 'tower', type: 'bow' })); add(() => ({ kind: 'tower', type: 'hook' })); add(() => ({ kind: 'tower', type: 'kiln' })); }
  else { const want = T.ask && s.wave + 1 >= T.ask ? [...new Set(waveDef(s.wave + 1).map(g => PREY[g[0]]).filter(Boolean))] : []; if (want.length) add(() => ({ kind: 'tower', type: pick(want) })); else add(tow); add(s.wave < 3 ? tow : up); const r = rnd(s); add(r < .34 ? tow : r < .6 ? up : land); }
  while (out.length < 3) { const n = out.length; add(tow); if (out.length === n) break; }
  s.offer = out;
}
function choose(s, i) { if (s.phase !== 'cards' || !s.offer[i]) return false; const o = s.offer[i]; s.hand.push(o); s.stat.got[o.type] = (s.stat.got[o.type] || 0) + 1; s.offer = null; s.phase = 'ready'; return true; }

/* ---- a wave ---- */
function start(s) {
  if (s.phase !== 'ready') return false;
  s.wave++; s.phase = 'wave'; s.t = 0; s.queue = [];
  for (const [kind, n, t0, gap] of waveDef(s.wave)) for (let i = 0; i < n; i++) s.queue.push({ kind, t: t0 * T.gap + i * gap * T.gap + (kind === 'giant' ? 0 : rnd(s) * gap * T.gap * .8) });
  s.queue.sort((a, b) => a.t - b.t); s.lostHere = 0; s.log = { in: {}, cold: 0, shell: 0, dug: 0, tw: {}, room: s.heft.some((h, c) => canStand(s, c)) }; s.ev.push({ k: 'wave', n: s.wave }); return true;
}
/* the shell: hard plates that crack off as they walk. Digging keeps them on, so a long way round softens them and a shut road doesn't. */
const platesOf = (kind, n) => KINDS[kind].bare ? 0 : T.shellAt.filter(w => n >= w).length;
const soak = (o, by) => T.guard[Math.max(0, o.sh - (by === 'kiln' ? 2 : 0))];
function spawn(s, kind) {
  const K = KINDS[kind], hp = hpAt(kind, s.wave), fly = !!K.fly;
  const o = { id: s.id++, kind, x: fly ? s.mothX : 5, y: -1, hp, max: hp, pend: 0, c: -1, n: GATE, lane: K.big ? 0 : (rnd(s) - .5) * .56, dx: 0, dy: 1, age: 0, stun: 0, immune: 0, pull: null, hid: 0, slow: 1, ver: 0, dig: 0, sh: platesOf(kind, s.wave), gone: 0 };
  o.sh0 = o.sh; if (!fly) o.x += o.lane; s.cr.push(o); s.ev.push({ k: 'spawn', id: o.id, kind });
}
function getIn(s, o) { o.dead = 1; const n = Math.min(s.lit, KINDS[o.kind].in, Math.max(0, T.most - s.lostHere)); s.lit -= n; s.lostHere += n; if (s.log) { s.log.in[o.kind] = (s.log.in[o.kind] || 0) + n; if (o.hp >= o.max) s.log.cold += n; else if (o.sh) s.log.shell += n; } s.ev.push({ k: 'in', n, kind: o.kind, id: o.id }); if (s.lit <= 0) { s.phase = 'lost'; s.ev.push({ k: 'lost' }); } else if (n && s.lostHere >= T.most) s.ev.push({ k: 'shut' }); }
const blocked = (s, x, y) => { const c = cellOf(x, y); return s.rock[c] || s.heft[c] >= RIDGE; };

function walk(s, o) {
  const K = KINDS[o.kind]; let v = K.v * o.slow * T.pace;
  if (o.stun > 0) { o.stun -= DT; return; }
  if (K.fly) {
    const tx = 5, ty = 14.6, d = Math.hypot(tx - o.x, ty - o.y); if (d < .15) return getIn(s, o);
    o.dx = (tx - o.x) / d; o.dy = (ty - o.y) / d; o.x += o.dx * v * DT; o.y += o.dy * v * DT; return;
  }
  const f = K.under ? s.fu : s.f;
  if (o.c < 0 && o.n < 0) o.c = cellOf(o.x, o.y);
  if (o.ver !== s.ver) {                                   // the road changed: turn unless already more than half way into an open cell
    o.ver = s.ver; if (o.c >= 0) { const want = f.next[o.c]; if (want !== o.n && o.c !== DOOR) { const far = o.n >= 0 && Math.hypot(X(o.n) - o.x, Y(o.n) - o.y) < .5; const shut = o.n >= 0 && !K.under && (s.rock[o.n] || s.heft[o.n] >= RIDGE); if (!far || shut) o.n = want; } }
  }
  if (o.n < 0) o.n = o.c === DOOR ? -2 : f.next[o.c];
  if (!K.under && s.slick[o.c >= 0 ? o.c : GATE] > 0 && o.kind !== 'slime') v *= T.slick;
  const tx = (o.n === -2 ? 5 : X(o.n)) + o.lane, ty = o.n === -2 ? 15.2 : Y(o.n) + o.lane * .5; let dx = tx - o.x, dy = ty - o.y; const d = Math.hypot(dx, dy) || 1e-6;
  o.dig = 0;
  if (!K.under && o.n >= 0 && s.heft[o.n] >= RIDGE && !s.rock[o.n] && cellOf(o.x, o.y) !== o.n && Math.max(Math.abs(X(o.n) - o.x), Math.abs(Y(o.n) - o.y)) < .72) {
    o.dig = 1; o.dx = dx / d; o.dy = dy / d; const full = T.digBase + T.digPer * s.heft[o.n]; s.dug[o.n] += (K.dig || 1) * v * DT / full; s.digging = 1;
    if (s.rnd30 % 8 === 0) s.ev.push({ k: 'dig', c: o.n, x: o.x, y: o.y });
    if (s.dug[o.n] >= 1) crumble(s, o.n); return;
  }
  o.dx += (dx / d - o.dx) * .25; o.dy += (dy / d - o.dy) * .25;
  const go = Math.min(d, v * DT); o.x += dx / d * go; o.y += dy / d * go;
  if (o.sh) { o.gone += go; if (o.gone >= T.plate) { o.gone -= T.plate; o.sh--; s.ev.push({ k: 'crack', id: o.id, x: o.x, y: o.y, left: o.sh }); } }
  if (o.kind === 'slime') { const c = cellOf(o.x, o.y); s.slick[c] = T.slickTime; }
  if (K.under) { const c = cellOf(o.x, o.y); o.hid = s.heft[c] >= RIDGE || s.rock[c] ? 1 : 0; }
  if (d - go < .06) { if (o.n === -2) return getIn(s, o); o.c = o.n; o.n = o.c === DOOR ? -2 : f.next[o.c]; o.ver = s.ver; }
}
function kill(s, o, t, burn) {
  if (o.dead) return; o.dead = 1; s.stat.killed++; if (t) t.kills++;
  const K = KINDS[o.kind]; let n = K.heft, c = cellOf(o.x, o.y), to = null;
  if (t && !K.big && !burn && n && !s.opt.scatter && Math.hypot(o.x - t.mx, o.y - t.my) <= radiusOf(t) + .9) { c = cellOf(t.mx, t.my); to = [X(c), Y(c)]; }      // what a ring kills tumbles to its flag: that is how a player builds
  s.ev.push({ k: 'die', id: o.id, kind: o.kind, x: o.x, y: o.y, c, burn: burn ? 1 : 0, dx: o.dx, dy: o.dy, n: burn ? 0 : n, to });
  if (K.big) {
    const ax = Math.abs(o.dx) > .38 ? Math.sign(o.dx) : 0, ay = Math.abs(o.dy) > .38 ? Math.sign(o.dy) : (ax ? 0 : 1), cells = [];
    for (let i = 0; i < 3; i++) { const q = at(X(c) + ax * i, Y(c) + ay * i); if (q >= 0) cells.push(q); }
    s.falls = s.falls || []; s.falls.push({ t: 1.15, cells, ax, ay }); s.ev.push({ k: 'fall', x: o.x, y: o.y, cells, ax, ay }); return;
  }
  if (burn || !n) return;
  n += t ? (t.up.earth || 0) : 0; if (o.kind === 'seed' && !s.rock[c] && c !== GATE && c !== DOOR && !s.opt.vanish) s.seeds[c] = 1;
  drop(s, c, n, 'body');
}
const BIT = { bow: 1, sling: 2, hook: 4, frost: 8, kiln: 16 };
const others = (o, type) => { let b = (o.hb || 0) & ~BIT[type], n = 0; while (b) { n += b & 1; b >>= 1; } return n; };      // how many other kinds of tower have touched it
const preyOf = (o, type) => PREY[o.kind] === type ? T.prey : 1, mixOf = (o, type) => (1 + T.mix * others(o, type)) * preyOf(o, type);
function hurt(s, o, dmg, t, burn, raw) { if (o.dead) return; let mix = 0, more = 0;
  if (t && !raw) { mix = others(o, t.type); more = mixOf(o, t.type) - 1; dmg *= 1 + more; o.hb = (o.hb || 0) | BIT[t.type]; }
  if (!raw) dmg *= soak(o, burn ? 'kiln' : ''); o.hp -= dmg; s.ev.push({ k: 'hit', sh: raw ? 0 : o.sh, id: o.id, x: o.x, y: o.y, big: dmg > 9 ? 1 : 0, by: t ? t.type : '', from: t ? t.id : 0, mix, more, hb: o.hb || 0 }); if (o.hp <= 1e-6) kill(s, o, t, burn); }
function shoot(s, t, o, mult) {
  const B = TOWERS[t.type], P = power(t), hi = T.high[level(s, t.c)] || 1, dmg = B.dmg * P.dmg * hi * mult, d = Math.hypot(o.x - X(t.c), o.y - Y(t.c));
  const pd = dmg * mixOf(o, t.type) * soak(o, t.type); o.pend += pd; s.shots.push({ id: s.id++, pd, k: t.type, from: t.id, c: t.c, to: o.id, x: o.x, y: o.y, t: 0, dur: Math.max(.08, d / B.fly), dmg, mx: t.mx, my: t.my });
  s.ev.push({ k: 'shot', type: t.type, id: t.id, c: t.c, x: o.x, y: o.y });
}
function land(s, h) {
  const o = s.cr.find(o => o.id === h.to), t = s.towers.find(t => t.id === h.from) || null, B = TOWERS[h.k]; if (o) { o.pend = Math.max(0, o.pend - h.pd); h.x = o.x; h.y = o.y; }
  if (h.k === 'bow') { if (o && !o.dead) { let b = null, bd = B.splash; for (const q of s.cr) if (q !== o && !q.dead && !q.hid) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; b = q; } } hurt(s, o, h.dmg, t); if (b) hurt(s, b, h.dmg * B.rim, t); } return; }   // the arrow goes on into the next one
  if (h.k === 'hook') { if (o && !o.dead) { if (KINDS[o.kind].big || o.hid || o.age > 75 || (o.held || 0) >= T.hold) hurt(s, o, h.dmg, t); else { o.pull = { x: h.mx, y: h.my, sx: o.x, sy: o.y, t: 0, d: h.dmg, by: h.from }; o.held = (o.held || 0) + 1; s.ev.push({ k: 'yank', id: o.id, c: h.c }); } } return; }
  s.ev.push({ k: 'boom', type: h.k, x: h.x, y: h.y });
  for (const q of s.cr) { if (q.dead || q.hid) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d > B.splash) continue;
    let dm = h.dmg * (q === o ? 1 : B.rim), K = KINDS[q.kind];
    if (B.push && !K.big && !K.fly && q.age < 75 && (q.held || 0) < T.hold && q.immune <= 0 && !q.pull && q.c >= 0) {
      const l = Math.hypot(q.dx, q.dy) || 1, ux = -q.dx / l, uy = -q.dy / l; let hit = 0; for (let i = 0; i < B.push * 10; i++) { const nx = q.x + ux * .1, ny = q.y + uy * .1; if (ny < 0 || nx < 0 || nx > W - 1 || ny > H - 1) break; if (!K.under && blocked(s, nx, ny) && !blocked(s, q.x, q.y)) { hit = 1; break; } q.x = nx; q.y = ny; if (q.sh) q.gone -= .1; }
      q.stun = .35; q.immune = B.rest; q.held = (q.held || 0) + 1; q.c = cellOf(q.x, q.y); q.n = -1; if (hit) { dm *= 1.6; s.ev.push({ k: 'slam', x: q.x, y: q.y }); } }
    hurt(s, q, dm, t, B.burn); }
}
/* nobody in a ring or about to be, and nobody a flag could be moved to: nothing to do but wait, so the page hurries */
const quiet = s => !s.falls && !s.cr.some(o => !o.hid && s.towers.some(t => t.type !== 'drum' && (Math.hypot(o.x - t.mx, o.y - t.my) < radiusOf(t) + .8 || Math.hypot(o.x - X(t.c), o.y - Y(t.c)) < reachOf(s, t) + .5)));
/* the last one or two, and nothing that can hurt them: none in the ring of a tower that shoots (or about to walk into one), at the door, or about to break through. Says who, and which tower they dig under; null otherwise. Reads only (work/round-drag.md) */
function last(s) {
  if (s.phase !== 'wave' || s.queue.length || !s.cr.length || s.cr.length > 2 || s.falls || s.jolts || s.shots.length) return null; let dig = 0, under = null, near = 0;
  for (const o of s.cr) { if (o.pull || o.stun > 0 || o.y > 12 || o.dig && s.dug[o.n] > .92) return null; if (o.dig) { dig++; under = under || s.towers.find(t => t.c === o.n) || null; } if (o.hid) continue;
    for (const t of s.towers) { if (t.type === 'drum') continue; if (TOWERS[t.type].dmg && Math.hypot(o.x - t.mx, o.y - t.my) <= radiusOf(t) + (o.dig ? .05 : .8)) return null; if (TOWERS[t.type].dmg && Math.hypot(o.x - X(t.c), o.y - Y(t.c)) <= reachOf(s, t)) near = 1; } }
  return { n: s.cr.length, kind: s.cr[0].kind, dig: dig === s.cr.length, under, near };
}
function step(s) {
  if (s.phase !== 'wave') return;
  s.t += DT; s.clock += DT; s.rnd30 = Math.round(s.t * 30); s.digging = 0;
  while (s.queue.length && s.queue[0].t <= s.t) spawn(s, s.queue.shift().kind);
  for (let c = 0; c < N; c++) if (s.slick[c] > 0) s.slick[c] -= DT;
  const frost = s.towers.filter(t => t.type === 'frost');
  for (const o of s.cr) {
    o.age += DT; o.immune -= DT; o.slow = 1;
    for (const t of frost) if (!o.hid && Math.hypot(o.x - t.mx, o.y - t.my) <= radiusOf(t)) { o.hb = (o.hb || 0) | BIT.frost; o.slow = Math.min(o.slow, 1 - (1 - TOWERS.frost.slow) * (KINDS[o.kind].big ? .5 : 1) * (T.high[level(s, t.c)] * .4 + .6)); }
    if (o.pull) { const p = o.pull; p.t += DT / .32; const e = Math.min(1, p.t); o.x = p.sx + (p.x - p.sx) * e; o.y = p.sy + (p.y - p.sy) * e; if (e >= 1) { o.pull = null; o.c = cellOf(o.x, o.y); o.n = -1; o.stun = .12; const by = s.towers.find(t => t.id === p.by) || null;
      for (const q of s.cr) if (q !== o && !q.dead && !q.hid && Math.hypot(q.x - o.x, q.y - o.y) < TOWERS.hook.splash) hurt(s, q, p.d * TOWERS.hook.rim, by);      // it lands on whoever is there
      hurt(s, o, p.d, by); } }
    else walk(s, o);
    if (s.phase === 'lost') return;
  }
  for (const t of s.towers) {
    const B = TOWERS[t.type]; if (!B.dmg) continue; t.cd -= DT * t.beat * (buried(s, t) ? T.bury : 1); if (t.cd > 0) continue;
    const R = radiusOf(t), L = s.log && (s.log.tw[t.id] = s.log.tw[t.id] || [0, 0]), okT = o => !o.dead && !o.hid && !o.pull && o.y > -.6 && o.hp - o.pend > 1e-6 && Math.hypot(o.x - t.mx, o.y - t.my) <= R;
    let best = s.cr.find(o => o.id === t.tgt); if (!best || !okT(best) || best.sh) { best = null; let bd = 1e9; for (const o of s.cr) if (okT(o)) { const d = Math.hypot(o.x - t.mx, o.y - t.my) + 4 * o.sh; if (d < bd) { bd = d; best = o; } } }
    if (!best) { t.cd = 0; t.idle = (t.idle || 0) + DT; continue; }
    t.idle = 0; t.tgt = best.id; t.cd = B.cd * power(t).cd; if (L) { L[0]++; if (buried(s, t)) L[1]++; } shoot(s, t, best, 1);
    if (t.up.twin) { let b2 = null, bd = 1e9; for (const o of s.cr) if (o !== best && okT(o)) { const d = Math.hypot(o.x - t.mx, o.y - t.my); if (d < bd) { bd = d; b2 = o; } } if (b2) shoot(s, t, b2, .75); }
  }
  if (s.shots.length) { for (const h of s.shots) { h.t += DT; const o = s.cr.find(o => o.id === h.to); if (o) { h.x = o.x; h.y = o.y; } if (h.t >= h.dur) { land(s, h); h.done = 1; } } s.shots = s.shots.filter(h => !h.done); }
  if (s.falls) { for (const f of s.falls) { f.t -= DT; if (f.t <= 0) { for (const c of f.cells) { for (const o of s.cr) if (!o.dead && !KINDS[o.kind].fly && cellOf(o.x, o.y) === c) hurt(s, o, T.giantCrush, null, 0, 1); drop(s, c, T.giantHeft, 'giant'); } s.ev.push({ k: 'thud', cells: f.cells, ax: f.ax, ay: f.ay }); f.done = 1; } } s.falls = s.falls.filter(f => !f.done); if (!s.falls.length) s.falls = null; }
  if (s.jolts) { const J = s.jolts; s.jolts = null; for (const j of J) { j.t -= DT; if (j.t > 0) (s.jolts = s.jolts || []).push(j); else jolt(s, j.c); } }
  if (s.cr.some(o => o.dead)) s.cr = s.cr.filter(o => !o.dead);
  if (s.need) { s.need = 0; refresh(s); for (const t of s.towers) if (t.type !== 'drum') { const q = clampMark(s, t, t.mx, t.my); t.mx = q[0]; t.my = q[1]; } }
  if (!s.queue.length && !s.cr.length && !s.shots.length && !s.falls) endWave(s);
}
/* what can be seen to go wrong before a wave is sent, with the flags where they stand now. Reads only, changes nothing.
   dig: the road goes under a tower as it is. idle: nothing that comes next passes through this ring. seal: once this flag has its next ridge the road is shut (or was) and the way they dig goes under a tower; lost = that tower.
   When no flag does it alone, all of them are tried together and those that matter are named. */
function risks(s, high) {
  const out = [], kinds = waveDef(s.wave + 1).map(g => KINDS[g[0]]), line = l => [[5, -.6]].concat(l.map(c => [X(c), Y(c)]), [[5, 14.6]]), R = roadOf(s), ways = [];
  if (kinds.some(k => !k.fly && !k.under)) ways.push(line(R)); if (kinds.some(k => k.under)) ways.push(line(road(s, s.fu))); if (kinds.some(k => k.fly)) ways.push([[s.mothX, -.6], [5, 14.6]]);
  const far = (l, x, y) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + dx * u - x, ay + dy * u - y)); } return m; };
  const lay = []; for (const t of s.towers) { if (t.type === 'drum') continue; if (!ways.some(l => far(l, t.mx, t.my) <= radiusOf(t))) { out.push({ k: 'idle', id: t.id, type: t.type }); continue; }
    const c = cellOf(t.mx, t.my); if (TOWERS[t.type].dmg && t.type !== 'kiln' && !s.rock[c] && c !== GATE && c !== DOOR) lay.push({ t, c }); }
  const on = R.find(c => s.tw[c] && s.heft[c] >= RIDGE && !s.rock[c]); if (on !== undefined) { const t = s.towers.find(t => t.c === on); out.unshift({ k: 'dig', id: t.id, type: t.type, lost: t.id, lostType: t.type }); return out; }      // the drawn road already goes under a tower
  const falls = set => { for (const n of high || [1]) { const h = s.heft.slice(); for (const q of set) h[q.c] = Math.min(CAP, Math.max(h[q.c], RIDGE * n)); const c = road(s, field(s, 0, h)).find(c => s.tw[c] && h[c] >= RIDGE && !s.rock[c]); if (c !== undefined) return s.towers.find(t => t.c === c); } return null; };
  const add = (q, set) => { const f = falls(set); if (f) out.push({ k: 'seal', id: q.t.id, type: q.t.type, lost: f.id, lostType: f.type, n: set.length }); return !!f; };
  let hit = 0; for (const q of lay) if (add(q, [q])) hit++;
  if (!hit && lay.length > 1 && falls(lay)) { let set = lay; for (const q of lay) { const less = set.filter(p => p !== q); if (less.length && falls(less)) set = less; } add(set.find(q => s.heft[q.c] < RIDGE) || set[0], set); }
  return out;
}
/* creatures that fly are coming and the flags as they stand will let most by: how many, and the tower whose flag would help most. null when enough shots reach their line.
   share = how much of their health the towers can take off while they are in the rings: time in the ring, pace, whole hits per creature. Under .6 about nine waves in ten let three or more in, from .6 on about one in fifty (work/round-moth-warning.md). Puts every flag back */
function fliers(s) {
  const L = waveDef(s.wave + 1).filter(g => KINDS[g[0]].fly), n = L.reduce((a, g) => a + g[1], 0); if (n < 4) return null;
  const kind = L[0][0], K = KINDS[kind], hp = hpAt(kind, s.wave + 1), dx = 5 - s.mothX, dy = 15.2, len = Math.hypot(dx, dy);
  const share = t => { const B = TOWERS[t.type]; if (!B.dmg) return 0; const r = radiusOf(t), off = Math.abs((t.mx - s.mothX) * dy - (t.my + .6) * dx) / len; if (off >= r) return 0; const P = power(t), hits = Math.ceil(hp / (B.dmg * P.dmg * (T.high[level(s, t.c)] || 1) * preyOf({ kind }, t.type)) - 1e-6);
    return ((n - 1) * L[0][3] * T.gap + 2 * Math.sqrt(r * r - off * off) / (K.v * T.pace)) * t.beat * (buried(s, t) ? T.bury : 1) / (B.cd * P.cd) / hits / n; };
  const now = s.towers.map(share); if (now.reduce((a, b) => a + b, 0) >= .6) return null;
  let b = null, bv = .05; s.towers.forEach((t, i) => { if (!TOWERS[t.type].dmg) return; const was = [t.mx, t.my]; for (let y = 1; y < 14; y++) { [t.mx, t.my] = clampMark(s, t, s.mothX + dx * (y + .6) / dy, y); const v = share(t) - now[i]; if (v > bv) { bv = v; b = t; } } [t.mx, t.my] = was; });
  return b && { kind, n, id: b.id, type: b.type };
}
/* why lamps went out this wave, from what was counted while it ran. Only plain facts, the most useful first; null when none of them holds.
   log: in = lamps lost by kind, cold = to creatures nothing had hurt, shell = to hurt ones with shell left, dug = ridges dug through, tw = [shots, shots while buried] per tower, room = a ridge was free when it began */
function cause(s) {
  const L = s.log, n = s.lostHere; if (!L || !n) return null;
  const it = s.hand.find(h => h.kind === 'tower'); if (it && L.room) return { k: 'unbuilt', type: it.type };
  for (const kind of ['moth', 'mole']) if ((L.in[kind] || 0) * 2 > n) return { k: kind, n: L.in[kind] };
  let b = null; for (const t of s.towers) { const q = L.tw[t.id]; if (q && q[1] * 2 > q[0] && (!b || q[1] > b.n)) b = { k: 'buried', type: t.type, n: q[1] }; } if (b) return b;
  const idle = s.towers.find(t => TOWERS[t.type].dmg && !(L.tw[t.id] || [0])[0]); if (idle) return { k: 'idle', type: idle.type };
  if (L.dug) return { k: 'dug', n: L.dug };
  const off = risks(s).filter(r => r.k === 'idle').map(r => r.id), gone = s.towers.find(t => off.includes(t.id) && buried(s, t)); if (gone) return { k: 'left', type: gone.type };
  if (L.cold * 2 > n) return { k: 'cold' };
  if (L.shell * 2 > n) return { k: 'shell' };
  return null;
}
function endWave(s) {
  s.jolts = null;
  s.stat.longest = Math.max(s.stat.longest, roadOf(s).length);
  for (let c = 0; c < N; c++) { s.slick[c] = 0; if (s.seeds[c]) { if (s.heft[c] < 8) drop(s, c, T.grow, 'seed'); else s.seeds[c] = 0; } }
  s.need = 0; refresh(s); nextUp(s); s.ev.push({ k: 'clear', n: s.wave });
  if (!s.lostHere && s.lit < T.windows) { s.lit++; s.ev.push({ k: 'relight' }); }
  if (s.wave === 15) { s.phase = 'won'; s.ev.push({ k: 'won' }); } else { s.phase = 'cards'; deal(s); }
}
function keepGoing(s) { if (s.phase !== 'won') return false; s.phase = 'cards'; deal(s); return true; }

root.WTF = { BIT, W, H, N, DT, GATE, DOOR, RIDGE, CAP, T, TOWERS, KINDS, PREY, UPS, LAND, WAVES, waveDef, hpAt, platesOf, X, Y, at, cellOf, level, create, field, refresh, road, roadOf, digCost, reachOf, radiusOf, buried, clampMark, defaultMark, moveMark, canStand, canUp, canUse, use, ups, power, choose, start, step, quiet, last, cause, risks, fliers, keepGoing, drop, canFell, under, fell };
if (typeof module !== 'undefined') module.exports = root.WTF;
})(typeof window !== 'undefined' ? window : globalThis);
