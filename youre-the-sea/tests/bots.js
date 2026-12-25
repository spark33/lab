// bots.js [--tries=40] [--only=1,2] [--trace=1] [--noise=1]: the plans and the three lazy habits of ../../work/idea-30/sea.py on play/world.js, same noise (12 px, 12% speed, 250 ms late eyes)
const W = require('./play/world.js');
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const N = +arg('tries', 40), only = arg('only', '1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number), Z = +arg('noise', 1);
const DT = .02, REACT = .25, REST = 40, S = 90, F = 300, DEEP = 60, GRIP = 25;
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = (r, m, s) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const see = w => w.bodies.map(b => ({k: b.kind, y: b.y, g: b.goal, ok: b.ok}));
let bad = 0; const ST = {};                                                // per level: tries lost, of those flagged as hopeless, seconds between flag and end; won: must stay 0
function run(lv, pol, seed, log) {
  const w = W.create(lv), r = rng(seed * 7919 + 13); let f = REST, tgt = REST, sp = 0, flag = -1, who = '', wait = REACT, q = [], old = see(w), n = 0, waves = 0;
  w.finger(REST);
  while (w.state === 'play') {
    if (!q.length && Math.abs(f - tgt) < 1 && (wait -= DT) <= 0) { q = pol(old, waves).slice(); waves++; wait = REACT; }
    if (Math.abs(f - tgt) < 1 && q.length) { const [a, s] = q.shift(); tgt = Math.max(5, Math.min(600, gauss(r, a, 12 * Z))); sp = s * Math.max(.6, gauss(r, 1, .12 * Z)); }
    f += Math.max(-sp * DT, Math.min(sp * DT, tgt - f)); w.finger(f); w.step(DT); if (flag < 0 && w.stuck >= 0) { flag = w.t; who = w.bodies[w.stuck].kind; }
    if (flag >= 0 && w.bodies[w.stuck].ok) { bad++; console.log('ASSERT FAILED: the hopeless one got there, level', lv.id, 'seed', seed, who, w.t.toFixed(2)); break; }   // the stricter test: not one of them may ever be content
    if (++n % 12 === 0) old = see(w);
    if (log) for (const e of w.events) log.push(w.t.toFixed(1) + ' ' + e.e + (e.i >= 0 ? ' ' + w.bodies[e.i].kind : '')); w.events.length = 0;
  }
  const c = ST[lv.id] = ST[lv.id] || {lost: 0, flag: 0, lead: [], won: 0, kinds: {}};
  if (w.state === 'won') { if (flag >= 0) { c.won++; console.log('ASSERT FAILED: won after stuck, level', lv.id, 'seed', seed, who, flag.toFixed(2), JSON.stringify(lv.bodies)); } }
  else { c.lost++; if (flag >= 0) { c.flag++; c.lead.push(w.t - flag); c.kinds[who] = (c.kinds[who] || 0) + 1; } }
  return {win: w.state === 'won', why: w.why + (w.who >= 0 ? ' ' + w.bodies[w.who].kind : ''), t: w.t, waves};
}
function solo(b) {                                            // the right wave for one body, ignoring all others
  const {k, y, g} = b;
  if (k === 'ball') return y <= g + 30 ? [[g, F], [g - 60, S], [REST, S]] : [[y + 30, F], [g - 5, F], [g - 60, S], [REST, S]];
  if (k === 'turtle') return [[y + 35, F], [5, F], [REST, F]];
  if (k === 'boat') return y <= g ? [[g + DEEP, F], [REST, S]] : [[y + DEEP + 30, F], [g + DEEP - GRIP + 10, F], [REST, S]];
  if (k === 'toddler') return [[g - 45, S], [REST, S]];
  return [[y + 25, F], [REST, F]];
}
const G = (B, k) => B.find(b => b.k === k), un = (B, k) => { const b = G(B, k); return b && !b.ok ? b : null; };
const far = B => { const o = B.filter(b => !b.ok && b.k !== 'castle').sort((a, b) => b.y - a.y); return o.length ? solo(o[0]) : [[REST, S]]; };
const cyc = (up, pk, dn) => () => [[pk, up], [REST, dn]];
// level 7: quick to put the boat in its place, calmly on for ball and sunbather, calmly back past the boat, then rush for the turtle
function two(B, n) {
  const o = G(B, 'boat'), b = G(B, 'ball'), t = G(B, 'turtle');
  if (!n) return [[o.g + DEEP - 3, F], [b.g - 14, S], [(t.y + o.g + 10) / 2, S], [5, F], [REST, F]];
  return !t.ok ? [[t.y + 14, F], [5, F], [REST, F]] : solo(un(B, 'ball') || un(B, 'bather') || o);
}
const P = [
  B => solo(G(B, 'ball')),
  B => solo(G(B, 'turtle')),
  B => { const b = un(B, 'ball'); if (b) return b.y <= b.g + 30 ? [[b.g, F], [b.g - 70, S], [5, F], [REST, F]] : solo(b); return solo(G(B, 'turtle')); },
  B => { const b = un(B, 'ball'), c = un(B, 'boat'); if (b && c && c.y <= c.g - 35) return [[c.g + DEEP, F], [b.g, S], [REST, S]]; return solo(b || c || G(B, 'boat')); },
  B => solo(un(B, 'toddler') || un(B, 'ball') || G(B, 'boat')),
  (B, n) => n ? solo(un(B, 'turtle') || B.filter(b => b.k === 'ball' && !b.ok).sort((a, b) => a.g - b.g)[0]) : [[268, S], [212, S], [465, S], [405, S], [5, F], [REST, F]],
  (B, n) => two(B, n),
  B => { const d = un(B, 'toddler'), b = un(B, 'ball'); if (d) return b ? [[d.g - 35, S], [b.g - 5, F], [b.g - 60, S], [REST, S]] : solo(d); return solo(b || G(B, 'turtle')); },
  B => { const d = un(B, 'toddler'), b = un(B, 'ball'); if (d) return b ? [[d.g - 45, S], [b.g - 20, F], [b.g - 60, S], [REST, S]] : solo(d); return solo(b || un(B, 'bather') || G(B, 'boat')); },
  B => { const c = un(B, 'boat'), b = un(B, 'ball'), t = G(B, 'turtle'); if (b && c) return [[b.g + 20, S], [b.g - 38, S], [c.g - 22, F], [REST, S]]; return solo(c || b || t); },
  (B, n) => n ? solo(un(B, 'toddler') || un(B, 'ball') || un(B, 'boat') || G(B, 'turtle')) : [[418, S], [258, S], [458, F], [290, S], [5, F], [REST, F]]];
function rate(lv, pol, n, s0 = 1000) {
  let w = 0, t = 0, v = 0; const why = {};
  for (let i = 0; i < n; i++) { const r = run(lv, pol, s0 + i); if (r.win) { w++; t += r.t; v += r.waves; } else why[r.why] = (why[r.why] || 0) + 1; }
  return {p: Math.round(100 * w / n), t: t / w, v: v / w, why: Object.entries(why).map(e => e.join(' ')).join(', ')};
}
// a blind cycle: the best of 11 heights on other seeds, then fresh tries
function tuned(lv, up, dn) { let b = 0, bp = -1; for (let p = 150; p <= 580; p += 43) { const q = rate(lv, cyc(up, p, dn), 5, 5000).p; if (q > bp) { bp = q; b = p; } } return rate(lv, cyc(up, b, dn), N).p; }
function recipe(lv, up) { let b = [0, 0], bp = -1; const second = lv.bodies.filter(x => x.kind === 'boat').map(x => x.goal + DEEP); if (!second.length) second.push(REST);
  const pol = (h, d, p2) => (B, n) => n % 2 ? [[p2, F], [REST, S]] : [[h, up], [h - d, S], [5, F], [REST, F]];
  for (let h = 200; h <= 560; h += 24) for (const d of [0, 45]) { const q = rate(lv, pol(h, d, second[0]), 5, 5000).p; if (q > bp) { bp = q; b = [h, d]; } } return rate(lv, pol(b[0], b[1], second[0]), N).p; }
if (arg('trace', 0)) { for (const i of only) { const l = [], r = run(W.LEVELS[i - 1], P[i - 1], 1003, l); console.log(i, r.win ? 'won' : r.why, '|', l.join(', ')); } process.exit(); }
// --vary=1 --only=part : variants of level 7's numbers
if (arg('vary', 0)) {
  const all = []; for (const bg of [225, 245]) for (const ball of [400, 420]) for (const dc of [0, 12]) for (const ty of [225, 240]) all.push([bg, ball, bg + dc, ty]);
  for (let i = only[0] - 1; i < all.length; i += 4) { const [bg, ball, c, ty] = all[i], B = (kind, x, y, goal) => ({kind, x, y, goal: goal === undefined ? null : goal});
    const lv = {id: 7, bodies: [B('boat', 39, 80, bg), B('ball', 273, 110, ball), B('castle', 195, c), B('turtle', 117, ty), B('bather', 351, 300, 380)]}, p = rate(lv, two, 60);
    console.log(`boat goal ${bg} ball ${ball} castle ${c} turtle ${ty}: PLAN ${p.p} (${p.t.toFixed(1)} s) | up/slow back ${tuned(lv, F, S)} | slow/fast back ${tuned(lv, S, F)} | far ${rate(lv, far, N).p} | calm up ${recipe(lv, S)} | quick up ${recipe(lv, F)} | ${p.why}`); }
  process.exit(); }
if (only.includes(1)) console.log('| Level | fast up, slow back | slow up, fast back | farthest first | recipe, calm up | recipe, quick up | PLAN | plan s | waves | plan fails |\n' + '|---'.repeat(10) + '|');
for (const i of only) { const lv = W.LEVELS[i - 1], p = rate(lv, P[i - 1], N); console.log('| ' + [i + ' ' + lv.name, tuned(lv, F, S), tuned(lv, S, F), rate(lv, far, N).p, recipe(lv, S), recipe(lv, F), p.p, p.t.toFixed(1), p.v.toFixed(1), p.why].join(' | ') + ' |'); }

// waves at random that keep off the castle once it is wet: would win a hopeless try if the flag were wrong
for (const i of only) { const lv = W.LEVELS[i - 1], c = lv.bodies.find(b => b.kind === 'castle'), base = JSON.stringify(ST[i], (k, v) => k === 'lead' ? undefined : v), l = ST[i].lead.slice().sort((a, b) => a - b), q = p => l.length ? l[Math.floor(p * (l.length - 1))].toFixed(1) : '-';
  let won = 0; if (c) { const r = rng(i * 31), n = +arg('wild', 1000); for (let k = 0; k < n; k++) won += run(lv, (B, m) => m ? [[20 + r() * (c.y - 35), r() < .5 ? S : F], [5 + r() * 100, r() < .5 ? S : F]] : [[c.y + 5 + r() * 220, r() < .5 ? S : F], [5 + r() * 200, r() < .5 ? S : F], [REST, S]], 9000 + k).win; }
  console.log(`stuck ${i}: ${base} s before the end, middle ${q(.5)}, 10-90%: ${q(.1)}-${q(.9)}; with wild waves won ${won}, flagged ${ST[i].flag} of ${ST[i].lost} lost, won after flag ${ST[i].won}, hopeless one content after all ${bad}`); }
