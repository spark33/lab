// The page that offers the full game, at #offer only: the game's board with six empty pots on two shelves, and behind each the shadow of the plant it will become. Nothing in the game leads here yet, and nothing can be bought.
// The shadows are real ones: each plant is drawn once into a picture, and that picture stands unseen over its pot, between the sun and the board. No live plant stays.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import * as S from './scene.js';
import * as Shelf from './shelf.js';
const k = S.kit, E = window.Engine, levels = window.Levels.slice(9), $ = (id) => document.getElementById(id);
const TITLE = 'Six more plants', TEXT = ['Plus every past daily pot.', 'You pay once.', 'Your nine plants stay yours.'], FREE = 'Today\u2019s pot stays free.', NOT = 'Not for sale yet.', BUY = 'Buy, $2.99', NO = 'Not now';
const RIGHT = -k.sunDir.x / k.sunDir.z, DOWN = k.sunDir.y / k.sunDir.z; // how far a shadow moves on the wall for each unit its plant stands before it
let game, on = false, O = null, size = '', plants = null, clay = null, note = null, said = false, box = null, before = '', casters = [], tiles = [], inks = [], cells = [];
export const init = (g) => { game = g; }, wanted = () => new URLSearchParams(location.hash.slice(1)).has('offer');

// ---------- the six pictures ----------
function take(lv) { // the plant on its last day, alone, seen from the front, without a colour of its own: only its outline counts
  S.lend(lv); S.setFold(0, 0); S.setBloom(1, 0); const g = E.grow(lv, lv.solution); S.setPlant({ segs: g.segs, buds: g.history[g.history.length - 1], days: lv.days }, 'now'); S.hush();
  const P = g.segs.map((s) => E.toXY(...E.stemEnd([s.q, s.r, s.dir]))), xs = P.map((p) => p[0]), x0 = Math.min(0, ...xs) - 0.8, x1 = Math.max(0, ...xs) + 0.8, y0 = -0.3, y1 = Math.max(...P.map((p) => p[1])) + 0.9;
  const h = 640, rt = new T.WebGLRenderTarget(Math.round(h * (x1 - x0) / (y1 - y0)), h, { samples: 4 }), cam = new T.OrthographicCamera(x0, x1, y1, y0, 1, 60); cam.position.z = 30; cam.updateMatrixWorld();
  k.set(S.now() + 60); k.plant.position.set(0, 0, 0); k.plant.scale.setScalar(1); const all = k.scene.children.filter((c) => !c.isLight && c !== k.plant), was = all.map((c) => c.visible); all.forEach((c) => { c.visible = false; }); k.plant.visible = true; k.goals.visible = false;
  k.R.setClearColor('#000', 0); k.R.setRenderTarget(rt); k.R.render(k.scene, cam); k.R.setRenderTarget(null); k.R.setClearColor('#000', 1); all.forEach((c, i) => { c.visible = was[i]; }); k.set(S.now()); return { x0, x1, y0, y1, rt }; }
function prepare() {
  if (!plants) plants = levels.map(take);
if (!clay) clay = S.plainPot(512); }

// ---------- the room ----------
function reach(most) { // how far beside the middle column the sun's shadows are drawn: 420 in the game (view() in scene.js), all of a wide window here
  const { sun, ox, dh, at } = k, look = new T.Matrix4().lookAt(sun.position, sun.target.position, new T.Vector3(0, 1, 0)).setPosition(sun.position).invert(), b = new T.Box3(), w = Math.min(ox, most), c = sun.shadow.camera; for (const x of [-w, 390 + w]) for (const y of [0, dh]) for (const z of [k.WALL, k.FRONT]) b.expandByPoint(at(x, y, z).applyMatrix4(look)); c.left = b.min.x - 0.2; c.right = b.max.x + 0.2; c.bottom = b.min.y - 0.2; c.top = b.max.y + 0.2; c.updateProjectionMatrix(); }
const px = (z) => (k.D - z) / k.D / k.S0;
function clear() { if (!O) return; k.scene.remove(O); O.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.keep) return; if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material) { if (o.userData.own) o.material.map.dispose(); o.material.dispose(); } }); O = note = null; casters = []; tiles = []; inks = []; cells = []; size = ''; }
function sheet(w, h, x, y, z, draw, order = 0) { // words or a tag, painted flat. x, y: top left
  const q = Math.min(3, Math.max(2, k.K * (devicePixelRatio || 1))), map = k.sheet(w * q, h * q, (g) => { g.scale(q, q); g.lineJoin = g.lineCap = 'round'; draw(g, w, h); }), m = k.mesh(O, new T.PlaneGeometry(w * px(z), h * px(z)), k.flat(map, order > 5 ? { depthTest: false } : {}), false, false);
  m.userData.own = true; m.renderOrder = order; m.position.copy(k.at(x + w / 2, y + h / 2, z)); return m; }
const face = (s) => (s === TITLE || s === BUY || s === NO ? S.fat : S.txt), pen = document.createElement('canvas').getContext('2d'), wide = (s, sz) => { pen.font = face(s)(sz); return pen.measureText(s).width; }; // fat letters for the title and the buttons; the round ones for sentences
const words = (s, sz, x, y, z, line) => { const w = wide(s, sz) + 20; inks.push([s, x, y - sz * 0.8, w - 20, sz * 1.02]); return sheet(w, sz * 1.7, x - 10, y - sz * 1.1, z, (g) => { if (s === TITLE) return S.letters(g, s, sz, 10, sz * 1.1); g.font = face(s)(sz); g.fillStyle = g.strokeStyle = line ? '#ffe680' : '#fff'; g.fillText(s, 10, sz * 1.1); if (line) { g.lineWidth = sz * 0.09; g.beginPath(); g.moveTo(11, sz * 1.4); g.lineTo(w - 11, sz * 1.4); g.stroke(); } }, s === TITLE ? 6 : 4); }; // x, y: where the first letter stands
function tile(id, s, x, y, w, h, z, sz, coat) { // the game's own button. x, y: top left
  const u = px(z), P = 5, W = w + 2 * P, H = h + 2 * P + 2, map = k.sheet(W * 3, H * 3, (g) => { g.scale(3, 3); S.button(g, P, P, w, h, coat); S.word(g, s, sz, P + w / 2, P + (h - Math.min(6, h * 0.12)) / 2 + sz * 0.36, coat); });
  const m = k.mesh(O, new T.PlaneGeometry(W * u, H * u), k.flat(map), false, false); m.userData.own = true; m.renderOrder = 4; m.position.copy(k.at(x + w / 2, y + h / 2 + 1, z + 0.04)); tiles.push({ id, m, y: m.position.y }); place(id, x, y, w, h); }
function pair(x, y, w, h, z, sz, gap) { const a = wide(BUY, sz), b = wide(NO, sz), p = (w - gap - a - b) / 4; tile('buy', BUY, x, y, a + 2 * p, h, z, sz, 'green'); tile('no', NO, x + a + 2 * p + gap, y, b + 2 * p, h, z, sz, 'blue'); } // the same air around both words
const sinks = { buy: k.tw(0), no: k.tw(0) }; k.tws.push(sinks.buy, sinks.no);
const place = (id, x, y, w, h) => { const m = 44 / k.K, W = Math.max(m, w), H = Math.max(m, h); Object.assign($('offer-' + id).style, { left: (x + w / 2 - W / 2 + k.ox) * k.K + 'px', top: (y + h / 2 - H / 2) * k.K + 'px', width: W * k.K + 'px', height: H * k.K + 'px' }); };
function layout() {
  reach(900); const { dw, dh, K, ox, F } = k, s = [dw, dh, K, F.top, F.ib].join(); if (O && s === size) return; clear(); size = s; O = new T.Group(); k.scene.add(O);
  const side = dw > 1050, low = F.low, zd = k.WALL + 0.03, row = 44 / K; let B, D, X, W, ts, bh, bsz, y; // the board, the violet part under the words: [x, y, width, height]; X, W: where the words start and how wide they may be
  ts = side ? Math.max(24, 15.5 / K) : low ? 17 : 18.5; const lh = ts * 1.22, big = side ? 44 : Math.min(38, (dw - 40) / wide(TITLE, 1)); bh = side ? Math.max(74, 46 / K) : Math.max(low ? 50 : 56, 46 / K); bsz = Math.min(bh * 0.46, 38);
  if (side) { const top = F.bar + 14, h = dh - F.ib - 16 - top, col = Math.max(wide(TEXT[2], ts), wide(TEXT[0], ts), wide(BUY + NO, bsz) + 118) + 56, w = Math.min(dw - 54 - col, 1100), x = 195 - (w + 18 + col) / 2; B = [x, top, w, h]; D = [x + w + 18, top, col, h]; X = D[0] + 28; W = col - 56; y = top + (h - (lh * 4 + 26 + bh + 14 + row)) / 2 + ts; }
  else { const h = (low ? 13 : 16) + lh * 4 + (low ? 5 : 9) + bh + 4 + row + 4 + F.ib, top = F.bar + 8, at = dh - h, w = Math.min(dw - 18, Math.max(372, (at - 9 - top) * 0.8)); B = [195 - w / 2, top, w, at - 9 - top]; D = [-ox - 4, at, dw + 8, h + 60]; X = 22; W = 346; y = at + (low ? 13 : 16) + ts * 0.8; }
  S.plate(O).put(B[0], B[1], B[0] + B[2], B[1] + B[3]); sheet(D[2], D[3] + 8, D[0], D[1] - 8, k.WALL + 0.006, Shelf.violet(side), -4);
  words(TITLE, big, 195 - wide(TITLE, big) / 2, F.top + (F.bar - F.top) / 2 + big * 0.36 + (F.low ? 5 : 2), k.WALL + 0.012); TEXT.forEach((t, i) => words(t, ts, X, y + i * lh, zd)); note = words(NOT, ts, X, y + 3 * lh, zd);
  { const by = y + 3 * lh + ts * 0.3 + (side ? 26 : low ? 5 : 9), small = side ? Math.max(21, 14 / K) : 17.5; pair(X - 8, by, W + 16, bh, zd, bsz, 10); const ry = by + bh + (side ? 14 : 4), rw = wide('Restore', small), base = ry + row / 2 + small * 0.34; words(FREE, small, X, base, zd); words('Restore', small, X + W - rw, base, zd, true); place('restore', X + W - rw - 8, ry, rw + 16, row); }
  const ink = side ? Math.max(18, 13 / K) : 16, th = ink * Shelf.TALL, spill = th - 5, step = (B[3] - 27) / 2, cell = (B[2] - 20) / 3, high = step - spill + 1, edge = Math.max(9, ink * 0.55);
  const potW = Math.min(high * 0.36, cell * 0.6), z0 = k.WALL, half = 0.6 * k.POT_R * potW / (2 * k.POT_R * k.S0), d = half + 0.1, zp = z0 + d, db = 2 * half + 0.3, zf = z0 + db, sp = potW * px(zp) / (2 * k.POT_R), [body, soil, crumbs] = k.pot.children, mat = k.std('#fff', { map: clay, side: T.DoubleSide, top: 0.4, gloss: 0.35 });
  { const veil = k.mesh(O, new T.PlaneGeometry((B[2] - 16) * px(z0), (B[3] - 20) * px(z0)), new T.ShadowMaterial({ color: '#0d1c78', opacity: 0.38 }), false, true); veil.renderOrder = -2; veil.position.copy(k.at(B[0] + B[2] / 2, B[1] + B[3] / 2 - 1, z0 + 0.004)); } // the board under a shadow, once more: they are what this page shows
  let roof = Infinity; // on the lower shelf a shadow ends below the shadow of the shelf above it
  for (let j = 0; j < 2; j++) { const y = B[1] + 14 + step * j + high - 2, h = edge * px(zf), yb = k.at(0, y, zf).y, b = k.toy(O, new RoundedBoxGeometry((B[2] - 18) * px(zf), h, db, 3, 0.05), '#ffe7bd', { top: 0.6 }); b.position.set(k.at(B[0] + B[2] / 2, 0, zf).x, yb - h / 2, z0 + db / 2);
    sheet(B[2], th * 1.2 + 6, B[0], y - 7, zf + 0.06, (g) => { for (let c = 0; c < 3; c++) Shelf.nameTag(g, levels[j * 3 + c].name, 10 + cell * (c + 0.5), 2, ink, 'cream', '', cell - 4); }, 4);
    for (let c = 0; c < 3; c++) { const cx = B[0] + 10 + cell * (c + 0.5), p = plants[j * 3 + c], root = new T.Vector3(k.at(cx, 0, zp).x, yb + k.POT_H * sp, zp), g = new T.Group(); g.position.copy(root); g.scale.setScalar(sp); O.add(g);
      const pot = k.line(k.mesh(g, body.geometry, mat), 1.25); pot.position.copy(body.position); pot.userData.shared = true; for (const x of [soil, crumbs]) { const m = x.clone(); m.userData.keep = true; g.add(m); }
      // the shadow stands a little right of the pot and lower than the plant would: it gets the most room it has there
      const sx = root.x + RIGHT * d, L = k.at(cx - cell / 2 + 4, 0, z0).x, R = k.at(cx + cell / 2 + 4, 0, z0).x, up = Math.min(roof, k.at(0, y - high + 4, z0).y) - (root.y - DOWN * d), u = Math.min(potW * 0.66 * px(zp), up / p.y1, (sx - L) / -p.x0, (R - sx) / p.x1);
      const w = p.x1 - p.x0, h = p.y1 - p.y0, m = k.mesh(O, new T.PlaneGeometry(w * u, h * u), new T.MeshBasicMaterial({ map: p.rt.texture, colorWrite: false, depthWrite: false, side: T.DoubleSide, alphaTest: 0.35 }), true, false); m.position.set(root.x + (p.x0 + w / 2) * u, root.y + (p.y0 + h / 2) * u, zp); casters.push(m); cells.push([levels[j * 3 + c].name, cx - cell / 2, y - high + 2, cell, step]); }
    roof = yb - h - DOWN * db - 0.1; }
  note.visible = said; S.poke(S.now() + 0.05); }

// ---------- the way in and out ----------
function answer() { const live = $('live'), again = said && live.textContent === NOT; said = true; note.visible = true; live.textContent = again ? NOT + '\u00a0' : NOT; S.poke(S.now() + 0.05); } // the space makes a second press heard as well
function no() { const h = new URLSearchParams(location.hash.slice(1)); for (const x of ['offer', 'shelf', 'level', 'today', 'past']) h.delete(x); const rest = String(h); location.replace('#shelf' + (rest ? '&' + rest : '')); }
function buttons() { box = document.createElement('div'); box.id = 'offer-box'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', TITLE);
  for (const [id, name, f] of [['buy', BUY, answer], ['no', NO, no], ['restore', 'Restore', answer]]) { const b = document.createElement('button'); b.type = 'button'; b.id = 'offer-' + id; b.textContent = name; b.onclick = f; box.append(b);
    if (sinks[id]) { b.onpointerdown = () => k.go(sinks[id], 1, S.now(), 0.05); b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (sinks[id].b) k.go(sinks[id], 0, S.now(), 0.16); }; } }
  $('live').before(box); }
export function enter(load) {
  if (on) return; if (!load) Shelf.cross(); Shelf.pause(); S.hush(true); S.setLight(0, 0); on = k.quiet = true; said = false; document.body.classList.add('offer'); before = k.canvas.getAttribute('aria-label'); k.canvas.setAttribute('aria-label', `Six empty pots with the shadows of the plants to come: ${levels.map((l) => l.name).join(', ')}.`);
  $('name').textContent = TITLE; $('goal').textContent = `${TEXT.join(' ')} ${FREE}`; $('live').textContent = ''; buttons(); prepare(); layout(); if (!load && game.byKey) { $('name').tabIndex = -1; $('name').focus({ preventScroll: true }); } S.drawNow(); }
export function leave() { // true: the page was open
  if (!on) return false; Shelf.cross(); on = k.quiet = false; clear(); reach(420); box.remove(); box = null; k.gobo.visible = true; for (const id in sinks) k.go(sinks[id], 0, 0, 0); $('live').textContent = ''; $('name').removeAttribute('tabindex'); document.body.classList.remove('offer'); k.canvas.setAttribute('aria-label', before); return true; }
export const resized = () => { if (on) layout(); };
k.canvas.addEventListener('webglcontextrestored', () => { plants = null; if (on) { size = ''; prepare(); layout(); } }); // the six pictures live only on the graphics card
const pose = k.pose; k.pose = (t) => { pose(t); if (!on || !O) return; // everything of the level is out; the shelf's room already is
  for (const x of [k.pot, k.plant, k.counter, k.goals, k.gobo]) if (x) x.visible = false; for (const id in k.texts) k.texts[id].m.visible = id === 'bar'; /* the game's bar, with the page's own title */ for (const id in k.tiles) k.tiles[id].m.visible = false; for (const q of tiles) { const v = k.val(sinks[q.id], t); q.m.position.y = q.y - v * 0.09; q.m.scale.set(1 - v * 0.03, 1 - v * 0.07, 1); } };
const css = ([s, x, y, w, h]) => ({ s, x: (x + k.ox) * k.K, y: y * k.K, w: w * k.K, h: h * k.K }); // for the tests
window.Offer = { get on() { return on; }, get said() { return said; }, get words() { return inks.map(css); }, get cells() { return cells.map(css); }, shadows(v) { casters.forEach((m) => { m.castShadow = v; }); S.drawNow(); } };
