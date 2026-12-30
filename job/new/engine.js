// Every Bud: growth engine. Pure, no DOM. Browser global `Engine`, or require() in Node.
// Triangular lattice, axial coords [q, r]. Six directions, clockwise from up.
(function (root) {
  const DIRS = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]]; // up, up-right, down-right, down, down-left, up-left
  const key = (q, r) => q + ',' + r;
  const unkey = (k) => k.split(',').map(Number);
  // rotate a lattice vector clockwise by n * 60 degrees
  function rot(q, r, n) {
    for (n = ((n % 6) + 6) % 6; n > 0; n--) [q, r] = [q + r, -q];
    return [q, r];
  }
  // unit-length cartesian, y up. Screen y = -y.
  const toXY = (q, r) => [q * Math.sqrt(3) / 2, r + q / 2];
  const underground = (q, r) => 2 * r + q < 0;

  // A card is the twig every bud turns into. The bud sits at 0,0 heading up (dir 0).
  // card = { stems: [[q, r, dir], ...], buds: { "q,r": "A" | "B" } }
  //   stems are a tree rooted at 0,0, listed parents first; each stem runs from q,r one step in dir.
  //   buds sit on any node but the root; a bud heads the way its incoming stem points.
  const emptyCard = () => ({ stems: [], buds: {} });
  const stemEnd = ([q, r, d]) => [q + DIRS[d][0], r + DIRS[d][1]];
  function nodes(card) { // key -> incoming dir
    const m = { '0,0': 0 };
    for (const s of card.stems) m[key(...stemEnd(s))] = s[2];
    return m;
  }
  function canAdd(card, q, r, dir) {
    const n = nodes(card);
    return key(q, r) in n && !(key(...stemEnd([q, r, dir])) in n);
  }

  // level: { days, stones, drops, nests, blooms, ... }, cards: { A: card, B?: card }
  // Returns { segs: [{q,r,dir,day,step}], blocked: [...same], touched: {key: day}, buds: [{q,r,h,c}], days: [buds per day] }
  function grow(level, cards, days) {
    days = days === undefined ? level.days : days;
    const stone = new Set((level.stones || []).map(([q, r]) => key(q, r)));
    const segs = [], blocked = [], touched = { '0,0': 0 }, seen = new Set(), blockedSeen = new Set();
    let buds = [{ q: 0, r: 0, h: 0, c: level.seed || 'A' }];
    const history = [buds];
    for (let day = 1; day <= days; day++) {
      const next = new Map();
      for (const b of buds) {
        const card = cards[b.c];
        if (!card || !card.stems.length) { next.set(key(b.q, b.r) + b.h + b.c, b); continue; } // an empty card leaves the bud waiting
        const alive = { '0,0': 0 }; // local node -> steps from the bud
        for (const s of card.stems) {
          const from = key(s[0], s[1]);
          if (!(from in alive)) continue; // its parent hit a stone, so it never grew
          const [oq, or] = rot(s[0], s[1], b.h), dir = (s[2] + b.h) % 6;
          const q = b.q + oq, r = b.r + or, eq = q + DIRS[dir][0], er = r + DIRS[dir][1];
          const id = q < eq || (q === eq && r < er) ? key(q, r) + '|' + key(eq, er) : key(eq, er) + '|' + key(q, r);
          const step = alive[from];
          if (stone.has(key(eq, er)) || underground(eq, er)) {
            if (!blockedSeen.has(id)) { blockedSeen.add(id); blocked.push({ q, r, dir, day, step }); }
            continue;
          }
          const local = key(...stemEnd(s));
          alive[local] = step + 1;
          if (!seen.has(id)) { seen.add(id); segs.push({ q, r, dir, day, step }); }
          if (!(key(eq, er) in touched)) touched[key(eq, er)] = day;
          const c = card.buds[local];
          if (c) next.set(key(eq, er) + dir + c, { q: eq, r: er, h: dir, c });
        }
      }
      buds = [...next.values()];
      history.push(buds);
      if (segs.length > 6000) break;
    }
    return { segs, blocked, touched, buds, history };
  }

  // Which goals are met. Used stems count only the cards the player can edit.
  function check(level, cards, g) {
    g = g || grow(level, cards);
    const ends = new Set(g.buds.map((b) => key(b.q, b.r)));
    const missedDrops = (level.drops || []).filter(([q, r]) => !(key(q, r) in g.touched));
    const hitNests = (level.nests || []).filter(([q, r]) => key(q, r) in g.touched);
    const missedBlooms = (level.blooms || []).filter(([q, r]) => !ends.has(key(q, r)));
    const used = Object.keys(cards).filter((c) => !(level.locked && level.locked[c])).reduce((n, c) => n + cards[c].stems.length, 0);
    return { ok: used > 0 && used <= level.budget && !missedDrops.length && !hitNests.length && !missedBlooms.length, missedDrops, hitNests, missedBlooms, used };
  }

  const Engine = { DIRS, key, unkey, rot, toXY, underground, emptyCard, stemEnd, nodes, canAdd, grow, check };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine; else root.Engine = Engine;
})(typeof self !== 'undefined' ? self : this);
