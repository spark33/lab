const { play } = require('./bots.js'); const [, , tag, who, near, from, n, secs] = process.argv, t0 = Date.now(), w = +near, R = [];
for (let i = 0; i < +n && Date.now() - t0 < +secs * 1000; i++) { const r = play(+from + i, who, w ? { fell: w, fe: w <= 5 ? 6 : 30 } : {}); R.push({ s: +from + i, win: r.win, wave: r.wave, lit: r.lit, by: r.by, out: r.out, felled: r.felled, on: r.fellOn, stuck: r.stuck ? 1 : 0 }); }
console.log(JSON.stringify({ tag, who, near: w, R }));
