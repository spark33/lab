// Paints the stored answer of every daily puzzle on the real pot with real touches and checks that it wins.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }, D = require('./play/daily.js').list, E = require('./play/engine.js'), sh = +process.argv[2], of = +process.argv[3], pics = (process.env.PICS || '').split(',');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage(); let bad = 0, n = 0;
  p.on('pageerror', (e) => { bad++; console.log('FAIL page error ' + e); }); const s = await c.newCDPSession(p), touch = (t, q) => s.send('Input.dispatchTouchEvent', { type: t, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }), at = (k) => p.evaluate((k) => Pot.at(...k), k);
  await p.goto(`http://localhost:${srv.address().port}/#q=0&level=16`); await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 60000 });
  for (const [i, L] of D.entries()) { if (i % of !== sh) continue; await p.evaluate((n) => { location.hash = 'q=0&level=' + n; }, 16 + i); await wait(350);
    if (await p.evaluate(() => Pot.num) !== 16 + i) { bad++; console.log('FAIL did not open ' + L.id); continue; }
    if (pics.includes(L.id)) { await p.waitForFunction(() => !Pot.moving, null, { timeout: 30000 }).catch(() => {}); await p.screenshot({ path: `out/${L.id}-start.png` }); }
    const card = L.solution.A; for (const st of card.stems) { const a = await at([st[0], st[1]]), e = await at(E.stemEnd(st)); await touch('touchStart', a); for (let k = 1; k <= 6; k++) await touch('touchMove', [a[0] + (e[0] - a[0]) * k / 6, a[1] + (e[1] - a[1]) * k / 6]); await touch('touchEnd'); }
    const have = await p.evaluate(() => Pot.card), tog = [...new Set([...Object.keys(have.buds), ...Object.keys(card.buds)])].filter((k) => !have.buds[k] !== !card.buds[k]);
    for (const k of tog) { const q = await at(E.unkey(k)); await touch('touchStart', q); await touch('touchEnd'); }
    const ok = await p.evaluate(() => Pot.ok), used = await p.evaluate(() => Pot.used); n++; console.log((ok ? 'ok ' : 'FAIL ') + L.id + ' ' + used + ' stems, ' + tog.length + ' taps'); if (!ok) bad++;
    if (pics.includes(L.id)) { await wait(500); await p.waitForFunction(() => !Pot.moving, null, { timeout: 30000 }).catch(() => {}); await p.screenshot({ path: `out/${L.id}-won.png` }); } }
  console.log(`shard ${sh}: ${n} painted, ${bad} bad`); await b.close(); process.exit(bad ? 1 : 0); })().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
