// Every Bud, the pot: state, painting, buttons, sound. Rules come from engine.js, the picture from scene.js.
import * as S from './scene.js';
import * as Shelf from './shelf.js';
import * as Offer from './offer.js';
const E = window.Engine, levels = window.Levels, { key, unkey, DIRS } = E, $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const read = () => { try { return JSON.parse(localStorage.getItem('everybud-pot')) || {}; } catch (e) { return {}; } };
const save = Object.assign({ cards: {}, mute: false, done: {}, tapped: {} }, read());
const store = () => { try { localStorage.setItem('everybud-pot', JSON.stringify(save)); } catch (e) { /* private window */ } };
for (const o of [save.cards, save.won || {}]) if (o.reed && o.reed.A && o.reed.A.stems.length > 1) { if (save.done.reed) o.reed = { A: { stems: [[0, 0, 0]], buds: { '0,1': 'A' } } }; else delete o.reed; } // Reed allowed two stems once
for (const [id, max] of [['arms', 2], ['fork', 3]]) for (const o of [save.cards, save.won || {}]) if (o[id] && o[id].A && o[id].A.stems.length > max) { if (save.done[id]) { const a = levels.find((l) => l.id === id).solution.A; o[id] = { A: { stems: a.stems.map((s) => s.slice()), buds: Object.assign({}, a.buds) } }; } else delete o[id]; } // Clover and Elder gave one stem more until 30 December
const copy = (c) => ({ stems: c.stems.map((s) => s.slice()), buds: Object.assign({}, c.buds) }), flat = (o) => JSON.stringify(o);

let num = 7, canSkip = false, wonAt = 0, level, cards, tab, day, past, pen = null, changed = false, state = 'play', running = false, goals;
const locked = (c) => !!(level.locked && level.locked[c]);
const used = () => Object.keys(cards).filter((c) => !locked(c)).reduce((n, c) => n + cards[c].stems.length, 0);
const snapshot = () => Object.fromEntries(Object.keys(cards).map((c) => [c, copy(cards[c])]));
const sig = (d) => flat(Object.keys(d).map((c) => [c, d[c].stems, Object.entries(d[c].buds).sort()])); // the same drawing gives the same text, in whatever order its buds were set
const incoming = (card, k) => card.stems.findIndex((s) => key(...E.stemEnd(s)) === k);
const NONE = { segs: [], buds: [], blocked: [] };
// the pot of the day: painted stems that stay, its own place in the save, nothing of the fifteen levels is touched
// the last steps of the pots used last stay in the save, so Undo still works after a reload or a visit to the shelf
const KEEP = 12, POTS = 4, steps = () => { const p = save.past; return p && typeof p === 'object' && !Array.isArray(p) ? p : (save.past = {}); };
function keepSteps() { const p = steps(); delete p[level.id]; if (past.length && !goals.ok) p[level.id] = past.slice(-KEEP).map((d) => Object.fromEntries(Object.keys(d).filter((c) => !locked(c)).map((c) => [c, d[c]]))); for (const id of Object.keys(p).slice(0, -POTS)) delete p[id]; } // the pot used last stands last
function goodStep(d) { // a kept drawing as the game needs it, or null: damaged, or from before the puzzle was changed
  try { const out = {}; let n = 0; for (const c in cards) { if (locked(c)) { out[c] = copy(level.locked[c]); continue; }
    const card = out[c] = E.emptyCard(); for (const s of d[c].stems) { if (s.length !== 3 || !s.every(Number.isInteger) || !DIRS[s[2]] || !E.canAdd(card, ...s)) return null; card.stems.push(s.slice()); n++; }
    const on = E.nodes(card); card.buds = {}; for (const k in d[c].buds) { if (!(k in on) || !(d[c].buds[k] in cards)) return null; card.buds[k] = d[c].buds[k]; } }
    return n <= level.budget && (level.given || []).every((g) => out.A.stems.some((s) => flat(s) === flat(g))) ? out : null; } catch (e) { return null; } }
const keptSteps = () => { const l = steps()[level.id]; return Array.isArray(l) ? l.slice(-KEEP).map(goodStep).filter(Boolean) : []; };
const start = (c) => (level.start && level.start[c] ? copy(level.start[c]) : E.emptyCard()), given = (s) => (level.given || []).some((g) => flat(g) === flat(s));
const kept = () => { const d = save.days || (save.days = {}); return d[level.date] || (d[level.date] = {}); }, home = () => !!level.date || Shelf.last(level); // home: after the win the way leads to the shelf
const asStart = (c) => { const s = start(c), k = (x) => Object.keys(x.buds).sort().join(); return cards[c].stems.length === s.stems.length && (!level.date || k(cards[c]) === k(s)); };

function plantOn(d) { // the plant as it stands on day d
  const g = E.grow(level, cards), stone = new Set((level.stones || []).map((s) => key(...s))), have = new Set(g.segs.map((s) => key(s.q, s.r) + '|' + s.dir));
  const waits = {}; for (const day of g.history.slice(0, d)) for (const b of day) { const k = key(b.q, b.r); if (cards[b.c] && cards[b.c].stems.length && !(k in waits)) waits[k] = b.c; } // whose bud sat on a node before it split
  return { waits, open: d >= level.days, segs: g.segs.filter((s) => s.day <= d), buds: g.history[Math.min(d, g.history.length - 1)], days: level.days, blocked: g.blocked.filter((b) => b.day <= d && !have.has(key(b.q, b.r) + '|' + b.dir)).map((b) => (stone.has(key(...E.stemEnd([b.q, b.r, b.dir]))) ? b : Object.assign({ soil: true }, b))) }; } // stopped by a stone, or by the soil
const family = () => Hint.family(level, cards); // every stem of the plant, with the twig's stem that made it and the stem it grew from
function tapPlant(p) { // only shows, never edits: a tipped nest, or the stem in it, lights the way from the soil; any other stem lights the painted stem it copies; an empty drop shakes its head
  if (state !== 'play') return false; const hit = S.pick(...p); if (!hit) return false; if (hit.t === 'drop') { if (!calm.matches) S.shakeDrop(hit.k); return !calm.matches; }
  const all = family(), list = [], one = hit.t === 'stem' && !hit.nest; for (let s = hit.id ? all.get(hit.id) : [...all.values()].find((x) => x.k === hit.k); s; s = one ? null : s.up) list.unshift(s);
  if (list.length) { if (!one) tapped = list[list.length - 1].k; S.showWay(list, calm.matches); if (one ? !save.asked : !save.nested) { save[one ? 'asked' : 'nested'] = 1; store(); drawText(); } $('live').textContent = one ? `It copies stem ${list[0].i + 1} of the ${list[0].c === 'B' ? 'white' : two() ? 'pink' : 'painted'} twig` : 'The way to the nest is lit'; } return list.length > 0; }
const grow = (plant, mode, t0, step) => { const end = S.setPlant(plant, mode, t0, step); S.setRings(plant, mode); return end; };
const show = (d, mode, t0, step) => grow(plantOn(d), calm.matches ? 'now' : mode, t0, step);
const bare = () => grow(Object.assign({ days: level.days }, NONE), calm.matches ? 'now' : 'live');
const two = () => !!cards.B, spare = () => (tab === 'A' ? 'B' : 'A'); // the twig on the tile
let gilt = false; // the rim turns gold when the replay is over, together with the words that say so; before that it would give the win away
function paint() { S.kit.gold = gilt && !!goals && goals.ok && used() <= level.par && !hinted(); S.setHand(two() ? tab : ''); S.drawPot(cards[tab]); if (two()) S.drawCard(cards[spare()]); }

// the words under the name: what the level asks for, then its own line
const FIRST = () => ['Paint a stem on the pot.', (level.drops || []).length ? 'Fill the drops.' : goalText()[0]], result = (n, gold = golden(), h = hinted()) => [h ? `Solved with ${h === 1 ? 'a hint' : 'hints'}.` : n <= level.par ? `${n} stem${n === 1 ? '' : 's'}, the fewest possible.` : `Solved with ${n} stems. It can be done in ${level.par}.`].concat(level.date ? (level.last ? 'That was the last one.' : level.past ? [] : 'A new one tomorrow.') : gold && n <= level.par ? 'The pot gets a gold rim.' : []);
const earned = () => { const w = kept().won; return !!w && !hinted() && Object.values(w).reduce((n, c) => n + c.stems.length, 0) <= level.par; }; // won before in the fewest stems without a hint: that stays, whatever is tried afterwards
const hinted = () => (level.date && ((save.days || {})[level.date] || {}).hints) || 0; // presses on Hint, counted for the whole day: Clear and Again don't take them away
const golden = () => !level.date && (save.gold || []).includes(level.id); // the first three levels won with the fewest stems say what the gold rim is
const WHY = 'Tap the nest to see why.', teaches = () => level.id === 'arches' || (!!level.date && !save.nested), /* on a daily pot until a nest has been tapped once */ UNUSED = 'No white bud uses this twig yet.', SOIL = 'It grew into the soil.', EDGE = 'The pot ends here.', ASK = 'Tap a branch to see its stem.', GIFT = 'Dotted stems stay.', SPENT = 'All stems used. Tap a stem to remove it.';
const gift = () => !!level.date && (level.given || []).length > 0 && state === 'play' && used() === level.given.length; // a daily pot that comes with painted stems says so until the first own one
const asking = () => level.id === 'fork' && !save.asked && state === 'play' && used() > 0; // said on Elder, which has no line of its own, until a branch has been tapped once
// all stems used and not solved: said by itself until the player has taken a stem back once, afterwards only when a stroke is refused. Never on a level whose own line names another tap (Horsetail, Dogwood), nor where the line about the nest stands
const spends = () => level.budget > 1 && !level.hint, tells = () => spends() || level.id === 'dogwood', /* a stroke too many is answered on Dogwood too: a player drew there and was told nothing */ spent = () => spends() && !level.date && !save.cut && state === 'play' && !goals.ok && used() >= level.budget && !(teaches() && S.nests().some((g) => g.on));
// both twigs are the player's, the white one has stems, and no bud of the pink one is white: nothing the player paints on it can show
const unused = () => two() && !locked('A') && !locked('B') && cards.B.stems.length > 0 && !Object.values(cards.A.buds).includes('B');
function goalText(why, say) { const has = (k) => (level[k] || []).length, own = say || (level.id === 'reed' ? '' : level.text); // Reed's own line only repeats the goal
  return [[has('drops') && 'Fill every drop.', has('blooms') && 'End a bud on every ring.', has('nests') && `Spare the nest${has('nests') > 1 ? 's' : ''}.`].filter(Boolean).join(' '), own, why && WHY].filter(Boolean); }
const RINGS = 'End a bud on every ring.', bar = (rows) => rows.map((r) => (r === goalText()[0] || r === SHORT() ? ((level.blooms || []).length ? RINGS : '') : r)).filter(Boolean), seen = (sets) => sets.map(bar); // the bar shows the goals as pictures and numbers, so the board carries only the tip. A ring still needs its sentence
const SHORT = () => [(level.drops || []).length && 'Fill drops', (level.blooms || []).length && 'end on rings', (level.nests || []).length && 'spare nests'].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) + '.';
function drawText() {
  const n = used(), won = state === 'won', tip = note || (gift() ? GIFT : spent() ? SPENT : ''), why = teaches() && !(level.date && tip) && S.nests().some((g) => g.on); let rows = won ? result(n) : !n && !save.painted && !note ? FIRST() : goalText(why, tip || (unused() && UNUSED) || (asking() && ASK)); const most = innerHeight < 700 ? 2 : 3; if ((tip || (why && level.date)) && rows.length > 1 && S.rowsFor(bar(rows)) > most) { rows[0] = !note && tip !== SPENT && (level.blooms || []).length ? '' : SHORT(); if (!rows[0]) rows = goalText(why); /* a ring needs its whole sentence: the daily pot may be where a player meets the first one */ else if (S.rowsFor(bar(rows)) > most) rows = note ? [note] : why ? [WHY] : tip === SPENT ? [SPENT] : goalText(false); } // the goals in fewer words; where that is still too long, a hint stands by itself
  S.setLine(won ? rows : bar(rows), won, S.nests().some((g) => g.on)); $('goal').textContent = rows.join(' ');
  S.setCount(n, level.budget); }
function drawTiles() {
  for (let d = 0; d <= level.days; d++) { S.mark('day' + d, d === day); if (btn['day' + d]) btn['day' + d].setAttribute('aria-pressed', d === day); }
  const c = Object.keys(cards).every((k) => locked(k) || asStart(k)); S.mark('undo', false, !past.length); S.mark('clear', false, c); btn.undo.disabled = !past.length; btn.clear.disabled = c;
  const won = state !== 'play', none = !won && !used() && !level.date; S.setRow(none ? 0 : 1, calm.matches ? 0 : 0.3); // the days say nothing before there is a stem; on a daily pot they say how many days it grows
  for (const k in btn) btn[k].hidden = k === 'again' || k === 'next' ? state !== 'won' : k === 'skip' ? !(state === 'show' && canSkip) : k === 'sound' || k === 'shelf' ? false : k === 'play' ? none : /^day/.test(k) ? won || none : won; }

// ---------- editing: the same rules as the flat game ----------
function addStem(from, dir) {
  const card = cards[tab], k = key(...from), ek = key(...E.stemEnd([...from, dir]));
  if (!E.canAdd(card, from[0], from[1], dir)) return false;
  const own = Object.keys(pen.was).length > 0, one = level.budget === 1; // own: this stroke has painted a stem already
  if (one && !goals.ok && k === '0,0') { card.stems = []; card.buds = {}; } // with a single stem another stroke from the bud takes the old one's place
  if (used() >= level.budget) { if (!pen.no && !goals.ok && !(one && own)) { // a pen that only travels on after its one stem, or after the answer, is not told off
    pen.no = true; S.shakeCount(); if (tells() && !note) { note = SPENT; drawText(); } $('live').textContent = tells() ? SPENT : 'No stems left'; } return false; }
  pen.was[ek] = card.buds[k]; if (!calm.matches) S.tick();
  card.stems.push([from[0], from[1], dir]); card.buds[ek] = card.buds[k] || tab; delete card.buds[k];
  save.painted = true; edited(); if (own && !calm.matches) S.popJoint(from); return true; } // each stem of a long stroke is counted by itself, and the joint between two of them pops
function cutStem(k) { // remove the stem that ends at k and all that grew from it; its bud slides back down
  const card = cards[tab], i = incoming(card, k); if (i < 0 || given(card.stems[i])) return;
  const gone = new Set([k]), pk = key(card.stems[i][0], card.stems[i][1]), was = pen && k in pen.was;
  const keep = card.stems.filter((s) => { const e = key(...E.stemEnd(s)); if (gone.has(key(s[0], s[1]))) gone.add(e); return !gone.has(e); });
  let bud; if (was) bud = pen.was[k]; else for (const g of gone) if (card.buds[g]) { bud = card.buds[g]; break; }
  card.stems = keep; gone.forEach((g) => delete card.buds[g]);
  if (bud && pk !== '0,0' && !card.stems.some((s) => key(s[0], s[1]) === pk) && !card.buds[pk]) card.buds[pk] = bud;
  edited(); }
function toggleBud(k) { const card = cards[tab], c = card.buds[k], next = !c ? 'A' : c === 'A' && cards.B ? 'B' : null; if (next) card.buds[k] = next; else delete card.buds[k]; if (!level.date && !save.tapped[level.id]) { save.tapped[level.id] = 1; store(); } edited(); }

let had = 0; // stems on the pot before this edit
function edited() {
  const c0 = performance.now(); changed = true; asks = more = 0; tapped = null; note = ''; mark = null; S.flash(null); S.endWay(); stopPlay(); if (sent || !day) day = level.days; sent = false; // a day the hint had set goes with its words
  if (goals && !goals.ok && had >= level.budget && used() < had) save.cut = 1; had = used(); // a stem was taken back from a full pot: nothing left to explain
  if (pen) { const now = sig(cards), i = pen.way.findIndex((d) => sig(d) === now); if (i < 0) pen.way.push(snapshot()); else pen.way.length = i + 1; } // drawing back takes the step back too
  goals = E.check(level, cards); gilt = false; S.hush(); S.setBloom(0, 0.2); paint();
  if (goals.ok) { day = level.days; if (calm.matches) bare(); else { S.setFold(1, 0.6); S.levelNests(0.6); } } else { S.setFold(0, 0.15); show(day); } // solved: the plant goes back into the soil, so the answer never shows before its replay
  drawText(); drawTiles(); Pot.edits.push(performance.now() - c0); }
function settle(before, way = [before, cards]) { // way: every drawing a stroke went through; Undo gives them back one stem at a time
  if (!changed) return; changed = false;
  if (before && sig(before) !== sig(cards)) past.push(...way.slice(0, -1)); if (past.length > 200) past.splice(0, past.length - 200);
  { const mine = Object.fromEntries(Object.keys(cards).filter((c) => !locked(c)).map((c) => [c, cards[c]])); if (level.date) kept().cards = mine; else save.cards[level.id] = mine; } keepSteps(); store(); drawTiles();
  $('live').textContent = goals.ok ? 'Solved' : `${(level.drops || []).length - goals.missedDrops.length} of ${(level.drops || []).length} drops` + (goals.hitNests.length ? ', a nest is touched' : '') + (unused() ? '. ' + UNUSED : '') + (spent() ? '. ' + SPENT : '');
  if (!goals.ok && level.id === 'arch' && !save.soil && plantOn(level.days).blocked.some((b) => b.soil)) { save.soil = 1; store(); note = SOIL; drawText(); $('live').textContent += '. ' + SOIL; } // said once, on Bent Grass, where it happens first
  if (!goals.ok && tab === 'B') pinkBuds();
  if (goals.ok) win(); }

// ---------- winning ----------
const STEP = 0.78;
function win() {
  if (!level.date) { save.done[level.id] = 1; const g = save.gold || (save.gold = []); if (used() <= level.par && g.length < 3 && !g.includes(level.id)) g.push(level.id); } Shelf.keep(level, cards); store();
  S.frameWin(plantOn(level.days).segs, result(used()), true); // before the picture starts to move
  state = 'show'; canSkip = false; S.setDone(0, 0.2); S.hush(true); S.setBloom(0, 0.5); drawTiles();
  if (calm.matches) return finish();
  S.setZoom(1, 1.25); S.setLight(-1, 0.9); S.setFold(1, 0.6); S.showLine(0, 0.4);
  S.later(0.62, () => grow(Object.assign({ days: level.days }, NONE), 'now')); // folded away: now it can go for good
  S.later(1.5, () => { canSkip = true; S.setSkip(1); drawTiles(); });
  S.later(0.95, () => { S.setFold(0, 0); S.setLight(0, level.days * STEP + 1.6);
    const end = grow(plantOn(level.days), 'show', S.now() + 0.1, STEP) - S.now();
    S.setBloom(1, 1.5, end - 0.25); S.later(end - 0.25, () => sound('open')); S.later(end + 0.9, ended); });
}
let byKey = false; addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
function ended() { const wait = canSkip ? 0.15 : 0; state = 'won'; canSkip = false; wonAt = performance.now(); if (!gilt) { gilt = true; paint(); if (S.kit.gold) S.squash(0.7); } S.setSkip(0, 0.15); S.setDone(1, calm.matches ? 0 : 0.35, wait); drawText(); S.showLine(1, calm.matches ? 0 : 0.3); drawTiles(); if (byKey) (btn.next || btn.again).focus({ preventScroll: true }); }
function finish() { S.hush(true); S.setFold(0, 0); S.setZoom(1, calm.matches ? 0 : 0.3); S.setLight(0, calm.matches ? 0 : 0.3); grow(plantOn(level.days), 'now'); S.setBloom(1, 0.2); ended(); }
function again() { if (performance.now() - wonAt < 600 || !S.againUp()) return; S.hush(true); // a second tap on Skip must not start over
  past = []; for (const c in cards) if (!locked(c)) cards[c] = start(c); state = 'play'; S.setDone(0, 0.2); S.setZoom(0, calm.matches ? 0 : 0.8); S.setLight(0, 0); edited(); settle(null); }

function next() { if (performance.now() - wonAt < 600 || !S.againUp()) return; if (home()) return Shelf.go(); const h = new URLSearchParams(location.hash.slice(1)); h.set('level', num + 1); location.hash = h; } // opens through hashchange, so Back works too
function pinkBuds() { if (state === 'play' && unused() && !calm.matches) { if (tab === 'B') S.wiggleCard(); else S.wiggle(...Object.keys(cards.A.buds).map(unkey)); } } // the buds that could be white shake their heads, on the tile or on the pot
function swap() { // the tile with the second twig
  if (state !== 'play') return;
  if (!two() || locked(spare())) { if (calm.matches) return; S.shakeCard(); return S.wiggle(...Object.keys(cards[tab].buds).filter((k) => cards[tab].buds[k] === spare()).map(unkey)); }
  tab = spare(); S.unghost(); S.swapTwigs(cards[tab], cards[spare()], tab, calm.matches); nameCard(); $('live').textContent = `The ${tab === 'A' ? 'pink' : 'white'} twig is on the pot` + (unused() ? '. ' + UNUSED : ''); if (unused()) S.later(0.4, pinkBuds); }
const nameCard = () => { if (btn.card) btn.card.setAttribute('aria-label', `${tab === 'A' ? 'White' : 'Pink'} twig` + (locked(spare()) ? ', fixed' : ', put it on the pot')); };

// ---------- the hint, only on the pot of the day ----------
let sent = false, mark = null, more = 0; // sent: the hint has set the day on screen, because its words name it; mark: what the second press points at, as S.flash takes it; more: presses since the hint has said its last
let tapped = null; // the tipped nest whose way a tap has lit at this same drawing: the first press on Hint doesn't say that again
let asks = 0, note = ''; // hints given at this same drawing (1 why, 2 where, 3 the step itself); the line that says what the last one did
const SAY = { way: 'This way leads to the nest.', start: 'It takes another first stem.', ring: 'No bud ends on this ring yet.', out: 'Tap this stem away.', joint: 'The next stem starts here.', off: 'Look at this bud.', on: 'A bud belongs here.', last: 'The last one is yours.', lastSwap: 'The last swap is yours.', lastStem: 'One stem is missing.', lastBud: 'One bud is missing.', lastOff: 'One bud is too many.', myOut: 'Your turn: tap the pale stem.', myStem: 'Your turn: try a stem yourself.', myBud: 'Your turn: tap the bud.', myOn: 'Your turn: put the bud there.',
  stem: 'The next stem is painted.', swap: 'A new stem in its place.', swap2: 'New stems in its place.', gone: 'That stem is gone.', put: 'The joint has a bud now.', took: 'That bud is gone.', stays: 'This stem stays.' };
const STILL = { drop: 'This drop is still empty.', bloom: 'This ring still has no bud.', nest: 'A stem still hits this nest.' }; // the presses after the last one, one goal each
const MANY = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], room = (w, c) => (!c ? `${MANY[w]} stems are gone.` : w > 2 ? `${MANY[w]} stems went for ${c > 1 ? 'these' : 'this one'}.` : `Two stems made room for ${c > 1 ? 'these' : 'this one'}.`), head = (w, c) => (w > 1 ? MANY[w] + ' went' : c ? 'Painted' : 'Done'), tips = (w, c = 1) => `${head(w, c)}. A nest tips for now.`,
  dry = (n, w, c = 1) => `${head(w, c)}. ${n > 1 ? MANY[n] + ' drops are' : 'A drop is'} empty again.`, both = (n, w, c = 1) => `${head(w, c)}. It costs a nest and ${n > 1 ? MANY[n].toLowerCase() + ' drops' : 'a drop'}.`; // what a step costs
const TIMES = ['', '', 'twice'], takes = (n) => `This stem, ${TIMES[n] || n + ' times'}, leads to the nest.`, lands = (d) => `Day ${d}: this stem hits the nest.`, LEADS = 'This stem leads to the nest.', fills = (d) => `Buds copy your twig. Aim for day ${d}.`, FAR = { stem: 'A stem is missing.', swap: 'Swap a stem.', bud: 'A bud is missing.' }, along = (k) => (k === 'late' ? 'This branch is too slow.' : `Branch on its way. ${FAR[k]}`) /* about the branch, never about its stems: a lit stem can be one that isn't in the answer. Too slow: its next stem would come after the last day */, APART = 'The nest comes later.';
const why = (s) => (s.goal === 'nest' ? (s.times > 1 ? takes(s.times) : s.lands ? lands(s.day) : LEADS) : s.goal !== 'drop' ? SAY[s.goal] : s.far === 'start' ? SAY.start : s.far === 'empty' ? fills(s.day) : along(s.far === 'stem' && used() >= level.budget ? (lacks(s) ? 'swap' : 'bud') : s.far)), // every stem is on the pot: none can be added
  lacks = (s) => level.all[s.answer].stems.some((x) => !cards.A.stems.some((y) => flat(x) === flat(y))); // a stem of the answer isn't on the pot. If all are, what keeps the branch from the drop is a bud
const names = (s) => (s.goal === 'nest' ? s.lands : s.goal === 'drop' && s.far !== 'start' && s.far !== 'empty') && s.day; // the day a first press speaks of, also where the words don't say it: the plant is shown at it, so the lit branch ends where the plant does. On an empty pot there is no plant and no row of days
const where = (s) => (s.apart ? APART + ' ' : '') + (s.stem ? SAY.out : s.last ? (s.joint ? SAY.lastStem : s.to ? SAY.lastBud : SAY.lastOff) : s.joint ? SAY.joint : s.to ? SAY.on : SAY.off), mine = (s) => (s.kind === 'swap' ? SAY.myOut : s.kind === 'stem' ? SAY.myStem : s.to ? SAY.myOn : SAY.myBud); // mine: said instead of a step until the player has made a move
function told(s) { const w = (s.went || []).length, c = s.kind === 'stem' ? 1 : (s.came || []).length; const n = s.dry.length; if (s.tips.length) return n ? both(n, w, c) : tips(w, c); if (n) return dry(n, w, c); // a step that makes something worse says so
  return s.kind === 'stem' ? SAY.stem : s.kind === 'bud' ? (s.to ? SAY.put : SAY.took) : w > 1 ? room(w, c) : c > 1 ? SAY.swap2 : c ? SAY.swap : SAY.gone; }
const notes = () => { const D = Array.from({ length: level.days }, (_, i) => i + 1), N = (level.nests || []).length, W = [1, 2, 3]; // every line a hint can say, so the words always have their place
  return [...Object.values(SAY), ...Object.values(STILL), room(2, 1), room(3, 1), ...D.map(fills), ...[...Object.keys(FAR), 'late'].map(along), ...[1, 2].flatMap((n) => W.map((w) => dry(n, w))),
    ...(N ? [...W.map((w) => tips(w)), ...W.flatMap((w) => [both(1, w), both(2, w)]), ...D.map(lands), LEADS, takes(2), takes(3), ...[SAY.out, SAY.joint, SAY.on, SAY.off].map((s) => APART + ' ' + s)] : [])]; }
function hint() {
  if (state !== 'play') return; let s = Hint.next(level, cards, asks); const c = calm.matches, k = kept(); if (!s || s.kind === 'done') return;
  if (!asks && tapped && (s.goal === 'nest' || s.goal === 'way') && key(...s.at) === tapped) s = Hint.next(level, cards, asks = 1); // the tap has shown the way to this nest already: straight to the second press, counted as one
  if (s.cards && k.turn) return still(mine(s)); // no second step before a move of the player's own; the mark of the second press stays
  if (asks < 3 && !earned()) k.hints = hinted() + 1; // the last one said again doesn't count again
  if (s.cards) { const b = snapshot(); for (const x in s.cards) if (!locked(x)) cards[x] = copy(s.cards[x]); k.turn = 1; day = level.days; edited(); note = told(s); drawText(); settle(b); if (state === 'play') $('live').textContent = `${note} ${$('live').textContent}`; return; }
  asks++; store(); if (s.kind === 'last') return still(s.stem && s.joint ? SAY.lastSwap : SAY.last); S.flash(null); S.endWay(); S.unghost(); const to = (s.kind === 'why' && names(s)) || level.days; if (running || day !== to) setDay(to); sent = to !== level.days; // it speaks of the whole plant, or of the day it names
  if (s.kind === 'why') { if (s.goal === 'ring' || s.goal === 'drop') { S.flash(s.goal === 'ring' ? 'bloom' : 'drop', s.at, c); if (s.goal === 'drop' && !c) S.shakeDrop(E.key(...s.at)); } if (s.way && s.way.length) S.showWay(s.way, c, true); }
  else { mark = s.stem ? ['stem', s.stem, c] : s.last ? null /* the last move is the player's to find */ : s.bud ? [s.to ? 'on' : 'off', s.bud, c || !s.to] : ['joint', s.joint, c]; if (mark) S.flash(...mark); if (s.bud && !s.last && !s.to && !c) S.wiggle(s.bud); }
  note = s.kind === 'why' ? why(s) : where(s); drawText(); $('live').textContent = note; }
function still(line) { // the hint has said its last: that line, then with every press a goal that is still open, one after the other, and the line again. What the second press marked stays, nothing more is given away
  const open = Hint.open(level, cards), n = more++ % (open.length + 1), g = open[n - 1], c = calm.matches; if (running || day !== level.days) setDay(level.days); sent = false; S.flash(null); S.endWay(); S.unghost();
  if (mark) S.flash(...mark, g ? [[g.goal, g.at]] : []); else if (g) S.flash(g.goal, g.at, c); if (g && g.goal === 'drop' && !c) S.shakeDrop(key(...g.at));
  note = g ? STILL[g.goal] : line; drawText(); $('live').textContent = note; }
function onPale(p, on) { // a tap that means the stem the hint has turned pale: 20 px to either side, on its bud too, but not where another stem is as near. Its joints keep their own taps
  const f = S.flashing(), list = cards[tab].stems, s = f && list.find((x) => f.all.includes('stem ' + x)); if (!s) return null; const e = E.stemEnd(s), tip = !list.some((x) => key(x[0], x[1]) === key(...e)); if (tip && on.joint && key(...on.joint) === key(...e)) return s;
  const off = (x) => { const a = px(x[0], x[1]), b = px(...E.stemEnd(x)), t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / far(a, b) ** 2, u = Math.max(0, Math.min(1, t)); return { t, d: far(p, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]) }; }, me = off(s);
  return me.d <= 20 && me.t > 0.25 && (tip || me.t < 0.75) && list.every((x) => x === s || off(x).d > me.d) ? s : null; }
function stays(s) { note = SAY.stays; asks = more = 0; tapped = null; mark = null; S.endWay(); S.flash(calm.matches ? null : 'jolt', s); drawText(); $('live').textContent = note; return true; } // a tap on a stem that was painted before
let nudge = 0; function hintTap() { // until a bud was tapped once on this level, the one to tap wiggles by itself
  clearInterval(nudge); const h = level.hint && level.hint.tap; if (!h || save.tapped[level.id]) return;
  nudge = setInterval(() => { if (save.tapped[level.id]) return clearInterval(nudge); if (state === 'play' && !pen && !running && !calm.matches && !document.hidden && !S.gone() && cards[tab].buds[key(...h)]) S.wiggle(h); }, 4000); }

function stopPlay() { if (running) { running = false; S.hush(true); } }
function playDays() { sent = !used(); // a day chosen on an empty pot doesn't stay for the first stem
  if (state === 'won') { if (calm.matches) return; return win(); }
  if (state === 'show') return;
  if (calm.matches) return setDay(level.days);
  stopPlay(); running = true; day = 0; show(0); drawTiles(); const step = 0.85;
  for (let d = 1; d <= level.days; d++) S.later(0.45 + (d - 1) * step, () => { day = d; show(d); drawTiles(); if (d === level.days) running = false; }); }
function setDay(d) { sent = !used(); stopPlay(); S.hush(true); day = d; show(d); drawTiles(); }

// ---------- painting on the pot ----------
const canvas = $('c'), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), px = (q, r) => S.potPoint(q, r);
const closest = (p, list) => { let n = null, d = 1e9; for (const m of list) { const t = far(p, px(...m)); if (t < d) { d = t; n = m; } } return { n, d }; };
const joints = () => Object.keys(E.nodes(cards[tab])).map(unkey);
function stemAt(p, edge = 0.27) { let hit = -1, d = 16; cards[tab].stems.forEach((s, i) => { const a = px(s[0], s[1]), b = px(...E.stemEnd(s)), L = far(a, b) ** 2, t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L; if (t < edge || t > 1 - edge) return; const e = far(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (e < d) { d = e; hit = i; } }); return hit; }
function faceAt(p) { // the flower stands beyond its joint, the way its stem goes: a tap on its tip means the bud, where no stem is
  const s = S.step(), card = cards[tab]; let hit = null, d = s * 0.36; for (const n of joints()) { const k = key(...n), i = incoming(card, k); if (!card.buds[k] || i < 0) continue;
    const a = px(card.stems[i][0], card.stems[i][1]), b = px(...n), L = far(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [p[0] - b[0], p[1] - b[1]], up = v[0] * u[0] + v[1] * u[1], side = Math.abs(v[0] * u[1] - v[1] * u[0]); if (up > 0 && up < s * 0.74 && side < d) { d = side; hit = n; } }
  return hit; }
function startAt(p) { const all = joints(), c = closest(p, all), s = S.step(); if (c.d <= Math.max(24, s * 0.5)) return c.n; const o = px(...closest(p, S.dots).n); return closest(p, all.filter((n) => far(px(...n), o) < s * 1.05)).n; }
let poked = null; // a touch beside the pot; it means something only if it goes up where it came down
// Until a twig is painted, a stroke counts from the bud wherever the finger comes down, also on the wall: off is the way from the finger to the bud.
let idleAt = 0; const rest = (s = 2) => { idleAt = S.now() + s; }, blank = () => !cards[tab].stems.length && !locked(tab);
function hello() { if (!calm.matches) { S.wiggle([0, 0]); S.nod(); } S.ghostStroke(calm.matches); rest(6); return true; } // the painted bud and the one in the soil are the same bud
setInterval(() => { if (!S.stats.first) return rest(); if (!level || save.painted || state !== 'play' || pen || document.hidden || S.gone() || !blank() || S.now() < idleAt || performance.now() - S.stats.first < 1700) return; rest(6); S.ghostStroke(calm.matches); }, 250); // a new player who waits is shown the stroke
function down(e) {
  wake(); rest(); if (pen || S.gone() || state !== 'play' || (e.pointerType === 'mouse' && e.button)) return;
  const real = [e.clientX, e.clientY], on = S.onPot(...real), free = blank(); poked = on ? null : { id: e.pointerId, p: real }; if (!on && !free) return;
  e.preventDefault(); S.unghost(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
  const c = closest(real, joints()), bud = px(0, 0), off = free && (!on || far(real, bud) > Math.max(24, S.step() * 0.5)) ? [bud[0] - real[0], bud[1] - real[1]] : [0, 0], p = [real[0] + off[0], real[1] + off[1]];
  const mid = stemAt(p, 0.32); // the middle of a stem is the stem, although on a phone the circles round its two joints nearly meet there
  pen = { id: e.pointerId, real, off, start: p, at: p, cur: free ? [0, 0] : startAt(p), on: mid >= 0 ? { stem: mid } : c.d <= Math.max(22, S.step() * 0.42) ? { joint: c.n } : stemAt(p) < 0 && faceAt(real) ? { joint: faceAt(real) } : { stem: stemAt(p) }, moved: false, was: {}, before: snapshot(), way: [snapshot()], t: performance.now() }; warm(p); }
// a stem is only taken back by a finger that really was on its tip
const warm = (p) => { if (pen.cur && far(p, px(...pen.cur)) <= S.step() * 0.35) pen.hot = key(...pen.cur); };
function move(e) {
  if (!pen || e.pointerId !== pen.id) return; e.preventDefault(); if (S.gone()) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [], from = pen.at;
  for (const v of list.length ? list : [e]) { const p = [v.clientX + pen.off[0], v.clientY + pen.off[1]], a = pen.at, n = Math.max(1, Math.ceil(far(p, a) / 6)); for (let i = 1; i <= n; i++) drag([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]); pen.at = p; }
  const t = performance.now(); brushSound(far(from, pen.at) / Math.max(8, t - pen.t)); pen.t = t; rubber(); }
function rubber() { // the wet line, from the joint to the finger
  if (!pen || !pen.cur || locked(tab) || (used() >= level.budget && (level.budget > 1 || goals.ok || key(...pen.cur) !== '0,0'))) { S.aimAt(null); return S.wetLine(0, 0, null); }
  const a = px(...pen.cur), d = far(pen.at, a), s = S.step(); S.aimAt(d > s * 0.2 ? ahead() : null, calm.matches); if (d < 1.5) return S.wetLine(0, 0, null);
  const f = d > s * 0.9 ? s * 0.9 / d : 1; S.wetLine(...pen.cur, S.toPot(a[0] + (pen.at[0] - a[0]) * f, a[1] + (pen.at[1] - a[1]) * f)); }
// Where a stroke is going, until its first stem: the free dot that lies in the finger's direction. A finger often comes down above the joint, on the flower's face; from there a slanted stroke brushes the dot straight above, which must not take the stem.
function lean(p) { if (pen.went || !pen.cur) return null; const a = px(...pen.cur), v = [p[0] - pen.start[0], p[1] - pen.start[1]]; if (far(pen.start, a) > S.step() * 0.7 || Math.hypot(...v) < 9) return null;
  const j = toward(v, a), n = [pen.cur[0] + DIRS[j][0], pen.cur[1] + DIRS[j][1]]; return !(key(...n) in E.nodes(cards[tab])) && S.dots.some((d) => d[0] === n[0] && d[1] === n[1]) ? { dir: j, n } : null; }
function toward(v, a) { let j = 0, m = -1e9; DIRS.forEach((w, i) => { const b = px(pen.cur[0] + w[0], pen.cur[1] + w[1]), t = (v[0] * (b[0] - a[0]) + v[1] * (b[1] - a[1])) / far(a, b); if (t > m) { m = t; j = i; } }); return j; }
function lastLean() { // the finger is lifted before it reached a dot: the stem it was heading for is painted if the place where it ends says the same
  const p = pen.at, m = lean(p), s = S.step(); if (!m || far(p, pen.start) < s * 0.5 || far(p, px(...m.n)) > s * 0.75) return; const a = px(...pen.cur); if (toward([p[0] - a[0], p[1] - a[1]], a) === m.dir) hop(m.dir, p); }
function ahead() { const m = pen.held && lean(pen.at); if (m) return m.n; const [q, r] = pen.cur, n = closest(pen.at, DIRS.map((v) => [q + v[0], r + v[1]])).n; return !(key(...n) in E.nodes(cards[tab])) && S.dots.some((d) => d[0] === n[0] && d[1] === n[1]) ? n : null; }
function drag(p) {
  if (!pen.moved && far(p, pen.start) > 9) pen.moved = true;
  if (!pen.moved || !pen.cur || locked(tab)) return;
  warm(p); edge(p); const c = closest(p, S.dots); if (c.d > S.step() * 0.44) return;
  const m = lean(p), by = m && DIRS.some((v) => pen.cur[0] + v[0] === c.n[0] && pen.cur[1] + v[1] === c.n[1]); // by: the dot is a neighbour of the joint
  if (by && key(...c.n) !== key(...m.n) && !(key(...c.n) in E.nodes(cards[tab])) && c.d > S.step() * 0.25) { pen.held = true; return; }
  if (m && !by && key(...c.n) !== key(...pen.cur) && far(px(...c.n), px(...m.n)) < S.step() * 1.2 && !hop(m.dir, p)) return;
  for (let i = 0; i < 4 && key(...c.n) !== key(...pen.cur); i++) { const goal = px(...c.n); let dir = 0, d = 1e9; DIRS.forEach((v, j) => { const t = far(goal, px(pen.cur[0] + v[0], pen.cur[1] + v[1])); if (t < d) { d = t; dir = j; } }); if (!hop(dir, p)) return; } }
function edge(p) { // the finger goes on where the pot has no dot: the end of the twig shakes, once per joint and stroke
  const k = key(...pen.cur), a = px(...pen.cur), s = S.step(); if (pen.edge === k || goals.ok || used() >= level.budget || !(k in E.nodes(cards[tab])) || far(p, a) < s * 0.8 || far(p, pen.start) < s * 0.4) return;
  const j = toward([p[0] - a[0], p[1] - a[1]], a), n = [pen.cur[0] + DIRS[j][0], pen.cur[1] + DIRS[j][1]]; if (S.dots.some((d) => d[0] === n[0] && d[1] === n[1])) return;
  pen.edge = k; $('live').textContent = EDGE; if (k === '0,0') return; if (!note) { note = EDGE; drawText(); } if (!calm.matches && !S.flashing()) S.flash('edge', k); } // a hint's mark stays
function hop(dir, p) {
  const card = cards[tab], from = pen.cur, to = [from[0] + DIRS[dir][0], from[1] + DIRS[dir][1]], tk = key(...to);
  if (!S.dots.some((d) => d[0] === to[0] && d[1] === to[1])) return false;
  if (!(tk in E.nodes(card))) { if (!addStem(from, dir)) return false; pen.cur = to; pen.went = true; return true; }
  const fk = key(...from), i = incoming(card, fk), tip = i >= 0 && !card.stems.some((s) => key(s[0], s[1]) === fk);
  if (tip && pen.hot === fk && key(card.stems[i][0], card.stems[i][1]) === tk) { // drawing back over the last stem takes it away, 70% of the way
    const a = px(...from), b = px(...to); if (((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / far(a, b) ** 2 < 0.7) return false; cutStem(fk); }
  const old = card.stems.find((s) => { const a = key(s[0], s[1]), b = key(...E.stemEnd(s)); return (a === fk && b === tk) || (a === tk && b === fk); }); if (old && given(old)) pen.over = old; // a painted stem the stroke went along
  pen.cur = to; pen.went = true; pen.no = false; warm(p);
  return true; }
function up(e) {
  const q = poked && e.pointerId === poked.id ? poked : null, lifted = e.type === 'pointerup'; if (q) poked = null; rest();
  if (!pen || e.pointerId !== pen.id) { if (q && lifted && !pen && far(q.p, [e.clientX, e.clientY]) < 12) tapPlant(q.p); return; }
  const p = pen; let said = false, out; if (lifted && p.moved && !locked(tab)) lastLean();
  if (lifted && !p.moved && !locked(tab)) { // a cancelled touch keeps the stems that were finished
    if (blank() && far(p.real, S.soilPoint()) < Math.max(24, S.step() * 0.45)) said = hello(); else if (q) said = tapPlant(q.p); else if ((out = onPale(p.real, p.on))) cutStem(key(...E.stemEnd(out)));
    else if (p.on.stem >= 0) { const s = cards[tab].stems[p.on.stem]; if (given(s)) said = stays(s); else cutStem(key(...E.stemEnd(s))); } else if (p.on.joint) said = tapJoint(p.on.joint); if (!q) S.squash(); }
  pen = null; S.aimAt(null); S.wetLine(0, 0, null); brushSound(0); if (level.date && changed && flat(p.before) !== flat(cards)) kept().turn = 0; settle(p.before, p.way); if (fitLater) resized();
  if (lifted && !said && p.over && !p.no && state === 'play' && flat(p.before) === flat(cards)) said = stays(p.over); // a stroke along a painted stem that changed nothing gets the same answer as a tap on it
  if (lifted && !said && state === 'play' && blank() && flat(p.before) === flat(cards)) { S.ghostStroke(calm.matches); rest(6); } // a touch that painted nothing is shown the stroke
  if (lifted && !said && p.moved && gift() && used() < level.budget && flat(p.before) === flat(cards) && (out = example())) S.ghostStroke(calm.matches, out); } // on a pot that comes with painted stems too, until the first own one
function example() { // a stem that can be painted now and gives nothing away: in no answer, or at least not in the first
  for (const all of [level.all, level.all.slice(0, 1)]) { const no = new Set(all.flatMap((c) => c.stems.map(flat)));
    for (const d of [0, 5, 1, 4, 2, 3]) for (const j of joints()) { const s = [...j, d], e = key(...E.stemEnd(s)); if (!no.has(flat(s)) && E.canAdd(cards[tab], ...s) && S.dots.some((x) => key(...x) === e)) return s; } } // upwards first
  return null; }
function tapJoint(j) { // buds can be taken off from Horsetail (level 8) on, where the game teaches it
  const k = key(...j), card = cards[tab]; if (k === '0,0') return !card.stems.length && hello();
  if (level.date || num > levels.findIndex((l) => l.id === 'horsetail') || (!card.buds[k] && !card.stems.some((s) => key(s[0], s[1]) === k))) { toggleBud(k); return true; } if (card.buds[k] && !calm.matches) S.wiggle(j); return true; }
canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, (e) => { if (e.cancelable && e.target === canvas) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });

// ---------- buttons: real ones, laid over the tiles ----------
const btn = {};
function button(id, label, f) { const b = document.createElement('button'); b.type = 'button'; b.id = 'b-' + id; b.setAttribute('aria-label', label); btn[id] = b; $('ui').append(b);
  b.addEventListener('pointerdown', () => { wake(); S.press(id, 1); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => S.press(id, 0)); b.onclick = () => { if (!pen && !S.gone()) f(); }; }
function undo() { if (!past.length) return; cards = past.pop(); edited(); settle(null); }
function clear() { const b = snapshot(); for (const c in cards) if (!locked(c)) cards[c] = start(c); edited(); settle(b); }
const mute = () => { save.mute = !save.mute; store(); S.setSound(!save.mute); btn.sound.setAttribute('aria-pressed', !save.mute); if (save.mute) { if (ac) ac.suspend(); } else wake(); };
function place() { const r = S.rects(); for (const k in btn) if (r[k]) Object.assign(btn[k].style, { left: r[k].x + 'px', top: r[k].y + 'px', width: r[k].w + 'px', height: r[k].h + 'px' }); }
addEventListener('keydown', (e) => { if (state === 'play' && !pen && !S.gone() && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } });

// ---------- sound: made here, quiet, only after a touch ----------
let ac = null, out, hiss, lastCreak = 0, lastThud = 0;
function wake() {
  if (save.mute) return; if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
  const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = v * (0.7 + 0.3 * Math.sin(i * 0.013)); }
  ac.noise = b; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.7; hiss = ac.createGain(); hiss.gain.value = 0; s.connect(f).connect(hiss).connect(out); s.start(); hiss.f = f; }
const brushSound = (speed) => { if (!ac) return; const v = Math.min(1, speed / 0.9); hiss.gain.setTargetAtTime(v * 0.13, ac.currentTime, v ? 0.03 : 0.07); hiss.f.frequency.setTargetAtTime(900 + v * 1500, ac.currentTime, 0.05); if (v) { clearTimeout(brushSound.t); brushSound.t = setTimeout(() => brushSound(0), 90); } };
function tone(f, len, vol, type = 'sine', when = 0) { const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05); return o; }
function sound(what, x) {
  if (what === 'glass') Pot.notes++; if (what === 'bell') Pot.bells++; if (what === 'thud') Pot.thuds++; if (!ac || save.mute || ac.state !== 'running') return;
  if (what === 'thud') { const t = ac.currentTime; if (t - lastThud < 0.11) return; lastThud = t; const o = tone(74, 0.2, 0.3); o.frequency.exponentialRampToValueAtTime(44, t + 0.16); tone(118, 0.07, 0.1, 'triangle'); } // dull and low: a tip pushed into the soil
  if (what === 'glass') { const f = 1046 * (x && x.x < -1 ? 1.25 : 1); tone(f, 1.5, 0.1); tone(f * 2.76, 0.7, 0.035); tone(f * 5.4, 0.3, 0.014); }
  if (what === 'knock') for (const [w, v] of [[0, 1], [0.17, 0.55], [0.31, 0.3]]) { tone(128, 0.2, 0.34 * v, 'sine', w); tone(203, 0.11, 0.2 * v, 'triangle', w); tone(431, 0.045, 0.1 * v, 'triangle', w); } // a wooden knock, twice more as it rocks
  if (what === 'bell') { const f = 698 * (x && x.x < 0 ? 1 : 1.122); tone(f, 2.2, 0.07); tone(f * 2.01, 1.5, 0.03); tone(f * 3.02, 0.8, 0.014); tone(f / 2, 1.6, 0.03); }
  if (what === 'open') [523, 659, 784].forEach((f, i) => tone(f, 1.6, 0.05, 'sine', i * 0.11));
  if (what === 'creak') { const t = ac.currentTime; if (t - lastCreak < 0.09) return; lastCreak = t; // a few dry ticks that slow down, like bending wood
    const f = ac.createBiquadFilter(), g = ac.createGain(), k = 5 + Math.random() * 4 | 0; f.type = 'bandpass'; f.frequency.value = 380 + Math.random() * 260; f.Q.value = 7; g.gain.value = 0; let w = t; for (let i = 0; i < k; i++) { g.gain.setValueAtTime(0.32 * (1 - i / k), w); g.gain.exponentialRampToValueAtTime(0.004, w + 0.014); w += 0.018 + i * 0.006 + Math.random() * 0.006; }
    const s = ac.createBufferSource(); s.buffer = ac.noise; s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(w + 0.05); } }
S.listen((what, x) => { if (what === 'knock' || what === 'calm') drawText(); sound(what, x); });

// ---------- opening ----------
function dress() { S.build(level, { tag: level.date ? 'Daily' : `Level ${num}`, cheer: 'Solved!', hint: !!level.date, play: seen([FIRST(), goalText(teaches()), ...(level.id === 'arch' ? [goalText(false, SOIL)] : []), ...(level.id === 'fork' ? [goalText(false, ASK)] : []), ...(tells() ? [goalText(false, SPENT)] : []), ...(level.date ? [GIFT, ...notes()].map((s) => goalText(false, s)) : []), ...(two() && !locked('A') && !locked('B') ? [goalText(false, UNUSED)] : [])]), won: [result(level.par, true, 0), result(level.budget, golden(), 0), ...(level.date ? [result(level.par, false, 88)] : [])], two: two() && (locked(spare()) ? 'fixed' : 'free'), next: home() ? 'The shelf' : num < levels.length }); paint(); S.setSound(!save.mute); drawText(); if (state === 'show') S.showLine(0, 0); drawTiles(); place(); }
function open() {
  const d = Today.wanted(); if (d) level = d; else { const n = startLevel(); num = Math.max(1, Math.min(levels.length, n)); level = levels[num - 1]; } asks = more = 0; tapped = null; note = ''; mark = null; sent = false; $('name').textContent = level.name;
  const mine = Shelf.drawing(level) || (d ? ((save.days || {})[d.date] || {}).cards : save.cards[level.id]) || {}, pair = (level.solution && level.solution.B) || (level.locked && level.locked.B); cards = {}; pen = null; changed = false; running = false; S.hush(true);
  for (const c of pair ? ['A', 'B'] : ['A']) cards[c] = copy(locked(c) ? level.locked[c] : mine[c] || start(c));
  tab = locked('A') ? 'B' : 'A'; day = level.days; goals = E.check(level, cards); had = used(); state = goals.ok ? 'won' : 'play'; gilt = goals.ok; past = goals.ok ? [] : keptSteps();
  S.frameWin(goals.ok ? plantOn(level.days).segs : null, goals.ok && result(used()));
  $('ui').querySelectorAll('button').forEach((b) => b.remove()); for (const k in btn) delete btn[k];
  button('sound', 'Sound', mute); btn.sound.setAttribute('aria-pressed', !save.mute); button('shelf', 'The shelf', Shelf.go); button('undo', 'Undo', undo); button('clear', 'Clear', clear); if (level.date) button('hint', 'Hint', hint); button('play', 'Play the days', playDays); for (let d = 0; d <= level.days; d++) button('day' + d, 'Day ' + d, () => setDay(d)); button('skip', 'Skip', () => { if (state === 'show' && canSkip) finish(); }); button('again', 'Again', again); if (home()) button('next', 'The shelf', next); else if (num < levels.length) button('next', 'Next', next); if (two()) { button('card', '', swap); nameCard(); } canSkip = false; S.setSkip(0, 0); S.setFold(0, 0);
  S.setZoom(goals.ok ? 1 : 0, 0); S.setDone(goals.ok ? 1 : 0, 0); S.setBloom(goals.ok ? 1 : 0, 0); S.setRow(goals.ok || used() ? 1 : 0, 0); $('name').title = level.date ? '' : `${num} of ${levels.length}`; rest(); dress(); show(day, goals.ok ? 'now' : 'live'); hintTap(); }
function route(first) { // the address says what is on screen: the shelf or a level
  if (Offer.wanted()) { if (first) open(); state = 'shelf'; pen = null; running = false; clearInterval(nudge); return Offer.enter(first); } first = Offer.leave() || first; // or the page of the full game, at #offer
  if (Shelf.wanted(first)) { if (first) open(); state = 'shelf'; pen = null; running = false; clearInterval(nudge); Shelf.enter(first); } else { open(); Shelf.leave(); } }
Shelf.init({ save, store, calm, mute, get level() { return level; }, get num() { return level.date ? levels.length + 1 : num; }, // the pot of the day is the sixteenth on the shelf
  get byKey() { return byKey; } });
Offer.init({ get byKey() { return byKey; } }); addEventListener('hashchange', () => route());
let rs = 0, fitLater = false; // while a finger is painting the picture stays where it is, the resize waits for it
function resized() { fitLater = false; if (!level) return; if (S.refit()) { drawText(); place(); } else dress(); Shelf.resized(); Offer.resized(); S.drawNow(); }
addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (pen) fitLater = true; else resized(); }); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ac) ac.suspend(); }); // the next touch wakes it
if (/\bfps\b/.test(location.hash)) { $('fps').hidden = false; setInterval(() => { const t = performance.now(), f = S.stats.frames.filter((x) => t - x[0] < 1000); $('fps').textContent = f.length ? `${f.length} fps, slowest ${Math.round(Math.max(...f.map((x) => x[1])))} ms, step ${S.stats.step}` : `still, step ${S.stats.step}`; }, 500); }

window.Pot = { get date() { return level.date; }, get note() { return note; }, get flash() { return S.flashing(); }, edits: [], notes: 0, bells: 0, thuds: 0, get dust() { return S.dust(); }, get shy() { return S.shy(); }, get stubs() { return plantOn(day).blocked.filter((b) => b.soil).length; }, get num() { return num; }, get tab() { return tab; }, get cards() { return snapshot(); }, get rings() { return S.rings(); }, get waits() { return plantOn(day).waits; }, get gone() { return S.gone(); }, stats: S.stats, at: (q, r) => S.potPoint(q, r), get used() { return used(); }, get ok() { return E.check(level, cards).ok; }, get card() { return copy(cards[tab]); }, get day() { return day; }, get state() { return state; }, get steps() { return past.length; }, get gold() { return !!S.kit.gold; }, get moving() { return S.moving(); }, get grown() { return S.grown(); }, get standing() { return S.standing(); }, get goals() { return E.check(level, cards); }, get sound() { return ac && ac.state; }, get zoomed() { return S.zoomed(); }, get running() { return running; }, get way() { return S.wayNow(); }, get shaking() { return S.shaking(); }, get count() { return S.counting(); }, goalAt: S.goalPoint, stemAt: S.stemPoint, get hint() { return S.hint(); }, get soilAt() { return S.soilPoint(); }, get row() { return S.rowUp(); }, get fit() { return S.fitNow(); }, get nests() { return S.nests(); }, get line() { return $('goal').textContent; }, get hints() { return hinted(); }, get life() { return S.life(); }, get birds() { return S.birds(); }, get clash() { return S.lineClash(state === 'won'); } };
Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('600 19px Fredoka')]).then(() => route(true));
