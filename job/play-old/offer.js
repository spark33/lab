// The page that offers the full game, at #offer only: two boards with six empty pots, and behind each the shadow of the plant it will become. Nothing in the game leads here yet, and nothing can be bought.
// The shadows are real ones: each plant is drawn once into a picture, and that picture stands unseen over its pot, between the sun and the wall. No live plant stays.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import * as S from './scene.js';
import * as Shelf from './shelf.js';
const k = S.kit, E = window.Engine, levels = window.Levels.slice(9), $ = (id) => document.getElementById(id), BARE = { stems: [], buds: {} };
const TITLE = 'Six more plants', TEXT = ['Plus every past daily pot.', 'You pay once.', 'Your nine plants stay yours.'], FREE = 'Today\u2019s pot stays free.', NOT = 'Not for sale yet.', BUY = 'Buy, $2.99', NO = 'Not now', RED = '#d92f6b';
const SUN = new T.Vector3(-0.62, 0.78, 0.95).normalize(), RIGHT = 0.62 / 0.95, DOWN = 0.78 / 0.95; // as in scene.js; how far a shadow moves on the wall for each unit its plant stands before it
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
  if (!clay) { k.gold = false; S.setHand(''); S.drawPot(BARE, ['0,0']); const src = k.pot.children[0].material.map.image; clay = k.sheet(512, 512 * src.height / src.width, (c) => { c.imageSmoothingQuality = 'high'; const W = c.canvas.width, H = c.canvas.height, n = W / 16, y = H * 0.856; c.drawImage(src, 0, 0, W, H); c.drawImage(c.canvas, W * 0.66 - n / 2, y - n / 2, n, n, W / 2 - n / 2, y - n / 2, n, n); c.fillStyle = '#7d95d6'; c.beginPath(); c.ellipse(W / 2, y, W * 0.0133, W * 0.012, 0.4, 0, 7); c.fill(); }); } } // the bare pot of the shelf, without its twig, its bud, and the spot where a twig starts: a dot like the others there

// ---------- the room ----------
function reach(most) { // how far beside the middle column the sun's shadows are drawn: 420 in the game (view() in scene.js), all of a wide window here
  const { sun, ox, dh, at } = k, look = new T.Matrix4().lookAt(sun.position, sun.target.position, new T.Vector3(0, 1, 0)).setPosition(sun.position).invert(), b = new T.Box3(), w = Math.min(ox, most), c = sun.shadow.camera; for (const x of [-w, 390 + w]) for (const y of [0, dh]) for (const z of [k.WALL, k.FRONT]) b.expandByPoint(at(x, y, z).applyMatrix4(look)); c.left = b.min.x - 0.2; c.right = b.max.x + 0.2; c.bottom = b.min.y - 0.2; c.top = b.max.y + 0.2; c.updateProjectionMatrix(); }
const px = (z) => (k.D - z) / k.D / k.S0;
function clear() { if (!O) return; k.scene.remove(O); O.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.keep) return; if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material) { if (o.userData.own) o.material.map.dispose(); o.material.dispose(); } }); O = note = null; casters = []; tiles = []; inks = []; cells = []; size = ''; }
function sheet(w, h, x, y, z, draw, lit) { // words, painted on the wall (then sun and shadow cross them) or on a blue front. x, y: top left
  const q = Math.min(3, Math.max(2, k.K * (devicePixelRatio || 1))), map = k.sheet(w * q, h * q, (g) => { g.scale(q, q); g.fillStyle = g.strokeStyle = lit ? k.COBALT : '#fffdf5'; draw(g); }), m = k.mesh(O, new T.PlaneGeometry(w * px(z), h * px(z)), lit ? new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.95 }) : new T.MeshBasicMaterial({ map, transparent: true }), false, !!lit);
  m.userData.own = true; m.position.copy(k.at(x + w / 2, y + h / 2, z)); return m; }
const words = (s, sz, x, y, z, lit, line) => { const w = wide(s, sz) + 16; inks.push([s, x, y - sz * 0.8, w - 16, sz * 1.02]); return sheet(w, sz * 1.6, x - 8, y - sz * 1.1, z, (g) => { g.font = `${sz}px Paint`; g.fillText(s, 8, sz * 1.1); if (line) { g.lineWidth = sz * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(9, sz * 1.36); g.lineTo(w - 9, sz * 1.34); g.stroke(); } }, lit); }; // x, y: where the first letter stands
const pen = document.createElement('canvas').getContext('2d'), wide = (s, sz) => { pen.font = `${sz}px Paint`; return pen.measureText(s).width; };
function tile(id, s, x, y, w, h, z, sz, red) { // the game's own button. x, y: top left
  const u = px(z), m = k.mesh(O, new RoundedBoxGeometry(w * u, h * u, 0.3, 4, h * 0.1 * u), new T.MeshPhysicalMaterial({ color: red ? RED : k.WHITE, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }), true, false), map = k.sheet(w * 4, h * 4, (g) => { g.scale(4, 4); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `${sz}px Paint`; g.fillText(s, w / 2, h / 2 + sz * 0.34); });
  const f = k.mesh(m, new T.PlaneGeometry(w * u, h * u), new T.MeshStandardMaterial({ map, color: red ? '#fff' : k.COBALT, transparent: true, roughness: 0.4 }), false, false); f.userData.own = true; f.position.z = 0.155;
  m.position.copy(k.at(x + w / 2, y + h / 2, z)); tiles.push({ id, m, z: m.position.z + 0.04 }); place(id, x, y, w, h); }
function pair(x, y, w, h, z, sz, gap) { const a = wide(BUY, sz), b = wide(NO, sz), p = (w - gap - a - b) / 4; tile('buy', BUY, x, y, a + 2 * p, h, z, sz, true); tile('no', NO, x + a + 2 * p + gap, y, b + 2 * p, h, z, sz); } // the same air around both words
const sinks = { buy: k.tw(0), no: k.tw(0) }; k.tws.push(sinks.buy, sinks.no);
const place = (id, x, y, w, h) => { const m = 44 / k.K, W = Math.max(m, w), H = Math.max(m, h); Object.assign($('offer-' + id).style, { left: (x + w / 2 - W / 2 + k.ox) * k.K + 'px', top: (y + h / 2 - H / 2) * k.K + 'px', width: W * k.K + 'px', height: H * k.K + 'px' }); };
function frame(l, r, top, bars) { // the window frame between the sun and the wall, as in scene.js, with its bars between the pots, where they cross no plant's shadow
  const mat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), a = k.at(l, top, k.WALL), b = k.at(r, 900, k.WALL), sh = -0.1, B = 14, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  const bar = (x, y, w, h) => { const m = k.mesh(O, new T.BoxGeometry(w, h, 0.1), mat, true, false); m.frustumCulled = false; m.position.set(x, y + sh * (x - a.x), k.WALL).addScaledVector(SUN, 14); if (w > h) m.rotation.z = Math.atan(sh); };
  bar(a.x - B / 2, cy, B, 60); bar(b.x + B / 2, cy, B, 60); bar(cx, a.y + B / 2, 60, B); for (const x of bars) bar(k.at(x, 0, k.WALL).x, cy, 0.26, b.x - a.x + 40); }
function layout() {
  reach(900); const { dw, dh, K, ox, F } = k, s = [dw, dh, K, F.top, F.ib].join(); if (O && s === size) return; clear(); size = s; O = new T.Group(); k.scene.add(O);
  const side = dw > 900, low = dh < 760, blue = () => k.std('#1d3f9e', { roughness: 0.45 }), wall = k.WALL + 0.012; let x0, cell, head, step, edge, ink, fy = 0;
  if (side) { // pots left, words and buttons right, in one group in the middle
    const ts = Math.max(26, 15.5 / K), bh = Math.max(58, 46 / K), bsz = Math.min(bh * 0.5, 38), col = Math.max(wide(TEXT[1], ts), wide(BUY + NO, bsz) + 118), gap = 64, room = dw - 96; cell = Math.min(275, (room - gap - col) / 3); x0 = 195 - (cell * 3 + gap + col) / 2; edge = Math.max(30, 17 / K); ink = Math.max(22, 13 / K); head = F.top + 48; step = (dh - F.ib - 44 - head) / 2;
    const x = x0 + cell * 3 + gap, big = Math.min(66, col / wide(TITLE, 1)), lh = ts * 1.22, small = Math.max(22, 14 / K), row = Math.max(44, 44 / K), tall = big + ts * 0.5 + lh * 4 + bh + row + 24, y = (dh - tall) / 2 + big * 0.8;
    words(TITLE, big, x - big * 0.07, y, wall, true); TEXT.forEach((t, i) => words(t, ts, x, y + ts * 1.55 + i * lh, wall, true)); note = words(NOT, ts, x, y + ts * 1.55 + 3 * lh, wall, true);
    const by = y + ts * 1.55 + 3 * lh + ts * 0.85; pair(x, by, col, bh, k.WALL + 0.1, bsz, 14);
    const ry = by + bh + 12, rw = wide('Restore', small), base = ry + row / 2 + small * 0.34; words(FREE, small, x, base, wall, true); words('Restore', small, x + col - rw, base, wall, true, true); place('restore', x + col - rw - 8, ry, rw + 16, row);
    const m = Math.max(16, Math.min(60, x0 + ox - 40)); frame(m - ox, 390 + ox - m, head - 6 - 0.1 * (x0 + cell * 2.7 - m + ox), /* its slanting top edge passes over the third plant */ [x0 + cell + 12, x0 + cell * 3 + 34]); }
  else { const y = F.top + (low ? 50 : 64), big = low ? 38 : 44, ts = low ? 18 : 19, lh = ts + 3, l0 = y + (low ? 25 : 30), wid = Math.min(dw - 16, 480), bh = Math.max(52, 46 / K), row = Math.max(44, 44 / K), dc = 1.1, zc = k.WALL + dc;
    words(TITLE, big, 18, y, wall, true); TEXT.forEach((t, i) => words(t, ts, 21, l0 + i * lh, wall, true)); note = words(NOT, ts, 21, l0 + 3 * lh, wall, true);
    fy = dh - F.ib - bh - row - 14; const top = k.at(195, fy, zc), m = k.mesh(O, new RoundedBoxGeometry(70, 8, dc, 3, 0.05), blue()); m.position.set(top.x, top.y - 4, k.WALL + dc / 2);
    pair(20, fy + 11, 350, bh, zc, 27, 10); const ry = fy + 11 + bh + 1, base = ry + row / 2 + 6.5, rw = wide('Restore', 19); words(FREE, 19, 21, base, zc + 0.012, false); words('Restore', 19, 369 - rw, base, zc + 0.012, false, true); place('restore', 361 - rw, ry, rw + 16, row);
    cell = wid / 3; x0 = 195 - wid / 2; edge = 26; ink = 19; head = l0 + 3 * lh + 6; step = (fy - (low ? 30 : 38) - head) / 2; frame(dw > 420 ? -ox + 8 : 8, 520 + ox, F.top + 36, [x0 + cell + 9]); }
  const potW = Math.min(step * 0.35, cell * 0.66), z0 = k.WALL, half = 0.6 * k.POT_R * potW / (2 * k.POT_R * k.S0), d = half + 0.1, zp = z0 + d, db = 2 * half + 0.3, zf = z0 + db, sp = potW * px(zp) / (2 * k.POT_R), [body, soil, crumbs] = k.pot.children, mat = new T.MeshPhysicalMaterial({ map: clay, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide });
  let roof = Infinity; // on the lower board a shadow ends below the shadow of the board above it
  for (let j = 0; j < 2; j++) { const y = head + step * (j + 1) - edge, th = edge * px(zf), yb = k.at(0, y, zf).y, b = k.mesh(O, new RoundedBoxGeometry(cell * 3 * px(zf), th, db, 3, 0.05), blue()); b.position.set(k.at(x0 + cell * 1.5, 0, zf).x, yb - th / 2, z0 + db / 2);
    sheet(cell * 3, edge, x0, y, zf + 0.02, (g) => { g.textAlign = 'center'; g.font = `${ink}px Paint`; for (let c = 0; c < 3; c++) g.fillText(levels[j * 3 + c].name, cell * (c + 0.5), edge / 2 + ink * 0.2); });
    for (let c = 0; c < 3; c++) { const cx = x0 + cell * (c + 0.5), p = plants[j * 3 + c], root = new T.Vector3(k.at(cx, 0, zp).x, yb + k.POT_H * sp, zp), g = new T.Group(); g.position.copy(root); g.scale.setScalar(sp); O.add(g);
      const pot = k.mesh(g, body.geometry, mat); pot.position.copy(body.position); pot.userData.shared = true; for (const x of [soil, crumbs]) { const m = x.clone(); m.userData.keep = true; g.add(m); }
      // the shadow stands a little right of the pot and lower than the plant would: it gets the most room it has there
      const sx = root.x + RIGHT * d, L = k.at(cx - cell / 2 + 7, 0, z0).x, R = k.at(cx + cell / 2 + 7, 0, z0).x, up = Math.min(roof, k.at(0, y - step + edge + 8, z0).y) - (root.y - DOWN * d), u = Math.min(potW * 0.46 * px(zp), up / p.y1, (sx - L) / -p.x0, (R - sx) / p.x1);
      const w = p.x1 - p.x0, h = p.y1 - p.y0, m = k.mesh(O, new T.PlaneGeometry(w * u, h * u), new T.MeshBasicMaterial({ map: p.rt.texture, colorWrite: false, depthWrite: false, side: T.DoubleSide, alphaTest: 0.35 }), true, false); m.position.set(root.x + (p.x0 + w / 2) * u, root.y + (p.y0 + h / 2) * u, zp); casters.push(m); cells.push([levels[j * 3 + c].name, cx - cell / 2, y - step + edge, cell, step]); }
    roof = yb - th - DOWN * db - 0.16; }
  note.visible = said; S.poke(S.now() + 0.05); }

// ---------- the way in and out ----------
function answer() { const live = $('live'), again = said && live.textContent === NOT; said = true; note.visible = true; live.textContent = again ? NOT + '\u00a0' : NOT; S.poke(S.now() + 0.05); } // the space makes a second press heard as well
function no() { const h = new URLSearchParams(location.hash.slice(1)); for (const x of ['offer', 'shelf', 'level', 'today', 'past']) h.delete(x); const rest = String(h); location.replace('#shelf' + (rest ? '&' + rest : '')); }
function buttons() { box = document.createElement('div'); box.id = 'offer-box'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', TITLE);
  for (const [id, name, f] of [['buy', BUY, answer], ['no', NO, no], ['restore', 'Restore', answer]]) { const b = document.createElement('button'); b.type = 'button'; b.id = 'offer-' + id; b.textContent = name; b.onclick = f; box.append(b);
    if (sinks[id]) { b.onpointerdown = () => k.go(sinks[id], 1, S.now(), 0.05); b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (sinks[id].b) k.go(sinks[id], 0, S.now(), 0.16); }; } }
  $('live').before(box); }
export function enter(load) {
  if (on) return; if (!load) Shelf.cross(); Shelf.pause(); S.hush(true); S.setLight(0, 0); on = true; said = false; document.body.classList.add('offer'); before = k.canvas.getAttribute('aria-label'); k.canvas.setAttribute('aria-label', `Six empty pots with the shadows of the plants to come: ${levels.map((l) => l.name).join(', ')}.`);
  $('name').textContent = TITLE; $('goal').textContent = `${TEXT.join(' ')} ${FREE}`; $('live').textContent = ''; buttons(); prepare(); layout(); if (!load && game.byKey) { $('name').tabIndex = -1; $('name').focus({ preventScroll: true }); } S.drawNow(); }
export function leave() { // true: the page was open
  if (!on) return false; Shelf.cross(); on = false; clear(); reach(420); box.remove(); box = null; k.gobo.visible = true; for (const id in sinks) k.go(sinks[id], 0, 0, 0); $('live').textContent = ''; $('name').removeAttribute('tabindex'); document.body.classList.remove('offer'); k.canvas.setAttribute('aria-label', before); return true; }
export const resized = () => { if (on) layout(); };
k.canvas.addEventListener('webglcontextrestored', () => { plants = null; if (on) { size = ''; prepare(); layout(); } }); // the six pictures live only on the graphics card
const pose = k.pose; k.pose = (t) => { pose(t); if (!on || !O) return; // everything of the level is out; the shelf's room already is
  for (const x of [k.pot, k.plant, k.counter, k.goals, k.gobo]) if (x) x.visible = false; for (const id in k.texts) k.texts[id].m.visible = false; for (const id in k.tiles) k.tiles[id].m.visible = false; for (const q of tiles) q.m.position.z = q.z - k.val(sinks[q.id], t) * 0.16; };
const css = ([s, x, y, w, h]) => ({ s, x: (x + k.ox) * k.K, y: y * k.K, w: w * k.K, h: h * k.K }); // for the tests
window.Offer = { get on() { return on; }, get said() { return said; }, get words() { return inks.map(css); }, get cells() { return cells.map(css); }, shadows(v) { casters.forEach((m) => { m.castShadow = v; }); S.drawNow(); } };
