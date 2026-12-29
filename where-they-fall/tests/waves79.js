// How pressed are waves 7 to 9? node waves79.js <new|careful|slow> <from> <seeds>, TUNE='{"waves":{"7":[...]}}' for a variant. One JSON line per seed-set: per run [win, last wave, lamps out per wave 7..9 (null = not reached), how many reached row 11 of 14 per wave 7..9]
const B = require('./bots.js'), G = require('./play/engine.js'), step = G.step, EASY = JSON.parse(process.env.TUNE || '{}').easy ? { easy: 1 } : {}; let deep = {};
G.step = s => { step(s); if (s.wave > 6 && s.wave < 10) for (const o of s.cr) if (o.y >= 11) (deep[s.wave] = deep[s.wave] || new Set()).add(o.id); };
const [, , who, from, n] = process.argv, out = [], M = { new: ['new', {}], careful: ['careful', { kinds: 2, reads: 4 }], slow: ['careful', { kinds: 2, reads: 4, every: 120 }] }[who];
for (let i = 0; i < +n; i++) { deep = {}; const r = B.play(+from + i, M[0], Object.assign({}, M[1], EASY)); const at = a => [6, 7, 8].map(k => a.length > k ? a[k] : null); out.push([r.win, r.wave, at(r.out), [7, 8, 9].map((w, k) => r.out.length > w - 1 ? (deep[w] || { size: 0 }).size : null), r.stuck ? 1 : 0]); }
console.log(JSON.stringify({ who, out }));
