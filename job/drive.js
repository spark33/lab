// Plays Every Bud from a list of plain moves (moves.txt), one picture per `shot`. The save carries over: save.json in, out/save.json out.
// Moves: size W H | date Y M D H (month 1-12) | open [hash] | stroke x,y x,y ... (pixels) | tap x,y | wait ms | still | shot name | key K | seed N (levels 1..N solved, before open)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), Levels = require('./play/levels.js');
const root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; fs.readFile(path.join(root, u === '/' ? 'index.html' : u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(u) || '.html'] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let dpr = 1, vp = { width: 390, height: 844 }, date = null, save = fs.existsSync('save.json') ? fs.readFileSync('save.json', 'utf8') : null, p, cdp, c, t0 = Date.now();
  const keep = async () => { if (p) { const s = await p.evaluate(() => localStorage.getItem('everybud-pot')).catch(() => null); if (s) { save = s; fs.writeFileSync('out/save.json', s); } } };
  const touch = (t, x, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] });
  const still = () => p.waitForFunction(() => window.Pot && !Pot.moving, null, { timeout: 25000 }).catch(() => console.log('   (still moving after 25 s)'));
  const xy = (s) => s.split(',').map(Number);
  for (const line of fs.readFileSync('moves.txt', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#')) {
    const [cmd, ...a] = line.split(/\s+/); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's ' + line);
    if (Date.now() - t0 > 240000) { console.log('OUT OF TIME, the rest was not played'); break; }
    try {
      if (cmd === 'size') vp = { width: +a[0], height: +a[1] };
      else if (cmd === 'sharp') dpr = 2; // sharper pictures, about three times slower
      else if (cmd === 'date') date = [+a[0], a[1] - 1, +a[2], +(a[3] || 9), 0];
      else if (cmd === 'seed') { if (c) { await c.close(); c = p = null; } const s = { cards: {}, done: {}, tapped: {}, mute: true, painted: true, won: {} }; Levels.slice(0, +a[0]).forEach((l) => { s.done[l.id] = 1; const k = JSON.parse(JSON.stringify(l.solution)); for (const x in l.locked || {}) delete k[x]; s.cards[l.id] = k; s.won[l.id] = k; }); save = JSON.stringify(s); }
      else if (cmd === 'open') { await keep(); if (c) await c.close(); c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, hasTouch: true, isMobile: vp.width <= 1000 }); p = await c.newPage();
        p.on('pageerror', (e) => console.log('   ERROR ' + e)); p.on('console', (m) => { if (m.type() === 'error') console.log('   console: ' + m.text().slice(0, 200)); });
        await p.addInitScript(([s, d]) => { if (s && !localStorage.getItem('everybud-pot')) localStorage.setItem('everybud-pot', s); if (!d) return; const R = Date, off = new R(...d) - R.now(); window.Date = class extends R { constructor(...x) { if (x.length) super(...x); else super(R.now() + off); } static now() { return R.now() + off; } }; }, [save, date]);
        cdp = await c.newCDPSession(p); await p.goto(`http://localhost:${srv.address().port}/` + (a[0] ? '#' + a[0].replace(/^#/, '') : '')); await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 90000 }); }
      else if (cmd === 'stroke') { let f = xy(a[0]); await touch('touchStart', ...f); for (const s of a.slice(1)) { const e = xy(s); for (let i = 1; i <= 6; i++) await touch('touchMove', f[0] + (e[0] - f[0]) * i / 6, f[1] + (e[1] - f[1]) * i / 6); f = e; } await touch('touchEnd'); await wait(60); }
      else if (cmd === 'tap') { await touch('touchStart', ...xy(a[0])); await touch('touchEnd'); await wait(60); }
      else if (cmd === 'key') await p.keyboard.press(a[0]);
      else if (cmd === 'wait') await wait(+a[0]);
      else if (cmd === 'still') await still();
      else if (cmd === 'shot') { await p.screenshot({ path: `out/${a[0]}.png` }); const s = await p.evaluate(() => ({ name: document.getElementById('name').textContent, words: document.getElementById('goal').textContent, spoken: document.getElementById('live').textContent, buttons: [...document.querySelectorAll('button')].map((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' ? `${e.getAttribute('aria-label') || e.textContent}@${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)} (${Math.round(r.width)}x${Math.round(r.height)})` : null; }).filter(Boolean) })); console.log('   ' + JSON.stringify(s)); }
      else console.log('   unknown move');
    } catch (e) { console.log('   FAILED ' + String(e).slice(0, 200)); }
  }
  await keep(); await b.close(); srv.close();
})();
