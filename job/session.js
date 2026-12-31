const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), Levels = require('./play/levels.js');
const ID = fs.readFileSync('id.txt', 'utf8').trim(), root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (a, input) => cp.execFileSync('git', a, { input, encoding: 'utf8', maxBuffer: 1e8, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
(async () => {
  git(['config', 'user.name', 'offload']); git(['config', 'user.email', 'offload@users.noreply.github.com']);
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; fs.readFile(path.join(root, u === '/' ? 'index.html' : u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(u) || '.html'] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(8123, r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let save = fs.existsSync('save.json') ? fs.readFileSync('save.json', 'utf8') : null, hash = fs.existsSync('hash.txt') ? fs.readFileSync('hash.txt', 'utf8').trim() : '', c, p, cdp, log = [];
  const open = async () => { if (c) await c.close(); c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); p = await c.newPage(); p.on('pageerror', (e) => log.push('ERROR ' + e));
    await p.addInitScript((s) => { if (s && !localStorage.getItem('everybud-pot')) localStorage.setItem('everybud-pot', s); const R = Date, off = new R(2027, 0, 4, 9) - R.now(); window.Date = class extends R { constructor(...x) { if (x.length) super(...x); else super(R.now() + off); } static now() { return R.now() + off; } }; }, save);
    cdp = await c.newCDPSession(p); await p.goto('http://localhost:8123/' + (hash ? '#' + hash : '')); await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 90000 }); };
  const touch = (t, x, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] }), xy = (s) => s.split(',').map(Number);
  const still = () => p.waitForFunction(() => window.Pot && !Pot.moving, null, { timeout: 25000 }).catch(() => {});
  await open(); await still(); const t0 = Date.now(); let last = Date.now(), n = +(fs.existsSync('next.txt') ? fs.readFileSync('next.txt', 'utf8') : 1), prev = '';
  while (Date.now() - t0 < 1350000 && Date.now() - last < 420000) {
    let text = null; try { git(['fetch', '-q', '--depth', '1', 'origin', `+refs/heads/live/${ID}-in:refs/r/in`]); text = git(['show', `refs/r/in:${n}.txt`]); } catch (e) { await wait(700); continue; }
    const pics = {}; log = []; let quit = false;
    for (const line of text.split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#')) { const [cmd, ...a] = line.split(/\s+/);
      try {
        if (cmd === 'quit') quit = true;
        else if (cmd === 'jump') { save = await p.evaluate(() => localStorage.getItem('everybud-pot')); const s = JSON.parse(save || '{}'); for (const k of ['cards', 'done', 'won', 'tapped']) s[k] = s[k] || {}; const N = +a[0] || 6; Levels.slice(0, N - 1).forEach((l) => { if (s.done[l.id]) return; const k = JSON.parse(JSON.stringify(l.solution)); for (const x in l.locked || {}) delete k[x]; s.done[l.id] = 1; s.cards[l.id] = k; s.won[l.id] = k; }); save = JSON.stringify(s); hash = 'level=' + N; await open(); await still(); }
        else if (cmd === 'stroke' || cmd === 'drag') { let f = xy(a[0]); await touch('touchStart', ...f); await wait(60); for (const s of a.slice(1)) { const e = xy(s), k = Math.max(6, Math.round(Math.hypot(e[0] - f[0], e[1] - f[1]) / 9)); for (let i = 1; i <= k; i++) { await touch('touchMove', f[0] + (e[0] - f[0]) * i / k, f[1] + (e[1] - f[1]) * i / k); await wait(16); } f = e; } await touch('touchEnd'); await wait(60); }
        else if (cmd === 'tap') { await touch('touchStart', ...xy(a[0])); await wait(50); await touch('touchEnd'); await wait(60); }
        else if (cmd === 'wait') await wait(Math.min(+a[0], 15000)); else if (cmd === 'still') await still();
        else if (cmd === 'shot') pics[a[0] + '.jpg'] = (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
        else if (cmd === 'film') { const F = [], T = Date.now(), gap = +(a[1] || 700); for (let i = 0; i < 8; i++) { const w = T + i * gap - Date.now(); if (w > 0) await wait(w); const t = Date.now() - T; F.push([t, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]); }
          const q = await b.newPage({ viewport: { width: 1610, height: 1760 } }); await q.setContent('<body style="margin:5px;font:16px sans-serif">' + F.map(([t, d]) => `<div style="display:inline-block;margin:2px 5px">${(t / 1000).toFixed(1)} s<br><img width=390 height=844 src="data:image/jpeg;base64,${d}"></div>`).join('') + '</body>'); pics[a[0] + '.jpg'] = (await q.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'); await q.close(); }
        else log.push('not understood: ' + line);
      } catch (e) { log.push('FAILED ' + line + ' ' + String(e).slice(0, 150)); } }
    save = await p.evaluate(() => localStorage.getItem('everybud-pot')).catch(() => save); const at = await p.evaluate(() => location.hash).catch(() => '');
    const blob = git(['hash-object', '-w', '--stdin'], JSON.stringify({ log, pics, save, at, left: Math.round((1350000 - Date.now() + t0) / 1000) })), tree = git(['mktree'], `100644 blob ${blob}\t${n}.json\n`), com = git(['commit-tree', tree, '-m', 'r' + n]);
    for (let i = 0; i < 4; i++) try { git(['push', '-q', '-f', 'origin', `${com}:refs/heads/live/${ID}-out`]); break; } catch (e) { await wait(1000); }
    n++; last = Date.now(); if (quit) break; }
  await b.close(); srv.close(); process.exit(0);
})();
