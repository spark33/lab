/* Where They Fall: hands, words and the clock. The rules are in engine.js, the drawing in view.js. */
(function () {
'use strict';
const G = window.WTF, S = window.SOUND, $ = id => document.getElementById(id), KEY = 'where-they-fall';
const media = window.matchMedia('(prefers-reduced-motion:reduce)');
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(store.get(), o))); } catch (e) { /* private mode */ } } };
const canvas = $('c'); let V = null; try { V = window.VIEW(canvas, { reduced: media.matches }); } catch (e) { console.error(e); } if (!V) { $('nogl').hidden = false; $('dock').hidden = true; return; }
const NAME = { bow: 'Bow', sling: 'Sling', hook: 'Hook', frost: 'Frost', kiln: 'Kiln', drum: 'Drum', heavy: 'Heavy shot', quick: 'Quick hands', wide: 'Wide ring', twin: 'Two at once', earth: 'Heavy bodies', spade: 'Spade', cairn: 'Cairn', lamp: 'Lamp oil' };
const pct = n => Math.round(n * 100) + '%', B = G.TOWERS;
/* these three spare some creatures. A card names only those you have met or meet next (met, below); a tap on the tower names them all */
const SPARES = { sling: ['giant', 'moth'], hook: ['giant'], frost: ['giant'] }, SPARE = { sling: l => 'Knocks a group back up the road' + (l.length ? ', but not ' + l.map(k => MANY[k]).join(' or ') : '') + '.', hook: l => 'Drags one at a time to its flag' + (l.length ? ', but not giants' : '') + '.', frost: l => 'Kills nothing. Slows all in its ring by ' + (B.frost.slow === .5 ? 'half' + (l.length ? ', giants by a quarter' : '') : pct(1 - B.frost.slow)) + '.' };
/* only a tap on the tower says how often it can move one creature: the first cards are full enough */
const LIMIT = { sling: 'up the road', hook: 'to its flag' }, tells = t => { const l = LIMIT[t], x = SPARE[t] ? SPARE[t](SPARES[t]) : TEXT[t]; return l ? x.replace(l, l + ', each one ' + G.T.hold + ' times at most') : x; };
const TEXT = { bow: 'The arrow also hits one more close by, at ' + pct(B.bow.rim) + '.',  kiln: 'Weak hits on a group. Shells can\u2019t block them before wave ' + G.T.shellAt[2] + '. No bodies, so no ridges.', drum: 'Towers in its circle shoot ' + pct(B.drum.beat - 1) + ' faster. A second drum adds 15%.',
  heavy: 'Harder hits, fewer shots.', quick: 'More shots, same hits.', wide: 'A bigger ring.', twin: 'Also shoots a second one in its ring, at 75% damage. One per tower.', earth: 'Each body it drops counts as one more, so ridges rise sooner. A kiln gets only the damage.', spade: 'Digs one ridge flat, if no tower stands on it.', cairn: 'Adds two ridge heights to one spot, up to three. Works under a tower.', lamp: 'Lights dark windows at once.' };
/* the figures on a card, read from the rules so they can't drift. Towers and upgrades share the same four columns. */
const KIND = { tower: 'Tower', up: 'Upgrade', land: 'Land', lamp: 'House' };
function facts(o) {
  const t = o.type, b = B[t], cols = (d, r, g, e) => [['Damage', d], ['Shots/sec', r], ['Ring', g], ['Ridges', e]];
  if (t === 'frost') return [['Damage', 'none'], ['Slows by', pct(1 - b.slow)], ['Ring', b.r], ['Ridges', 'none']];
  if (t === 'drum') return [['Damage', 'none'], ['Shooting', '+' + pct(b.beat - 1)], ['Circle', b.r], ['Ridges', 'none']];
  if (o.kind === 'tower') return cols(b.dmg || 'none', b.cd ? (1 / (Math.ceil(b.cd / G.DT - 1e-6) * G.DT)).toFixed(1) : 'none', b.r, b.dmg && !b.burn ? 'builds' : 'none');
  if (o.kind === 'up') { const p = G.power({ up: { [t]: 1 } }), more = n => { const k = Math.round(n * 10 - 10) * 10; return k ? (k > 0 ? '+' : '−') + Math.abs(k) + '%' : 'same'; }, ring = G.radiusOf({ type: 'bow', up: { [t]: 1 } }) - B.bow.r; return cols(more(p.dmg), t === 'twin' ? 'up to ×2' : more(1 / p.cd), ring ? '+' + ring.toFixed(1) : 'same', t === 'earth' ? 'sooner' : 'same'); }
  if (t === 'lamp') return [['Uses', 1], ['Windows', s.lit + ' to ' + Math.min(G.T.windows, s.lit + 2)]];
  if (t === 'cairn') return [['Uses', 1], ['Height', '+2']];
  return [['Uses', 1], ['Height', 'to 0'], ['Can dig', s.heft.filter((h, c) => h >= G.RIDGE && G.canUse(s, o, c)).length]];
}
function owned(o) {
  if (o.kind === 'tower') { const n = s.towers.filter(t => t.type === o.type).length; return n ? 'You have ' + n : 'You have none'; }
  return o.kind === 'up' ? 'Fits ' + s.towers.filter(t => G.canUse(s, o, t.c)).length + ' of ' + s.towers.length + (s.towers.length === 1 ? ' tower' : ' towers') : '';
}
/* the same for the card screen, in one short line, until that creature has been sent once */
const NEWFOE = { boulder: 'Boulders dig fast. One body makes a ridge.', slime: 'Slimes are fast and leave a slowing slick.', giant: 'A giant puts out 4 lamps if it gets in.', moth: 'Moths fly over ridges.', seed: 'Seeds keep growing where they fall.', mole: 'Moles go under ridges.' };
/* what is in the next wave, in words, and which creatures a tower hits harder */
const MANY = { pebble: 'pebbles', boulder: 'boulders', slime: 'slimes', moth: 'moths', seed: 'seeds', mole: 'moles', giant: 'giants' }, coming = () => { const n = {}; for (const [k, m] of G.waveDef(s.wave + 1)) n[k] = (n[k] || 0) + m; return n; }, nOf = (k, n) => n + ' ' + (n === 1 ? MANY[k].slice(0, -1) : MANY[k]);
const prey = type => Object.keys(G.PREY).filter(k => G.PREY[k] === type), twice = list => ({ 2: 'Double', 3: 'Triple' }[G.T.prey] || G.T.prey + ' times') + ' damage to ' + list.join(' and ');
/* sent in this run or an earlier one, or coming in the next wave */
const known = k => { if (saw[k]) return true; for (let w = 1; w <= s.wave + 1; w++) if (G.waveDef(w).some(g => g[0] === k)) return true; return false; };
function beats(o) {
  const L = o.kind === 'tower' ? prey(o.type).filter(known) : []; if (!L.length) return '';
  const n = coming(), now = L.filter(k => n[k]); return now.length ? ' <em>' + twice(now.map(k => 'the ' + nOf(k, n[k]))) + '.</em>' : ' <em class="no">' + twice(L.map(k => MANY[k])) + '.</em>';
}
/* a kind you don't own yet: say what mixing does. Drums touch nobody, so they don't count */
/* the wide ring names only the towers you have */
const wideText = () => { const l = ['frost', 'drum'].filter(k => s.towers.some(t => t.type === k)); return TEXT.wide + (l.length ? ' The only upgrade that fits your ' + l.join(' and ') + '.' : ''); };
const textOf = o => (o.type === 'wide' ? wideText() : SPARE[o.type] ? SPARE[o.type](SPARES[o.type].filter(known)) : TEXT[o.type]) + (o.kind === 'tower' && o.type !== 'drum' && !s.towers.some(t => t.type === o.type) ? '<span class="nk"> New kind: others hit its targets ' + pct(G.T.mix) + ' harder.</span>' : '');
/* a mouse clicks, a finger taps: the device says first, then whichever was used last */
let mousey = window.matchMedia('(hover:hover) and (pointer:fine)').matches; const press = () => mousey ? 'Click' : 'Tap';
const PUT = { tower: n => press() + ' a ridge to see how far the ' + n + ' reaches from it.', up: () => press() + ' the tower that gets it.', spade: () => press() + ' the ridge to dig flat.', cairn: () => press() + ' where the ridge should rise.' };
const MISS = { tower: 'Pick a glowing ridge', up: 'Pick a glowing tower', land: 'Pick a glowing spot' };
/* said once, the first time each tower is stood up. Only towers that kill and leave earth can raise a ridge. */
const FLAG = { bow: 'Each tower has its own flag. Drag this one where you want a ridge.', sling: 'What the sling kills piles up at its flag. Drag it where you want a ridge.', hook: 'The hook drags them to its flag, and they pile up there. Put it where you want a ridge.', frost: 'Frost kills nothing, so it builds no ridge. Drag its flag to where another tower shoots.', kiln: 'The kiln burns bodies to nothing, so it builds no ridge. Drag its flag onto the road.', drum: 'The drum has no flag. Towers inside its circle shoot faster.' };
const MEET = { boulder: 'One boulder makes a whole ridge. Drop it on fresh ground beside a crowd.', slime: 'Slimes have no shell and leave no body, only a slick that slows the rest.', giant: 'A giant is coming. It falls three cells long, the way it is walking.', moth: 'Moths have no shell. They fly straight over everything, along the pale line.', seed: 'Seeds keep growing where they fall.', mole: 'Moles have no shell. They go under walls and ridges, along the dark dots.' };
const svg = (d, x) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + d + '</svg>';
const LN = ' stroke="#2b1636" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" ', ICON = {
  heavy: svg('<g' + LN + '><path fill="#8b84c6" d="M9 22 18 9l14-1 9 10-1 15-11 8-15-2-6-8z"/><path fill="#c3bcf0" d="m9 22 9-13 14-1-7 13z"/></g><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M19 14l6-1"/>'),
  quick: svg('<g' + LN + '><path fill="#fff" d="M5 12h16v6H5zM3 21h20v6H3zM5 30h16v6H5z"/><path fill="#ff4f45" d="M20 6 44 24 20 42l5-18z"/></g><path fill="none" stroke="#ff9d8a" stroke-width="3" stroke-linecap="round" d="m26 14 10 8"/>'),
  wide: svg('<circle cx="24" cy="24" r="16.5" fill="none" stroke="#2b1636" stroke-width="10.5"/><circle cx="24" cy="24" r="16.5" fill="none" stroke="#ffc51f" stroke-width="5.4"/><circle cx="24" cy="24" r="5.6" fill="#ff4f45" stroke="#2b1636" stroke-width="2.8"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" d="M11 17a15 15 0 0 1 6-6.500"/>'),
  twin: svg('<g' + LN + '><circle cx="16" cy="17" r="12" fill="#ff4f45"/><circle cx="16" cy="17" r="5" fill="#fff"/><circle cx="32" cy="31" r="12" fill="#ff4f45"/><circle cx="32" cy="31" r="5" fill="#fff"/></g>'),
  earth: svg('<g' + LN + '><path fill="#bb347c" d="M3 41c3-13 10-20 21-20s18 7 21 20z"/><path fill="#fb92c0" d="M10 29c3-5 8-8 14-8s11 3 14 8c-5-3-9 1-14 0s-9 3-14 0z"/><path fill="#3d7dff" d="M14 13a10 8.500 0 1 0 20 0 10 8.500 0 1 0-20 0"/></g><circle cx="20.500" cy="12" r="2.300" fill="#fff"/><circle cx="28" cy="12" r="2.300" fill="#fff"/>'),
  spade: svg('<g' + LN + '><path fill="#e0a05a" d="m31 9 8 8-15 15-8-8z"/><path fill="#ffc51f" d="M29 6l5-4 12 12-4 5z"/><path fill="#d8def5" d="m13 20 15 15c-4 9-12 12-23 11C4 34 5 25 13 20z"/></g><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M11 28c-2 3-2 6-2 9"/>'),
  cairn: svg('<g' + LN + '><path fill="#8b8fc0" d="M4 43c-2-8 3-12 10-12h20c7 0 12 4 10 12z"/><path fill="#b4b8de" d="M10 31c-2-7 3-10 9-10h10c6 0 11 3 9 10z"/><path fill="#d9dcf5" d="M15 21c-1-6 2-9 9-9s10 3 9 9z"/><path fill="#86d940" d="M19 12c-1-5 1-8 5-8s6 3 5 8z"/></g>'),
  lamp: svg('<g' + LN + '><path fill="none" stroke-width="7" d="M17 13c0-11 14-11 14 0"/><path fill="none" stroke="#c98a4a" stroke-width="2.600" d="M17 13c0-11 14-11 14 0"/><path fill="#ffc51f" d="M13 16h22l3 22H10z"/><path fill="#b9652f" d="M9 38h30v7H9zM14 11h20v6H14z"/></g><path fill="#fff7c9" d="M24 18c7 8 7 16 0 17-7-1-7-9 0-17z"/>') };
const KI = { pause: '<svg viewBox="0 0 24 24"><g stroke="#2b1636" stroke-width="2" fill="#fff"><rect x="4" y="3" width="6.500" height="18" rx="2.500"/><rect x="13.500" y="3" width="6.500" height="18" rx="2.500"/></g></svg>', play: '<svg viewBox="0 0 24 24"><path fill="#fff" stroke="#2b1636" stroke-width="2" stroke-linejoin="round" d="M6 4.500c0-2 1.500-2.500 3-1.500l11 7.300c1.300.9 1.300 2.500 0 3.400L9 21c-1.500 1-3 .5-3-1.500z"/></svg>', on: '<svg viewBox="0 0 24 24"><path fill="#fff" stroke="#2b1636" stroke-width="2" stroke-linejoin="round" d="M1.500 8.500h4.500l6-5.500v18l-6-5.500H1.500z"/><g fill="none" stroke-linecap="round"><path stroke="#2b1636" stroke-width="5.500" d="M16 9a4.500 4.500 0 0 1 0 6M19 5.500a9 9 0 0 1 0 13"/><path stroke="#fff" stroke-width="2.600" d="M16 9a4.500 4.500 0 0 1 0 6M19 5.500a9 9 0 0 1 0 13"/></g></svg>', off: '<svg viewBox="0 0 24 24"><path fill="#fff" stroke="#2b1636" stroke-width="2" stroke-linejoin="round" d="M1.500 8.500h4.500l6-5.500v18l-6-5.500H1.500z"/><g fill="none" stroke-linecap="round"><path stroke="#2b1636" stroke-width="6" d="m16 9 6 6M22 9l-6 6"/><path stroke="#ff8068" stroke-width="3" d="m16 9 6 6M22 9l-6 6"/></g></svg>' };
const PIC = {}; const pic = k => PIC[k] ? '<img alt="" src="' + PIC[k] + '">' : ICON[k] || '<svg viewBox="0 0 48 48"></svg>';

let s, mode = 'title', paused = false, speed = 1, acc = 0, prev = 0, armed = -1, sel = 0, drag = null, saw = {}, sayLock = 0, dragged = false, moved = 0, best = store.get().best || 0;
let rush = 0, still = 0, hurry = null, lastDug = 0, calmed = -1e9, builtAt = -1e9, pickedAt = -1e9, aimedAt = -1e9, sentAt = -1e9, met = false, fell = null, relit = false, teach = null, missT = 0; const marks = new Map(); V.markAt = marks; V.state = () => s; S.mute(!!store.get().mute);
/* an easier run is the same game with softer creatures (T.easy). It is marked in s.opt, so a saved run stays what it was */
const EASY = 'Easier run: creatures have ' + Math.round(100 - G.T.easy * 100) + '% less health.', easy = () => !!(s && s.opt && s.opt.easy);
const fresh = (seed, soft) => { const first = !store.get().runs; s = G.create(seed === undefined ? (Math.random() * 1e9) | 0 : seed, { first: first ? 1 : 0, easy: soft ? 1 : 0 }); };
const urlSeed = (/seed=(\d+)/.exec(location.hash) || [])[1];

/* ---- words ---- */
const say = (t, hold) => { const n = performance.now(); if (!hold && n < sayLock) return; sayLock = hold ? n + hold : 0; if ($('say').textContent !== t) $('say').textContent = t; };
/* what will go wrong if the wave is sent as things stand, worked out again whenever the land or a flag moves */
let risks = [], sky = null, riskKey = '';
const mine = t => 'your ' + NAME[t].toLowerCase();
/* many that fly and too few shots on their line: said after a tower about to be lost, before anything milder */
const skyLine = () => !sky || risks.length && risks[0].k !== 'idle' ? '' : 'Too few shots reach the ' + nOf(sky.kind, sky.n) + '. Drag ' + (s.towers.filter(t => t.type === sky.type).length > 1 ? 'a ' : 'your ') + NAME[sky.type].toLowerCase() + '\u2019s flag to their pale line.';
function riskLine() {
  const r = risks[0]; if (!r) return ''; if (r.k === 'dig') return 'They will dig out ' + mine(r.type) + '. The other ways are shut or too long.';
  if (r.k === 'seal') return (r.n > 1 ? 'A ridge at each of these flags' : 'One more ridge at this flag') + ' and they dig out ' + mine(r.lostType) + '. Move ' + (r.n > 1 ? 'one of them.' : 'the flag.');
  const t = s.towers.find(t => t.id === r.id), n = t && V.num(s, t); if (t && !openRoad(t) && !canAim(t)) return 'No road is in reach of ' + (n ? NAME[r.type].toLowerCase() + ' ' + n : mine(r.type)) + ' now, so it has nothing to shoot.';
  return 'Nothing will pass through the ring of ' + mine(r.type) + '. Drag its flag to the road.';
}
/* during a wave, how much of the crowd is still to walk over each cell, and how soon: 1 for each creature due within six seconds, less the later it comes. Those still outside the gate count only when asked */
function dueSoon(gate) {
  const due = new Array(G.N).fill(0); if (s.phase !== 'wave') return due;
  const go = (kind, n, x, y, e) => { const K = G.KINDS[kind], f = K.under ? s.fu : s.f, v = K.v * G.T.pace; if (K.fly) return; for (let i = 0; n >= 0 && i < G.N; i++, n = f.next[n]) { e += Math.hypot(G.X(n) - x, G.Y(n) - y) / v; if (!K.under && s.heft[n] >= G.RIDGE) e += G.T.digBase / ((K.dig || 1) * v); if (e > .5) due[n] += Math.min(1, 6 / e); x = G.X(n); y = G.Y(n); } };
  if (gate) for (const q of s.queue) go(q.kind, G.GATE, 5, -1, Math.max(0, q.t - s.t)); else for (const o of s.cr) if (!o.dead) go(o.kind, o.n >= 0 ? o.n : o.c >= 0 ? (G.KINDS[o.kind].under ? s.fu : s.f).next[o.c] : o.n === -2 ? -1 : G.cellOf(o.x, o.y), o.x, o.y, 0);
  return due;
}
/* where a buried or left-behind flag should go: open road in reach, never a cell another flag has while there is any other. In a wave, where the crowd is about to walk; else the nearest. Clear of the other flags, and not where its next ridge would cost a tower */
function openRoad(t, dues) {
  const can = []; for (const c of G.roadOf(s)) { if (c === G.GATE || c === G.DOOR || s.rock[c] || s.heft[c] >= G.RIDGE) continue; const x = G.X(c), y = G.Y(c), q = G.clampMark(s, t, x, y); if (q[0] !== x || q[1] !== y) continue; if (!dues) return q; can.push(c); }
  if (!dues) return null; const near = c => s.towers.reduce((m, o) => o === t || o.type === 'drum' ? m : Math.min(m, Math.hypot(o.mx - G.X(c), o.my - G.Y(c))), 9), free = can.filter(c => near(c) > 0), list = free.length ? free : can, due = dues.find(d => list.some(c => d[c])), top = due ? Math.max(...list.map(c => due[c])) : 0;
  let b = null, bv = 1e9; for (const c of list) { const x = G.X(c), y = G.Y(c), m = near(c), was = [t.mx, t.my]; t.mx = x; t.my = y; const bad = G.risks(s).some(r => r.k === 'seal'); [t.mx, t.my] = was; const v = Math.hypot(x - t.mx, y - t.my) + (m < 2 ? (2 - m) * 3 : 0) + (bad ? 8 : 0) + (top ? 12 * (1 - due[c] / top) : 0); if (v < bv) { bv = v; b = [x, y]; } }
  return b;
}
/* a flag the road has left: its ring touched the way they walk, the flag was not moved, and now no way in this wave passes through it. One put off the road on purpose never counts */
const aimed = new Map(), lost = new Set(); /* flags nothing passes now: those the top line counts and, in a wave, any buried one */ let dry = [];
function onWay(t) {
  const up = s.phase === 'wave' ? s.cr.concat(s.queue).map(o => o.kind) : G.waveDef(s.wave + 1).map(g => g[0]), line = l => [[5, -.6]].concat(l.map(c => [G.X(c), G.Y(c)]), [[5, 14.6]]), R = G.radiusOf(t), ways = [line(G.roadOf(s))]; if (up.includes('mole')) ways.push(line(G.road(s, s.fu))); if (up.includes('moth')) ways.push([[s.mothX, -.6], [5, 14.6]]);
  return ways.some(l => l.some((b, i) => { if (!i) return false; const a = l[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t.mx - a[0]) * dx + (t.my - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * u - t.mx, a[1] + dy * u - t.my) <= R; }));
}
function strand() { for (const t of s.towers) { if (t.type === 'drum') continue; const at = t.mx + ',' + t.my, on = onWay(t), was = aimed.get(t.id); if (on) { aimed.set(t.id, at); lost.delete(t.id); } else if (was === at) lost.add(t.id); else { aimed.delete(t.id); lost.delete(t.id); } } }
const stuck = () => s.towers.filter(t => (G.buried(s, t) || lost.has(t.id)) && openRoad(t));
/* a good open place for each buried or left-behind flag: tried in turn, then put back. The top line counts them; only wave one draws them. There is no button that moves flags: with one, pressing it blindly won waves 4 to 7 */
function plan() {
  const out = [], dues = [dueSoon(), dueSoon(1)], /* the flag with the fewest places to go picks first, so no other takes its only one */ room = t => G.roadOf(s).filter(c => { const m = G.clampMark(s, t, G.X(c), G.Y(c)); return c !== G.GATE && c !== G.DOOR && !s.rock[c] && s.heft[c] < G.RIDGE && m[0] === G.X(c) && m[1] === G.Y(c); }).length; for (const t of stuck().map(t => [room(t), t]).sort((a, b) => a[0] - b[0]).map(a => a[1])) { const q = openRoad(t, dues); if (q) { out.push({ t, x: q[0], y: q[1], was: [t.mx, t.my], lost: lost.has(t.id) }); t.mx = q[0]; t.my = q[1]; } }
  for (const o of out) [o.t.mx, o.t.my] = o.was; return out;
}
let offer = [];
/* what the player can do about a buried flag, tried on the field as it stands: open road its tower reaches; else open ground from where its ring still touches a way they walk; else nothing by hand, though a spade could dig the ridge away */
let wayKey = '', wayIs = ''; const landKey = t => [s.id, s.ver, s.phase, s.wave, s.mothX, t.id, t.mx, t.my, s.hand.length].join('|');
function canAim(t) { const was = [t.mx, t.my]; let yes = false; for (let c = 0; c < G.N && !yes; c++) { const m = G.clampMark(s, t, G.X(c), G.Y(c)); if (m[0] !== G.X(c) || m[1] !== G.Y(c)) continue; [t.mx, t.my] = m; yes = !G.buried(s, t) && onWay(t); [t.mx, t.my] = was; } return yes; }
function wayOut(t) {
  const key = landKey(t); if (key === wayKey) return wayIs; wayKey = key; if (openRoad(t)) return wayIs = 'road'; const here = onWay(t), side = canAim(t);
  return wayIs = side ? 'side' : !here ? 'none' : G.canUse(s, { kind: 'land', type: 'spade' }, G.cellOf(t.mx, t.my)) ? 'spade' : 'stuck';
}
const DOBIG = { road: 'Drag it onto the road.', side: 'No road in reach, but you can drag it off the ridge.', none: 'No road is in its reach now.', spade: 'No better spot is in reach. A Spade card could dig it out.', stuck: 'No better spot is in reach.' };
/* the first ridges bury the flag that made them: until one has been dragged clear, wave one asks for it */
const left = () => offer.filter(o => o.lost).length, /* with three spots or more each flag gets a small red ! and this line says what it means */ marked = () => new Set(dry.map(t => t.mx + ',' + t.my)).size > 2, leftLine = () => { const n = left(); if (marked()) return (n ? 'The road moved. ' : '') + 'Nothing passes the flags marked !'; return !n ? '' : n > 1 ? 'The road moved. ' + n + ' flags still aim at the old one.' : 'The road moved. Your ' + NAME[offer.find(o => o.lost).t.type].toLowerCase() + '\u2019s flag still aims at the old one.'; };
/* a buried flag's tower shoots at a quarter of its pace in wave one and at half after it (engine: bury1, bury), so the words give no number: 'slowly' is true in both */ const SLOW = 'shoots slowly';
/* while the card about the first buried flag is up, the top line leaves the lesson to it */ let carded = false;
const point = () => !carded && s.wave === 1 && offer.length && !saw.freed ? 'The road moved and your flag is buried. Drag it onto the road.' : '';
/* setting up wave two, everything is said in the top line, one thing at a time, and no label stands on the field */
const setup2 = () => s.phase === 'ready' && s.wave === 1;
function buriedLine() { const t = (offer.find(o => G.buried(s, o.t)) || {}).t || s.towers.find(t => G.buried(s, t) && /road|side/.test(wayOut(t))); return t ? 'Your ' + NAME[t.type].toLowerCase() + '\u2019s flag is buried, so it ' + SLOW + '. ' + DOBIG[wayOut(t)] : ''; }
/* the shell rule, in one wording, with the engine's own numbers. A kiln's hits go through two shells */
const shellLine = n => { const p = G.platesOf('pebble', n), k = G.T.guard[Math.max(0, p - 2)], kiln = !s.towers.some(t => t.type === 'kiln') ? '' : k === 1 ? ' (not the kiln\u2019s)' : ' (' + pct(1 - k) + ' of the kiln\u2019s)'; return (p > 1 ? { 2: 'Two', 3: 'Three' }[p] + ' shells each now. They block ' : 'Shells block ') + pct(1 - G.T.guard[p]) + ' of each hit' + kiln + '. ' + (p > 1 ? 'The last one falls' : 'They fall') + ' off where the road turns blue, so try a flag there.'; };
/* said as a wave starts, one a wave, each once: the shell rule only if wave two was sent before it was read */
const TIPS = { shell: () => shellLine(s.wave), jolt: () => 'A new ridge jolts everyone beside it and cracks their shells. Raise one next to a crowd.', gap: () => 'A ridge in a gap makes them walk further. Once it rises, move its flag off it.' }; let tip = '';
function recheck() {
  const on = mode === 'play' && (s.phase === 'ready' || s.phase === 'wave'), key = on ? [s.id, s.ver, s.phase, s.wave, s.mothX, armed, s.hand.length, !!V.reach, s.phase === 'wave' && (offer.length || s.towers.some(t => G.buried(s, t))) ? Math.floor(s.t / 2) : '', /* the crowd walks on, so the pale flags are worked out again */ s.towers.map(t => [t.c, t.mx, t.my])].join('|') : mode + s.phase; if (key === riskKey) return; riskKey = key; const old = riskLine() + skyLine();
  risks = on && s.phase === 'ready' ? G.risks(s) : []; sky = on && s.phase === 'ready' ? G.fliers(s) : null; const told = point() + leftLine(); if (on) strand(); offer = on && armed < 0 && !(s.phase === 'ready' && owed() >= 0) ? plan() : []; dry = on ? s.towers.filter(t => offer.some(o => o.lost && o.t === t) || s.phase === 'wave' && G.buried(s, t) && !onWay(t)) : []; V.offer = s.wave <= 1 ? offer : []; if (point() + leftLine() !== told) { const n = sayLock - performance.now(); if (n > 0 && !point()) later(n + 50); else hint(); }
  V.risks = skyLine() ? risks.concat({ k: 'sky', id: sky.id }) : risks; if (riskLine() + skyLine() !== old && s.phase === 'ready' && performance.now() >= sayLock) hint();
  if (on && setup2() && performance.now() >= sayLock) hint();
}
/* said once: the engine sends them through a ridge when digging costs less than every way round */ const PICK = 'Other ways are shut or too long, so they dig through the ridge at the pick.';
function hint() {
  if (mode !== 'play') return say('', 1); sayLock = 0; if (s.phase === 'cards') return say('');
  if (armed >= 0) { const it = s.hand[armed]; const t = PUT[it.kind] ? PUT[it.kind](NAME[it.type].toLowerCase()) : PUT[it.type](); return say(it.kind === 'tower' && !V.sites.length ? 'No free ridge yet. Keep it until bodies make one.' : V.reach ? (it.type === 'drum' ? 'Towers inside the circle would shoot faster.' : 'Its flag can go anywhere in the dashed circle.') + (V.reach.mouse ? ' Click to build here.' : ' Tap again to build here.') : t); }
  if (paused) return say('Paused. You can still move the flags.');
  if (s.phase === 'ready') { if (skyLine()) return say(skyLine()); if (setup2() && (!risks.length || risks[0].k === 'idle') && buriedLine()) return say(buriedLine()); if (point() && (!risks.length || risks[0].k === 'idle')) return say(point()); if (leftLine() && (!risks.length || risks[0].k === 'idle')) return say(leftLine()); if (risks.length) return say(riskLine()); if (s.wave === 0) return say(dragged ? 'Four bodies fill the marks and make a ridge. It blocks the road, and a tower can stand on it.' : 'Drag the red flag. What the tower kills in its ring piles up at the flag.');
    const digs = G.roadOf(s).filter(c => s.heft[c] >= G.RIDGE && !s.rock[c]), meet = G.waveDef(s.wave + 1).map(g => g[0]).find(k => MEET[k] && !saw[k]);
    if (digs.length && !saw.warned) return say(PICK);
    if (meet) return say(MEET[meet]); if (G.platesOf('pebble', s.wave + 1) > G.platesOf('pebble', s.wave)) return say(shellLine(s.wave + 1));
    return say(s.wave === 1 ? shellLine(2) : ''); }
  if (s.phase === 'wave' && carded) return say(''); if (s.phase === 'wave' && point()) return say(point()); if (s.phase === 'wave' && leftLine()) return say(leftLine()); if (s.phase === 'wave' && hurry) return say(lastLine());
  if (s.phase === 'wave' && performance.now() - sentAt < 8000) { if (!tip && s.wave > 1) { tip = Object.keys(TIPS).find(k => !saw[k]) || ''; if (tip) { saw[tip] = 1; store.set({ saw }); } } if (tip) return say(TIPS[tip]()); }
  say('');
}
/* the last one or two with nothing hitting them: after a few seconds without a touch the clock runs at FAST, and says so. Under a tower the line comes first and the wait is longer, so there is time to save it. Same steps, only sooner: any touch, or anything happening, brings normal speed back */
/* while a flag is in hand the field runs slowly, whatever the speed button says: time to choose where the next ones fall */ const HELD = .25;
const FAST = 4, WAIT = 3, WAITDUG = 8, touched = () => { still = 0; if (hurry && hurry.fast) { hurry = null; rush = 0; calmed = performance.now(); hint(); top(); } };
function lastLine() { const h = hurry, who = h.n > 1 ? 'The last two are ' : 'The last ' + h.kind + ' is ', what = h.under ? 'digging out ' + mine(h.under.type) : h.dig ? 'digging' : 'on the way'; return who + what + '.' + (h.near ? ' You can drag a flag there.' : '') + (h.fast ? ' Time runs fast until you ' + press().toLowerCase() + '.' : ''); }
function watchLast(dt) {
  const w = !drag && armed < 0 && met && !carded && !point() ? G.last(s) : null, id = w && w.under ? w.under.id : 0; if (!w || id !== lastDug) still = 0; lastDug = id; still += dt;
  const fast = !!w && still > (id ? WAITDUG : WAIT) && (hurry && hurry.fast || performance.now() >= sayLock), show = w && (fast || id) ? Object.assign(w, { fast }) : null, was = hurry ? lastLine() : ''; hurry = show; if ((show ? lastLine() : '') !== was) { if (show || performance.now() >= sayLock) hint(); top(); }
}
function top() {
  $('top').hidden = mode === 'title'; const n = Math.max(1, s.phase === 'ready' || s.phase === 'cards' && s.wave === 15 ? s.wave + 1 : s.wave); /* the cards after "Keep going" are for wave 16 */ $('wave').innerHTML = 'Wave ' + n + (n <= 15 ? ' <small>of 15</small>' : '') + (easy() ? '<em>Easier run</em>' : ''); if ($('lit').childElementCount !== 10) $('lit').innerHTML = '<i></i>'.repeat(10); const live = s.phase !== 'ready', shut = live && s.lit > 0 && s.lostHere >= G.mostOf(s); [...$('lit').children].forEach((e, i) => { e.classList.toggle('on', i < s.lit); e.classList.toggle('out', live && i >= s.lit && i < hadLit); }); $('lit').classList.toggle('shut', shut); $('lit').setAttribute('aria-label', s.lit + ' of 10 windows lit' + (shut ? ', no more can go out this wave' : ''));
  $('pause').innerHTML = paused ? KI.play : KI.pause; $('pause').setAttribute('aria-label', paused ? 'Go on' : 'Pause'); const fast = s.phase === 'wave' && hurry && hurry.fast; $('speed').textContent = (fast ? FAST : speed) + '×'; $('speed').classList.toggle('fast', !!fast); $('speed').setAttribute('aria-label', fast ? 'Running ' + FAST + ' times as fast until you touch the field' : 'Speed ' + speed + ' times'); $('mute').innerHTML = S.muted ? KI.off : KI.on; $('mute').setAttribute('aria-label', S.muted ? 'Sound is off' : 'Sound is on');
}
/* the tower in hand that still has a ridge to stand on: until it is placed, the main button asks for that and not for the wave */
let pickedIn = -1; /* an upgrade or a spade is asked for only between the cards it came from and the next wave: one kept longer is kept on purpose */
function owed() { const can = i => { const it = s.hand[i]; if (!it || it.kind !== 'tower' && !(pickedIn === s.wave && i === s.hand.length - 1)) return false; for (let c = 0; c < G.N; c++) if (G.canUse(s, it, c)) return true; return false; }; if (can(armed)) return armed; for (let i = s.hand.length; i--;) if (can(i)) return i; return -1; }
/* a press meant for the button that stood here a moment ago must not send the wave: for most of a second after it turns into Send, or after another button beside it goes away, it is pale and a finger or mouse can't press it. Keys can */
const SETTLE = 900; let sends = false, sendAt = -1e9, sendT = 0, unseen = 0; /* counted from when the change has been drawn, however slow the phone */ const settle = () => { sendAt = Infinity; unseen = 2; $('acts').classList.add('wait'); clearTimeout(sendT); }, seen = () => { if (!unseen || --unseen) return; sendAt = performance.now(); sendT = setTimeout(() => $('acts').classList.remove('wait'), SETTLE); }, tooSoon = e => e.detail > 0 && pressedAt(e) - sendAt < SETTLE;
/* when the finger or mouse went down, not when the page got round to it: a press can wait behind a long frame */
let downAt = 0, downOn = null; addEventListener('pointerdown', e => { downAt = e.timeStamp; downOn = e.target; }, true); addEventListener('pointercancel', () => downOn = null, true); const pressedAt = e => downOn && e.currentTarget.contains(downOn) ? Math.min(downAt, e.timeStamp) : e.timeStamp;
/* Send never stands where "Use upgrade" or "Build here" just stood: someone who taps there again, however late, must not send the wave. It takes the place of "Send without it", beside it, and stays there until the wave goes */
function aside(was) { const g = $('go'), d = $('dock').offsetLeft, edge = innerWidth - 8 - d; if (was[1] + 12 + g.offsetWidth > edge) g.classList.add('tight'); const w = g.offsetWidth, x = g.offsetLeft, hi = edge - w, to = was[1] + 12 <= hi ? was[1] + 12 : was[0] - 12 - w >= 10 - d ? was[0] - 12 - w : hi; g.style.left = Math.round(to - x) + 'px'; }
const centre = () => { $('go').style.left = ''; $('go').classList.remove('tight'); };
function dock() {
  const G0 = $('go'), was = !$('skip').hidden && G0.offsetWidth ? [G0.offsetLeft, G0.offsetLeft + G0.offsetWidth] : null; let moved = false;
  const play = mode === 'play', ready = play && s.phase === 'ready', over = play && (s.phase === 'won' || s.phase === 'lost'); const wants = ready ? owed() : -1; $('dock').hidden = play && (s.phase === 'cards' || over); $('cards').hidden = !(play && s.phase === 'cards'); $('say').hidden = !play || over || s.phase === 'cards'; $('end').hidden = !over;
  if (!V.reach) $('go').style.minWidth = ''; $('go').hidden = !(mode === 'title' || ready); $('go').textContent = mode === 'title' ? 'Start' : V.reach ? (V.reach.falls ? 'Build anyway' : 'Build here') : wants >= 0 ? (s.hand[wants].kind === 'tower' ? 'Place your ' + NAME[s.hand[wants].type] : s.hand[wants].kind === 'up' ? 'Use upgrade' : 'Use ' + NAME[s.hand[wants].type].toLowerCase()) : s.wave === 0 ? 'Let them come' : 'Send wave ' + (s.wave + 1); $('skip').hidden = wants < 0; { const now = ready && !V.reach && wants < 0; if (now && !sends) { settle(); moved = !!was; } if (!now || moved) centre(); sends = now; } const sv = store.get().run; $('alt').hidden = !(mode === 'title' && sv); if (sv) $('alt').textContent = 'Carry on, wave ' + (sv.wave + 1) + (sv.opt && sv.opt.easy ? ' (easier)' : ''); $('acts').classList.toggle('wrap', mode === 'title'); $('easy').hidden = $('easyn').hidden = mode !== 'title'; $('easyn').textContent = EASY;
  if (ready) { const sum = {}; G.waveDef(s.wave + 1).forEach(g => sum[g[0]] = (sum[g[0]] || 0) + g[1]); $('next').innerHTML = Object.keys(sum).map(k => '<span>' + pic(k) + sum[k] + '</span>').join(''); $('next').setAttribute('aria-label', 'Next: ' + Object.keys(sum).map(k => sum[k] + ' ' + k).join(', ')); } else $('next').innerHTML = '';
  $('hand').innerHTML = ''; if (play && !over && s.phase !== 'cards') s.hand.forEach((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = pic(it.type) + NAME[it.type]; b.setAttribute('aria-pressed', i === armed); b.onclick = () => { S.wake(); S.tap(); arm(armed === i ? -1 : i); }; $('hand').append(b); });
  if (moved) aside(was); top(); hint();
}
/* before a tower is built: what it would reach from this ridge, worked out by building it in a copy of the game */
function look(c, mouse) {
  const it = s.hand[armed], had = V.reach; V.reach = null; if (c >= 0 && it && it.kind === 'tower' && G.canUse(s, it, c)) { const q = JSON.parse(JSON.stringify(s)); G.use(q, armed, c); const t = q.towers[q.towers.length - 1]; apart(t, q); V.reach = { c, t, mouse, far: G.reachOf(q, t), r: G.radiusOf(t), ver: s.ver, falls: G.roadOf(q).includes(c) && q.heft[c] >= G.RIDGE && !q.rock[c] }; }
  if (V.reach || had) dock();
}
/* a finger that misses still shows the nearest ridge; building there takes a tap on the ridge itself */
const NEAR = 1.15, WIDE = 2.4;
function siteNear(x, y, far) { let b = -1, bd = far || NEAR; for (const q of V.sites || []) { const p = V.project(G.X(q), G.Y(q)), k = Math.hypot(p[0] - x, p[1] - y) / V.cellPx(); if (k < bd) { bd = k; b = q; } } return b; }
/* the ridge the main button offers: the most road within the flag's reach (a drum: the most towers in its circle), not on a ridge the road digs through; ties go to the ridge nearest the road */
function bestSite() {
  const it = s.hand[armed], road = G.roadOf(s), far = (a, b) => Math.hypot(G.X(a) - G.X(b), G.Y(a) - G.Y(b)); let b = -1, bv = -1e9;
  for (const c of V.sites || []) { const t = { type: it.type, c, up: {} }, R = G.reachOf(s, t); let v = road.filter(r => far(r, c) <= R).length - Math.min(...road.map(r => far(r, c))) / 100; if (it.type === 'drum') v += 100 * s.towers.filter(q => q.type !== 'drum' && far(q.c, c) <= G.radiusOf(t)).length; if (road.includes(c)) v -= 1000; if (v > bv) { bv = v; b = c; } }
  return b;
}
function build(c) { const it = s.hand[armed]; if (!G.use(s, armed, c)) return false; const t = it.kind === 'tower' ? s.towers[s.towers.length - 1] : null; arm(-1); drain(); if (t) { if (s.phase === 'ready') newest = { id: t.id, wave: s.wave, killed: s.stat.killed }; sel = V.sel = t.id; apart(t, s); builtAt = performance.now(); } save(); if (t && !saw['flag-' + t.type]) { saw['flag-' + t.type] = 1; store.set({ saw }); say(FLAG[t.type], 5000); later(5100); } return true; }
function arm(i) { armed = i; const it = s.hand[i]; V.sites = V.reach = null; if (it) { V.sites = []; for (let c = 0; c < G.N; c++) if (G.canUse(s, it, c) && (it.kind !== 'land' || s.heft[c] || it.type === 'cairn' && G.Y(c) > 0 && G.roadOf(s).includes(c))) V.sites.push(c); sel = V.sel = 0; } dock(); }
/* lamps lit when this wave began: the ones it put out stay red until the next. One wave can put out five at most (T.most) */
let hadLit = 0;
/* one line on why lamps went out, from the engine's count of the wave. At the end of a run it also says what helps against digging: every flag on the diggers cut the lamps lost by 40 to 65% in replays, leaving a way open did not (work/dug.js) */
function whyOut(end) {
  const w = G.cause(s); if (!w) return ''; const n = w.type && NAME[w.type], own = n && s.towers.filter(t => t.type === w.type).length > 1 ? 'One ' + n : 'Your ' + n;
  return ' ' + { unbuilt: 'Your ' + n + ' was never built.', moth: 'Most went to moths, which fly over ridges.', mole: 'Most went to moles, which dig under ridges.', buried: own + ' shot slowly: its flag was buried.', left: own + '\u2019s flag was buried and the road moved away from it.', idle: own + ' never fired: nobody walked into its ring.', dug: (w.n === 1 ? 'They dug through a ridge.' : 'They dug through ' + w.n + ' ridges.') + (end ? ' Diggers stand still, so next time drag every flag onto them.' : ''), cold: 'Most of those walked in without a scratch.', shell: 'Most of those still had shell on.' }[w.k];
}
/* a giant's fall: what the land and the road were just before it landed, and which ridges its body made */
let giants = 0, made = [], before = null, slowFor = 0;
const levels = () => Array.from({ length: G.N }, (_, c) => G.level(s, c)), snap = () => { before = { road: G.roadOf(s).slice(), lev: levels() }; };
function giantDid() {
  if (!giants) return ''; const who = giants > 1 ? 'The giants\u2019 bodies' : 'The giant\u2019s body', now = levels(), up = made.filter(m => now[m.c] > 0), cut = made.filter(m => m.road), ridges = up.length === 1 ? 'a new ridge' : up.length + ' new ridges';
  if (cut.some(m => now[m.c] > 0)) return ' ' + who + ' made ' + ridges + ' and blocked the road.';
  if (cut.length) return ' ' + who + ' blocked the road until they dug through.';
  return ' ' + who + (up.length ? ' made ' + ridges + '.' : made.length ? ' made a ridge, but they dug it away.' : ' piled the ridges higher.');
}
/* what the last tower picked did in its first wave */
let newest = null;
function newDid() { const q = newest, t = q && q.wave === s.wave - 1 && s.towers.find(t => t.id === q.id); newest = null; return t && t.kills ? ' Your new ' + NAME[t.type].toLowerCase() + ' killed ' + t.kills + ' of ' + (s.stat.killed - q.killed) + '.' : ''; }
/* a tap meant for a button that stood here a moment ago must not take a card: for half a second, while they fade in, cards can't be pressed */
let waitCards = 0;
function deal() { back = copy();
  $('deal').classList.add('wait'); clearTimeout(waitCards); waitCards = setTimeout(() => $('deal').classList.remove('wait'), 500);
  $('deal').innerHTML = ''; $('why').textContent = fell ? (s.lostHere ? (s.lostHere === 1 ? 'One lamp' : s.lostHere + ' lamps') + ' went out. They dug out your ' + NAME[fell].toLowerCase() + ' and it fell.' : 'They dug out your ' + NAME[fell].toLowerCase() + '. It fell with the ridge.' + (relit ? ' Nothing got in, so a lamp is lit again.' : '')) : s.lostHere ? (s.lostHere === 1 ? 'One lamp went out.' : s.lostHere >= G.T.most ? 'Five lamps went out, the most one wave can take.' : s.lostHere + ' lamps went out.') + (whyOut() || ' Let nothing in and one is lit again.') : relit ? 'Nothing got in, so a lamp is lit again.' : 'Nothing got in.'; if (s.wave > 15) $('why').textContent = ''; $('why').textContent = ($('why').textContent + (giantDid() || (s.lostHere ? '' : newDid()))).trim(); $('soon').textContent = 'Next: ' + Object.entries(coming()).map(([k, n]) => nOf(k, n)).join(', ') + '.'; $('newfoe').textContent = NEWFOE[Object.keys(coming()).find(k => NEWFOE[k] && !saw[k])] || '';
  s.offer.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; const F = facts(o), own = owned(o);
    b.innerHTML = '<span class="pic">' + pic(o.type) + '<small>' + (KIND[o.type] || KIND[o.kind]) + '</small></span><span class="nm"><b>' + NAME[o.type] + '</b><small>' + own + '</small></span><span class="tx">' + textOf(o) + beats(o) + '</span><span class="fx">' + F.map(f => '<span' + (f[1] === 'same' || f[1] === 'none' ? ' class="no"' : '') + '><small>' + f[0] + '</small>' + f[1] + '</span>').join('') + '</span>';
    b.setAttribute('aria-label', (KIND[o.type] || KIND[o.kind]) + ': ' + NAME[o.type] + '. ' + (textOf(o) + beats(o)).replace(/<[^>]*>/g, '') + ' ' + F.map(f => f[0] + ' ' + f[1]).join(', ') + '.' + (own ? ' ' + own + '.' : '')); b.onclick = () => pick(i); $('deal').append(b); });
}
function pick(i) { if (s.phase !== 'cards' || !G.choose(s, i)) return; pickedAt = performance.now(); pickedIn = s.wave; S.wake(); S.tap(); const it = s.hand[s.hand.length - 1]; if (it.type === 'lamp') { G.use(s, s.hand.length - 1, 0); drain(); arm(-1); } else arm(s.hand.length - 1); save(); }
/* the run as it stood at the last cards. The wave that ends a run can be played again with another card */
let back = null; const copy = () => JSON.parse(JSON.stringify(Object.assign({}, s, { ev: [], f: 0, fu: 0, rd: 0 })));
function replay() { S.wake(); S.tap(); const n = back.wave + 1; begin(JSON.parse(JSON.stringify(back))); save(); if (s.phase === 'cards') $('why').textContent = 'Back before wave ' + n + '. Try another card, or other flags.'; }
function finish() {
  const won = s.phase === 'won'; const soft = easy(), litKey = soft ? 'bestLitEasy' : 'bestLit'; if (!soft && s.wave > best) { best = s.wave; store.set({ best }); } if (won) back = null; store.set({ run: back }); const n = s.stat.killed; let ridges = 0; for (let c = 0; c < G.N; c++) if (!s.rock[c] && s.heft[c] >= G.RIDGE) ridges++;
  /* the most windows kept lit through a win, so the next one has something to beat */
  let beat = ''; if (won) { const top = store.get()[litKey] || 0; beat = s.lit === 10 ? ' Not one window lost for good.' : !top ? ' Can you hold all ten?' : s.lit > top ? ' Your most yet: it was ' + top + '.' : (soft ? ' Your best on an easier run is ' : ' Your best is ') + top + '.'; if (s.lit > top) store.set({ [litKey]: s.lit }); }
  $('endh').textContent = won ? 'You held till morning' : 'The house is dark'; $('endp').textContent = won ? (soft ? 'That was an easier run. ' : '') + n + ' of them are part of the hill now. ' + s.lit + (s.lit === 1 ? ' window' : ' windows') + ' still lit.' + beat : 'You held until wave ' + s.wave + (soft ? ' of an easier run.' : '.') + (whyOut(1) || ' ' + n + ' fell, and ' + (ridges === 1 ? 'one ridge stands.' : ridges + ' ridges stand.'));
  $('enda').innerHTML = ''; const add = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; $('enda').append(b); }; if (won) { add('Keep going', () => { V.day = .25; V.dayGoal = .25; G.keepGoing(s); drain(); deal(); arm(-1); }); add('New field', () => again(soft)); } else if (back) { add('Replay wave ' + (back.wave + 1), replay); add('Start over', () => again(soft)); } else add('Try again', () => again(soft)); if (soft) add('Normal run', () => again(false)); else if (!won && s.wave <= 15) add('Easier run', () => again(true)); $('endn').textContent = soft ? 'Normal run: creatures have their full health.' : won || s.wave > 15 ? '' : EASY; dock();
}
function save() { if (mode === 'play' && (s.phase === 'ready' || s.phase === 'cards') && s.wave) store.set({ run: copy(), runs: 1 }); }

/* ---- starting ---- */
function begin(from) { mode = 'play'; pickedIn = -1; sends = false; hurry = null; still = 0; newest = null; fell = null; relit = false; back = null; aimed.clear(); lost.clear(); riskKey = ''; giants = slowFor = 0; made = []; before = null; teach = null; carded = false; paused = false; armed = -1; sel = V.sel = s.towers[0] ? s.towers[0].id : 0; V.sites = null; acc = 0; saw = store.get().saw || {}; hadLit = 0; if (from) { s = from; if (s.phase === 'cards') V.title = 0; /* the cards are up at once, so the title must not fade over them */ hadLit = s.lostHere ? s.lit + s.lostHere : 0; G.refresh(s); s.ev = []; marks.clear(); V.newGround(s); back = copy(); if (s.phase === 'cards') deal(); } V.roadVer = -1; V.touchLamps(); setDay(true); arm(-1); if (s.towers[0] && !from) sel = V.sel = s.towers[0].id; }
function again(soft) { S.wake(); S.tap(); store.set({ runs: 1, run: null }); fresh(urlSeed === undefined ? undefined : +urlSeed, soft); V.title = 0; marks.clear(); V.newGround(s); V.day = 0; begin(); }
$('go').onclick = e => { S.wake(); S.tap(); if (mode === 'title') return begin(); if (s.phase !== 'ready' || performance.now() - builtAt < 600) return; if (V.reach) { if (performance.now() - aimedAt > 350) build(V.reach.c); return; } const w = owed(); if (w >= 0) { if (armed !== w) arm(w); V.nudge = V.time; aimedAt = performance.now(); if (s.hand[w].kind !== 'tower') return; $('go').style.minWidth = $('go').offsetWidth + 'px'; /* so a second tap in the same place can't land on the button beside it */ look(bestSite(), mousey); return; } if (tooSoon(e)) return; send(); };
$('skip').onclick = e => { if (mode !== 'play' || s.phase !== 'ready' || performance.now() - builtAt < 600 || e.detail > 0 && pressedAt(e) - pickedAt < SETTLE || tooSoon(e)) return; S.wake(); S.tap(); send(); };
function send() { if (armed >= 0) arm(-1); G.waveDef(s.wave + 1).forEach(g => { if (MEET[g[0]]) saw[g[0]] = 1; }); if ($('say').textContent === PICK) saw.warned = 1; if (setup2() && $('say').textContent === shellLine(2)) saw.shell = 1; tip = ''; store.set({ saw }); if (G.start(s)) { V.ghost = null; drain(); dock(); } }
$('easy').onclick = () => { if (mode !== 'title') return; S.wake(); S.tap(); s.opt.easy = 1; begin(); };
$('alt').onclick = () => { S.wake(); S.tap(); begin(store.get().run); };
$('pause').onclick = () => { S.tap(); paused = !paused; dock(); }; $('speed').onclick = () => { S.tap(); if (performance.now() - calmed < 500) return; /* that press only ended the hurry */ speed = speed === 1 ? 2 : 1; top(); }; $('mute').onclick = () => { S.wake(); S.mute(!S.muted); store.set({ mute: S.muted }); top(); };
const setDay = now => { const w = s.wave, f = s.phase === 'wave' ? .55 : s.phase === 'ready' || s.phase === 'cards' ? 1 : .8; let p = w ? (w - 1 + f) / 14.6 : 0; if (w > 15) p = .25 + ((w - 16 + f) % 14) / 14 * .75; if (s.phase === 'won') p = 1.2; V.dayGoal = p; if (now) V.jump = 1; };

/* ---- what just happened: sound, light and words ---- */
/* the first "+50%" over a creature, and the first one for a tower that beats it, are explained in the top line, once each, when that line is free */
function figure(e) {
  const q = V.sums[V.sums.length - 1]; if (s.phase !== 'wave' || !q || q.t || q.id !== e.id || q.from !== e.from || $('say').textContent || teach) return; const o = s.cr.find(o => o.id === e.id), beat = o && G.PREY[o.kind] === e.by; if (!(e.mix && !saw.mixed || beat && !saw.beaten)) return;
  const why = []; if (beat) { why.push(NAME[e.by].toLowerCase() + 's do ' + ({ 2: 'double', 3: 'triple' }[G.T.prey] || G.T.prey + ' times the') + ' damage to ' + MANY[o.kind]); saw.beaten = 1; } if (e.mix) { why.push((e.mix === 1 ? 'another kind' : ['two', 'three', 'four'][e.mix - 2] + ' other kinds') + ' of tower got to it first'); saw.mixed = 1; }
  store.set({ saw }); say(q.txt + ' damage: ' + why.join(', and ') + '.', 5000); later(5100);
}
function drain() {
  let redo = 0; for (const e of s.ev) { V.event(e, s); if (e.k === 'hit' && e.more) figure(e); switch (e.k) {
    case 'die': if (e.kind !== 'giant') S.body(e.n); break; case 'rise': S.rise(); if (e.why === 'giant' && before && !before.lev[e.c] && !made.some(m => m.c === e.c)) made.push({ c: e.c, road: before.road.includes(e.c) }); if (e.why === 'body' && !saw.ridge) { V.firstRidge(e.c); S.build(); } if (e.why !== 'cairn') { const t = !saw.jolt && s.towers.find(t => G.buried(s, t)); if (t) { saw.jolt = 1; store.set({ saw }); teach = { t, first: !saw.ridge, until: performance.now() + 6000 }; say(''); } saw.ridge = 1; } if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) { /* no */ } break;
    case 'crumble': S.crumble(); if (!saw.dug) { saw.dug = 1; say('With no way round left, they dig. A dug ridge is gone.', 4500); } break; case 'dig': S.dig(); break; case 'crack': S.crack(); break; case 'shot': S.shot(e.type); break; case 'boom': S.boom(e.type); break; case 'slam': S.slam(); break; case 'jolt': if (e.n) S.jolt(); break; case 'fall': giants++; snap(); S.groan(); break; case 'thud': S.thud(); slowFor = .3; if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) { /* no */ } break;
    case 'shut': S.build(); top(); say(s.wave > 1 ? 'Five lamps out. This wave can\u2019t put out any more.' : point() ? 'Two got in. ' + point() : 'Two lamps out. This wave can\u2019t put out any more.', 4000); later(4100); break; case 'in': if (e.n) S.out(); hadLit = s.lit + s.lostHere; top(); if (s.wave < 3 && e.n) say(point() ? 'One got in. ' + point() : 'One got in and put a window out.', 2600); break; case 'relight': relit = true; S.relight(); redo = 1; break; case 'lamp': S.relight(); redo = 1; break; case 'built': S.build(); redo = 1; break; case 'upped': S.build(); redo = 1; break; case 'fell': fell = e.type; S.lost(); say('They dug out your ' + NAME[e.type].toLowerCase() + '. It fell with the ridge.', 4500); if (sel === e.id) sel = V.sel = 0; marks.delete(e.id); break;
    case 'wave': hadLit = 0; giants = slowFor = 0; made = []; before = null; fell = null; relit = false; met = false; sentAt = performance.now(); later(8100); S.wave(); setDay(); break; case 'clear': relit = s.ev.some(q => q.k === 'relight'); S.clear(); setDay(); if (s.phase === 'cards') { deal(); save(); } redo = 1; break; case 'won': S.won(); setDay(); finish(); break; case 'lost': S.dark(); setTimeout(finish, 900); break; } }
  s.ev.length = 0; if (redo) { if (armed >= 0) armed = -1, V.sites = V.reach = null; dock(); }
}

/* ---- hands ---- */
/* flags on one spot stand side by side (V.spot), small and clear of each other: a press takes the one it is on, as drawn (V.pressPile), and the chosen one has no pull. A chosen flag on its own has some, but never over a press on a pile beside it */
/* how far a press is from a flag: where it stands, or where it is drawn when it has been moved beside its tower */
function flagFar(t, x, y, many = V.pressPile(s, t, x, y)) { const drawn = V.pressFlag(s, t, x, y); return Math.min(drawn, flagSpot(t, x, y, many)); }
function flagSpot(t, x, y, many) { if (many >= 0) return many; const p = V.project(t.mx, t.my), q = V.project(t.mx, t.my, 0), up = q[1] - V.project(t.mx, t.my, .8)[1], here = Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(p[0] - x, p[1] - up - y), Math.hypot(q[0] - x, q[1] - y) + 4); const sx = V.slip(s, t), sz = V.slipZ(s, t); if (!sx && !sz) return here; const g = V.foot(s, t), a = V.project(t.mx + sx, t.my + sz, g), b = V.project(t.mx + sx, t.my + sz, g + .8), dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.min(here, Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y)); }
function markNear(x, y) { const F = s.towers.filter(t => t.type !== 'drum'), wide = Math.max(34, V.cellPx() * .95); let b = null, bd = 1e9;
  /* the flag drawn nearest the finger. The chosen one has a pull only when no other stands near the press */
  const D = F.map(t => [t, V.pressFlag(s, t, x, y)]), pull = D.some(q => q[0].id !== sel && q[1] < 24) ? 0 : 14; for (const [t, q] of D) { const d = q - (t.id === sel ? pull : 0); if (d < bd) { bd = d; b = t; } } if (b && bd < wide) return b;
  /* none drawn there: the spot a flag belongs to, when it is drawn beside a tower */
  b = null; bd = 1e9; for (const t of F) { const d = flagFar(t, x, y); if (d < bd) { bd = d; b = t; } } return b && bd < wide ? b : null; }
/* a tower whose own flag stands close by still answers a tap made on the tower itself; dragging from there moves the flag as before */
function onTower(t, x, y) { const lift = V.cellPx() * .35, far = (p, up) => Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(p[0] - x, p[1] - up - y)), q = [t.mx + V.slip(s, t), t.my + V.slipZ(s, t)], many = V.pressPile(s, t, x, y); return far(V.project(G.X(t.c), G.Y(t.c)), lift) < .8 * (many >= 0 ? many : far(V.project(...q), V.project(...q, 0)[1] - V.project(...q, .8)[1])); }
function towerNear(x, y) { let b = null, bd = 1e9; for (const t of s.towers) { const p = V.project(G.X(t.c), G.Y(t.c)), d = Math.hypot(p[0] - x, p[1] - V.cellPx() * .35 - y); if (d < bd) { bd = d; b = t; } } return b && bd < Math.max(24, V.cellPx() * .72) ? b : null; }
/* a flag can stand on a tower, often another tower's: the press takes the flag, and a plain tap still tells about the tower under it */
const under = (w, x, y) => { if (!w) return 0; const p = V.project(G.X(w.c), G.Y(w.c)), cell = V.cellPx(); return Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(p[0] - x, p[1] - cell * .35 - y)) < cell * .5 ? w.id : 0; };
canvas.addEventListener('pointerdown', e => { S.wake(); if (mode !== 'play' || drag || e.button > 0 || s.phase === 'won' || s.phase === 'lost') return; const x = e.clientX, y = e.clientY; const g = V.pick(x, y);
  far = null; drag = { id: e.pointerId, x, y, t: null, moved: false, g }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* made-up pointer */ }
  if (armed >= 0) { if (s.hand[armed].kind === 'tower') { const c = siteNear(x, y, e.pointerType === 'mouse' ? NEAR : WIDE); drag.pre = V.reach && V.reach.c === c ? c : -1; if (drag.pre < 0 && c >= 0) look(c, e.pointerType === 'mouse'); } /* a finger right on a flag can still drag it while a card waits; a plain tap still places the card */ const f = markNear(x, y); if (!f || flagFar(f, x, y) >= Math.max(24, V.cellPx() * .6)) return; } const m = markNear(x, y), w = armed >= 0 ? null : towerNear(x, y); let t = m; if (w && (!m || w.id !== m.id)) { const pw = V.project(G.X(w.c), G.Y(w.c)), lift = V.cellPx() * .35; if (!m || Math.min(Math.hypot(pw[0] - x, pw[1] - y), Math.hypot(pw[0] - x, pw[1] - lift - y)) < flagFar(m, x, y) * .8) t = w; }
  if (t) { drag.t = t.id; drag.dug = G.buried(s, t); drag.on = under(w, x, y); drag.from = m && t.id === m.id && !(w === m && onTower(m, x, y)) ? 'mark' : 'tower'; drag.was = sel; drag.off = [0, 0]; if (t === m) { /* kept on the screen, not on the ground: on a ridge the ground under the finger can be far behind the flag */ const [ax, az, n] = V.spot(s, t), q = n > 1 ? V.project(t.mx + ax, t.my + az) : V.project(t.mx, t.my), dx = q[0] - x, dy = q[1] - y, k = Math.min(1, V.cellPx() / (Math.hypot(dx, dy) || 1)); drag.off = [dx * k, dy * k]; } sel = V.sel = t.id; S.tap(); } });
canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) { if (e.pointerType === 'mouse' && mode === 'play' && armed >= 0 && s.hand[armed].kind === 'tower') { const c = siteNear(e.clientX, e.clientY); if (c !== (V.reach ? V.reach.c : -1)) look(c, true); } if (e.pointerType === 'mouse' && mode === 'play') canvas.style.cursor = armed >= 0 ? 'pointer' : markNear(e.clientX, e.clientY) ? 'grab' : towerNear(e.clientX, e.clientY) ? 'pointer' : 'default'; return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) { drag.moved = true; if (drag.t) V.freeze(s, drag.t); } if (drag.moved && !drag.t && armed >= 0 && s.hand[armed].kind === 'tower') { const c = siteNear(e.clientX, e.clientY); if (c >= 0 && (!V.reach || V.reach.c !== c)) look(c, e.pointerType === 'mouse'); } if (!drag.moved || !drag.t) return; canvas.style.cursor = 'grabbing'; const t = s.towers.find(t => t.id === drag.t); if (!t) return; const [g, want] = aimAt(t, e.clientX, e.clientY, drag.off); G.moveMark(s, drag.t, g[0], g[1]); reachFor(t, want, e, drag); moved++; });
/* where a flag goes for a finger at x, y. It keeps the gap it was picked up with, so a flag held by its cloth lands below the finger: when the finger is on the road and that spot is not, the flag goes to the finger instead. Out of its tower's range it takes the nearest road in range. Gives the spot, and the spot that was asked for */
function aimAt(t, x, y, off) {
  const g = V.pick(x + off[0], y + off[1]), f = V.pick(x, y), R = G.roadOf(s), cell = p => G.cellOf(p[0], p[1]), land = p => cell(G.clampMark(s, t, p[0], p[1])), at = c => [G.X(c), G.Y(c)], gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const on = R.some((c, i) => { const a = at(c), b = at(R[Math.max(0, i - 1)]), vx = a[0] - b[0], vy = a[1] - b[1], k = Math.max(0, Math.min(1, ((f[0] - b[0]) * vx + (f[1] - b[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(b[0] + vx * k - f[0], b[1] + vy * k - f[1]) < .5; });
  /* a ridge the road runs into is where they dig: a flag may be put there on purpose, with the finger on it */
  const fits = c => R.includes(c) && !s.rock[c] && (s.heft[c] < G.RIDGE || c === cell(f)); if (!on || fits(land(g)) && land(g) === cell(g)) return [g, g]; if (land(f) === cell(f) && fits(cell(f))) return [f, f];
  let b = null, bd = 1e9; for (const c of R) { const d = gap(at(c), f); if (d < bd && fits(c) && land(at(c)) === c) { bd = d; b = at(c); } } return [b || f, f];
}
let wait = 0; const later = ms => { clearTimeout(wait); wait = setTimeout(() => { if (mode === 'play') hint(); }, ms); };
/* one line about where a flag was put, in the first waves */
function tell(t) { if (t.type === 'frost' || t.type === 'drum') return false; const n = s.phase === 'wave' ? s.wave : s.wave + 1, need = n < 2 ? 0 : G.platesOf('pebble', n) * G.T.plate, R = G.radiusOf(t); let run = 1, hard = 0, soft = 0, px = 5, py = 0; for (const c of G.roadOf(s)) { const x = G.X(c), y = G.Y(c); run += Math.hypot(x - px, y - py); px = x; py = y; if (Math.hypot(x - t.mx, y - t.my) <= R) { if (run > need) soft++; else hard++; } }
  if (!hard && !soft) say('No road runs through this ring.', 3200); else if (t.type === 'kiln') return false; else if (!soft && setup2()) return false; else if (!soft) say('Shells are still on here, so hits are weak. Bodies still make ridges.', 3200); else return false; later(3300); return true; }
/* a new flag starts on open ground, never on a ridge, and keeps two cells from the others: the nearest free bit of road, else the nearest free cell, else the emptiest one in reach */
function apart(t, s) {
  if (t.type === 'drum') return; const others = s.towers.filter(q => q !== t && q.type !== 'drum'), room = (x, y) => others.reduce((m, q) => Math.min(m, Math.hypot(q.mx - x, q.my - y)), 99), ridge = c => s.heft[c] >= G.RIDGE; if (room(t.mx, t.my) >= 2 && !ridge(G.cellOf(t.mx, t.my))) return;
  const road = new Set(G.roadOf(s)); let best = null, bv = 1e9; for (let c = 0; c < G.N; c++) { const x = G.X(c), y = G.Y(c), q = G.clampMark(s, t, x, y); if (q[0] !== x || q[1] !== y) continue; const m = room(x, y), v = Math.hypot(x - t.mx, y - t.my) + (road.has(c) ? 0 : 20) + (ridge(c) ? 5000 : 0) + (m >= 2 ? 0 : 1000 - m * 100); if (v < bv) { bv = v; best = q; } }
  if (best) G.moveMark(s, t.id, best[0], best[1]);
}
/* a press that lands on nothing is answered where it was made */
function miss(x, y, t, mouse) { const e = $('miss'); e.textContent = t; e.hidden = false; const w = e.offsetWidth, h = e.offsetHeight, hard = V.solid(s), X = Math.max(4, Math.min(innerWidth - w - 4, x - w / 2)), Y = mouse && y < innerHeight - 60 ? y + 24 : y - 56; let to = null;
  /* the answer to a press can't wait: it takes the nearest clear spot, else the usual one */ for (const d of [0, 32, 64, 96, 128, 160]) for (const [a, b] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { const u = X + a * d, v = Y + b * d; if (!to && u >= 4 && u + w <= innerWidth - 4 && v >= 60 && v + h <= innerHeight - 60 && !(x > u - 8 && x < u + w + 8 && y > v - 16 && y < v + h + 16) && !hard.some(q => u < q[1] && u + w > q[0] && v < q[3] && v + h > q[2])) to = [u, v]; }
  to = to || [X, Y]; e.style.transform = 'translate(' + Math.round(to[0]) + 'px,' + Math.round(to[1]) + 'px)'; clearTimeout(missT); missT = setTimeout(() => { e.hidden = true; }, 2000); }
/* a flag held back by its tower's range says so beside the flag, while the finger is out there and for a moment after */
let fallTold = 0, far = null; const farWord = t => { const n = V.num(s, t); return 'Too far for ' + (n ? NAME[t.type].toLowerCase() + ' ' + n : mine(t.type)); };
function reachFor(t, g, e, d) { const c = G.cellOf(g[0], g[1]); far = t && t.type !== 'drum' && Math.hypot(G.X(c) - G.X(t.c), G.Y(c) - G.Y(t.c)) > G.reachOf(s, t) + 1e-6 ? { t, d, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', until: d ? 0 : performance.now() + FAR, at: [t.mx, t.my], told: far && far.d === d && far.told } : null; }
const FAR = 2400, farNow = now => { if (far && far.d && far.d !== drag) { far.d = null; far.until = now + FAR; far.at = [far.t.mx, far.t.my]; } if (far && (armed >= 0 || !s.towers.includes(far.t) || !far.d && (now > far.until || far.t.mx !== far.at[0] || far.t.my !== far.at[1]))) far = null; return far; };
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; V.thaw(1000); canvas.style.cursor = ''; if (armed >= 0 && d.t) sel = V.sel = d.was; if (e.type === 'pointercancel') return;
  if (d.moved && d.t) { S.tap(); const first = !dragged; dragged = true; const t = s.towers.find(t => t.id === d.t); if (t) { /* the view may have moved since the last move */ const [g, want] = aimAt(t, e.clientX, e.clientY, d.off); G.moveMark(s, t.id, g[0], g[1]); reachFor(t, want, e, d); } if (d.dug && t && !G.buried(s, t) && !saw.freed) { saw.freed = 1; store.set({ saw }); } save(); if (first || s.wave > 3 || !t || !tell(t)) hint(); if (far && far.d === d) far.told = 0; /* the top line was just written over: say it again if there is no room by the flag */ return; }
  if (d.moved && armed < 0) { S.no(); say('Start on a flag, or on its tower.', 1800); later(1900); return; }
  if (d.moved) return; const g = d.g, x = Math.round(g[0]), y = Math.round(g[1]);
  if (armed >= 0) { const it = s.hand[armed], tower = it.kind === 'tower', near = siteNear(d.x, d.y, tower && e.pointerType !== 'mouse' ? WIDE : NEAR), c = it.kind !== 'land' && near >= 0 ? near : G.at(x, y);
    if (tower && near >= 0 && (d.pre !== near || siteNear(d.x, d.y) !== near)) return;      // the first tap only shows the reach
    if (!build(c)) { if (V.reach) look(-1); else S.no(); V.nudge = V.time; miss(d.x, d.y, V.sites && V.sites.length ? MISS[it.kind] : 'No free ridge yet', e.pointerType === 'mouse'); } return; }
  if (d.t) { const w = d.from === 'tower' ? s.towers.find(t => t.id === d.t) : s.towers.find(t => t.id === d.on); if (w) say(NAME[w.type] + '. ' + tells(w.type) + (prey(w.type).length ? ' ' + twice(prey(w.type).map(k => MANY[k])) + '.' : '') + (G.ups(w) ? ' Has ' + Object.keys(w.up).map(k => NAME[k].toLowerCase()).join(', ') + '.' : ''), 4500); if (w && setup2()) later(4600); if (d.from === 'tower' && d.was === d.t) { sel = V.sel = 0; } return; }
  if (sel && x >= -1 && y >= -1 && x <= G.W && y <= G.H) { const t = s.towers.find(t => t.id === sel); if (t && t.type !== 'drum') { const [to, want] = aimAt(t, d.x, d.y, [0, 0]); G.moveMark(s, sel, to[0], to[1]); reachFor(t, want, e, null); V.ghost = [t.mx, t.my, 0]; dragged = true; S.tap(); if (s.wave === 0) hint(); } } else { sel = V.sel = 0; } };
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && V.reach && !drag) look(-1); }); canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
for (const k of ['pointerdown', 'keydown']) addEventListener(k, touched, true);
for (const k of ['pointerdown', 'pointermove']) addEventListener(k, e => { const m = e.pointerType === 'mouse'; if (m !== mousey) { mousey = m; if (armed >= 0) hint(); } }, true);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'm') return $('mute').click(); if (mode !== 'play') return; if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (s.phase === 'ready') $('go').click(); else $('pause').click(); } else if (k === 'p') $('pause').click(); else if (k === 'f') $('speed').click(); else if ('123'.includes(k) && s.phase === 'cards') pick(+k - 1); else if (k === 'Escape') { arm(-1); sel = V.sel = 0; }
  else if (k === '[' || k === ']') { const T = s.towers.filter(t => t.type !== 'drum'); if (T.length) { const i = T.findIndex(t => t.id === sel); sel = V.sel = T[(i + (k === ']' ? 1 : T.length - 1) + T.length) % T.length].id; } } else if (k.startsWith('Arrow') && sel) { const t = s.towers.find(t => t.id === sel); if (t) { e.preventDefault(); G.moveMark(s, sel, t.mx + (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0), t.my + (k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0)); } } });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && s.phase === 'wave' && !paused) { paused = true; dock(); } prev = 0; });

/* ---- size and clock ---- */
let ins = null; const wantIns = () => { const w = innerWidth, h = innerHeight, low = h < 600, o = { t: w >= h ? low ? 50 : 62 : low ? 90 : 100, b: low ? 104 : h <= 720 ? 114 : 134, l: 4, r: 4 }; if (!$('cards').hidden) { if (w > h) { o.b = 20; if (w < 1100) o.r = $('cards').offsetWidth + 8; } else o.b = $('cards').offsetHeight + 6; } return o; };
function size() { ins = wantIns(); V.resize(innerWidth, innerHeight, ins, Math.min(2, devicePixelRatio || 1)); }
let wide = innerWidth; addEventListener('resize', () => { resize = true; if (innerWidth !== wide) { wide = innerWidth; centre(); } }); media.addEventListener && media.addEventListener('change', () => { V.reduced = media.matches; });
const want = ['bow', 'sling', 'hook', 'frost', 'kiln', 'drum', 'pebble', 'boulder', 'slime', 'moth', 'seed', 'mole', 'giant']; let resize = false, slowFrames = 0, quickFrames = 0;
/* one label on the field at a time, joined by a chalk line to the thing it is about. It never lies on a tower, a flag, a ridge or a giant's health: it moves further out, and with no clear spot it waits. Of the clear spots it takes the near one that covers least road */
const P = { tags: ['digs', 'bury', 'risk0', 'far'], spot: { id: '', key: '', x: 0, y: 0 }, is: '', short: '' };
/* when the road leaves several flags at once each gets a red label: the first uses risk0, the rest these. They keep off each other and each other's lines */
const MORE = []; const more = i => { while (MORE.length <= i) { const e = document.createElement('p'), L = document.createElement('i'), n = MORE.length + 1; e.id = 'risk' + n; e.className = 'tag risk'; L.className = 'lead'; L.id = 'leadr' + n; e.hidden = L.hidden = true; $('risk0').after(L, e); MORE.push({ e, L, spot: { id: '', key: '', x: 0, y: 0 }, is: '', short: '' }); } return MORE[i]; };
/* three spots or more: words and lines would cover the field, so a small red ! stands right by each flag, off towers, flags and numbers (a ridge may lie under it) and nearer to its own flag than to any other */
const BANG = []; function bangs(list) {
  while (BANG.length < list.length) { const e = document.createElement('p'); e.id = 'bang' + BANG.length; e.className = 'tag risk bang'; e.textContent = '!'; e.hidden = true; e.setAttribute('aria-hidden', 'true'); $('risk0').after(e); BANG.push({ e, at: -1, key: '' }); }
  BANG.forEach((b, i) => { if (b.e.hidden !== i >= list.length) b.e.hidden = i >= list.length; }); if (!list.length) return;
  const px = V.cellPx(), sb = $('say').getBoundingClientRect(), ridges = s.heft.reduce((n, h, c) => n + (!s.rock[c] && h >= G.RIDGE ? 1 : 0), 0), hard = V.solid(s).slice(ridges); if (sb.height) hard.push([sb.left, sb.right, sb.top, sb.bottom]);
  const boxOf = t => { const g = V.foot(s, t), q = V.spot(s, t), f = V.project(t.mx + q[0], t.my + q[1], g); return [f[0] - .25 * px, f[0] + .55 * px, V.project(t.mx + q[0], t.my + q[1], g + 1.3)[1], f[1] + .25 * px]; }, mid = b => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], all = s.towers.filter(t => t.type !== 'drum').map(t => [t, mid(boxOf(t))]);
  list.forEach((l, i) => { const b = BANG[i], w = b.e.offsetWidth, h = b.e.offsetHeight + 3, k = l.map(boxOf), o = [Math.min(...k.map(q => q[0])), Math.max(...k.map(q => q[1])), Math.min(...k.map(q => q[2])), Math.max(...k.map(q => q[3]))], m = mid(o), key = l.map(t => t.id + ':' + t.mx + ',' + t.my).join(); if (b.key !== key) { b.key = key; b.at = -1; }
    let bv = 1e9, bx = 0, by = 0, at = 0, n = 0; for (const d of [1.5, 4, 10, 18]) for (const [ux, uy] of [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [1, -.5], [-1, -.5], [1, 1], [-1, 1], [0, 1]]) { const c = n++, cx = m[0] + ux * ((o[1] - o[0]) / 2 + w / 2 + d) * (Math.abs(uy) === 1 ? .8 : 1), cy = m[1] + uy * ((o[3] - o[2]) / 2 + h / 2 + d), x = cx - w / 2, y = cy - h / 2;
      let v = c * .1 + d * .1 - (c === b.at ? 1 : 0); if (x < 4 || x + w > innerWidth - 4 || y < 60) v += 200; for (const q of hard) if (x - 1 < q[1] && x + w + 1 > q[0] && y - 1 < q[3] && y + h + 1 > q[2]) v += 20; const vy = cy - 1.5, own = Math.hypot(cx - m[0], vy - m[1]); if (all.some(([t, q]) => !l.includes(t) && Math.hypot(cx - q[0], vy - q[1]) < own * 1.2)) v += 15; if (v < bv) { bv = v; bx = x; by = y; at = c; } }
    b.at = at; b.e.style.transform = 'translate(' + Math.round(bx) + 'px,' + Math.round(by) + 'px)'; hard.push([bx, bx + w, by, by + h]); });
}
function pin(id, a, lift, slot, taken) {
  slot = slot || P; taken = taken || []; let spot = slot.spot;
  if (slot === P) for (const i of P.tags) if ($(i).hidden !== (i !== id)) $(i).hidden = i !== id; /* one that waits is shown for its size, then hidden again before the frame is drawn */
  const L = slot.L || $('lead'); if (!id) { L.hidden = true; spot.id = spot.key = ''; if (slot.e) slot.e.hidden = true; return; }
  const e = slot.e || $(id); e.hidden = false; const p = V.project(a[0], a[1], lift), w = e.offsetWidth, h = e.offsetHeight, cell = V.cellPx(), key = [id, s.ver, w, h, innerWidth, innerHeight, Math.round(cell), Math.round(p[0]), Math.round(p[1]), $('say').textContent, s.hand.length, s.towers.map(t => [t.c, t.mx, t.my])].join('|');
  /* the ground takes a moment to rise under a new ridge, so the spot is looked at again each frame */
  const hard = V.solid(s).concat(id === 'far' ? [far.touch ? [far.x - 24, far.x + 24, far.y - 24, far.y + 60] : [far.x - 8, far.x + 16, far.y - 8, far.y + 24]] : [], taken), hits = (b, x, y, m, dot) => x - m < b[1] && x + (dot ? 0 : w) + m > b[0] && y - m < b[3] && y + (dot ? 0 : h) + m > b[2];
  const on = (x, y) => hard.some(b => hits(b, x, y, 3));
  if (key !== spot.key || spot.none || on(p[0] + spot.x, p[1] + spot.y)) {
    const pts = [[p[0], p[1], 6, 9]]; for (const c of G.roadOf(s)) { const q = V.project(G.X(c), G.Y(c)); pts.push([q[0], q[1], 1, 4]); } for (let c = 0; c < G.N; c++) if (s.rock[c] === 1 && !s.towers.some(t => t.c === c)) { const q = V.project(G.X(c), G.Y(c)); pts.push([q[0], q[1], 8, cell * .5]); } /* a free mount is a place to build: keep off it if there is any other spot */
    const sb = $('say').getBoundingClientRect(), top = Math.max(64, sb.height && sb.right > innerWidth / 2 ? sb.bottom + 6 : 0), low = Math.min(...['hand', 'next', 'acts'].map(i => $(i)).filter(q => q.offsetHeight).map(q => q.getBoundingClientRect().top), innerHeight) - 6;
    let bv = 1e9, bx = 0, by = 0; for (const d of [.6, 1.1, 1.7, 2.4, 3.2, 4, 5, 6.2, 7.5]) for (const [ux, uy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
      const x = Math.max(6, Math.min(innerWidth - w - 6, p[0] + ux * (d * cell + w / 2) - w / 2)), y = p[1] + uy * (d * cell + h / 2) - h / 2; if (y < top || y + h > low || on(x, y)) continue;
      let v = d * .8 - (spot.id === id && Math.hypot(x - p[0] - spot.x, y - p[1] - spot.y) < 12 ? 1 : 0); for (const q of pts) if (q[0] > x - q[3] && q[0] < x + w + q[3] && q[1] > y - q[3] && q[1] < y + h + q[3]) v += q[2]; if (taken.length) { const ex = Math.max(x + 6, Math.min(x + w - 6, p[0])), ey = Math.max(y + 2, Math.min(y + h - 2, p[1])); for (let k = 1; k < 10; k++) if (taken.some(b => hits(b, p[0] + (ex - p[0]) * k / 10, p[1] + (ey - p[1]) * k / 10, 0, 1))) { v += 40; break; } } if (v < bv) { bv = v; bx = x - p[0]; by = y - p[1]; } }
    slot.spot = spot = { id, key, x: bx, y: by, none: bv === 1e9 }; }
  if (spot.none) { e.hidden = L.hidden = true; return null; }
  const x = Math.round(p[0] + spot.x), y = Math.round(p[1] + spot.y), dx = Math.max(x + 6, Math.min(x + w - 6, p[0])) - p[0], dy = Math.max(y + 2, Math.min(y + h - 2, p[1])) - p[1], n = Math.round(Math.hypot(dx, dy)), at = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) rotate(' + Math.atan2(dy, dx).toFixed(3) + 'rad)';
  e.style.transform = 'translate(' + x + 'px,' + y + 'px)'; L.hidden = n < 5; if (slot.is !== at + n) { slot.is = at + n; L.style.width = n + 'px'; L.style.transform = at; }
  const out = [[x, x + w, y, y + h + 3]]; for (let k = 0; k <= n; k += 10) { const lx = p[0] + dx * k / (n || 1), ly = p[1] + dy * k / (n || 1); out.push([lx - 3, lx + 3, ly - 3, ly + 3]); } return out;
}
function tick(now) {
  requestAnimationFrame(tick); let dt = prev ? (now - prev) / 1000 : .016; prev = now; if (dt > .25) dt = .05; const fdt = Math.min(dt, .1);
  if (window.__f && window.__f.still) return; if (resize) { resize = false; size(); }      // just before drawing, never after: setting the size clears the canvas
  if (V.reach && V.reach.ver !== s.ver) look(V.reach.c, V.reach.mouse);      // the land changed under the preview
  /* the first buried flag: the field waits up to six seconds, or while that flag is in hand, so the line beside it can be read */
  if (teach && (!G.buried(s, teach.t) || !s.towers.includes(teach.t))) teach = null; const held = teach && !V.digAt && (now < teach.until || drag && drag.t === teach.t.id);
  if (mode === 'play' && s.phase === 'wave' && !paused && !held && !(window.__f && window.__f.hold)) { if (!met) met = s.cr.some(o => s.towers.some(t => t.type !== 'drum' && Math.hypot(o.x - t.mx, o.y - t.my) < G.radiusOf(t) + .8)) || s.t > 14; watchLast(fdt); rush += ((hurry && hurry.fast ? FAST / speed - 1 : met && !drag && G.quiet(s) ? 1 : 0) - rush) * Math.min(1, fdt * 5); const slow = !V.reduced && (slowFor > 0 || s.falls && s.falls.some(f => f.t < .25)) ? .35 : s.falls && !V.reduced ? .55 : met ? 1 + rush : 1.8; const go = drag && drag.t ? Math.min(HELD, speed * slow) : speed * slow; slowFor -= dt * speed; acc += dt * go; V.simDt = dt * go; let n = 0; while (acc >= G.DT && n++ < 12) { const f = s.falls ? s.falls.length : 0; if (f) snap(); G.step(s); acc -= G.DT; if (s.phase !== 'wave' || f && (s.falls || []).length !== f) break; } if (n > 12) acc = 0; if (s.ev.length) drain(); } else { V.simDt = 0; if (s.falls && !paused) V.simDt = dt; }
  V.dragging = !!(drag && drag.t && drag.moved); recheck(); seen(); V.calm = s.phase === 'wave' && !paused && s.towers.filter(t => t.type !== 'drum').length > 3; V.dry = dry;
  V.title += ((mode === 'title' ? 1 : 0) - V.title) * Math.min(1, fdt * 3.4); if (V.title < .004) V.title = 0;
  for (const t of s.towers) { let m = marks.get(t.id); if (!m) marks.set(t.id, m = [t.mx, t.my]); const k = V.reduced ? 1 : Math.min(1, fdt * 16); m[0] += (t.mx - m[0]) * k; m[1] += (t.my - m[1]) * k; } if (V.ghost && (V.ghost[2] += fdt * 2.5) > 1) V.ghost = null;
  { const to = wantIns(), k = V.reduced ? 1 : Math.min(1, fdt * 9); for (const e in to) ins[e] += (to[e] - ins[e]) * k; V.inset(ins); const end = $('end'); V.homeTo = end.hidden ? 0 : 1; if (!end.hidden) V.homeB = innerHeight - end.offsetTop + 23; }
  V.frame(s, paused && s.phase === 'wave' ? 0.0001 : fdt * (s.phase === 'wave' ? Math.min(speed, 2) : 1), s.phase === 'wave' ? acc / G.DT : 1, s.phase === 'ready' ? G.waveDef(s.wave + 1) : []);
  { const on = mode === 'play' && V.title === 0 && $('miss').hidden && (s.phase === 'ready' || s.phase === 'wave'), n = s.phase === 'ready' ? s.wave + 1 : s.wave, still = !(drag && drag.moved), g = V.digAt, top = t => .6 + G.level(s, G.cellOf(t.mx, t.my)) * .5, put = (id, html) => { const e = $(id); if (e.dataset.is !== html) { e.dataset.is = html; e.innerHTML = html; } };
    const risk = on && s.phase === 'ready' && armed < 0 && still && risks.find(r => r.k !== 'dig'), rt = risk && s.towers.find(t => t.id === risk.id), u = on && still && (teach && G.buried(s, teach.t) ? teach.t : (offer.find(o => G.buried(s, o.t)) || {}).t || s.towers.find(t => G.buried(s, t)));
    /* beside a tower the line ends at the tip of the cloth, or it would run down the pole and hide the flag again */
    const mark = t => { const k = V.cover(s, t), q = k && V.spot(s, t); return k ? [[t.mx + q[0] + .8, t.my + q[1]], V.foot(s, t) + .8] : [[t.mx, t.my], top(t)]; };
    /* the flags nothing passes, those on one spot together. Setting up wave two only while the top line counts them; a tower about to be dug out is said first */
    const none = new Map(); if (on && still && !(s.phase === 'ready' && (risks.length && risks[0].k !== 'idle' || setup2() && $('say').textContent !== leftLine()))) for (const t of dry) { const k = t.mx + ',' + t.my; none.set(k, (none.get(k) || []).concat(t)); }
    const f = farNow(now), big = !!teach && u === teach.t && armed < 0 && s.phase === 'wave' && (now < teach.until || !none.size); let reds = 0, bang = [];
    /* what matters most speaks: a flag its tower can't reach far enough for, flags nothing passes, a tower about to be dug out, the first buried flag, a warning before Send, a buried flag. A buried flag whose ring still covers the road is coping: one small word */
    /* choosing a ridge they will dig through: said before it is built, over everything else */
    /* a tower being dug out in a wave: said over anything about flags */
    const falls = on && s.phase === 'wave' && s.towers.filter(t => s.cr.some(o => o.dig && o.n === t.c) || s.dug[t.c] > .5 && G.roadOf(s).includes(t.c)).sort((a, b) => s.dug[b.c] - s.dug[a.c])[0];
    const doom = on && V.reach && V.reach.falls && V.reach;
    if (doom) { const c = doom.c, nm = NAME[doom.t.type].toLowerCase(), a = [G.X(c), G.Y(c)], up = g && g[0] === a[0] && g[1] === a[1] ? g[2] : .6 + G.level(s, c) * .5; put('digs', 'They dig here, and the ' + nm + ' falls'); if (!pin('digs', a, up)) { put('digs', 'The ' + nm + ' falls here'); pin('digs', a, up); } }
    else if (on && f && !setup2()) { put('far', farWord(f.t)); pin('far', [f.t.mx, f.t.my], top(f.t)); if ($('far').hidden && !f.told) { f.told = 1; say(farWord(f.t) + '.', FAR); later(FAR + 100); } /* no clear spot: the top line says it */ }
    else if (on && f) { pin(''); if (!f.told) { f.told = 1; say(farWord(f.t) + '.', FAR); later(FAR + 100); } }
    else if (falls) { const c = falls.c, no = V.num(s, falls), w = NAME[falls.type] + (no ? ' ' + no : '') + ' falling'; put('digs', w); if (!pin('digs', [G.X(c), G.Y(c)], .6 + G.level(s, c) * .5) && fallTold !== falls.id) { fallTold = falls.id; say('Your ' + w.toLowerCase().replace(' falling', ' is falling.'), 3000); later(3100); } }
    else if (none.size > 2 && !big) { pin(''); bang = [...none.values()]; }
    else if (none.size && !big) { let taken = []; for (const l of none.values()) { const slot = reds ? more(reds - 1) : P, id = 'risk' + reds, t = l[0], m = mark(t), go = short => { put(id, l.length > 1 ? (short ? l.length + ' off the road' : 'Nothing passes these ' + l.length + ' flags') : short ? 'Off the road' : 'Nothing passes here'); return pin(id, m[0], m[1], slot, taken); }, key = landKey(t); let box = go(slot.short === key); if (!box && slot.short !== key) { /* no clear spot for the long words: the short ones may still fit */ slot.short = key; box = go(1); } if (box) taken = taken.concat(box); reds++; } }
    else if (on && setup2()) pin('');
    else if (on && g && (n <= 3 || s.phase === 'ready')) { const t = s.towers.find(q => G.roadOf(s).includes(q.c) && s.heft[q.c] >= G.RIDGE && !s.rock[q.c]); put('digs', t ? 'They dig here, and the ' + NAME[t.type].toLowerCase() + ' falls' : 'They dig here'); pin('digs', g, g[2]); }
    else if (u && (!g || n > 3) && (big || !rt)) { $('bury').classList.toggle('big', big); put('bury', !big ? 'Buried' : (teach.first ? '<b>Your first ridge.</b> It buried the flag, ' : '<b>This flag is buried.</b> ') + (dry.includes(u) ? (teach.first ? 'and nothing' : 'Nothing') + ' passes here now. ' : (teach.first ? 'so its' : 'Its') + ' tower ' + SLOW + '. ') + DOBIG[wayOut(u)]); const m = mark(u); pin('bury', m[0], m[1]); }
    else if (rt) { put('risk0', risk.k === 'idle' ? 'Nothing passes here' : 'A ridge here costs you the ' + NAME[risk.lostType].toLowerCase()); pin('risk0', [rt.mx, rt.my], top(rt)); }
    else pin('');
    for (let i = Math.max(0, reds - 1); i < MORE.length; i++) pin('', 0, 0, MORE[i]); bangs(bang);
    if (still) { const c = big && !$('bury').hidden; if (c !== carded) { carded = c; if (now >= sayLock || c) hint(); } }
    if (on && s.phase === 'wave' && g && !saw.warned && !carded && !$('say').textContent) { saw.warned = 1; store.set({ saw }); say(PICK, 5000); later(5100); }
    V.softTold = on && $('say').textContent.includes('turns blue'); }
  if (want.length && V.time > .05) { const k = want.shift(); try { PIC[k] = V.portrait(k, k in ICON ? 96 : 184, k === 'moth' ? .3 : .5, k === 'giant' ? 1 : 1.08); } catch (e) { console.error(e); } if (!want.length) dock(); }
  /* sharpness gives way before the frame rate does */
  if (!document.hidden && !want.length) { if (dt > .024) { slowFrames++; quickFrames = 0; } else { quickFrames++; if (quickFrames % 4 === 0) slowFrames = Math.max(0, slowFrames - 1); } if (slowFrames > 24 && V.quality > .5 && !V.fixed) { V.quality = Math.max(.5, V.quality - .12); slowFrames = 0; resize = true; } }
}
V.onStep = () => S.step(); fresh(urlSeed === undefined ? undefined : +urlSeed); V.newGround(s); size(); V.frame(s, .016, 1, []); setDay(true); dock(); top(); requestAnimationFrame(tick);
/* the letters of the title are drawn once the font is here */
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('80px "Bagel Fat One"'), document.fonts.load('600 16px Fredoka')]).then(() => { V.retitle(); resize = true; }, () => { /* the fallback letters stay */ });
window.__f = { get s() { return s; }, get offer() { return offer; }, V, G, marks, begin, set speed(v) { speed = v; }, get speed() { return speed; }, get rush() { return rush; }, get hurry() { return hurry; }, set day(v) { V.dayGoal = v; V.jump = 1; }, load(o) { store.set({ run: o }); begin(JSON.parse(JSON.stringify(o))); }, drain, dock };
})();
