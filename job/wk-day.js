// Safari's engine: the shelf and the pot of the day, solved with hints and the last stem by hand.
const { webkit, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), Levels = require('./play/levels.js');
const root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
const seed = (n) => { const s = { cards: {}, done: {}, tapped: {}, mute: true, painted: true, won: {} }; Levels.slice(0, n).forEach((l) => { s.done[l.id] = 1; const c = JSON.parse(JSON.stringify(l.solution)); for (const k in l.locked || {}) delete c[k]; s.cards[l.id] = c; s.won[l.id] = c; }); return s; };
let bad = 0; const ok = (c, w) => { console.log((c ? 'ok ' : 'FAIL ') + 'safari day: ' + w); if (!c) bad++; };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const b = await webkit.launch(), c = await b.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 1 }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const sv = seed(7); await p.addInitScript((s) => { if (!localStorage.getItem('everybud-pot')) localStorage.setItem('everybud-pot', s); }, typeof sv === 'string' ? sv : JSON.stringify(sv));
  await p.goto(`http://localhost:${srv.address().port}/#shelf&day=2027-01-05`);
  await p.waitForFunction(() => window.Shelf && Shelf.on && Shelf.stats.ready && Shelf.trip === 0, null, { timeout: 100000 }); await p.screenshot({ path: 'out/wk-shelf.png' }); ok(true, 'the shelf stands');
  await p.click('#pot-today'); await p.waitForFunction(() => !Shelf.on && Shelf.trip === 1, null, { timeout: 30000 }); ok(await p.evaluate(() => Pot.date) === '2027-01-05', 'the pot opens the day');
  let n = 0; while (n < 30 && (await p.evaluate(() => Pot.note)) !== 'The last one is yours.') { await p.click('#b-hint'); n++; await p.waitForTimeout(500); } ok(!(await p.evaluate(() => Pot.ok)) && n < 30, 'hints stop before the last one: ' + n); await p.screenshot({ path: 'out/wk-last.png' });
  const way = await p.evaluate(() => { const level = Today.level(), h = Hint.next(level, Pot.cards, 3), D = Engine.DIRS; for (const [q, r] of D) { const c = JSON.parse(JSON.stringify(Pot.cards)), d = D.findIndex((x) => x[0] === q && x[1] === r), j = h.joint, e = [j[0] + q, j[1] + r]; if (!Engine.canAdd(c.A, ...j, d)) continue; c.A.stems.push([...j, d]); c.A.buds[e.join()] = c.A.buds[j.join()] || 'A'; delete c.A.buds[j.join()]; if (Engine.check(level, c).ok) return [Pot.at(...j), Pot.at(...e)]; } return null; });
  if (way) { const [a, e] = way; await p.mouse.move(...a); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(a[0] + (e[0] - a[0]) * i / 6, a[1] + (e[1] - a[1]) * i / 6); await p.mouse.up(); } ok(await p.evaluate(() => Pot.ok), 'the last stem by hand wins');
  await p.waitForFunction(() => Pot.state === 'won', null, { timeout: 60000 }); await p.waitForTimeout(1500); await p.screenshot({ path: 'out/wk-won.png' });
  await p.click('#b-next'); await p.waitForFunction(() => Shelf.on && Shelf.trip === 0 && Shelf.stats.ready, null, { timeout: 60000 }); await p.waitForTimeout(800); await p.screenshot({ path: 'out/wk-shelf-won.png' });
  ok(/solved in/.test(await p.locator('#pot-today').getAttribute('aria-label')), 'solved on the shelf: ' + await p.locator('#pot-today').getAttribute('aria-label')); ok(!errs.length, 'no errors ' + errs.join(' | ').slice(0, 300)); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e); process.exit(1); });
