// Counts every answer of a level with engine.js: all twigs that fit on the pot's dots, every way to set their buds.
//   node count.js 9 2      level 9 with a budget of 2 (budget defaults to the level's own)
// One twig only (levels without a second twig, or with a fixed one). "lesson" marks answers that need what the level teaches:
// a tip without a bud (9, Horsetail) or a bud on a joint (11, Hawthorn).
const E = require('./play/engine.js'), L = require('./play/levels.js');
const dots = new Set(); for (let q = -2; q <= 2; q++) for (let r = -4; r <= 6; r++) { const y = r + q / 2; if (y >= 0 && y <= 3) dots.add(E.key(q, r)); } // as in scene.js
function twigs(max) { // every stem tree rooted at 0,0 on the dots, once
  const seen = new Set(), out = [];
  (function rec(stems, nodes) { const id = stems.map(String).sort().join(';'); if (seen.has(id)) return; seen.add(id); if (stems.length) out.push(stems); if (stems.length === max) return;
    for (const k of nodes) { const [q, r] = E.unkey(k); for (let d = 0; d < 6; d++) { const e = E.key(...E.stemEnd([q, r, d])); if (!dots.has(e) || nodes.has(e)) continue; rec([...stems, [q, r, d]], new Set([...nodes, e])); } } })([], new Set(['0,0']));
  return out; }
function answers(n, budget) { const lv = Object.assign({}, L[n - 1], { budget: budget || L[n - 1].budget }), cols = lv.locked ? ['', 'A', 'B'] : ['', 'A'], found = [];
  for (const stems of twigs(lv.budget)) { const ends = stems.map((s) => E.key(...E.stemEnd(s))), tips = ends.filter((k) => !stems.some((s) => E.key(s[0], s[1]) === k));
    for (let m = 0; m < cols.length ** ends.length; m++) { const buds = {}; let x = m; for (const k of ends) { const c = cols[x % cols.length]; x = Math.floor(x / cols.length); if (c) buds[k] = c; }
      const card = { stems, buds }; if (!E.check(lv, Object.assign({}, lv.locked, { A: card })).ok) continue;
      found.push({ card, bareTip: tips.some((k) => !buds[k]), jointBud: ends.some((k) => buds[k] && !tips.includes(k)) }); } }
  return found; }
const show = (c) => c.stems.map((s) => { const e = E.stemEnd(s); return `${s[0]},${s[1]}>${e}${c.buds[E.key(...e)] ? '*' : ''}`; }).join('  ');
if (require.main === module) { const n = +process.argv[2], b = +process.argv[3] || 0, a = answers(n, b), key = n === 9 ? 'bareTip' : 'jointBud';
  console.log(`${L[n - 1].name}, budget ${b || L[n - 1].budget}: ${a.length} answers, ${a.filter((x) => x[key]).length} need the lesson (${key}), fewest stems ${Math.min(...a.map((x) => x.card.stems.length))}`);
  for (const x of a) console.log((x[key] ? '  lesson  ' : '  WITHOUT ') + x.card.stems.length + ' stems: ' + show(x.card) + '   (* = bud)'); }
module.exports = { answers, twigs };
