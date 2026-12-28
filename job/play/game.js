// Every Bud, the pot: state, painting, buttons, sound. Rules come from engine.js, the picture from scene.js.
import * as S from './scene.js';
const E = window.Engine, levels = window.Levels, { key, unkey, DIRS } = E, $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const read = () => { try { return JSON.parse(localStorage.getItem('everybud-pot')) || {}; } catch (e) { return {}; } };
const save = Object.assign({ cards: {}, mute: false }, read());
const store = () => { try { localStorage.setItem('everybud-pot', JSON.stringify(save)); } catch (e) { /* private window */ } };
const copy = (c) => ({ stems: c.stems.map((s) => s.slice()), buds: Object.assign({}, c.buds) }), flat = (o) => JSON.stringify(o);

let level, cards, tab, day, past, pen = null, changed = false, state = 'play', running = false, goals;
const locked = (c) => !!(level.locked && level.locked[c]);
const used = () => Object.keys(cards).filter((c) => !locked(c)).reduce((n, c) => n + cards[c].stems.length, 0);
const snapshot = () => Object.fromEntries(Object.keys(cards).map((c) => [c, copy(cards[c])]));
const incoming = (card, k) => card.stems.findIndex((s) => key(...E.stemEnd(s)) === k);
const NONE = { segs: [], buds: [], blocked: [] };

function plantOn(d) { // the plant as it stands on day d
  const g = E.grow(level, cards), stone = new Set((level.stones || []).map((s) => key(...s))), have = new Set(g.segs.map((s) => key(s.q, s.r) + '|' + s.dir));
  return { segs: g.segs.filter((s) => s.day <= d), buds: g.history[Math.min(d, g.history.length - 1)], days: level.days, blocked: g.blocked.filter((b) => b.day <= d && stone.has(key(...E.stemEnd([b.q, b.r, b.dir]))) && !have.has(key(b.q, b.r) + '|' + b.dir)) }; }
const show = (d, mode, t0, step) => S.setPlant(plantOn(d), calm.matches ? 'now' : mode, t0, step);
const bare = () => S.setPlant(Object.assign({ days: level.days }, NONE), calm.matches ? 'now' : 'live');

function drawText() {
  const n = used();
  if (state === 'won') S.setLine([n <= level.par ? `${n} stem${n === 1 ? '' : 's'}, the fewest possible.` : `${n} stems. The fewest is ${level.par}.`]);
  else if (!n && !save.painted) S.setLine(['Paint on the pot.', 'Every bud copies it.']);
  else S.setLine(wrap(level.text || ''));
  S.setCount(n, level.budget); }
const wrap = (s) => { const out = ['']; for (const w of s.split(' ')) { if ((out[out.length - 1] + ' ' + w).length > 30) out.push(''); out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); } return out; };
function drawTiles() {
  for (let d = 0; d <= level.days; d++) { S.mark('day' + d, d === day); if (btn['day' + d]) btn['day' + d].setAttribute('aria-pressed', d === day); }
  const c = !Object.keys(cards).some((k) => !locked(k) && cards[k].stems.length); S.mark('undo', false, !past.length); S.mark('clear', false, c); btn.undo.disabled = !past.length; btn.clear.disabled = c;
  const won = state !== 'play'; for (const k in btn) btn[k].hidden = k === 'again' ? state !== 'won' : k === 'play' || k === 'sound' ? false : won; }

// ---------- editing: the same rules as the flat game ----------
function addStem(from, dir) {
  const card = cards[tab], k = key(...from), ek = key(...E.stemEnd([...from, dir]));
  if (!E.canAdd(card, from[0], from[1], dir)) return false;
  if (used() >= level.budget) { if (!pen.no) { pen.no = true; S.shakeCount(); $('live').textContent = 'No stems left'; } return false; }
  pen.was[ek] = card.buds[k];
  card.stems.push([from[0], from[1], dir]); card.buds[ek] = card.buds[k] || tab; delete card.buds[k];
  save.painted = true; edited(); return true; }
function cutStem(k) { // remove the stem that ends at k and all that grew from it; its bud slides back down
  const card = cards[tab], i = incoming(card, k); if (i < 0) return;
  const gone = new Set([k]), pk = key(card.stems[i][0], card.stems[i][1]), was = pen && k in pen.was;
  const keep = card.stems.filter((s) => { const e = key(...E.stemEnd(s)); if (gone.has(key(s[0], s[1]))) gone.add(e); return !gone.has(e); });
  let bud; if (was) bud = pen.was[k]; else for (const g of gone) if (card.buds[g]) { bud = card.buds[g]; break; }
  card.stems = keep; gone.forEach((g) => delete card.buds[g]);
  if (bud && pk !== '0,0' && !card.stems.some((s) => key(s[0], s[1]) === pk) && !card.buds[pk]) card.buds[pk] = bud;
  edited(); }
function toggleBud(k) { const card = cards[tab], c = card.buds[k], next = !c ? 'A' : c === 'A' && cards.B ? 'B' : null; if (next) card.buds[k] = next; else delete card.buds[k]; edited(); }

function edited() {
  const c0 = performance.now(); changed = true; stopPlay(); if (!day) day = level.days;
  goals = E.check(level, cards); S.hush(); S.setBloom(0, 0.2); S.drawPot(cards[tab]);
  if (goals.ok) { day = level.days; bare(); } else show(day); // solved: the plant goes back into the soil, so the answer never shows before its replay
  drawText(); drawTiles(); Pot.edits.push(performance.now() - c0); }
function settle(before) {
  if (!changed) return; changed = false;
  if (before && flat(before) !== flat(cards)) past.push(before); if (past.length > 200) past.shift();
  save.cards[level.id] = Object.fromEntries(Object.keys(cards).filter((c) => !locked(c)).map((c) => [c, cards[c]])); store(); drawTiles();
  $('live').textContent = goals.ok ? 'Solved' : `${(level.drops || []).length - goals.missedDrops.length} of ${(level.drops || []).length} drops` + (goals.hitNests.length ? ', a nest is touched' : '');
  if (goals.ok) win(); }

// ---------- winning ----------
const STEP = 0.78;
function win() {
  state = 'show'; S.hush(true); S.setBloom(0, 0.1); drawTiles();
  if (calm.matches) return finish();
  S.setZoom(1, 1.25); S.setLight(-1, 0.9);
  S.later(0.95, () => { S.setLight(0, level.days * STEP + 1.6);
    const end = S.setPlant(plantOn(level.days), 'show', S.now() + 0.1, STEP) - S.now();
    S.setBloom(1, 1.5, end - 0.25); S.later(end - 0.25, () => sound('open')); S.later(end + 0.9, ended); });
}
function ended() { state = 'won'; drawText(); drawTiles(); btn.again.focus({ preventScroll: true }); }
function finish() { S.hush(true); S.setZoom(1, calm.matches ? 0 : 0.3); S.setLight(0, calm.matches ? 0 : 0.3); S.setPlant(plantOn(level.days), 'now'); S.setBloom(1, 0.2); ended(); }
function again() { S.hush(true); past.push(snapshot()); for (const c in cards) if (!locked(c)) cards[c] = E.emptyCard(); state = 'play'; S.setZoom(0, calm.matches ? 0 : 0.8); S.setLight(0, 0); edited(); settle(null); }

function stopPlay() { if (running) { running = false; S.hush(true); } }
function playDays() {
  if (state === 'won') { if (calm.matches) return; bare(); return win(); }
  if (state === 'show') return;
  if (calm.matches) return setDay(level.days);
  stopPlay(); running = true; day = 0; show(0); drawTiles(); const step = 0.85;
  for (let d = 1; d <= level.days; d++) S.later(0.45 + (d - 1) * step, () => { day = d; show(d); drawTiles(); if (d === level.days) running = false; }); }
function setDay(d) { stopPlay(); S.hush(true); day = d; show(d); drawTiles(); }

// ---------- painting on the pot ----------
const canvas = $('c'), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), px = (q, r) => S.potPoint(q, r);
const closest = (p, list) => { let n = null, d = 1e9; for (const m of list) { const t = far(p, px(...m)); if (t < d) { d = t; n = m; } } return { n, d }; };
const joints = () => Object.keys(E.nodes(cards[tab])).map(unkey);
function stemAt(p) { let hit = -1, d = 16; cards[tab].stems.forEach((s, i) => { const a = px(s[0], s[1]), b = px(...E.stemEnd(s)), L = far(a, b) ** 2, t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L; if (t < 0.27 || t > 0.73) return; const e = far(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (e < d) { d = e; hit = i; } }); return hit; }
function startAt(p) { const all = joints(), c = closest(p, all), s = S.step(); if (c.d <= Math.max(24, s * 0.5)) return c.n; const o = px(...closest(p, S.dots).n); return closest(p, all.filter((n) => far(px(...n), o) < s * 1.05)).n; }
function down(e) {
  wake(); if (state === 'show') return finish();
  if (pen || state !== 'play' || (e.pointerType === 'mouse' && e.button)) return;
  const p = [e.clientX, e.clientY]; if (!S.onPot(...p)) return;
  e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
  const c = closest(p, joints());
  pen = { id: e.pointerId, start: p, at: p, cur: startAt(p), on: c.d <= Math.max(22, S.step() * 0.42) ? { joint: c.n } : { stem: stemAt(p) }, moved: false, was: {}, before: snapshot(), t: performance.now() }; }
function move(e) {
  if (!pen || e.pointerId !== pen.id) return; e.preventDefault();
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [], from = pen.at;
  for (const v of list.length ? list : [e]) { const p = [v.clientX, v.clientY], a = pen.at, n = Math.max(1, Math.ceil(far(p, a) / 6)); for (let i = 1; i <= n; i++) drag([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]); pen.at = p; }
  const t = performance.now(); brushSound(far(from, pen.at) / Math.max(8, t - pen.t)); pen.t = t; rubber(); }
function rubber() { // the wet line, from the joint to the finger
  if (!pen || !pen.cur || locked(tab) || used() >= level.budget) return S.wetLine(0, 0, null);
  const a = px(...pen.cur), d = far(pen.at, a), s = S.step(); if (d < 1.5) return S.wetLine(0, 0, null);
  const f = d > s * 0.9 ? s * 0.9 / d : 1; S.wetLine(...pen.cur, S.toPot(a[0] + (pen.at[0] - a[0]) * f, a[1] + (pen.at[1] - a[1]) * f)); }
function drag(p) {
  if (!pen.moved && far(p, pen.start) > 9) pen.moved = true;
  if (!pen.moved || !pen.cur || locked(tab)) return;
  const c = closest(p, S.dots); if (c.d > S.step() * 0.44) return;
  for (let i = 0; i < 4 && key(...c.n) !== key(...pen.cur); i++) { const goal = px(...c.n); let dir = 0, d = 1e9; DIRS.forEach((v, j) => { const t = far(goal, px(pen.cur[0] + v[0], pen.cur[1] + v[1])); if (t < d) { d = t; dir = j; } }); if (!hop(dir)) return; } }
function hop(dir) {
  const card = cards[tab], from = pen.cur, to = [from[0] + DIRS[dir][0], from[1] + DIRS[dir][1]], tk = key(...to);
  if (!S.dots.some((d) => d[0] === to[0] && d[1] === to[1])) return false;
  if (!(tk in E.nodes(card))) { if (!addStem(from, dir)) return false; pen.cur = to; return true; }
  pen.cur = to; pen.no = false; const i = incoming(card, key(...from));
  if (i >= 0 && key(card.stems[i][0], card.stems[i][1]) === tk) cutStem(key(...from)); // drawing back over a stem takes it away
  return true; }
function up(e) {
  if (!pen || e.pointerId !== pen.id) return; const p = pen;
  if (e.type === 'pointercancel') { if (changed) { cards = p.before; edited(); changed = false; } }
  else if (!p.moved && !locked(tab)) { if (p.on.stem >= 0) cutStem(key(...E.stemEnd(cards[tab].stems[p.on.stem]))); else if (p.on.joint && key(...p.on.joint) !== '0,0') toggleBud(key(...p.on.joint)); }
  pen = null; S.wetLine(0, 0, null); brushSound(0); settle(p.before); }
canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, (e) => { if (e.cancelable && e.target === canvas) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });

// ---------- buttons: real ones, laid over the tiles ----------
const btn = {};
function button(id, label, f) { const b = document.createElement('button'); b.type = 'button'; b.id = 'b-' + id; b.setAttribute('aria-label', label); btn[id] = b; $('ui').append(b);
  b.addEventListener('pointerdown', () => { wake(); S.press(id, 1); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => S.press(id, 0)); b.onclick = () => { if (!pen) f(); }; }
function undo() { if (!past.length) return; cards = past.pop(); edited(); settle(null); }
function clear() { const b = snapshot(); for (const c in cards) if (!locked(c)) cards[c] = E.emptyCard(); edited(); settle(b); }
const mute = () => { save.mute = !save.mute; store(); S.setSound(!save.mute); btn.sound.setAttribute('aria-pressed', !save.mute); if (save.mute) { if (ac) ac.suspend(); } else wake(); };
function place() { const r = S.rects(); for (const k in btn) if (r[k]) Object.assign(btn[k].style, { left: r[k].x + 'px', top: r[k].y + 'px', width: r[k].w + 'px', height: r[k].h + 'px' }); }
addEventListener('keydown', (e) => { if (state === 'play' && !pen && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } });

// ---------- sound: made here, quiet, only after a touch ----------
let ac = null, out, hiss, lastCreak = 0;
function wake() {
  if (save.mute) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
  const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = v * (0.7 + 0.3 * Math.sin(i * 0.013)); }
  ac.noise = b; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.7; hiss = ac.createGain(); hiss.gain.value = 0; s.connect(f).connect(hiss).connect(out); s.start(); hiss.f = f; }
const brushSound = (speed) => { if (!ac) return; const v = Math.min(1, speed / 0.9); hiss.gain.setTargetAtTime(v * 0.13, ac.currentTime, v ? 0.03 : 0.07); hiss.f.frequency.setTargetAtTime(900 + v * 1500, ac.currentTime, 0.05); if (v) { clearTimeout(brushSound.t); brushSound.t = setTimeout(() => brushSound(0), 90); } };
function tone(f, len, vol, type = 'sine', when = 0) { const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05); return o; }
function sound(what, x) {
  if (what === 'glass') Pot.notes++; if (!ac || save.mute || ac.state !== 'running') return;
  if (what === 'glass') { const f = 1046 * (x && x.x < -1 ? 1.25 : 1); tone(f, 1.5, 0.1); tone(f * 2.76, 0.7, 0.035); tone(f * 5.4, 0.3, 0.014); }
  if (what === 'open') [523, 659, 784].forEach((f, i) => tone(f, 1.6, 0.05, 'sine', i * 0.11));
  if (what === 'creak') { const t = ac.currentTime; if (t - lastCreak < 0.09) return; lastCreak = t; // a few dry ticks that slow down, like bending wood
    const f = ac.createBiquadFilter(), g = ac.createGain(), k = 5 + Math.random() * 4 | 0; f.type = 'bandpass'; f.frequency.value = 380 + Math.random() * 260; f.Q.value = 7; g.gain.value = 0; let w = t; for (let i = 0; i < k; i++) { g.gain.setValueAtTime(0.32 * (1 - i / k), w); g.gain.exponentialRampToValueAtTime(0.004, w + 0.014); w += 0.018 + i * 0.006 + Math.random() * 0.006; }
    const s = ac.createBufferSource(); s.buffer = ac.noise; s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(w + 0.05); } }
S.listen(sound);

// ---------- opening ----------
function dress() { S.build(level); S.drawPot(cards[tab]); S.setSound(!save.mute); drawText(); drawTiles(); place(); }
function open() {
  const n = +new URLSearchParams(location.hash.slice(1)).get('level') || 7; level = levels[Math.max(0, Math.min(levels.length - 1, n - 1))]; $('name').textContent = level.name;
  const mine = save.cards[level.id] || {}, two = (level.solution && level.solution.B) || (level.locked && level.locked.B); cards = {}; pen = null; changed = false; running = false; S.hush(true);
  for (const c of two ? ['A', 'B'] : ['A']) cards[c] = copy(locked(c) ? level.locked[c] : mine[c] || E.emptyCard());
  tab = locked('A') ? 'B' : 'A'; past = []; day = level.days; goals = E.check(level, cards); state = goals.ok ? 'won' : 'play';
  $('ui').querySelectorAll('button').forEach((b) => b.remove()); for (const k in btn) delete btn[k];
  button('sound', 'Sound', mute); btn.sound.setAttribute('aria-pressed', !save.mute); button('undo', 'Undo', undo); button('clear', 'Clear', clear); button('play', 'Play the days', playDays); for (let d = 0; d <= level.days; d++) button('day' + d, 'Day ' + d, () => setDay(d)); button('again', 'Again', again);
  S.setZoom(goals.ok ? 1 : 0, 0); S.setBloom(goals.ok ? 1 : 0, 0); dress(); show(day, goals.ok ? 'now' : 'live'); }
addEventListener('hashchange', open);
let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(dress); });
if (/\bfps\b/.test(location.hash)) { $('fps').hidden = false; setInterval(() => { const t = performance.now(), f = S.stats.frames.filter((x) => t - x[0] < 1000); $('fps').textContent = f.length ? `${f.length} fps, slowest ${Math.round(Math.max(...f.map((x) => x[1])))} ms, step ${S.stats.step}` : `still, step ${S.stats.step}`; }, 500); }

window.Pot = { edits: [], notes: 0, stats: S.stats, at: (q, r) => S.potPoint(q, r), get used() { return used(); }, get ok() { return E.check(level, cards).ok; }, get card() { return copy(cards[tab]); }, get day() { return day; }, get state() { return state; }, get steps() { return past.length; }, get moving() { return S.moving(); }, get grown() { return S.grown(); }, get standing() { return S.standing(); }, get goals() { return E.check(level, cards); }, get sound() { return ac && ac.state; }, get zoomed() { return S.zoomed(); }, get running() { return running; } };
document.fonts.load('40px Paint').then(open);
