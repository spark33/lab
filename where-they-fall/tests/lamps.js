// lamps.js <n> <from> : whole bot games. One line per game: bot, seed, won, stuck, minutes, [wave, lamps before, lamps lost, lost the game, creatures in] per wave
const G = require('./play/engine.js'), B = require('./bots.js'), n = +process.argv[2], F = +process.argv[3];
const step = G.step; let rows, cur;
G.step = s => { step(s); if (!cur || cur[0] !== s.wave) rows.push(cur = [s.wave, s.lit + s.lostHere, 0, 0, 0]); for (const e of s.ev) if (e.k === 'in') cur[4]++; cur[2] = s.lostHere; cur[3] = s.phase === 'lost' ? 1 : 0; };
for (let i = 0; i < n; i++) for (const [name, mode, o] of [['newcomer', 'new', {}], ['careful', 'careful', {}], ['good', 'careful', { kinds: 2, reads: 4 }], ['goodslow', 'careful', { kinds: 2, reads: 4, every: 120 }]]) {
  rows = []; cur = null; const r = B.play(F + i, mode, o); console.log(JSON.stringify([name, F + i, r.win ? 1 : 0, r.stuck ? 1 : 0, +(r.t / 60).toFixed(2), rows])); }
