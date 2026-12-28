// Plays the pot level with real touches in Chrome (software graphics). PART: play | shots | replay | sizes | desk | levels | speed
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const part = process.env.PART || 'play', root = path.join(__dirname, 'play'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
let failed = 0; const ok = (c, what) => { console.log((c ? 'ok ' : 'FAIL ') + what); if (!c) failed++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }); await new Promise((r) => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function open(hash = '', o = {}) {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, o)), p = await c.newPage();
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|swiftshader|software/i.test(m.text())) errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(String(e)));
    p.cdp = await c.newCDPSession(p); if (o.slowCpu) await p.cdp.send('Emulation.setCPUThrottlingRate', { rate: o.slowCpu });
    await p.goto(url + '#' + hash); await p.waitForFunction(() => window.Pot && Pot.stats.first, null, { timeout: 60000 }); return p; }
  const touch = (p, t, x, y) => p.cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' || t === 'touchCancel' ? [] : [{ x, y }] });
  const at = (p, q, r) => p.evaluate(([q, r]) => Pot.at(q, r), [q, r]);
  async function stroke(p, nodes, o = {}) { let a = await at(p, ...nodes[0]); await touch(p, 'touchStart', ...a); for (const n of nodes.slice(1)) { const e = await at(p, ...n), k = o.steps || 6; for (let i = 1; i <= k; i++) await touch(p, 'touchMove', a[0] + (e[0] - a[0]) * i / k, a[1] + (e[1] - a[1]) * i / k); a = e; } if (!o.hold) await touch(p, 'touchEnd'); }
  const tap = async (p, q, r) => { const a = await at(p, q, r); await touch(p, 'touchStart', ...a); await touch(p, 'touchEnd'); };
  const press = async (p, id) => { const r = await p.locator('#b-' + id).boundingBox(); await touch(p, 'touchStart', r.x + r.width / 2, r.y + r.height / 2); await touch(p, 'touchEnd'); await wait(60); };
  const still = (p, t = 60000) => p.waitForFunction(() => !Pot.moving, null, { timeout: t }), get = (p, k) => p.evaluate((k) => Pot[k], k), shot = (p, n) => p.screenshot({ path: `out/${n}.png` });
  const until = (p, st, t = 90000) => p.waitForFunction((s) => Pot.state === s, st, { timeout: t });
  const WRONG = [[[0, 0], [0, 1], [-1, 1]], [[0, 1], [0, 2]]]; // the side stem points down: the plant droops into a nest
  const small = { viewport: { width: 390, height: 844 } };

  if (part === 'play') {
    const p = await open('', small); await still(p);
    ok(await get(p, 'used') === 0, 'starts with an empty pot');
    const d0 = await p.evaluate(() => Pot.stats.draws); await wait(700); ok(await p.evaluate(() => Pot.stats.draws) === d0, 'no frames drawn while nothing moves');
    await stroke(p, WRONG[0]); ok(await get(p, 'used') === 2, 'one drag over two dots paints two stems');
    await stroke(p, WRONG[1]); ok(await get(p, 'used') === 3, 'a third stem from the joint');
    ok(!(await get(p, 'ok')) && (await get(p, 'goals')).hitNests.length > 0, 'the wrong answer touches a nest');
    ok(await get(p, 'state') === 'play', 'a wrong answer does not win'); await still(p);
    ok(await get(p, 'grown') === await get(p, 'standing') && await get(p, 'grown') > 10, 'the plant is fully grown at rest: ' + await get(p, 'grown') + ' stems');
    await stroke(p, [[0, 2], [0, 3]]); ok(await get(p, 'used') === 3, 'no fourth stem');
    await stroke(p, [[0, 1], [-1, 1]]); ok(await get(p, 'used') === 3, 'drawing along a painted stem keeps it');
    await stroke(p, [[-1, 1], [0, 1]]); ok(await get(p, 'used') === 2, 'drawing back over a stem erases it');
    await press(p, 'undo'); ok(await get(p, 'used') === 3, 'Undo brings it back');
    await tap(p, 0, 2); ok(!('0,2' in (await get(p, 'card')).buds), 'tap turns a bud off'); await tap(p, 0, 2); ok('0,2' in (await get(p, 'card')).buds, 'tap turns it on again');
    { const a = await at(p, 0, 1), c = await at(p, 0, 2); await touch(p, 'touchStart', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); await touch(p, 'touchEnd'); ok(await get(p, 'used') === 2, 'tap on the middle of a stem removes it'); await press(p, 'undo'); }
    await press(p, 'day2'); await still(p); ok(await get(p, 'day') === 2 && await get(p, 'standing') < 12, 'day 2 shows a younger plant: ' + await get(p, 'standing') + ' stems');
    await press(p, 'day0'); await still(p); ok(await get(p, 'standing') === 0, 'day 0 is bare'); await press(p, 'play'); await p.waitForFunction(() => Pot.day === 4 && !Pot.running, null, { timeout: 60000 }); ok(true, 'play runs to day 4');
    await press(p, 'clear'); ok(await get(p, 'used') === 0, 'Clear empties the pot'); await still(p); ok(await get(p, 'standing') === 0, 'the plant shrinks back after Clear');
    ok(await p.evaluate(() => scrollX === 0 && scrollY === 0 && visualViewport.scale === 1), 'no scroll or zoom from dragging');
    await p.evaluate(() => { window.log = []; let on = 0; const f = () => { log.push([Pot.state, Pot.grown, Pot.used]); requestAnimationFrame(f); }; f(); });
    await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'ok'), 'the answer is found from an empty pot'); ok(await get(p, 'state') === 'show', 'the win replay starts');
    await until(p, 'won'); const log = await p.evaluate(() => log), s = log.findIndex((l) => l[2] === 3), low = log.findIndex((l, i) => i >= s && l[1] === 0), full = log.findIndex((l, i) => i >= s && l[1] >= 20 && l[1] === Math.max(...log.slice(s).map((m) => m[1])));
    ok(low >= 0 && low < full, 'the finished plant is not shown before the replay (bare at frame ' + low + ', full at ' + full + ')'); ok(await get(p, 'notes') >= 2, 'a glass note for each drop');
    await still(p); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'state') === 'won' && await get(p, 'used') === 3, 'reload keeps the solved plant');
    await press(p, 'again'); ok(await get(p, 'state') === 'play' && await get(p, 'used') === 0, 'Again gives an empty pot'); await still(p);
    await stroke(p, [[0, 0], [0, 1]]); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'used') === 1, 'reload keeps an unfinished twig');
    await press(p, 'sound'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('everybud-pot')).mute), 'the sound button mutes');
    await p.evaluate(() => { document.getElementById('b-undo').disabled || 0; }); await stroke(p, [[0, 1], [0, 2]], { hold: true }); const u1 = await get(p, 'used'); await touch(p, 'touchCancel'); ok(u1 === 2 && await get(p, 'used') === 1, 'a cancelled touch puts the twig back');
  }
  if (part === 'shots') {
    const p = await open('q=0&slow=40', { deviceScaleFactor: 2 }); await wait(1500); await shot(p, '01-empty');
    await stroke(p, [[0, 0], [0, 1]], { hold: true }); { const a = await at(p, 0, 1), c = await at(p, -1, 1); for (const f of [0.2, 0.4, 0.52]) await touch(p, 'touchMove', a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f); await wait(500); await shot(p, '02-stroke'); await touch(p, 'touchMove', ...c); await touch(p, 'touchEnd'); }
    await stroke(p, WRONG[1]); for (let i = 1; i <= 4; i++) { await p.waitForFunction((f) => Pot.grown >= Pot.standing * f, [0, 0.12, 0.38, 0.75, 1][i], { timeout: 90000 }); await shot(p, '03-grow' + i); }
    const n = await get(p, 'standing'); await stroke(p, [[0, 2], [0, 1]]); await wait(300); ok(await get(p, 'standing') < n && await get(p, 'moving'), 'a change in the middle of a regrowth takes over at once'); await stroke(p, WRONG[1]);
    ok(await get(p, 'used') === 3, 'painting goes on during a regrowth');
    const q = await open('q=0', { deviceScaleFactor: 2 }); await stroke(q, WRONG[0]); await stroke(q, WRONG[1]); await still(q); await shot(q, '04-nest'); await press(q, 'day2'); await still(q); await shot(q, '05-day2');
  }
  if (part === 'replay') {
    const p = await open('q=0&slow=8', { deviceScaleFactor: 2 }); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); await until(p, 'show');
    await wait(12500); await shot(p, '06-replay1'); await wait(9000); await shot(p, '06-replay2'); await wait(9000); await shot(p, '06-replay3'); await until(p, 'won'); await still(p); await shot(p, '07-won'); ok(true, 'the replay ends by itself');
  }
  if (part === 'sizes' || part === 'desk') {
    for (const [w, h, n] of [[360, 640, 'small'], [1440, 900, 'desktop'], [430, 932, 'large']].filter((s) => (s[2] === 'desktop') === (part === 'desk'))) { const p = await open('q=0', { viewport: { width: w, height: h }, deviceScaleFactor: n === 'desktop' ? 1 : 2 }); await stroke(p, WRONG[0]); await stroke(p, WRONG[1]); await still(p); await shot(p, `08-${n}`);
      const low = await p.evaluate(() => [...document.querySelectorAll('#ui button:not([hidden])')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 43.9 || r.height < 43.9 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).length); ok(!low, `${w}x${h}: every button at least 44 px and on screen`);
      if (n !== 'large') { await press(p, 'clear'); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); await until(p, 'won'); await still(p); await shot(p, `08-${n}-won`); } await p.context().close(); }
    if (part === 'sizes') { const p = await open('q=0', { reducedMotion: 'reduce' }); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'state') === 'won', 'reduced motion: straight to the end screen'); await p.context().close(); }
  }
  if (part === 'levels') {
    const p = await open('q=0'); for (let n = 1; n <= 15; n++) { await p.evaluate((n) => { location.hash = 'q=0&level=' + n; }, n); await wait(250); await stroke(p, [[0, 0], [0, 1]]); ok(await get(p, 'used') >= 1, 'level ' + n + ' opens and takes a stem'); if ([4, 14].includes(n)) { await still(p); await shot(p, '09-level' + n); } }
  }
  if (part === 'speed') {
    const p = await open('q=0', { deviceScaleFactor: 2, slowCpu: 4 }); const fp = await p.evaluate(() => performance.getEntriesByType('paint').map((e) => [e.name, Math.round(e.startTime)]));
    console.log('LOAD (4x slower CPU, software graphics)', JSON.stringify(fp), 'full scene at', Math.round(await p.evaluate(() => Pot.stats.first)), 'ms'); ok(fp.some((e) => e[1] < 1500), 'something on screen within 1.5 s'); await still(p);
    await stroke(p, WRONG[0]); await stroke(p, WRONG[1]); await still(p); await p.evaluate(() => { Pot.stats.scripts.length = 0; Pot.edits.length = 0; });
    let peak = [0, 0]; for (let i = 0; i < 4; i++) { await tap(p, 0, 2); await wait(900); const c = await p.evaluate(() => [Pot.stats.calls, Pot.stats.tris]); if (c[1] > peak[1]) peak = c; await still(p); }
    const r = await p.evaluate(() => ({ s: Pot.stats.scripts.slice().sort((a, b) => a - b), e: Pot.edits, t: Pot.stats.textures(), px: Pot.stats.px }));
    const m = (a, f) => +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(1);
    console.log('SCRIPT per frame while growing, ms, 4x slower CPU: median', m(r.s, 0.5), 'p95', m(r.s, 0.95), 'frames', r.s.length); console.log('EDIT ms, 4x slower CPU:', r.e.map((x) => +x.toFixed(1)).join(' ')); console.log('DRAW calls and triangles per frame, shadow pass included:', peak.join(' '), 'textures', JSON.stringify(r.t), 'pixel ratio', r.px);
    ok(m(r.s, 0.95) < 12, 'p95 script under 12 ms'); ok(Math.max(...r.e) < 50, 'an edit under 50 ms');
  }
  ok(!errors.length, part + ': no console errors ' + [...new Set(errors)].slice(0, 4).join(' | ').slice(0, 1500)); await b.close(); srv.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + part + ' crashed ' + (e.stack || e).slice(0, 900)); process.exit(1); });
