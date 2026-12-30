// Pictures of the game at named moments. usage: node see.js <play dir> <prefix> <scene> ...   scene: name[@WxH]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, pre, ...scenes] = process.argv.slice(2), root = path.join(__dirname, dir), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.woff2': 'font/woff2' };
const Levels = require('./' + dir + '/levels.js'), E = require('./' + dir + '/engine.js');
const sol = (n) => { const s = { cards: {}, done: {}, tapped: {}, mute: true, painted: true, won: {} }; Levels.slice(0, n).forEach((l) => { s.done[l.id] = 1; const c = JSON.parse(JSON.stringify(l.solution)); for (const k in l.locked || {}) delete c[k]; s.cards[l.id] = c; s.won[l.id] = c; }); return s; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const one = async (sc) => { const t0 = Date.now(), [name, size] = sc.split('@'), [w, h] = (size || '390x844').split('x').map(Number);
    let save = { cards: {}, done: {}, tapped: {}, mute: true, painted: true }, hash = 'q=0', act = null; const m = /^([a-z]+)(\d*)(.*)$/.exec(name), n = +m[2] || 7;
    if (m[1] === 'won') { save = sol(15); hash += '&level=' + n; } // solved, end picture
    else if (m[1] === 'empty') hash += '&level=' + n;
    else if (m[1] === 'first') { save = null; hash += '&level=1'; }
    else if (m[1] === 'part' || m[1] === 'wrong' || m[1] === 'day' || m[1] === 'live') { hash += '&level=' + n; const l = Levels[n - 1], c = JSON.parse(JSON.stringify(l.solution)); for (const k in l.locked || {}) delete c[k]; const a = c.A;
      if (a && m[1] !== 'wrong' && a.stems.length > 1) { a.stems.pop(); const nodes = E.nodes(a); for (const k in a.buds) if (!(k in nodes)) delete a.buds[k]; a.stems.forEach((s) => { const e = E.key(...E.stemEnd(s)); if (!a.stems.some((x) => E.key(x[0], x[1]) === e)) a.buds[e] = a.buds[e] || 'A'; }); }
      if (m[1] === 'wrong') Object.assign(c, { A: { stems: [[0, 0, 0], [0, 1, 4], [0, 1, 0]], buds: { '-1,1': 'A', '0,2': 'A' } } }); save.cards[l.id] = c; if (m[1] === 'day') act = async (p) => { await p.click('#b-day2'); }; }
    else if (m[1] === 'spent') { const l = Levels[n - 1], st = [], bend = [[0, 0, 0], [0, 1, 0], [0, 2, 1], [1, 2, 0], [1, 3, 1], [2, 3, 0]].slice(0, l.budget); hash += '&level=' + n; const e = E.key(...E.stemEnd(bend[bend.length - 1])); save.cards[l.id] = { A: { stems: bend, buds: { [e]: 'A' } } }; } // spentN: level N with every stem used, not solved
    else if (m[1] === 'near') { hash += '&level=5'; save.cards.stair = { A: { stems: [[0, 0, 1], [1, 0, 0], [1, 1, 0]], buds: { '1,2': 'A' } } }; } // Bamboo, right, up, up: the plant passes one step beside the upper drop
    else if (m[1] === 'shelf') { save = sol(n); hash += '&shelf&day=2027-01-0' + (m[3] || 6); }
    else if (m[1] === 'daily') { save = sol(7); hash += '&day=2027-' + (m[3].replace(/\D/g, '') || '01') + '-' + m[2]; }
    else if (m[1] === 'dailywon') { save = sol(7); const mo = m[3].replace(/\D/g, '') || '01', d = `2027-${mo}-${m[2]}`, list = require('./' + dir + '/daily.js').list, z = list[Math.round((Date.UTC(2027, +mo - 1, +m[2]) - Date.UTC(2027, 0, 4)) / 864e5)]; const c = JSON.parse(JSON.stringify(z.solution)); save.days = { [d]: { cards: c, won: c } }; hash += '&day=' + d; } // dailywon15, dailywon05-02: that day, solved
    else if (m[1] === 'offer') { save = sol(9); hash += '&offer'; }
    let shotAt = 0; if (m[1] === 'show') { save = sol(15); hash += '&slow=4&level=' + n; shotAt = +m[3].slice(1); } // showN-SECONDS: the replay of level N, that many game seconds after the tap
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.DPR || 2), hasTouch: true, isMobile: true }), p = await c.newPage(), errs = [];
    p.on('console', (x) => { if (['error', 'warning'].includes(x.type()) && !/GPU stall|GL Driver|swiftshader|software/i.test(x.text())) errs.push(x.text()); }); p.on('pageerror', (x) => errs.push(String(x.stack || x)));
    if (save) await c.addInitScript((s) => { if (!localStorage.getItem('everybud-pot')) localStorage.setItem('everybud-pot', s); }, JSON.stringify(save));
    const still = async () => { const end = Date.now() + 60000; await sleep(200); while (Date.now() < end && await p.evaluate(() => Pot.moving)) await sleep(60); };
    try { await p.goto(`http://localhost:${srv.address().port}/#${hash}`); await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 60000 }); if (m[1] === 'shelf') await p.waitForFunction(() => window.Shelf && Shelf.stats.ready, null, { timeout: 150000 }); await still(); if (act) { await act(p); await still(); }
      if (shotAt) { await p.click('#b-play'); await sleep(shotAt * 4000); }
      if (process.env.EVAL) { console.log(await p.evaluate(process.env.EVAL)); await still(); }
      await p.screenshot({ path: `out/${pre}${sc}.png` }); console.log(sc, 'ms', Date.now() - t0, JSON.stringify(await p.evaluate(() => ({ st: Pot.state, calls: Pot.stats.calls, tris: Pot.stats.tris, clash: Pot.clash })))); } catch (e) { errs.push(String(e).slice(0, 500)); await p.screenshot({ path: `out/${pre}${sc}-err.png` }).catch(() => {}); }
    errs.slice(0, 5).forEach((x) => console.log('ERROR', sc, x.slice(0, 1800))); await c.close(); };
  const q = [...scenes]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); await b.close(); process.exit(0); })();
