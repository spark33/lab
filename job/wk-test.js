// The pot level in Safari's engine: load, paint with the pointer, wrong answer, win, Again.
const { webkit, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
let bad = 0; const ok = (c, w) => { console.log((c ? 'ok ' : 'FAIL ') + 'safari: ' + w); if (!c) bad++; };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const b = await webkit.launch(), c = await b.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 1 }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${srv.address().port}/#q=0&level=7`);
  const gl = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g ? g.getParameter(g.VERSION) : null; }); console.log('webgl2', gl);
  await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 60000 });
  const at = (n) => p.evaluate((n) => Pot.at(...n), n), get = (k) => p.evaluate((k) => Pot[k], k);
  const still = () => p.waitForFunction(() => !Pot.moving, null, { timeout: 90000 });
  async function stroke(ns) { let a = await at(ns[0]); await p.mouse.move(...a); await p.mouse.down(); for (const n of ns.slice(1)) { const e = await at(n); for (let i = 1; i <= 6; i++) await p.mouse.move(a[0] + (e[0] - a[0]) * i / 6, a[1] + (e[1] - a[1]) * i / 6); a = e; } await p.mouse.up(); }
  await still(); await stroke([[0, 0], [0, 1], [-1, 1]]); await stroke([[0, 1], [0, 2]]); ok(await get('used') === 3, 'three stems painted'); await still();
  ok((await get('goals')).hitNests.length > 0, 'the wrong answer tips a nest'); await p.screenshot({ path: 'out/wk-nest.png' });
  await p.tap('#b-clear'); ok(await get('used') === 0, 'Clear by touch'); await stroke([[0, 0], [0, 1], [-1, 2]]); await stroke([[0, 1], [0, 2]]); ok(await get('ok'), 'solved'); await p.waitForFunction(() => !document.getElementById('b-skip').hidden, null, { timeout: 60000 }); ok(await get('state') === 'show', 'the Skip tile comes up');
  await p.waitForFunction(() => Pot.state === 'won', null, { timeout: 120000 }); await still(); await p.screenshot({ path: 'out/wk-won.png' }); ok(true, 'the replay ends'); await p.tap('#b-play'); await p.waitForFunction(() => !document.getElementById('b-skip').hidden, null, { timeout: 60000 }); await p.tap('#b-skip'); ok(await get('state') === 'won', 'Skip by touch'); await p.waitForTimeout(700);
  await p.tap('#b-again'); ok(await get('used') === 0 && await get('state') === 'play', 'Again by touch');
  ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | ').slice(0, 600)); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL safari crashed ' + String(e.stack || e).slice(0, 700)); process.exit(1); });
