// Every Bud: the puzzle of a day as a level the game can load. Browser global `DailyLevel`, or require() in Node. Needs daily.js (global `Daily`).
//   DailyLevel.forDate(new Date()) -> level, or null before the first day and after the last: no puzzle comes twice. The day is the player's own local date.
// On top of the fields in levels.js: species (which plant of species.js), given (painted stems that stay), start (the drawing to begin with),
// all (every answer, for the hint), puzzle (its id in daily.js), date ('2027-01-04'), last (true on the last puzzle: none tomorrow).
(function (root) {
  const Daily = typeof module !== 'undefined' && module.exports ? require('./daily.js') : root.Daily;
  // Which plant for which puzzle: change it here by hand. Names are the keys in species.js. Never the same one two days running (test.js checks it).
  const PLANT = {
    e01: 'larch',     // straight painted trunk, a side twig on each side
    e07: 'thistle',   // a trunk with one stiff arm hanging low
    e06: 'arms',      // two arms from the soil, one longer
    e09: 'dogwood',   // a fork with one tall arm
    e08: 'arch',      // a tall stem that leans over
    d001: 'larch',    // straight trunk, a side twig: a small conifer
    d002: 'rowan',    // a tall tree that forks high up
    d003: 'arches',   // side twigs hang down to the soil: bramble
    d004: 'dogwood',  // long straight shoots from low forks
    d005: 'hawthorn', // low and wide, crooked
    d006: 'spruce',   // the fir
    d007: 'fork',     // even forks, tips hang: elder
    d008: 'arms',     // two arms from the soil, low: clover
    d009: 'arch',     // long blades leaning over: grass
    d010: 'stair',    // tall and jointed: bamboo
    d011: 'arches',   // a zigzag that creeps sideways: bramble
    d012: 'thistle',  // stiff arms left and right
    d013: 'yew',      // a wild little tree, dense
    d014: 'lantern',  // winds its way up
    n07: 'stair',     // each day adds a floor
    n03: 'larch',     // straight trunk, sprouts at its foot
    n04: 'lantern',   // one arm hangs, two reach up
    n05: 'dogwood',   // spreads into a T
    n06: 'arches',    // creeps right, rears up left
    s01: 'spruce',    // a fir whose branches cross
    n08: 'arms',      // a horn on each side
    n09: 'yew',       // a honeycomb
    s04: 'fork',      // one long boom
    p01: 'larch',     // a candlestick
    p02: 'lantern',   // two umbrellas
    p03: 'stair',     // a garden gate
    p04: 'arches',    // a lightning bolt
    p05: 'spruce',    // half a fir
    p06: 'dogwood',   // antlers
    p07: 'larch',     // a rocket with two boosters
    p08: 'thistle',   // a cactus
    t01: 'rowan',     // a parasol
  };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNo = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; // the local date as a whole number, so clock changes don't matter
  const copy = (o) => JSON.parse(JSON.stringify(o)), two = (n) => String(n).padStart(2, '0');
  function startCard(given) { // the painted stems, with a bud on every tip
    const D = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]], card = { stems: copy(given), buds: {} };
    for (const [q, r, d] of given) { const e = [q + D[d][0], r + D[d][1]]; if (!given.some((s) => s[0] === e[0] && s[1] === e[1])) card.buds[e.join()] = 'A'; }
    return card; }
  function forDate(date) {
    const n = dayNo(date) - dayNo(Daily.START); if (!(n >= 0 && n < Daily.list.length)) return null;
    const p = Daily.list[n], iso = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
    return Object.assign({ id: 'day-' + iso, name: `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`, date: iso, puzzle: p.id, species: PLANT[p.id] || 'larch' },
      copy({ days: p.days, budget: p.budget, par: p.par, drops: p.drops, stones: p.stones, nests: p.nests, blooms: p.blooms, given: p.given, solution: p.solution, all: p.all }), { start: { A: startCard(p.given) } }, n === Daily.list.length - 1 ? { last: true } : {}); }
  const lastDate = () => new Date(Daily.START.getFullYear(), Daily.START.getMonth(), Daily.START.getDate() + Daily.list.length - 1);
  const api = { forDate, lastDate, PLANT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DailyLevel = api;
})(typeof self !== 'undefined' ? self : this);
