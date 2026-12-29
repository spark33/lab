// node pack.js <state.json> : player 16's wave 13 (seed 33) again without a browser, same card, tower, flags and button presses. What the pack does, second by second. Uses the page's own code for the flag button.
const fs = require('fs'), G = require(process.env.ENGINE || '../play/engine.js'), app = fs.readFileSync(__dirname + '/../play/app.js', 'utf8').split('\n');
const a = app.findIndex(l => /dueSoon = |function dueSoon/.test(l)), b = app.findIndex(l => /^let offer = /.test(l));
if (process.env.HOLD) G.T.hold = +process.env.HOLD;
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); s.ev = []; G.refresh(s);
const page = new Function('G', 's', app.slice(a, b).join('\n') + '\nreturn { plan, strand };')(G, s);
G.choose(s, s.offer.findIndex(o => o.type === 'kiln')); G.use(s, s.hand.length - 1, G.at(8, 7));
const nth = id => { const m = id.match(/(\D+)(\d)/); return s.towers.filter(t => t.type === m[1])[m[2] - 1]; };
for (const [id, x, y] of [['kiln2', 8, 9], ['kiln1', 6, 3], ['hook1', 5, 10], ['hook3', 7, 5], ['bow2', 6, 10], ['bow1', 9, 7]]) console.log(id, G.moveMark(s, nth(id).id, x, y), nth(id).mx, nth(id).my);
page.strand(); G.start(s);
const press = [14.1, 20.1], ev = {}; let k = 0, ver = 0, next = 0, prev = new Map();
while (s.phase === 'wave' && k++ < 6000) {
  if (press.length && s.t >= press[0]) { press.shift(); const p = page.plan(); console.log('PRESS', s.t.toFixed(1), p.map(o => o.t.type + ' ' + o.was + ' > ' + o.x + ',' + o.y).join(' | ')); for (const o of p) G.moveMark(s, o.t.id, o.x, o.y); page.strand(); }
  G.step(s); if (s.ver !== ver) { ver = s.ver; page.strand(); }
  for (const e of s.ev) { ev[e.k] = (ev[e.k] || 0) + 1; if (e.k === 'crumble') console.log('  dug through', G.X(e.c) + ',' + G.Y(e.c), 'at', s.t.toFixed(1)); if (e.k === 'rise' && e.l === 1) console.log('  new ridge', G.X(e.c) + ',' + G.Y(e.c), 'at', s.t.toFixed(1)); } s.ev.length = 0;
  if (s.t >= next) { next += 2; const n = {}, at = {}; let far = 0, plates = 0, hp = 0; for (const o of s.cr) { n[o.kind] = (n[o.kind] || 0) + 1; const c = Math.round(o.x) + ',' + Math.round(o.y); at[c] = (at[c] || 0) + 1; const q = prev.get(o.id); if (q) far += Math.hypot(o.x - q[0], o.y - q[1]); plates += o.sh; hp += o.hp / o.max; } prev = new Map(s.cr.map(o => [o.id, [o.x, o.y]]));
    const dig = s.cr.filter(o => o.dig), cells = [...new Set(dig.map(o => o.n))].map(c => `${G.X(c)},${G.Y(c)} h${s.heft[c]} ${Math.round(s.dug[c] * 100)}%`), hit = ['shot', 'hit', 'die', 'yank', 'slam', 'jolt'].map(q => q + ' ' + (ev[q] || 0)).join(' '); for (const q in ev) delete ev[q];
    const L = s.cr.length || 1; console.log(s.t.toFixed(0).padStart(3), JSON.stringify(n), 'to come', s.queue.length, '| moved', (far / L).toFixed(2), 'slow', (s.cr.reduce((a, o) => a + o.slow, 0) / L).toFixed(2), 'stunned', s.cr.filter(o => o.stun > 0).length, '| digging', dig.length, cells.join(' '), '| plates', (plates / L).toFixed(1), 'hp', (hp / L).toFixed(2), '|', hit, '|', Object.entries(at).sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q.join(' x')).join('  ')); }
}
console.log('END', s.phase, s.t.toFixed(1), 'lamps', s.lit);
