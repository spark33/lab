// Every Bud: the hint. Pure logic, no DOM, keeps no memory. Browser global `Hint`, or require() in Node. Needs engine.js.
//   Hint.next(level, drawing, asked) -> one step as data; the drawing is never changed
//   Hint.open(level, drawing) -> the goals that are still open: what the game rings when there is nothing left to say
//     drawing: {stems, buds}, or the game's {A: card, B: card} (needed when both twigs are the player's); asked: hints already given at this same drawing
// First ask, why: a goal that isn't met right now
//   A tipped nest always comes first, also when the step to come isn't about it.
//   {kind: 'why', goal: 'nest', at, way, times, day, lands}  the way to the nest, [{id, c, i, day, on}] as in family(). on: a copy of the wrong stem the next ask shows; the way takes it `times` times, first on `day`; lands: that one copy ends in the nest
//   {kind: 'why', goal: 'way', at, way}            no stem on the way is wrong
//   {kind: 'why', goal: 'drop', at, far, day, way} an empty drop, against the answer the hint leads to. far 'stem' | 'bud' | 'late': the player's plant has the beginning of the answer's way to it (way, whole on `day`), then a stem is missing, a bud is missing, or the days run out.
//                                                  far 'start': not even the first stem of that way is there. far 'empty': nothing is painted; in the answer the drop fills on `day`
//   {kind: 'why', goal: 'ring', at}                a ring no bud ends on
// Second ask, where. last: the player's next move wins, so the game marks no joint and no bud. apart: a nest is tipped and this is not about it. One of
//   {kind: 'where', stem, twig}  a stem that isn't in the answer    {kind: 'where', joint, twig}  the next stem starts there    {kind: 'where', bud, to, twig}  a bud to turn: to is 'A', 'B' or null (off)
// From the third ask on, the step itself:
//   {kind: 'swap', card, twig, cards, went, came, tips}  the whole new drawing; went and came are lists of stems, tips the nests that were safe before. All three steps: dry, the drops that were filled before
//   {kind: 'stem', card, twig, cards, stem, tips}        the next stem, painted
//   {kind: 'bud', card, twig, cards, bud, to, tips}      the bud, turned
//   {kind: 'last', twig, and stem, joint or bud}         the player's own next move wins: nothing is painted. stem and joint together: that stem out, a new one from there
//   {kind: 'done'}                                       the drawing wins
// No step ever wins by itself. Every step but 'done' also says which answer it leads to (answer: its place in level.all).
// Why it never goes back and forth: a step only adds what is in the answer or takes away what isn't, so no other answer can overtake the nearest one.
(function (root) {
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;
  const twigs = (level) => ['A', 'B'].filter((c) => !(level.locked && level.locked[c]) && (c === 'A' || (level.solution && level.solution.B)));
  // A drawing as one flat list over the player's twigs: stems [{c, s, id, from, to}], buds {node: colour}. A node is 'A:0,1'.
  function flat(level, x) {
    const cards = x.stems ? { A: x } : x, o = { stems: [], buds: {} };
    for (const c of twigs(level)) { const card = cards[c]; if (!card) continue;
      for (const s of card.stems) o.stems.push({ c, s, id: c + ':' + s, from: c + ':' + s[0] + ',' + s[1], to: c + ':' + E.stemEnd(s) });
      for (const k in card.buds) if (card.buds[k]) o.buds[c + ':' + k] = card.buds[k]; }
    o.ids = new Set(o.stems.map((x) => x.id)); o.joints = new Set(o.stems.map((x) => x.from)); return o; }
  const isRoot = (n) => n.slice(2) === '0,0';
  function cardsOf(level, d) { // back to the game's form, parents first
    const out = {}; for (const c of twigs(level)) out[c] = E.emptyCard();
    for (const x of hanging(d.stems)) out[x.c].stems.push(x.s.slice());
    for (const n in d.buds) out[n[0]].buds[n.slice(2)] = d.buds[n];
    return out; }
  function hanging(stems) { // the stems that hang on the soil, parents first
    const at = new Set(['A:0,0', 'B:0,0']), out = []; let rest = stems, n;
    do { n = rest.length; rest = rest.filter((x) => { if (!at.has(x.from)) return true; at.add(x.to); out.push(x); return false; }); } while (rest.length < n);
    return out; }
  const answers = (level) => (level.all && level.all.length ? level.all : [level.solution]).map((a) => flat(level, a));
  // The answer nearest to the drawing: most shared stems and buds, among equals the first. A bud counts with its stem. A bud on a joint of the answer doesn't:
  // a tip of the drawing has a bud only because the brush stopped there, and that would pull towards the odd answers.
  function nearest(level, d, list) {
    let best = 0, most = -1;
    list.forEach((a, i) => { let n = 0; for (const x of a.stems) if (d.ids.has(x.id)) { n++; if (!a.joints.has(x.to) && a.buds[x.to] && a.buds[x.to] === d.buds[x.to]) n++; } if (n > most) { most = n; best = i; } });
    return best; }

  // Takes the stems in `off` away. Right stems that hung on them get the answer's own way down to the soil, so none is lost.
  function rework(level, d, a, off) {
    let cur = d.stems.filter((x) => !off.has(x.id)); const into = new Map(a.stems.map((x) => [x.to, x]));
    for (;;) {
      const up = new Set(hanging(cur).map((x) => x.id)), lost = cur.find((x) => a.ids.has(x.id) && !up.has(x.id)); if (!lost) break;
      for (let x = into.get(lost.from); x; x = into.get(x.from)) if (!cur.some((y) => y.id === x.id)) { const to = x.to; cur = cur.filter((y) => y.to !== to); cur.push(x); } }
    return hanging(cur); }
  function swapOf(level, d, a, w) { // the new stems when the wrong stem w goes
    const off = new Set([w.id]), wrong = d.stems.filter((x) => !a.ids.has(x.id)); let stems = rework(level, d, a, off);
    while (stems.length > level.budget) { off.add(wrong.filter((x) => !off.has(x.id)).pop().id); stems = rework(level, d, a, off); } // the way down can need room: more wrong ones go
    if (!stems.some((x) => !d.ids.has(x.id))) { const x = nextStem(stems, a, w.c); if (x) stems = stems.concat(x); }
    return stems; }
  const nextStem = (stems, a, c) => nextStems(stems, a, c)[0];
  function nextStems(stems, a, c) { // the stems of the answer that can be painted now
    const ids = new Set(stems.map((x) => x.id)), ends = new Set(stems.map((x) => x.to));
    return a.stems.filter((x) => (!c || x.c === c) && !ids.has(x.id) && !ends.has(x.to) && (isRoot(x.from) || ends.has(x.from))); }
  function pickWrong(level, d, a, first, tips) { // the wrong stem to show: one on the way to a tipped nest, then one that can be traded for one right stem, then what costs least; among equals the lowest
    const missing = a.stems.some((x) => !d.ids.has(x.id)); let best = null;
    for (const w of d.stems) { if (a.ids.has(w.id) || (first.size && !first.has(w.id))) continue;
      const stems = swapOf(level, d, a, w), came = stems.filter((x) => !d.ids.has(x.id)).length, went = d.stems.length + came - stems.length, cost = (came === 1 || !missing ? 0 : came || 1) * 100 + (went - 1) * 10 + tips(stems);
      if (!best || cost < best.cost) best = { w, stems, cost }; }
    return best; }

  // The drawing with these stems. Buds go as in the game: a new tip gets one, the joint it grew from gives its own up (unless the answer wants it there).
  function redraw(level, d, stems, list, i) {
    const a = list[i], n = { stems, buds: {} }, extra = [];
    n.ids = new Set(stems.map((x) => x.id)); n.joints = new Set(stems.map((x) => x.from));
    for (const x of stems) if (d.buds[x.to]) n.buds[x.to] = d.buds[x.to];
    for (const x of stems) { if (d.ids.has(x.id)) continue; if (n.buds[x.from] && !a.buds[x.from]) delete n.buds[x.from]; }
    const odd = (x) => { if (n.buds[x.to] && (a.joints.has(x.to) || n.buds[x.to] !== a.buds[x.to])) extra.push(x.to); };
    for (const x of stems) { if (!d.ids.has(x.id)) odd(x); if (n.joints.has(x.to) || n.buds[x.to] || (d.ids.has(x.id) && !d.joints.has(x.to))) continue;
      n.buds[x.to] = (!d.ids.has(x.id) && d.buds[x.from]) || x.c; odd(x); }
    if (extra.length && nearest(level, n, list) !== i) for (const k of extra) delete n.buds[k]; // such a bud counts for an answer that ends there: it must not change which one is nearest
    return n; }
  const plain = (x) => x.s.slice();

  // every stem of the plant, with the twig's stem that made it (c, i) and the stem it grew from (up): the same walk as Engine.grow
  function family(level, cards) {
    const key = E.key, stone = new Set((level.stones || []).map((s) => key(...s))), all = new Map(); let buds = [{ q: 0, r: 0, h: 0, c: level.seed || 'A', up: null }];
    for (let day = 1; day <= level.days; day++) { const next = new Map();
      for (const b of buds) { const card = cards[b.c]; if (!card || !card.stems.length) { next.set(key(b.q, b.r) + b.h + b.c, b); continue; } const alive = { '0,0': b.up };
        card.stems.forEach((s, i) => { const from = key(s[0], s[1]); if (!(from in alive)) return; const [oq, or] = E.rot(s[0], s[1], b.h), dir = (s[2] + b.h) % 6, q = b.q + oq, r = b.r + or, e = E.stemEnd([q, r, dir]), k = key(...e); if (stone.has(k) || E.underground(...e)) return;
          const id = key(q, r) + '|' + dir, back = all.get(k + '|' + (dir + 3) % 6), local = key(...E.stemEnd(s)); if (!back && !all.has(id)) all.set(id, { id, k, day, from, c: b.c, i, up: alive[from] });
          alive[local] = back ? back.up : all.get(id); if (card.buds[local]) next.set(k + dir + card.buds[local], { q: e[0], r: e[1], h: dir, c: card.buds[local], up: alive[local] }); }); }
      buds = [...next.values()]; if (all.size > 6000) break; }
    return all; }

  // The player's own moves, with the game's rules for buds (cutStem and addStem in game.js), on a flat drawing
  const pack = (stems, buds) => ({ stems, buds, ids: new Set(stems.map((x) => x.id)), joints: new Set(stems.map((x) => x.from)) });
  function cut(d, w) { const up = new Set(hanging(d.stems.filter((x) => x.id !== w.id)).map((x) => x.id)), stems = d.stems.filter((x) => up.has(x.id)), buds = Object.assign({}, d.buds); let b;
    for (const x of [w, ...d.stems]) if (!up.has(x.id)) { b = b || buds[x.to]; delete buds[x.to]; }
    if (b && !isRoot(w.from) && !stems.some((x) => x.from === w.from) && !buds[w.from]) buds[w.from] = b;
    return pack(stems, buds); }
  function add(d, x) { const buds = Object.assign({}, d.buds); buds[x.to] = buds[x.from] || x.c; delete buds[x.from]; return pack(d.stems.concat(x), buds); }

  function next(level, drawing, asked) {
    const d = flat(level, drawing), whole = (n) => Object.assign({}, level.locked, cardsOf(level, n)), wins = (n) => E.check(level, whole(n)).ok, now = E.check(level, whole(d));
    if (now.ok) return { kind: 'done' };
    const list = answers(level), i = nearest(level, d, list), a = list[i], K = (p) => E.key(...p), safe = (n) => E.check(level, whole(n)).hitNests.filter((p) => !now.hitNests.some((q) => K(q) === K(p)));
    const dry = (n) => E.check(level, whole(n)).missedDrops.filter((p) => !now.missedDrops.some((q) => K(q) === K(p)));
    const step = (kind, twig, more, n) => { const o = Object.assign({ kind, twig, answer: i }, more); if (n) { o.cards = cardsOf(level, n); o.card = o.cards[twig]; o.tips = safe(n); o.dry = dry(n); } return o; };
    // the ways to the tipped nests, and the wrong stems on them
    const cards = whole(d), ways = [], first = new Map(); if (now.hitNests.length) { const nests = new Set(now.hitNests.map(K)); for (const x of family(level, cards).values()) if (nests.has(x.k)) { const way = []; for (let y = x; y; y = y.up) way.unshift({ id: y.id, c: y.c, i: y.i, day: y.day }); ways.push({ k: x.k, way });
      for (const y of way) { const id = y.c + ':' + cards[y.c].stems[y.i]; if (d.ids.has(id) && !a.ids.has(id) && !first.has(id)) first.set(id, ways[ways.length - 1]); } } }

    // what the step is: move, the mark for the player, and the new drawing unless the player's own move wins
    const bad = pickWrong(level, d, a, first, (stems) => (now.hitNests.length < (level.nests || []).length ? safe(redraw(level, d, stems, list, i)).length : 0)); let mark, twig, last = false, paint;
    if (bad) { const w = bad.w, came = bad.stems.filter((x) => !d.ids.has(x.id)); let n = redraw(level, d, bad.stems, list, i), h = cut(d, w); twig = w.c; mark = { stem: plain(w) };
      if (wins(h)) last = true;
      else if (came.length && wins(add(h, came[0])) && h.stems.concat(came[0]).length === hanging(h.stems.concat(came[0])).length) { last = true; mark.joint = E.unkey(came[0].from.slice(2)); }
      else if (wins(n)) { for (const x of came) { const m = add(h, x); if (wins(m)) break; h = m; } n = h; } // by hand it takes more than one move: do it by hand and stop before the last one
      paint = () => step('swap', twig, { went: d.stems.filter((x) => !n.ids.has(x.id)).map(plain), came: n.stems.filter((x) => !d.ids.has(x.id)).map(plain) }, n); }
    else { const can = nextStems(d.stems, a), x = can.length > 1 ? can.map((x) => [x, safe(redraw(level, d, d.stems.concat(x), list, i)).length]).reduce((p, q) => (q[1] < p[1] ? q : p))[0] : can[0]; // one that tips no nest, if there is one
      if (x) { let n = redraw(level, d, d.stems.concat(x), list, i); const h = add(d, x); twig = x.c; mark = { joint: E.unkey(x.from.slice(2)) }; last = wins(h); if (wins(n)) n = h; paint = () => step('stem', twig, { stem: plain(x) }, n); }
      else { const off = a.stems.filter((x) => a.buds[x.to] !== d.buds[x.to]), k = off.find((x) => !a.joints.has(x.to)) || off[0]; if (!k) return null; // only if the stored answer itself doesn't win
        const to = a.buds[k.to] || null, buds = Object.assign({}, d.buds); if (to) buds[k.to] = to; else delete buds[k.to]; const n = pack(d.stems, buds); twig = k.c; mark = { bud: E.stemEnd(k.s), to }; last = wins(n); paint = () => step('bud', twig, mark, n); } }

    if (asked > 1) return last ? step('last', twig, mark) : paint();
    const left = ways.length && !last ? new Set(E.check(level, Object.assign({}, level.locked, paint().cards)).hitNests.map(K)) : new Set(), cured = ways.find((w) => !left.has(w.k)); // the tipped nest the step helps, if there is one
    if (asked) return step('where', twig, Object.assign({}, mark.stem && !last ? { stem: mark.stem } : mark, last ? { last } : {}, ways.length && !cured && !(bad && first.has(bad.w.id)) ? { apart: true } : {}));
    if (ways.length) { const id = bad && first.has(bad.w.id) && bad.w.id, same = (y) => y.c + ':' + cards[y.c].stems[y.i] === id, uses = (w) => w.way.filter(same).length;
      if (!id) { const w = cured || ways[0]; return step('why', twig, { goal: 'way', at: E.unkey(w.k), way: w.way }); }
      const w = ways.reduce((p, q) => (uses(q) > uses(p) ? q : p)), way = w.way.map((y) => (same(y) ? Object.assign({ on: true }, y) : y)), n = uses(w); // where the stem repeats most
      return step('why', twig, { goal: 'nest', at: E.unkey(w.k), way, times: n, day: way.find((y) => y.on).day, lands: n === 1 && !!way[way.length - 1].on }); }
    const spots = (p, left) => { const l = last ? null : new Set(left(E.check(level, Object.assign({}, level.locked, paint().cards))).map(K)); return p.find((x) => l && !l.has(K(x))); }; // the one the step will reach, if it reaches one
    if (now.missedDrops.length) { const at = spots(now.missedDrops, (c) => c.missedDrops), f = (at && d.stems.length ? [at] : now.missedDrops).map((p) => far(level, cards, whole(a), p)).reduce((p, q) => (q.way.length > p.way.length || (q.far === 'empty' && q.day > p.day) ? q : p)); return step('why', twig, Object.assign({ goal: 'drop' }, f)); }
    if (now.missedBlooms.length) return step('why', twig, { goal: 'ring', at: spots(now.missedBlooms, (c) => c.missedBlooms) || now.missedBlooms[0] });
    return null; }

  // How far the player's plant goes along the answer's way to an empty drop: the longest shared beginning, stem by stem on the grid. It never is the whole way, or the drop would be full.
  function far(level, cards, answer, at) {
    const k = E.key(...at), mine = family(level, cards), theirs = family(level, answer), turned = (id) => { const [p, d] = id.split('|'), [q, r] = E.unkey(p); return E.key(...E.stemEnd([q, r, +d])) + '|' + (+d + 3) % 6; }, has = (m, x) => m.get(x.id) || m.get(turned(x.id)); let best = null;
    for (const x of theirs.values()) { if (x.k !== k) continue; const way = []; for (let y = x; y; y = y.up) way.unshift(y); let n = 0; while (n < way.length && has(mine, way[n])) n++; if (!best || n > best.n || (n === best.n && way.length < best.way.length)) best = { way, n }; }
    if (!mine.size) return { at, far: 'empty', day: E.grow(level, answer).touched[k], way: [] };
    if (!best || !best.n) return { at, far: 'start', way: [] };
    const way = best.way.slice(0, best.n).map((y) => has(mine, y)), end = way[way.length - 1], next = best.way[best.n], day = Math.max(...way.map((y) => y.day)), card = cards[end.c], tip = end.id === best.way[best.n - 1].id && E.key(...E.stemEnd(card.stems[end.i]));
    const bud = tip && next.from === '0,0' && !card.buds[tip] && has(family(level, Object.assign({}, cards, { [end.c]: { stems: card.stems, buds: Object.assign({}, card.buds, { [tip]: next.c }) } })), next); // that bud alone would bring the next stem
    const late = !bud && day === level.days && has(family(Object.assign({}, level, { days: level.days + 1 }), cards), next);
    return { at, far: bud ? 'bud' : late ? 'late' : 'stem', day, way: way.map((y) => ({ id: y.id, c: y.c, i: y.i, day: y.day })) }; }

  // the goals that are not met right now, drops first: [{goal: 'drop' | 'bloom' | 'nest', at}]
  function open(level, drawing) { const now = E.check(level, Object.assign({}, level.locked, drawing.stems ? { A: drawing } : drawing)), as = (goal) => (at) => ({ goal, at }); return [...now.missedDrops.map(as('drop')), ...now.missedBlooms.map(as('bloom')), ...now.hitNests.map(as('nest'))]; }

  const Hint = { next, open, family };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hint; else root.Hint = Hint;
})(typeof self !== 'undefined' ? self : this);
