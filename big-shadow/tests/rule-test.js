// node rule-test.js [folder with rule.js and pics.js] [grid.json] : play/rule.js against rule.py on the whole floor (python3 export.py grid DIR)
const fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '../play');
global.window = global;
for (const f of ['pics.js', 'rule.js']) (0, eval)(fs.readFileSync(path.join(dir, f), 'utf8'));
const grid = JSON.parse(fs.readFileSync(process.argv[3] || 'grid.json', 'utf8')), R = window.RULE, P = {}, seen = {}, bad = [];
window.PICS.pics.forEach(p => { P[p.id] = p; });
let exact = 0, worst = 0;
for (const [id, st, x, z, e, share, sh] of grid) {
  const p = P[id], s = R.shadows(p, st, x, z), got = R.look(p, st, x, z), k = id + '.' + st + ' ' + got; seen[k] = (seen[k] || 0) + 1;
  const same = s.length === sh.length && s.every((q, i) => q.every((v, j) => v === sh[i][j]) && R.counts(s, q[0]) === sh[i][4]), d = Math.abs(R.share(s) - share);
  worst = Math.max(worst, d); if (d === 0) exact++;
  if (got !== e || !same || d > 1e-12 || !p.states[st].ends[got]) bad.push([id, st, x, z, e, got, same, d]);
}
// figures: every number a number, every pose that is asked for drawn
const F = window.PICS.figs, need = (n, m) => { if (!F[n + '/' + m]) bad.push('no figure ' + n + '/' + m); };
for (const k in F) for (const o of F[k].ops) if (!o.slice(2).every(Number.isFinite) || !/^#[0-9a-f]{6}$/.test(o[1]) || (o[0] === 'd' ? o.length !== 7 : o.length % 2 !== (o[0] === 'p' ? 0 : 1))) bad.push('op ' + k + ' ' + JSON.stringify(o));
for (const p of window.PICS.pics) p.states.forEach(S => {
  for (const n in S.things) need(n, S.pose[n] || 'calm');
  for (const e in S.ends) { const E = S.ends[e]; for (const n in E.after) need(n, E.after[n].pose || S.pose[n] || 'calm'); if (E.window && !['shut', 'empty'].includes(E.window)) need('leo', E.window); }
});
console.log(grid.length + ' points, ' + bad.length + ' different; share the same to the last bit ' + exact + ', worst ' + worst);
console.log(Object.keys(seen).sort().map(k => k + ' ' + seen[k]).join(', '));
bad.slice(0, 20).forEach(b => console.log('BAD', JSON.stringify(b)));
process.exit(bad.length ? 1 : 0);
