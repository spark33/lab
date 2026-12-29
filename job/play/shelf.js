// The shelf: fifteen pots on five boards, on the same wall as the game. Solved ones are pictures of the player's own plant, taken from the live scene.
// The way in and out is one move: the shelf is a small room that grows until the tapped pot stands where the game's pot stands; the live pot makes the whole way.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import * as S from './scene.js';
const k = S.kit, E = window.Engine, levels = window.Levels, { key, toXY } = E, $ = (id) => document.getElementById(id);
const VER = 1, W = 120, H = 108, POT = 38, EDGE = 20, MOVE = 0.75; // a pot's place in design pixels (width, height, the pot's own width), a board's front edge, seconds of the way
const BARE = { stems: [], buds: {} }, smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let G = null, items = [], on = false, idx = 0, live = -1, game, turn = 0, size = '', f = 1, sp = 0.1, title, endLine, swayAt = null, edges = [];
let cols = 3, edge = EDGE, ink = 16; // pots on a board, the board's front edge, the size of the names: a phone turned sideways has three boards of five and bigger names
const trip = k.tw(1), lineUp = k.tw(0); k.tws.push(trip, lineUp); // trip: 0 the shelf, 1 a level
let today = null, sign = null; const pot16 = {}; // the level of the day when its pot stands on the counter, the words on the counter's edge, and the pot itself: the sixteenth of the items
const dayNow = () => (solved(levels[4]) && window.Today.level()) || null; // it opens once level 5 is solved

// ---------- what the player has ----------
const full = (lv, c) => { const o = {}; for (const x of (lv.solution && lv.solution.B) || (lv.locked && lv.locked.B) ? ['A', 'B'] : ['A']) o[x] = (lv.locked && lv.locked[x]) || (c && c[x]) || E.emptyCard(); return o; };
const own = (lv, c) => Object.fromEntries(Object.keys(c).filter((x) => !(lv.locked && lv.locked[x])).map((x) => [x, c[x]]));
const count = (lv, c) => Object.values(own(lv, c)).reduce((n, x) => n + x.stems.length, 0);
const right = (lv, c) => { try { return !!c && E.check(lv, full(lv, c)).ok; } catch (e) { return false; } };
const saved = (lv) => { const s = game.save; return lv.date ? (s.days && s.days[lv.date]) || {} : { cards: s.cards[lv.id], won: s.won && s.won[lv.id] }; }; // a day has its own place in the save
const mine = (lv) => { const { cards, won } = saved(lv); return right(lv, won) ? won : right(lv, cards) ? cards : null; };
const solved = (lv) => !!game.save.done[lv.id] || !!mine(lv), all = () => levels.every(solved);
export function init(g) { game = g; document.addEventListener('visibilitychange', () => { if (!document.hidden) renew(); }); for (const t of ['pageshow', 'focus']) addEventListener(t, () => renew()); setInterval(() => { if (on && live >= 0 && k.val(trip, S.now()) === 0 && !g.calm.matches && !document.hidden && !S.gone()) { S.wiggle([0, 0]); S.nod(); } }, 5200); }
export const keep = (lv, cards) => { const s = game.save, c = own(lv, cards), old = saved(lv).won; if (old && right(lv, old) && count(lv, old) < count(lv, c)) return; const x = JSON.parse(JSON.stringify(c)); if (lv.date) { s.days = s.days || {}; (s.days[lv.date] = s.days[lv.date] || {}).won = x; } else (s.won = s.won || {})[lv.id] = x; }; // the best win stays: a later one with more stems doesn't take the gold rim away
export const last = (lv) => !lv.date && !game.save.ended && levels.every((l) => l === lv || solved(l)); // nothing else is left: this win leads to the ending
export const drawing = (lv) => (on ? mine(lv) : null); // from the shelf a solved level opens with its answer
export const wanted = (first) => { const h = new URLSearchParams(location.hash.slice(1)); return h.has('shelf') || (first && !h.has('level') && !window.Today.wanted() && levels.some(solved)); };
let from = false; export function go() { if (from) return history.back(); const h = new URLSearchParams(location.hash.slice(1)); if (window.Today.wanted()) { location.hash = h.has('day') ? 'shelf&day=' + h.get('day') : 'shelf'; return; } if (!h.has('level')) { h.set('level', game.num); history.replaceState(null, '', '#' + h); } location.hash = 'shelf'; }

function paint(it) { const lv = it.lv, a = lv.locked && lv.locked.A ? 'B' : 'A'; k.gold = it.few; S.setHand(it.cards.B ? a : ''); S.drawPot(it.has ? it.cards[a] : (lv.start && lv.start[a]) || BARE, it.st === 'shut' ? ['0,0'] : []); }
function look(it) { // the live pot and plant as they stand on the shelf
  const lv = it.lv; if (k.level !== lv) S.lend(lv); paint(it); S.setFold(0, 0); S.setBloom(it.has ? 1 : 0, 0);
  const g = E.grow(lv, it.has ? it.cards : full(lv)); S.setPlant(it.st === 'shut' ? { segs: [], buds: [], days: lv.days } : { segs: g.segs, buds: g.history[g.history.length - 1], days: lv.days }, 'now'); S.hush(); return g; }

function refresh() { // which pot is what now
  { const s = game.save; let n = 0; for (const lv of levels) if (!(s.won && s.won[lv.id]) && right(lv, s.cards[lv.id])) { keep(lv, full(lv, s.cards[lv.id])); n++; } if (n) game.store(); } // an older save: the answer moves to where Again cannot clear it
  let next = levels.findIndex((l) => !solved(l)); items = levels.map((lv, i) => { const c = mine(lv), done = solved(lv), old = items[i] || {}, st = c ? 'solved' : done || i === next ? 'open' : 'shut', cards = full(lv, c), n = count(lv, cards), few = !!c && n <= lv.par, row = i / cols | 0;
    return Object.assign(old, { i, lv, st, cards, n, few, has: !!c, row, id: c ? `${VER}|${lv.id}|${JSON.stringify(own(lv, cards))}|${few}` : `${VER}|${st}|${row}` }); });
  today = dayNow(); if (today) { const c = mine(today), cards = full(today, c), n = count(today, cards), few = !!c && n <= today.par; if (pot16.lv !== today) { pot16.pic = false; pot16.old = null; if (live === 15) live = -1; }
    items.push(Object.assign(pot16, { i: 15, day: true, lv: today, st: c ? 'solved' : 'open', cards, n, few, has: !!c, row: 15 / cols | 0, id: `${VER}|day|${today.date}|${c ? JSON.stringify(c) + '|' + few : 'open'}` })); }
  if (!items[idx]) idx = Math.max(0, next); // a day opened by its address, before its pot stands here
  for (const it of items) if (it.mats) shows(it); labels(); buttons(); }
export function renew() { // the page comes back to the front: past midnight there is another pot on the counter
  if (!on || dayNow() === today) return false; refresh(); layout(); refresh(); items.forEach(fit); if (k.val(trip, S.now()) === 0) { live = -1; fill(); } return true; }

// ---------- the boards ----------
const px = (z) => (k.D - z) / k.D / k.S0, put = (m, x, y, z) => { m.position.copy(k.at(x, y, z)); m.position.z -= k.WALL; return m; };
const design = (v) => { const p = k.toScreen(v); return [p[0] / k.K - k.ox, p[1] / k.K]; };
function layout() {
  const s = [k.dw, k.dh, k.K, k.F.top, k.F.tiles, !!today].join(); if (s === size) return; size = s;
  if (G) { for (const o of [...items, pot16]) o.stand = null; k.scene.remove(G); G.traverse((o) => { if (o.userData.keep) return; if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.userData.own && o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
  G = new T.Group(); G.position.z = k.WALL; k.scene.add(G); const { F, dh, dw } = k, low = F.ls < 19, ib = dh - 50 - F.tiles, it = F.top + (low ? 12 : 0), head = it + (low ? 58 : 88), foot = ib + (today ? (low ? 158 : 182) : low ? 48 : 62), rowH = (dh - foot - head) / 5, broad = dw > 520;
  const flat = broad && k.K < 0.7, rows = flat ? 3 : 5, step = rowH * 5 / rows; cols = flat ? 5 : 3; ink = flat ? 12 / k.K : 16; edge = flat ? ink * 1.25 : EDGE; items.forEach((o) => { o.row = o.i / cols | 0; });
  f = Math.min((step - edge - 3) / H, broad ? 1.6 : 1.02); const high = Math.min(step - edge - 5, H * f * 1.2), cell = flat ? Math.min((dw - 60) / 5, 238) : broad ? Math.min((dw - 60) / 3, W * f * 1.45) : 374 / 3, wid = cell * cols, x0 = 195 - wid / 2, q = Math.min(3, Math.max(2, k.K * (devicePixelRatio || 1)));
  sp = POT * f / (2 * k.POT_R * k.S0); const big = F.wpot / sp, db = (k.FRONT - k.WALL) / big, dz = -k.WALL / big, zf = k.WALL + db, zp = k.WALL + dz, blue = () => k.std('#1d3f9e', { roughness: 0.45 }); edges = [];
  for (let j = 0; j < rows; j++) { const fy = head + step * (j + 1) - edge, th = edge * px(zf), b = k.mesh(G, new RoundedBoxGeometry(wid * px(zf), th, db, 3, 0.05), blue()), yb = k.at(0, fy, zf).y; b.position.set(k.at(195, 0, zf).x, yb - th / 2, db / 2); b.material.transparent = true; // from the start, so that fading it needs no new shader
    const lab = k.mesh(G, new T.PlaneGeometry(wid * px(zf), edge * px(zf)), new T.MeshBasicMaterial({ map: k.sheet(wid * q, edge * q, () => {}), transparent: true }), false, false); lab.userData.own = true; put(lab, 195, fy + edge / 2, zf + 0.02); edges.push({ lab, q, cell, b });
    for (let c = 0; c < cols; c++) { const o = items[j * cols + c]; if (!o) continue; const cx = x0 + cell * (c + 0.5), y = yb + k.POT_H * sp; Object.assign(o, { cx, cy: y, zp, box: [cx - W * f / 2, fy + 2 - high, W * f, high], cellBox: [cx - cell / 2, fy - high, cell, high + edge] });
      const geo = new T.PlaneGeometry(1, 1, 1, 12), plane = (z, m, cast) => { const p = k.mesh(G, geo, m, cast, false); put(p, o.box[0] + o.box[2] / 2, o.box[1] + o.box[3] / 2, z); p.scale.set(o.box[2] * px(z), o.box[3] * px(z), 1); p.visible = false; return p; };
      o.geo = geo; o.x = [...geo.attributes.position.array]; o.mats = [new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide, alphaTest: 0.35 })]; // the picture carries its own alpha, multiplied in: no fringe
      o.mats[0].onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', ''); }; /* the pixels go through as they are */ o.front = plane(zf + 0.04, o.mats[0], false); o.front.renderOrder = 3; o.back = plane(zp, o.mats[1], true); fit(o); } }
  for (const o of items) { o.f = f; o.sp = sp; } sign = null; if (today) counter(dh - ib - 58, foot - ib - 58 - 6, big, q);
  else { const fy = dh - (ib + (low ? 26 : 34)), m = k.mesh(G, new RoundedBoxGeometry(70, 8, db, 3, 0.05), blue()); m.position.set(k.F.cx, k.at(0, fy, zf).y - 4, db / 2); }
  const wall = (x, y, w, h) => { const z = k.WALL + 0.012, m = k.mesh(G, new T.PlaneGeometry(w * px(z), h * px(z)), new T.MeshStandardMaterial({ map: k.sheet(w * q, h * q, () => {}), transparent: true, roughness: 0.95 }), false); m.userData.own = true; put(m, x + w / 2, y + h / 2, z); m.write = (t, sz, bx, by) => { const c = m.material.map.image, g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = k.COBALT; g.font = `${sz}px Paint`; g.fillText(t, bx, by); m.material.map.needsUpdate = true; }; return m; };
  title = wall(14, it + (low ? 8 : 18), 170, 64); title.write('The shelf', low ? 31 : 38, 6, low ? 34 : 40); endLine = wall(low ? 150 : 14, it + (low ? 12 : 60), low ? 232 : 330, 34); endLine.sz = low ? 16.5 : flat ? 22 : 19;
}
function counter(fy, high, big, q) { // the counter with the pot of the day: larger than the others, the day on the counter's edge. Built like the boards above.
  const o = pot16, more = 1.9, cx = 195, w = 230, deep = (k.FRONT - k.WALL) / big * 1.25, zf = k.WALL + deep, zp = k.WALL - k.WALL / big * more, yb = k.at(0, fy, zf).y, blue = k.mesh(G, new RoundedBoxGeometry(70, 8, deep, 3, 0.05), k.std('#1d3f9e', { roughness: 0.45 })); blue.position.set(k.F.cx, yb - 4, deep / 2);
  sign = k.mesh(G, new T.PlaneGeometry(w * px(zf), 54 * px(zf)), new T.MeshBasicMaterial({ map: k.sheet(w * q, 54 * q, () => {}), transparent: true }), false, false); sign.userData.own = true; sign.q = q; put(sign, cx, fy + 29, zf + 0.02);
  Object.assign(o, { f: f * more, sp: sp * more, cx, cy: yb + k.POT_H * sp * more, zp, box: [cx - w / 2, fy + 2 - high, w, high], cellBox: [cx - w / 2, fy - high, w, high + 56] });
  const geo = new T.PlaneGeometry(1, 1, 1, 12), plane = (z, m, cast) => { const p = k.mesh(G, geo, m, cast, false); put(p, cx, o.box[1] + high / 2, z); p.scale.set(w * px(z), high * px(z), 1); p.visible = false; return p; };
  o.geo = geo; o.x = [...geo.attributes.position.array]; o.mats = [new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide, alphaTest: 0.35 })];
  o.mats[0].onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', ''); }; o.front = plane(zf + 0.04, o.mats[0], false); o.front.renderOrder = 3; o.back = plane(zp, o.mats[1], true); fit(o); }
function fit(o) { // the plant's size on the shelf, so that all of it has room over its pot
  const f = o.f;
  const g = E.grow(o.lv, o.cards), P = g.segs.map((s) => toXY(...E.stemEnd([s.q, s.r, s.dir]))), xs = P.map((p) => p[0]), x0 = Math.min(0, ...xs) - 0.75, x1 = Math.max(0, ...xs) + 0.75, top = Math.max(1, ...P.map((p) => p[1])) + 0.8, half = POT * f / 2 + 2;
  o.root = V3(k.at(o.cx, 0, o.zp).x, o.cy, o.zp); const ry = design(o.root)[1]; o.S = Math.min((o.has ? 15.5 : 10) * f, (ry - o.box[1]) / top, (o.box[2] - 2) / (x1 - x0)); for (let i = 0; i < 12 && o.S * Math.max(-x0, half / o.S) + o.S * Math.max(x1, half / o.S) > o.box[2] - 2; i++) o.S *= 0.97;
  const l = Math.max(-x0 * o.S, half), r = Math.max(x1 * o.S, half); o.root.x = k.at(o.cx + (o.has && !(o.day && Math.max(l, r) < o.box[2] / 2 - 1) ? (l - r) / 2 : 0), 0, o.zp).x; o.rim = 0.5 - (ry - o.box[1]) / o.box[3]; }
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const names = () => items.map((o) => o.lv.name);
function labels() { edges.forEach(({ lab, q, cell }, j) => { const c = lab.material.map.image, g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, cell * cols, edge); g.textAlign = 'center'; g.font = `${ink}px Paint`; for (let i = 0; i < cols; i++) { const o = items[j * cols + i]; g.fillStyle = o.st === 'shut' ? '#8fa0d6' : '#fffdf5'; g.fillText(o.lv.name, cell * (i + 0.5), edge / 2 + ink * 0.2125); } lab.material.map.needsUpdate = true; });
  if (sign) { const c = sign.material.map.image, g = c.getContext('2d'); g.setTransform(sign.q, 0, 0, sign.q, 0, 0); g.clearRect(0, 0, 230, 54); g.textAlign = 'center'; g.fillStyle = '#fffdf5'; g.font = '25px Paint'; g.fillText('Today', 115, 24); g.font = '17px Paint'; g.fillText(today.name, 115, 45); sign.material.map.needsUpdate = true; }
  if (endLine) { const n = items.filter((o) => !o.day).reduce((a, o) => a + (o.has ? o.n : 0), 0); endLine.write(all() ? `Fifteen plants from ${n} stems.` : '', endLine.sz, 7, 22); } }
function buttons() { const box = $('pots'); if (pot16.b) pot16.b.hidden = !today; items.forEach((o) => { if (o.b) return; const b = o.b = document.createElement('button'); b.type = 'button'; b.id = o.day ? 'pot-today' : 'pot-' + (o.i + 1); box.append(b); b.onclick = () => tap(o); });
  for (const o of items) { const b = o.b; b.setAttribute('aria-label', `${o.day ? 'Today, ' : ''}${o.lv.name}, ` + (o.has ? `solved in ${o.n} stem${o.n === 1 ? '' : 's'}${o.few ? ', the fewest' : ''}` : o.st === 'open' ? 'open' : 'not open yet')); if (o.st === 'shut') { b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; } else { b.removeAttribute('aria-disabled'); b.tabIndex = 0; }
    if (o.cellBox) { const [x, y, w, h] = o.cellBox; Object.assign(b.style, { left: (x + k.ox) * k.K + 'px', top: y * k.K + 'px', width: w * k.K + 'px', height: h * k.K + 'px' }); } } }
function tap(o) { if (!on || S.gone() || k.val(trip, S.now()) > 0.02) return; if (o.st === 'shut') { if (!game.calm.matches) { o.shake = S.now(); S.poke(o.shake + 0.5); } return; } if (o.day && renew()) return; from = true; const h = new URLSearchParams(location.hash.slice(1)); h.delete('shelf'); if (o.day) { h.delete('level'); if (!h.has('day')) h.set('today', ''); } else h.set('level', o.i + 1); location.hash = String(h).replace('today=', 'today'); }

// ---------- pictures ----------
const pics = new Map(); let db = null; const asked = new Map();
const store = () => db || (db = new Promise((ok) => { try { const r = indexedDB.open('everybud-shelf', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } let n = 4; const tick = () => (n-- ? setTimeout(tick, 1000) : ok(null)); tick(); })); // a storage that never answers (some private windows) must not keep the shelf waiting; four short waits, so one long picture doesn't use them up
const slot = (o) => (o.day ? 'day' : o.has ? o.lv.id : o.id); // one picture for each level: a new drawing takes the old one's place. All days share one place, so only the last day's picture is kept
async function load(o) { const d = await store(); if (!d) return null; const v = await new Promise((ok) => { try { const r = d.transaction('pics').objectStore('pics').get(slot(o)); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  if (!v || v.id !== o.id || Math.abs(v.h - o.box[3] * k.K) > 40) return null; try { const c = document.createElement('canvas'), im = await createImageBitmap(v.blob); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c; } catch (e) { return null; } }
function saveAway(o, c) { const id = o.id, s = slot(o), h = o.box[3] * k.K; c.toBlob(async (blob) => { const d = await store(); if (d && blob) try { d.transaction('pics', 'readwrite').objectStore('pics').put({ id, blob, h }, s); } catch (e) { /* no room: the picture stays in memory */ } }); }
function hang(o, c) { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; const old = pics.get(o.id); if (old) old.dispose(); if (o.day) for (const [id, x] of pics) if (id !== o.id && id.startsWith(`${VER}|day|`)) { if (!o.mats || o.mats[0].map !== x) x.dispose(); pics.delete(id); } pics.set(o.id, t); for (const x of items) shows(x); }
function shows(o) { // its own picture; or, after a better win, the plant that stood here until the new picture is there. Never the bare pot of a neighbour: a stand-in is closer
  const own = pics.get(o.id), t = own || (o.has && o.old); if (own) o.old = o.has ? own : null; o.pic = !!t; if (!t) return; const [a, b] = o.mats, first = !a.map; a.map = b.map = t; if (first) for (const m of [a, b]) m.needsUpdate = true; if (own && o.stand && !o.born) o.born = S.now(); S.poke(S.now() + (o.stand ? FADE + 0.05 : 0.03)); }
// The stand-ins: a place without a picture has its pot from the first frame, with its twig, painted by the scene's own brush on a light copy of the pot. The picture fades in over it.
let clay = null; const FADE = 0.3;
function shape(body) { const g = body.geometry, p = g.parameters.points, c = new T.LatheGeometry(p.filter((x, i) => i % 2 === 0 || i === p.length - 1), 36), P = c.attributes.position, uv = c.attributes.uv; g.computeBoundingBox(); c.scale(1, 1, g.boundingBox.max.z / g.boundingBox.max.x); for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / (2.1 * k.POT_R) + 0.5, (P.getY(i) + k.POT_H) / (1.08 * k.POT_H)); return c; } // the same places in the painting as buildPot in scene.js
function unstand(o) { if (!o.stand) return; const m = o.stand.children[0].material; m.map.dispose(); m.dispose(); o.stand.removeFromParent(); o.stand = null; }
function stands(skip) { // it paints on the live pot's canvas: afterwards that needs look()
  const miss = items.filter((o) => o !== skip && !o.pic && !(o.stand && o.stand.of === o.id)); if (!miss.length) return; const t = performance.now(), [body, soil] = k.pot.children, src = body.material.map.image, lv = k.level, given = lv.given; clay = clay || shape(body); S.endWay(); S.flash();
  for (const o of miss) { unstand(o); lv.given = o.lv.given; paint(o); const w = o.day ? 512 : 256, m = body.material.clone(), g = o.stand = new T.Group(), s = soil.clone(); m.map = k.sheet(w, w * src.height / src.width, (c) => { c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, c.canvas.width, c.canvas.height); }); const pot = k.mesh(g, clay, m, true, false); pot.position.copy(body.position); pot.userData.own = s.userData.keep = true; g.add(s); g.of = o.id; g.visible = false; o.born = 0; G.add(g); }
  lv.given = given; stats.stands.push(Math.round(performance.now() - t)); S.poke(S.now() + 0.03); }
function place(o, p) { k.pot.position.copy(o.root); k.pot.scale.setScalar(p); k.plant.position.copy(o.root); k.plant.scale.setScalar(o.S / k.S0); }
function take(o) { // render the pot and its plant alone, cut to the pot's place, and copy the pixels: the same picture the live pot would give there
  if (k.lent || k.level !== o.lv) S.lend(o.lv); look(o); fit(o); const { R, cam } = k, t = S.now(), pr = R.getPixelRatio(), el = R.domElement, q = Math.min(3, Math.max(2, k.K * pr), el.width / o.box[2], el.height / o.box[3]), w = Math.floor(o.box[2] * q), h = Math.floor(o.box[3] * q);
  k.set(t + 60); place(o, o.sp); k.pot.visible = k.plant.visible = true; k.goals.visible = false; const hide = [G, k.room, k.gobo], was = hide.map((x) => x.visible); hide.forEach((x) => { x.visible = false; });
  const P = cam.projectionMatrix.clone(), nx = (x) => (x + k.ox) / k.dw * 2 - 1, ny = (y) => 1 - y / k.dh * 2, a = nx(o.box[0]), b = nx(o.box[0] + o.box[2]), c = ny(o.box[1] + o.box[3]), d = ny(o.box[1]), M = new T.Matrix4().set(2 / (b - a), 0, 0, -(a + b) / (b - a), 0, 2 / (d - c), 0, -(c + d) / (d - c), 0, 0, 1, 0, 0, 0, 0, 1);
  cam.projectionMatrix.premultiply(M); R.setClearColor('#000', 0); R.setViewport(0, 0, w / pr, h / pr); R.shadowMap.needsUpdate = true; R.render(k.scene, cam); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(el, 0, el.height - h, w, h, 0, 0, w, h);
  cam.projectionMatrix.copy(P); R.setClearColor('#000', 1); R.setViewport(0, 0, el.width / pr, el.height / pr); hide.forEach((x, i) => { x.visible = was[i]; }); hang(o, cv); saveAway(o, cv); k.set(S.now()); }
async function fill() { // first the pots, then the stored pictures, all at once, then the missing ones, one at a time, the player's own before the empty pots; then the live pot takes the place of the next open one
  const me = ++turn, still = () => me === turn && on && k.val(trip, S.now()) === 0; stands(); await 0; const next = items.find((o) => o.st === 'open' && !o.has), rank = (o) => (o.has && o.i === idx ? 0 : o.day ? 1 : o.has ? 2 : o.st === 'open' ? 3 : 4), order = [...items].sort((a, b) => rank(a) - rank(b));
  await Promise.all(order.map(async (o) => { const id = o.id; if (pics.has(id)) return shows(o); const c = await load(o); if (c && me === turn && o.id === id && !pics.has(id)) hang(o, c); })); if (!still()) return;
  for (const o of order) { if (pics.has(o.id)) continue; live = -1; await new Promise((r) => setTimeout(r, 40)); if (!still()) return; if (S.gone()) { setTimeout(() => still() && fill(), 1000); return; } const t = performance.now(); take(o); S.drawNow(); stats.takes.push(Math.round(performance.now() - t)); }
  if (due) { due = false; return finale(); }
  if (next) { if (k.lent || k.level !== next.lv) S.lend(next.lv); look(next); fit(next); live = next.i; } stats.ready = true; S.poke(S.now() + 0.3); }
export const stats = { takes: [], stands: [], ready: false, least: 99, lost: 0 }; // least: the fewest places with a pot in any picture of the shelf since it opened; lost: plants that went away again
 window.Shelf = { stats, get on() { return on; }, get trip() { return k.val(trip, S.now()); }, get today() { return today && { name: today.name, date: today.date, st: pot16.st, few: pot16.few, pic: pics.has(pot16.id), pics: [...pics.keys()].filter((x) => x.includes('|day|')).length }; }, get items() { return items.filter((o) => !o.day).map((o) => ({ name: o.lv.name, st: o.st, few: o.few, pic: pics.has(o.id), plant: !!o.seen, S: o.S })); }, get ending() { return !!swayAt; }, get line() { return all() ? items.filter((o) => !o.day).reduce((a, o) => a + (o.has ? o.n : 0), 0) : 0; } };

// ---------- the way in and out ----------
function cross() { const c = document.createElement('canvas'), e = k.canvas; S.drawNow(); c.width = e.width; c.height = e.height; c.id = 'fade'; c.getContext('2d').drawImage(e, 0, 0); document.body.append(c); requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 0; setTimeout(() => c.remove(), 300); })); } // reduced motion: one picture fades into the other
export function enter(first) {
  const calm = game.calm.matches, ending = !first && all() && !game.save.ended; if (!first && calm) cross(); on = true; idx = game.num - 1; { const h = location.hash.slice(1); if (!/\bshelf\b/.test(h)) history.replaceState(null, '', '#shelf' + (h ? '&' + h : '')); } stats.ready = false; stats.least = 99; stats.lost = 0; live = -1; due = false; for (const o of items) o.seen = false; S.hush(true); refresh(); layout(); refresh(); const o = items[idx]; items.forEach(fit); if (all() && (first || ending)) { game.save.ended = 1; game.store(); }
  document.body.classList.add('shelf'); $('name').textContent = 'The shelf'; $('goal').textContent = all() ? `Fifteen plants from ${window.Shelf.line} stems.` : ''; k.go(lineUp, ending ? 0 : 1, 0, 0);
  if (first || calm) { k.go(trip, 0, 0, 0); if (!first && !pics.has(o.id)) take(o); if (ending) k.go(lineUp, 1, 0, 0); arrive(false); }
  else { stands(o); look(o); live = o.i; if (ending) S.setLight(-1, 0.8); const d = ending ? 1.1 : MOVE; k.go(trip, 0, S.now(), d, true); S.later(d + 0.02, () => { if (!pics.has(o.id)) take(o); live = -1; arrive(ending); }); } }
let due = false; // the ending waits until every plant stands there
function arrive(ending) { if (game.byKey) items[idx].b.focus({ preventScroll: true }); due = ending; fill(); }
function finale() { swayAt = { t: S.now() + 0.25 }; k.tws.push(swayAt); S.setLight(0, 4.2); S.poke(swayAt.t + 5); S.later(3.2, () => k.go(lineUp, 1, S.now(), 0.6)); S.later(4.6, () => { swayAt = null; fill(); }); }
export function leave() { // open() has built the level: the live pot starts from its place on the shelf
  if (!on) { from = false; return; } on = false; turn++; live = -1; swayAt = null; due = false; idx = game.num - 1; const calm = game.calm.matches; S.setLight(0, 0.4); const end = () => { document.body.classList.remove('shelf'); if (game.byKey) $('b-shelf').focus({ preventScroll: true }); };
  if (calm) { cross(); k.go(trip, 1, 0, 0); S.poke(S.now() + 0.05); end(); } else { k.go(trip, 1, S.now(), MOVE, true); S.later(MOVE, end); } }
export function resized() { if (!items.length) return; const s = size; layout(); if (s === size) return; refresh(); items.forEach(fit); if (on) { if (k.val(trip, S.now()) === 0) { live = -1; fill(); } else { stands(items[idx]); look(items[idx]); } } else buttons(); }

k.pose = (t) => { // after the scene has set everything for the level: what the shelf changes in it
  const w = k.val(trip, t), e = smooth((w - 0.45) / 0.55), { pot, plant, texts, tiles } = k; if (G) { G.visible = w < 1; if (G.visible !== !!G.parent) { if (G.visible) k.scene.add(G); else k.scene.remove(G); } } // out of the scene during a level: a hidden room still costs its forty matrices in every frame
  for (const id of ['name', 'sound', 'shelf']) if (texts[id]) { texts[id].m.material.opacity = e; texts[id].m.visible = e > 0; } if (w < 1) for (const id of ['line', 'count']) if (texts[id]) texts[id].m.material.opacity *= e;
  k.counter.position.y = -k.POT_H * k.F.pot - 4 - (1 - e) * 7; k.counter.visible = e > 0; if (k.goals) { k.goals.visible = e > 0 && !k.lent; k.goals.position.z = -(1 - e) * 5; }
  for (const id in tiles) { const q = tiles[id]; if (e < 1) { q.m.visible = q.m.visible && e > 0; if (q.px < 80 && q.py < k.F.tiles - 20) q.m.position.x -= (1 - e) * 4; else q.m.position.y -= (1 - e) * 5; } }
  pot.visible = plant.visible = w > 0 || live >= 0; if (w >= 1 || !G) return;
  const o = items[w > 0 ? idx : live >= 0 ? live : idx]; if (!o || !o.root) return; const sp = o.sp, pb = pot.scale.x, B = pot.position.clone(), p = sp * (pb / sp) ** w, go = (p - sp) / (pb - sp), s = p / sp;
  pot.position.lerpVectors(o.root, B, go); pot.scale.setScalar(p); plant.scale.setScalar(o.S / k.S0 * (plant.scale.x / (o.S / k.S0)) ** w); plant.position.copy(pot.position);
  G.scale.setScalar(s); G.position.set(pot.position.x - o.root.x * s, pot.position.y - o.root.y * s, pot.position.z - (o.root.z - k.WALL) * s);
  for (const j of edges) j.lab.material.opacity = 1 - smooth(w * 2.2); title.material.opacity = 1 - smooth(w * 2.5); if (sign) sign.material.opacity = 1 - smooth(w * 2.2); endLine.material.opacity = k.val(lineUp, t) * (1 - smooth(w * 2.5));
  const up = 1 - smooth(w * 4), out = 1 - smooth((w - 0.55) / 0.35); edges.forEach((j, n) => { const v = n < o.row ? up : 1; j.b.material.opacity = v; j.b.visible = v > 0; j.b.castShadow = v > 0.5; j.lab.material.opacity *= v; }); // the boards over the pot go first, so nothing covers a tall plant on its way; the other pots go late, where a wide window would still show them at the end
  let n = 0; for (const i of items) { const at = i === o && (w > 0 || live >= 0), v = i.row < o.row ? up : out, come = i.stand && i.pic ? smooth((t - i.born) / FADE) : 1; if (i.pic && come === 1) unstand(i); i.front.visible = !!i.pic && !at && v > 0; i.back.visible = i.front.visible && v > 0.5; i.mats[0].opacity = v * come; i.mats[0].color.setScalar(v * come); if (i.stand) i.stand.visible = !at && v > 0.5;
    if (w === 0) { const plant = at || (i.pic && !!i.old); if (!i.day && (at || i.pic || i.stand)) n++; if (i.seen && !plant && i.has) stats.lost++; i.seen = plant && i.has; } if (at) continue;
    const d = swayAt ? t - swayAt.t - i.i * 0.19 : -1, a = d > 0 && d < 1.7 ? 0.17 * Math.sin(d * 7.4) * smooth(d * 5) * smooth((1.7 - d) / 1.3) : 0, h = t - (i.shake || -99), x = h < 0.45 ? Math.sin(h * 46) * 0.022 * (1 - h / 0.45) : 0; if (i.stand) { i.stand.position.set(i.root.x + x * i.front.scale.x, i.root.y, i.root.z - k.WALL); i.stand.scale.setScalar(i.sp); } if (a === i.a && x === i.sx) continue; i.a = a; i.sx = x;
    const P = i.geo.attributes.position; for (let n = 0; n < P.count; n++) P.setX(n, i.x[n * 3] + x + a * Math.max(0, (i.x[n * 3 + 1] - i.rim) / (0.5 - i.rim)) ** 1.5); P.needsUpdate = true; }
  if (w === 0) stats.least = Math.min(stats.least, n); };
