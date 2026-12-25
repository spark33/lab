// node rig.js moves.txt : replays a list of moves on the real page, on a virtual clock, and takes the pictures asked for. Coordinates are picture pixels (780 x 1688).
const P = require('puppeteer-core'), fs = require('fs'), nap = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await P.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'], protocolTimeout: 400000 });
  const p = await br.newPage(), log = s => { console.log(s); }; p.on('pageerror', e => log('PAGE ERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') log('CONSOLE ERROR ' + m.text().slice(0, 300)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await p.evaluateOnNewDocument(() => { let now = 1000, q = [], T = [], id = 1; const real = window.setTimeout.bind(window); window.__clicks = 0; addEventListener('click', () => { window.__clicks++; }, true); window.__landed = n => new Promise(r => { let k = 0; const f = () => window.__clicks > n || k++ > 40 ? real(r, 20) : real(f, 10); f(); }); performance.now = () => now; window.clearTimeout = i => { T = T.filter(t => t[2] !== i); }; window.requestAnimationFrame = f => { q.push(f); return id++; }; window.setTimeout = (f, ms) => { T.push([now + (ms || 0), f, id]); return id++; };
    window.__go = sec => { const end = now + sec * 1000; while (now < end - 1) { now += 50; const last = now >= end - 1; if (window.__f) __f.V.noDraw = !last; const c = q; q = []; for (const f of c) f(now); const d = T.filter(t => t[0] <= now); T = T.filter(t => t[0] > now); for (const t of d) t[1](); } }; });
  await p.goto('file://' + __dirname + '/play/index.html#seed=5'); await p.evaluate(() => { __f.V.fixed = 1; __go(2); });
  const go = s => p.evaluate(s => __go(s), s), t0 = Date.now(); let n = 0, wave = 0, was = '';
  for (const raw of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const l = raw.replace(/#.*/, '').trim(); if (!l) continue; n++; const [k, ...a] = l.split(/\s+/), v = a.map(x => +x / 2);
    if (Date.now() - t0 > 400000) { log('stopped at line ' + n + ': the replay ran out of time'); break; }
    if (k === 'tap') { const c = await p.evaluate(() => __clicks); await p.touchscreen.tap(v[0], v[1]); await p.evaluate(c => __landed(c), c); /* Chrome sends the click a little after the tap returns: the clock waits for it, or the same moves can play a different game */ await go(.15); }
    else if (k === 'drag') { const t = await p.touchscreen.touchStart(v[0], v[1]); for (let i = 1; i <= 6; i++) { await t.move(v[0] + (v[2] - v[0]) * i / 6, v[1] + (v[3] - v[1]) * i / 6); await go(.05); } await t.end(); await go(.15); }
    else if (k === 'wait') { let left = Math.min(120, +a[0] || 1); while (left > 0) { await go(Math.min(5, left)); left -= 5; } }
    else if (k === 'shot') { await go(.05); await nap(450); await p.screenshot({ path: 'out/' + (a[0] || 'shot' + n).replace(/[^\w-]/g, '') + '.png' }); }
    else log('line not understood: ' + l);
    const at = await p.evaluate(() => { const s = __f.s; return [s.seed, s.wave, s.phase, s.lit, s.rng, s.towers.length, Math.round(s.clock * 30)].join(' '); }), seed = at.split(' ')[0]; log(n + ' ' + l + ' > ' + at); /* seed, wave, phase, lamps, random state, towers, steps: compare two runs line by line */ if (was && was !== at.split(' ')[4] + seed && +at.split(' ')[1] < wave) log('a new game began here'); wave = +at.split(' ')[1]; was = at.split(' ')[4] + seed; }
  await go(.05); await nap(450); await p.screenshot({ path: 'out/last.png' }); log('played ' + n + ' lines'); await br.close();
})().catch(e => { console.log('rig failed: ' + e.message); process.exit(1); });
