// days whose solved plant leaves the drops free: how many drops sit on a bud at the end
const E = global.Engine = require('./play/engine.js'), list = require('./play/daily.js').list;
list.forEach((z, i) => { const l = z.level || z, g = E.grow(l, z.solution), end = g.buds, d = l.drops || [], on = d.filter(([q, r]) => end.some((b) => b.q === q && b.r === r)).length; console.log(new Date(Date.UTC(2027, 0, 4 + i)).toISOString().slice(5, 10), 'drops', d.length, 'on a bud', on, 'flowers', end.length, 'nests', (l.nests || []).length, 'rings', (l.blooms || []).length); });
