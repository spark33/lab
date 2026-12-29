// Every Bud: the hint. Pure logic, no DOM, keeps no memory. Browser global `Hint`, or require() in Node. Needs engine.js.
//   Hint.next(level, drawing, asked) -> one step as data; the drawing is never changed
//     drawing: {stems, buds}, or the game's {A: card, B: card} (needed when both twigs are the player's); asked: hints already given at this same drawing
//   {kind: 'light', stem, twig}                   this stem is wrong: only show it
//   {kind: 'swap', card, twig, cards, went, came}  the whole new drawing; went and came are lists of stems
//   {kind: 'stem', card, twig, cards, stem}        all right so far: the next stem, painted
//   {kind: 'bud', at, to, twig}                    a bud to turn: to is 'A', 'B' or null (off). From the second ask on also card and cards
//   {kind: 'done'}                                the drawing wins
// Every step but 'done' also says which answer it leads to (answer: its place in level.all).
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
  function nextStem(stems, a, c) { // the first stem of the answer that can be painted now
    const ids = new Set(stems.map((x) => x.id)), ends = new Set(stems.map((x) => x.to));
    return a.stems.find((x) => (!c || x.c === c) && !ids.has(x.id) && !ends.has(x.to) && (isRoot(x.from) || ends.has(x.from))); }
  function pickWrong(level, d, a) { // the wrong stem to show: one that can be traded for one right stem, the lowest first
    const missing = a.stems.some((x) => !d.ids.has(x.id)); let best = null;
    for (const w of d.stems) { if (a.ids.has(w.id)) continue;
      const stems = swapOf(level, d, a, w), came = stems.filter((x) => !d.ids.has(x.id)).length, cost = came === 1 || !missing ? 0 : came || 1;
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

  function next(level, drawing, asked) {
    const d = flat(level, drawing), full = Object.assign({}, level.locked, cardsOf(level, d));
    if (E.check(level, full).ok) return { kind: 'done' };
    const list = answers(level), i = nearest(level, d, list), a = list[i];
    const step = (kind, twig, more, n) => { const o = Object.assign({ kind, twig, answer: i }, more); if (n) { o.cards = cardsOf(level, n); o.card = o.cards[twig]; } return o; };
    const bad = pickWrong(level, d, a);
    if (bad) { if (!asked) return step('light', bad.w.c, { stem: plain(bad.w) });
      const ids = new Set(bad.stems.map((x) => x.id));
      return step('swap', bad.w.c, { went: d.stems.filter((x) => !ids.has(x.id)).map(plain), came: bad.stems.filter((x) => !d.ids.has(x.id)).map(plain) }, redraw(level, d, bad.stems, list, i)); }
    const x = nextStem(d.stems, a);
    if (x) return step('stem', x.c, { stem: plain(x) }, redraw(level, d, d.stems.concat(x), list, i));
    const off = a.stems.filter((x) => a.buds[x.to] !== d.buds[x.to]), k = off.find((x) => !a.joints.has(x.to)) || off[0];
    if (!k) return null; // only if the stored answer itself doesn't win
    const to = a.buds[k.to] || null, turn = { at: E.stemEnd(k.s), to }; if (!asked) return step('bud', k.c, turn);
    const buds = Object.assign({}, d.buds); if (to) buds[k.to] = to; else delete buds[k.to];
    return step('bud', k.c, turn, { stems: d.stems, buds }); }

  const Hint = { next };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hint; else root.Hint = Hint;
})(typeof self !== 'undefined' ? self : this);
