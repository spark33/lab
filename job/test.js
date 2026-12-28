// Plays the pot level with real touches in Chrome (software graphics). PART: play | shots | replay | sizes | desk | levels | speed | cards | rings | all1 | all2 | all3 | lost | next | why | pics15 | count | first | rowan | stop | wall | keep | walk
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
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !(o.losing && /CONTEXT_LOST|context lost/i.test(m.text())) && !/GPU stall|GL Driver|swiftshader|software/i.test(m.text())) errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(String(e)));
    p.cdp = await c.newCDPSession(p); if (o.slowCpu) await p.cdp.send('Emulation.setCPUThrottlingRate', { rate: o.slowCpu });
    if (!/level=/.test(hash) && !o.first) hash += (hash ? '&' : '') + 'level=7'; // the older parts play Larch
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
    await p.waitForFunction(() => Pot.hint.ghost, null, { timeout: 30000 }); await p.waitForFunction(() => !Pot.hint.ghost, null, { timeout: 30000 }); await still(p); ok(true, 'the ghost stroke plays by itself on a new player\'s empty pot, then rests'); const d0 = await p.evaluate(() => Pot.stats.draws); await wait(700); ok(await p.evaluate(() => Pot.stats.draws) === d0, 'no frames drawn while nothing moves');
    await stroke(p, WRONG[0]); ok(await get(p, 'used') === 2, 'one drag over two dots paints two stems');
    await stroke(p, WRONG[1]); ok(await get(p, 'used') === 3, 'a third stem from the joint');
    ok(!(await get(p, 'ok')) && (await get(p, 'goals')).hitNests.length > 0, 'the wrong answer touches a nest');
    ok(await get(p, 'state') === 'play', 'a wrong answer does not win'); await still(p);
    ok(await get(p, 'grown') === await get(p, 'standing') && await get(p, 'grown') > 10, 'the plant is fully grown at rest: ' + await get(p, 'grown') + ' stems');
    await stroke(p, [[0, 2], [0, 3]]); ok(await get(p, 'used') === 3, 'no fourth stem');
    await stroke(p, [[0, 1], [-1, 1]]); ok(await get(p, 'used') === 3, 'drawing along a painted stem keeps it');
    await stroke(p, [[-1, 1], [0, 1]]); ok(await get(p, 'used') === 2, 'drawing back over a stem erases it');
    await press(p, 'undo'); ok(await get(p, 'used') === 3, 'Undo brings it back');
    { const n = await get(p, 'steps'); await tap(p, 0, 2); ok('0,2' in (await get(p, 'card')).buds && await get(p, 'steps') === n, 'tapping a bud on Larch does not remove it'); ok((await get(p, 'hint')).wiggle === '0,2', 'the tapped bud wiggles'); await tap(p, 0, 1); ok(!('0,1' in (await get(p, 'card')).buds), 'tapping a joint on Larch adds no bud'); }
    { const a = await at(p, 0, 1), c = await at(p, 0, 2); await touch(p, 'touchStart', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); await touch(p, 'touchEnd'); ok(await get(p, 'used') === 2, 'tap on the middle of a stem removes it'); await press(p, 'undo'); }
    await press(p, 'day2'); await still(p); ok(await get(p, 'day') === 2 && await get(p, 'standing') < 12, 'day 2 shows a younger plant: ' + await get(p, 'standing') + ' stems');
    await press(p, 'day0'); await still(p); ok(await get(p, 'standing') === 0, 'day 0 is bare'); await press(p, 'play'); await p.waitForFunction(() => Pot.day === 4 && !Pot.running, null, { timeout: 60000 }); ok(true, 'play runs to day 4');
    await press(p, 'clear'); ok(await get(p, 'used') === 0, 'Clear empties the pot'); await still(p); ok(await get(p, 'standing') === 0, 'the plant shrinks back after Clear');
    ok(await p.evaluate(() => scrollX === 0 && scrollY === 0 && visualViewport.scale === 1), 'no scroll or zoom from dragging');
    await p.evaluate(() => { window.log = []; let on = 0; const f = () => { log.push([Pot.state, Pot.grown, Pot.used]); requestAnimationFrame(f); }; f(); });
    await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'ok'), 'the answer is found from an empty pot'); ok(await get(p, 'state') === 'show', 'the win replay starts');
    { const h = await p.evaluate(() => document.getElementById('b-again').hidden); ok(h, 'Again waits for the end of the replay'); } await until(p, 'won'); ok(await p.evaluate(() => document.activeElement.id !== 'b-again'), 'no focus ring after a touch win'); const log = await p.evaluate(() => log), s = log.findIndex((l) => l[2] === 3), low = log.findIndex((l, i) => i >= s && l[1] === 0), full = log.findIndex((l, i) => i >= s && l[1] >= 20 && l[1] === Math.max(...log.slice(s).map((m) => m[1])));
    ok(low >= 0 && low < full, 'the finished plant is not shown before the replay (bare at frame ' + low + ', full at ' + full + ')'); ok(await get(p, 'notes') >= 2, 'a glass note for each drop');
    await still(p); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'state') === 'won' && await get(p, 'used') === 3, 'reload keeps the solved plant');
    await press(p, 'again'); ok(await get(p, 'state') === 'play' && await get(p, 'used') === 0, 'Again gives an empty pot'); ok(await p.evaluate(() => document.getElementById('b-undo').disabled) && await get(p, 'steps') === 0, 'no Undo back into the solved plant'); await still(p);
    await stroke(p, [[0, 0], [0, 1]]); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'used') === 1, 'reload keeps an unfinished twig');
    await press(p, 'sound'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('everybud-pot')).mute), 'the sound button mutes');
    await p.evaluate(() => { document.getElementById('b-undo').disabled || 0; }); await stroke(p, [[0, 1], [0, 2]], { hold: true }); const u1 = await get(p, 'used'); await touch(p, 'touchCancel'); ok(u1 === 2 && await get(p, 'used') === 2, 'a cancelled touch keeps the finished stems'); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'used') === 2, 'and they are saved');
  }
  if (part === 'shots') {
    const p = await open('q=0&slow=40', { deviceScaleFactor: 2 }); await wait(1500); await shot(p, '01-empty');
    await stroke(p, [[0, 0], [0, 1]], { hold: true }); { const a = await at(p, 0, 1), c = await at(p, -1, 1); for (const f of [0.2, 0.4, 0.52]) await touch(p, 'touchMove', a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f); await p.waitForFunction(() => Pot.hint.size > 1.75, null, { timeout: 60000 }); await shot(p, '02-stroke'); await touch(p, 'touchMove', ...c); await touch(p, 'touchEnd'); }
    await stroke(p, WRONG[1]); for (let i = 1; i <= 4; i++) { await p.waitForFunction((f) => Pot.grown >= Pot.standing * f, [0, 0.12, 0.38, 0.75, 1][i], { timeout: 90000 }); await shot(p, '03-grow' + i); }
    const n = await get(p, 'standing'); await stroke(p, [[0, 2], [0, 1]]); await wait(300); ok(await get(p, 'standing') < n && await get(p, 'moving'), 'a change in the middle of a regrowth takes over at once'); await stroke(p, WRONG[1]);
    ok(await get(p, 'used') === 3, 'painting goes on during a regrowth');
  }
  if (part === 'shots2') {
    const q = await open('q=0', { deviceScaleFactor: 2 }); await stroke(q, WRONG[0]); await stroke(q, WRONG[1]); await q.waitForFunction(() => Pot.nests.some((n) => n.s >= 2), null, { timeout: 90000 }); await still(q); await shot(q, '04-nest'); await press(q, 'day2'); await still(q); await shot(q, '05-day2');
  }
  const run = async (p, pts) => { await touch(p, 'touchStart', ...pts[0]); for (let j = 1; j < pts.length; j++) for (let i = 1; i <= 5; i++) await touch(p, 'touchMove', ...[0, 1].map((k) => pts[j - 1][k] + (pts[j][k] - pts[j - 1][k]) * i / 5)); await touch(p, 'touchEnd'); };
  const go = async (p, n) => { await p.evaluate((n) => { location.hash = 'q=0&level=' + n; }, n); await wait(300); };
  const midTile = async (p) => { const r = await p.locator('#b-day2').boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  if (part === 'hand') {
    const p = await open('', small); await still(p);
    // first words and the first tap
    ok(await get(p, 'line') === 'Paint a stem on the pot. Fill the drops.', 'first line before the first stem'); await tap(p, 0, 0);
    { const h = await get(p, 'hint'); ok(h.wiggle === '0,0' && h.ghost && await get(p, 'used') === 0, 'tapping the starting bud wiggles it and shows a ghost stroke'); await still(p); const e = await get(p, 'hint'); ok(!e.ghost && !e.wiggle, 'the ghost fades and the bud rests'); }
    // the dot ahead
    { const a = await at(p, 0, 0), b = await at(p, 0, 1); await touch(p, 'touchStart', ...a); for (const f of [0.15, 0.3, 0.45]) await touch(p, 'touchMove', a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); await p.waitForFunction(() => Pot.hint.size > 1.75, null, { timeout: 20000 }); const h = await get(p, 'hint'); ok(String(h.dot) === '0,1', 'the dot ahead grows to ' + h.size.toFixed(2) + ' times'); await touch(p, 'touchMove', ...b); await touch(p, 'touchEnd'); ok(!(await get(p, 'hint')).dot && await get(p, 'used') === 1, 'it goes back after the stroke'); }
    ok(await get(p, 'line') === 'Fill every drop. Spare the nests. A stone can help.', 'level 7 goal line: ' + await get(p, 'line'));
    // erasing
    await stroke(p, [[0, 1], [0, 2]]); { const t = await at(p, 0, 2), b = await at(p, 0, 1), to = (f) => [t[0] + (b[0] - t[0]) * f, t[1] + (b[1] - t[1]) * f];
      await run(p, [[t[0], t[1] + 20], [t[0], t[1] + 30]]); ok(await get(p, 'used') === 2, 'landing 20 px below a tip and sliding 10 px down erases nothing');
      await run(p, [[t[0], t[1] + 20], b]); ok(await get(p, 'used') === 2, 'starting beside the tip and sliding to the next dot erases nothing');
      await run(p, [t, to(0.62)]); ok(await get(p, 'used') === 2, 'coming back 62% of a step erases nothing'); await run(p, [t, to(0.73)]); ok(await get(p, 'used') === 1, 'coming back over 70% of a step erases'); await press(p, 'undo'); }
    // a nest
    await stroke(p, [[0, 1], [-1, 1]]); await p.waitForFunction(() => Pot.nests.some((n) => n.on && n.s >= 2), null, { timeout: 60000 }); { const n = await get(p, 'nests'); ok(n.some((x) => x.on && x.tilt > 0.4), 'the hit nest tips and its eggs roll off'); ok(n.length === 2, 'two nests on Larch'); }
    await still(p); await p.waitForFunction(() => Pot.moving, null, { timeout: 8000 }); ok(true, 'the hit nest rocks again by itself'); await press(p, 'undo'); await still(p); ok((await get(p, 'nests')).every((x) => !x.on && x.s === 0 && Math.abs(x.tilt) < 0.01), 'Undo puts nest and eggs back'); await wait(3500); ok(!(await get(p, 'moving')), 'and nothing moves after that');
    // other levels
    await go(p, 1); ok(await get(p, 'line') === 'Fill every drop.', 'level 1 goal line: ' + await get(p, 'line')); await go(p, 10); ok(/^Fill every drop\. End a bud on every ring\./.test(await get(p, 'line')), 'level 10 goal line: ' + await get(p, 'line'));
    await go(p, 8); await stroke(p, [[0, 0], [1, 0]]); ok('1,0' in (await get(p, 'card')).buds, 'level 8: a stem with a bud'); await tap(p, 1, 0); ok(!('1,0' in (await get(p, 'card')).buds) && await get(p, 'used') === 1, 'level 8: tapping the bud removes it'); await tap(p, 1, 0); ok('1,0' in (await get(p, 'card')).buds, 'level 8: tapping again puts it back');
  }
  if (part === 'skip') {
    // the replay, slowed four times so that this machine, which draws in software, can keep up
    { const p = await open('q=0&slow=4', small); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'state') === 'show', 'the replay starts'); const mid = await midTile(p).catch(() => [195, 400]);
    await wait(1600); ok(await p.evaluate(() => document.getElementById('b-skip').hidden), 'no Skip in the first moment'); for (const a of [[195, 400], [300, 790], await at(p, 0, 1)]) { await touch(p, 'touchStart', ...a); await touch(p, 'touchEnd'); } { const st = await get(p, 'state'); ok(st === 'show', 'a touch 0.5 s into the replay does nothing (state ' + st + ')'); }
    await p.waitForFunction(() => !document.getElementById('b-skip').hidden, null, { timeout: 20000 }); await touch(p, 'touchStart', 195, 400); await touch(p, 'touchEnd'); ok(await get(p, 'state') === 'show', 'touching the wall later does nothing either');
    { const r = await p.locator('#b-skip').boundingBox(); ok(r.width >= 44 && r.height >= 44, 'Skip is a big enough button'); const c = [r.x + r.width / 2, r.y + r.height / 2]; await Promise.all([touch(p, 'touchStart', ...c), touch(p, 'touchEnd'), touch(p, 'touchStart', ...c), touch(p, 'touchEnd')]); await wait(80); ok(await get(p, 'state') === 'won', 'Skip ends the replay'); ok(await get(p, 'state') === 'won' && await get(p, 'used') === 3, 'a double tap on Skip does not start over'); }
    await still(p); ok(await get(p, 'grown') > 15 && await p.evaluate(() => document.getElementById('b-skip').hidden), 'the finished plant stands after Skip'); ok(/^3 stems/.test(await get(p, 'line')), 'result line: ' + await get(p, 'line')); await press(p, 'play'); ok(await get(p, 'state') === 'show', 'play shows the replay again'); await p.context().close(); }
  }
  if (part === 'lines') {
    for (const [w, h] of [[360, 640], [390, 844], [430, 932]]) { const p = await open('q=0', { viewport: { width: w, height: h } }); const bad = []; for (const first of [1, 0]) { if (!first) { await p.evaluate(() => localStorage.setItem('everybud-pot', '{"painted":true}')); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); }
        for (let n = 1; n <= 15; n++) { await go(p, n); const line = await get(p, 'line'); if (await get(p, 'clash') || first !== +/^Paint/.test(line)) bad.push(n + (first ? ' first' : ' goal')); if (!first && h !== 932 && [10, 13].includes(n)) await shot(p, `10-level${n}-${w}`); } }
      ok(!bad.length, `${w}x${h}: the words keep clear of the goals on all levels ${bad.join(', ')}`); await p.context().close(); }
  }
  if (part === 'pics') {
    const p = await open('q=0&slow=20', { deviceScaleFactor: 1.25 }); await tap(p, 0, 0); await wait(13000); await shot(p, '11-ghost'); await p.context().close();
    const q = await open('q=0&slow=20', { deviceScaleFactor: 1.25 }); await stroke(q, WRONG[0]); await stroke(q, WRONG[1]); for (const [i, s] of [0.1, 0.65, 1.1].entries()) { await q.waitForFunction((s) => Pot.nests.some((n) => n.s >= s), s, { timeout: 90000 }); await shot(q, '12-nest' + (i + 1)); }
    await stroke(q, [[-1, 1], [0, 1]]); await wait(300); await stroke(q, [[0, 1], [-1, 2]]); for (let i = 1; i <= 3; i++) { await wait(2500); await shot(q, '13-fold' + i); }
    await q.waitForFunction(() => !document.getElementById('b-skip').hidden, null, { timeout: 90000 }); await wait(2500); await shot(q, '14-skip'); ok(true, 'pictures taken');
  }
  // beats: the page's clock is held and moved by hand, so every picture is taken at an exact moment of the growth
  const hold = async (p) => p.evaluate(() => { const real = performance.now.bind(performance); let T = real(); performance.now = () => T; window.tick = (ms) => new Promise((r) => { T += ms; requestAnimationFrame(() => requestAnimationFrame(r)); }); window.free = () => { const o = T - real(); performance.now = () => real() + o; }; });
  const move = async (p, ms, by = 60) => { for (let left = ms; left > 0; left -= by) await p.evaluate((d) => tick(d), Math.min(by, left)); };
  if (part === 'beats') {
    const p = await open('q=0', { deviceScaleFactor: 1.25 }); await stroke(p, WRONG[0]); await stroke(p, WRONG[1]); await still(p); for (const d of [1, 0]) { await press(p, 'day' + d); await still(p); await shot(p, 'b-day' + d); }
    await hold(p); await press(p, 'day4'); for (let i = 1; i <= 15; i++) { await move(p, 100, 100); await shot(p, 'b-live' + String(i).padStart(2, '0')); }
    await p.evaluate(() => free()); await still(p); await shot(p, 'b-live16'); ok(await get(p, 'grown') === await get(p, 'standing'), 'beats: fully grown'); }
  if (part === 'beats2') {
    const p = await open('q=0', { deviceScaleFactor: 1.25 }); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await hold(p); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'state') === 'show', 'replay starts'); await move(p, 1000, 125);
    for (let i = 1; i <= 20; i++) { await move(p, 270, 135); await shot(p, 'b-show' + String(i).padStart(2, '0')); } await p.evaluate(() => free()); await until(p, 'won'); await still(p); await shot(p, 'b-show21'); }
  if (part === 'replay') {
    const p = await open('q=0&slow=8', { deviceScaleFactor: 2 }); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); await until(p, 'show');
    await wait(12500); await shot(p, '06-replay1'); await wait(9000); await shot(p, '06-replay2'); await wait(9000); await shot(p, '06-replay3'); await until(p, 'won'); await still(p); await shot(p, '07-won'); ok(true, 'the replay ends by itself');
  }
  if (part === 'sizes' || part === 'desk') {
    for (const [w, h, n] of [[360, 640, 'small'], [1440, 900, 'desktop'], [430, 932, 'large']].filter((s) => (s[2] === 'desktop') === (part === 'desk'))) { const p = await open('q=0', { viewport: { width: w, height: h }, deviceScaleFactor: n === 'desktop' ? 1 : 2 }); await stroke(p, WRONG[0]); await stroke(p, WRONG[1]); await still(p); await shot(p, `08-${n}`);
      const low = await p.evaluate(() => [...document.querySelectorAll('#ui button:not([hidden])')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 43.9 || r.height < 43.9 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).length); ok(!low, `${w}x${h}: every button at least 44 px and on screen`);
      if (n !== 'large') { await press(p, 'clear'); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); await until(p, 'won'); await still(p); await shot(p, `08-${n}-won`); } await p.context().close(); }
    if (part === 'sizes') { const e = await open('q=0', { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 }); await still(e); await shot(e, '08-small-empty'); await e.context().close(); const p = await open('q=0', { reducedMotion: 'reduce' }); await tap(p, 0, 0); { const h = await get(p, 'hint'); ok(h.ghost && !h.wiggle, 'reduced motion: ghost stroke, no wiggle'); } await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'state') === 'won', 'reduced motion: straight to the end screen'); ok(await p.evaluate(() => document.getElementById('b-skip').hidden), 'reduced motion: no Skip'); await p.context().close(); }
  }
  if (part === 'levels') {
    const p = await open('q=0'); for (let n = 1; n <= 15; n++) { await p.evaluate((n) => { location.hash = 'q=0&level=' + n; }, n); await wait(250); await stroke(p, [[0, 0], [0, 1]]); ok(await get(p, 'used') >= 1, 'level ' + n + ' opens and takes a stem'); if ([4, 14].includes(n)) { await still(p); await shot(p, '09-level' + n); } }
  }
  if (part === 'speed') {
    const p = await open('q=0', { slowCpu: 4 }); const fp = await p.evaluate(() => performance.getEntriesByType('paint').map((e) => [e.name, Math.round(e.startTime)]));
    console.log('LOAD (4x slower CPU, software graphics)', JSON.stringify(fp), 'full scene at', Math.round(await p.evaluate(() => Pot.stats.first)), 'ms'); ok(fp.some((e) => e[1] < 1500), 'something on screen within 1.5 s'); await still(p);
    await stroke(p, WRONG[0]); await stroke(p, WRONG[1]); await still(p); await p.evaluate(() => { Pot.stats.scripts.length = 0; Pot.edits.length = 0; });
    let peak = [0, 0]; for (let i = 0; i < 3; i++) { await stroke(p, i % 2 ? [[0, 1], [0, 2]] : [[0, 2], [0, 1]]); await wait(900); const c = await p.evaluate(() => [Pot.stats.calls, Pot.stats.tris]); if (c[1] > peak[1]) peak = c; await still(p); }
    const r = await p.evaluate(() => ({ s: Pot.stats.scripts.slice().sort((a, b) => a - b), e: Pot.edits, t: Pot.stats.textures(), px: Pot.stats.px }));
    const m = (a, f) => +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(1);
    console.log('SCRIPT per frame while growing, ms, 4x slower CPU: median', m(r.s, 0.5), 'p95', m(r.s, 0.95), 'frames', r.s.length); console.log('EDIT ms, 4x slower CPU:', r.e.map((x) => +x.toFixed(1)).join(' ')); console.log('DRAW calls and triangles per frame, shadow pass included:', peak.join(' '), 'textures', JSON.stringify(r.t), 'pixel ratio', r.px);
    ok(m(r.s, 0.95) < 12, 'p95 script under 12 ms'); ok(Math.max(...r.e) < 50, 'an edit under 50 ms');
  }
  // a level's answer from an empty pot, only with strokes and taps
  const E = require('./play/engine.js'), L = require('./play/levels.js');
  async function paintCard(p, lv, c) { const card = lv.solution[c];
    for (const s of card.stems) { if (await get(p, 'state') !== 'play') return; await stroke(p, [[s[0], s[1]], E.stemEnd(s)]); await wait(30); }
    for (const k of Object.keys(E.nodes(card))) { if (k === '0,0') continue; for (let i = 0; i < 3; i++) { if (await get(p, 'state') !== 'play' || ((await get(p, 'cards'))[c].buds[k] || '') === (card.buds[k] || '')) break; await tap(p, ...E.unkey(k)); await wait(30); } } }
  async function solve(p, n) { const lv = L[n - 1]; for (const c of Object.keys(lv.solution)) { if (lv.locked && lv.locked[c]) continue; if (await get(p, 'tab') !== c) { await press(p, 'card'); await wait(400); } await paintCard(p, lv, c); } return (await get(p, 'ok')) && (await get(p, 'state')) !== 'play'; }
  if (/^all\d$/.test(part)) {
    const a = (part[3] - 1) * 5 + 1, p = await open('q=0&level=' + a, small); await still(p);
    for (let n = a; n < a + 5; n++) { ok(await get(p, 'num') === n && await get(p, 'used') === 0, 'level ' + n + ' opens empty'); ok(await solve(p, n), `level ${n} ${L[n - 1].name}: solved by hand with ${await get(p, 'used')} stems`); await until(p, 'won'); await still(p);
      if (L[n - 1].blooms.length) ok((await get(p, 'rings')).every((g) => g.lit), 'level ' + n + ': every ring shines'); ok(!(await get(p, 'clash')), 'level ' + n + ': the result keeps clear of the goals');
      if (n === 15) { ok(!(await p.locator('#b-next').count()) && await p.locator('#b-again').isVisible(), 'level 15: only Again'); break; }
      await wait(650); await press(p, 'next'); await p.waitForFunction((n) => Pot.num === n, n + 1, { timeout: 20000 }); ok(await p.evaluate(() => location.hash).then((h) => h.includes('level=' + (n + 1))), 'Next goes to level ' + (n + 1) + ' and the address follows'); }
  }
  if (part === 'next') {
    const p = await open('q=0', Object.assign({ first: true }, small)); ok(await get(p, 'num') === 1, 'a new player starts at level 1'); ok(await get(p, 'line') === 'Paint a stem on the pot. Fill the drops.' && !(await get(p, 'clash')), 'the first words fit level 1'); await still(p); await shot(p, '15-first');
    ok(await solve(p, 1), 'level 1 solved'); await until(p, 'won'); await still(p); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); { await p.waitForFunction(() => window.Shelf && Shelf.on && Shelf.stats.ready, null, { timeout: 60000 }); const r = await p.locator('#pot-2').boundingBox(); await touch(p, 'touchStart', r.x + r.width / 2, r.y + r.height / 2); await touch(p, 'touchEnd'); await p.waitForFunction(() => !Shelf.on && Shelf.trip === 1 && !document.body.classList.contains('shelf'), null, { timeout: 60000 }); } /* such a visit opens on the shelf now */ ok(await get(p, 'num') === 2, 'from the shelf: the first unsolved one'); ok(await p.evaluate(() => document.getElementById('name').textContent) === L[1].name, 'and its name');
    ok(await solve(p, 2), 'level 2 solved'); await until(p, 'won'); await still(p); await press(p, 'again'); ok(await get(p, 'state') === 'play' && await get(p, 'used') === 0, 'Again beside Next still empties the pot'); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await p.evaluate((id) => !!JSON.parse(localStorage.getItem('everybud-pot')).done[id], L[1].id), 'a level that was solved once stays solved after Again'); await p.evaluate(() => { location.hash = 'level=3'; }); await p.waitForFunction(() => Pot.num === 3 && !document.body.classList.contains('shelf'), null, { timeout: 60000 }); /* the address remembers the level now */
    await p.evaluate(() => { history.replaceState(0, '', '#q=0&level=2'); }); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); ok(await get(p, 'num') === 2, 'a level in the address wins');
  }
  if (part === 'cards') {
    { const p = await open('q=0&level=14', small); await still(p); await shot(p, '16-rowan-empty'); const r = await p.locator('#b-card').boundingBox(), u = await p.locator('#b-undo').boundingBox(); ok(r.width >= 44 && r.height >= 44 && r.x >= 0 && r.y + r.height < u.y - 20, 'Rowan: the second twig is a big enough button above the count'); ok(!(await get(p, 'clash')), 'nothing of the level lies under it');
      await stroke(p, [[0, 0], [0, 1]]); await tap(p, 0, 1); ok((await get(p, 'card')).buds['0,1'] === 'B', 'a tap turns pink to white'); await tap(p, 0, 1); ok(!('0,1' in (await get(p, 'card')).buds), 'then to none'); await tap(p, 0, 1); ok((await get(p, 'card')).buds['0,1'] === 'A', 'then to pink'); await press(p, 'clear'); await still(p);
      await press(p, 'card'); ok(await get(p, 'tab') === 'B', 'tapping the tile puts the white twig on the pot'); await still(p); await stroke(p, [[0, 0], [0, 1]]); { const c = await get(p, 'cards'); ok(c.B.stems.length === 1 && !c.A.stems.length && c.B.buds['0,1'] === 'B', 'painting goes to the white twig, with a white bud'); } await still(p); await shot(p, '16-rowan-white');
      await press(p, 'card'); await still(p); ok(await get(p, 'tab') === 'A' && !(await get(p, 'card')).stems.length, 'tapping again swaps back'); await press(p, 'undo'); ok(!(await get(p, 'cards')).B.stems.length, 'Undo reaches the twig on the tile');
      await stroke(p, [[0, 0], [0, 1]]); ok(Object.keys((await get(p, 'waits')) || {}).length > 0, 'the plant says which bud waited where'); await press(p, 'clear'); await wait(100); ok(await solve(p, 14), 'Rowan solved by swapping with real taps'); await until(p, 'won'); await still(p); await shot(p, '16-rowan-won'); ok(await p.evaluate(() => document.getElementById('b-card').hidden), 'the tile goes away for the end screen'); await p.context().close(); }
    { const p = await open('q=0&level=14&slow=20', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.25 }); await stroke(p, [[0, 0], [0, 1], [1, 1]]); await wait(300); await press(p, 'card'); await wait(2200); await shot(p, '16-swap'); await p.context().close(); }
    { const p = await open('q=0&level=12', small); await still(p); await stroke(p, [[0, 0], [0, 1]]); ok(await get(p, 'used') === 1 && !(await get(p, 'ok')), 'Dogwood: one stem with a pink bud'); await still(p); await p.waitForFunction(() => Pot.hint.wiggle === '0,1', null, { timeout: 9000 }); ok(true, 'the bud to tap wiggles by itself');
      const was = JSON.stringify(await get(p, 'cards')), r = await p.locator('#b-card').boundingBox(), c = [r.x + r.width / 2, r.y + r.height / 2]; await touch(p, 'touchStart', c[0], c[1] + 20); for (let i = 1; i <= 6; i++) await touch(p, 'touchMove', c[0], c[1] + 20 - i * 7); await touch(p, 'touchEnd'); await press(p, 'card'); ok(JSON.stringify(await get(p, 'cards')) === was && await get(p, 'tab') === 'A', 'the fixed tile cannot be painted on or swapped'); await still(p);
      await tap(p, 0, 1); ok((await get(p, 'cards')).A.buds['0,1'] === 'B' && await get(p, 'state') === 'show', 'one tap to white wins Dogwood'); await until(p, 'won'); await still(p); await shot(p, '16-dogwood-won'); await p.context().close(); }
    { const p = await open('q=0&level=13', small); await stroke(p, [[0, 0], [0, 1]]); await tap(p, 0, 1); await still(p); await press(p, 'card'); ok((await get(p, 'hint')).wiggle === '0,1', 'Thistle: a tap on the fixed tile wiggles the white bud on the pot'); await still(p); await shot(p, '16-thistle'); await p.context().close(); }
  }
  if (part === 'rings') {
    const p = await open('q=0&level=10', small), of = async (k) => (await get(p, 'rings')).find((g) => g.k === k); await still(p); ok((await get(p, 'rings')).length === 2 && (await get(p, 'rings')).every((g) => !g.lit), 'Hawthorn: two dull rings');
    // the whole answer but for the buds at the first joint, then that bud
    await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [1, 1]]); await still(p); const before = await get(p, 'rings'); console.log('rings before', JSON.stringify(before));
    ok(before.some((g) => g.lit), 'a bud that ends in a ring makes it shine'); ok(await get(p, 'bells') >= 1, 'and rings a bell'); await shot(p, '17-ring-on');
    const k = before.find((g) => g.lit).k; await press(p, 'undo'); await still(p); const after = await of(k); ok(!after.lit && after.shine < 0.01 && Math.abs(after.swing) < 0.01, 'off again after Undo'); await shot(p, '17-ring-off');
    await stroke(p, [[0, 1], [1, 1]]); await press(p, 'day1'); await still(p); ok((await get(p, 'rings')).every((g) => !g.lit), 'day 1: no ring shines yet');
  }
  if (part === 'lost') {
    const p = await open('q=0', Object.assign({ losing: true }, small)), light = async () => { const b = await p.screenshot(); return b.length; }; await stroke(p, WRONG[0]); await still(p); await shot(p, '18-lost-before'); const size0 = await light(), g0 = await get(p, 'grown');
    await p.evaluate(() => { window.ext = document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context'); ext.loseContext(); }); await p.waitForFunction(() => Pot.gone); ok(true, 'the graphics card is lost'); await stroke(p, WRONG[1]); ok(await get(p, 'used') === 2, 'no painting blind while it is gone');
    await wait(1200); await p.evaluate(() => ext.restoreContext()); await p.waitForFunction(() => !Pot.gone); await still(p); await shot(p, '18-lost-after'); const size1 = await light(); ok(Math.abs(size1 - size0) < size0 * 0.03, `the picture comes back (${size0} and ${size1} bytes)`); ok(await get(p, 'used') === 2 && await get(p, 'grown') === g0, 'the plant is still there');
    await stroke(p, WRONG[1]); ok(await get(p, 'used') === 3, 'painting works again'); await still(p); ok(await get(p, 'grown') === await get(p, 'standing'), 'and the plant grows');
    // to the back and to the front again: clocks stand still
    await press(p, 'play'); await p.waitForFunction(() => Pot.day === 1); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await wait(4000); const d = await get(p, 'day'); await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await wait(120); ok(d === 1 && await get(p, 'day') <= 2, 'after 4 s in the background the days go on where they were: day ' + await get(p, 'day')); await p.waitForFunction(() => Pot.day === 4 && !Pot.running, null, { timeout: 60000 }); ok(true, 'and run to the end'); await still(p);
    // a phone's address bar
    await press(p, 'clear'); await still(p); { const a = await at(p, 0, 0), m = await at(p, 0, 1); await touch(p, 'touchStart', ...a); for (let i = 1; i <= 6; i++) await touch(p, 'touchMove', a[0], a[1] + (m[1] - a[1]) * i / 6); ok(await get(p, 'used') === 1, 'one stem, finger still down');
      await p.setViewportSize({ width: 390, height: 784 }); await wait(400); ok(await get(p, 'used') === 1, 'the address bar comes in: the stroke stays'); const e = await at(p, 0, 2); for (let i = 1; i <= 6; i++) await touch(p, 'touchMove', m[0], m[1] + (e[1] - m[1]) * i / 6); ok(await get(p, 'used') === 2, 'and goes on under the finger'); await touch(p, 'touchEnd'); await wait(300); }
    ok(await p.evaluate(() => [...document.querySelectorAll('#ui button:not([hidden])')].every((b) => b.getBoundingClientRect().bottom <= innerHeight)), 'then the buttons move up into the smaller window'); await still(p); await shot(p, '18-short'); await tap(p, 0, 2); ok((await get(p, 'hint')).wiggle === '0,2', 'touches land where the picture is'); await stroke(p, [[0, 1], [-1, 2]]); ok(await get(p, 'used') === 3, 'and strokes too');
  }
  if (part === 'why') { // Bramble: a wrong twig tips a nest; a tap shows the way that led there
    const touchAt = async (p, a) => { await touch(p, 'touchStart', ...a); await touch(p, 'touchEnd'); }, P = (p, f, ...a) => p.evaluate(([f, a]) => Pot[f](...a), [f, a]), same = async (p) => JSON.stringify([await get(p, 'cards'), await get(p, 'steps'), await get(p, 'day')]);
    const p = await open('q=0&level=6', small); await still(p); await touchAt(p, await P(p, 'goalAt', '2,1')); await wait(80); ok(!(await get(p, 'way')), 'a nest that is not tipped shows nothing');
    { const was = await same(p); await touchAt(p, await P(p, 'goalAt', '6,-2')); await wait(60); ok((await get(p, 'shaking')).includes('6,-2') && !(await get(p, 'way')) && await same(p) === was, 'an empty drop shakes, nothing else'); }
    ok(!/see why/.test(await get(p, 'line')), 'no line about it before a nest is hit'); await stroke(p, [[0, 0], [0, 1], [1, 1]]); await p.waitForFunction(() => Pot.nests.some((n) => n.on), null, { timeout: 20000 }); await still(p).catch(() => 0); await wait(200);
    ok(/Tap the nest to see why/.test(await get(p, 'line')) && !(await get(p, 'clash')), 'Bramble says so while a nest is hit: ' + await get(p, 'line'));
    const was = await same(p); await p.evaluate(() => { window.seen = []; const f = () => { const w = Pot.way; if (w) seen.push([performance.now(), w.n, w.lit.join('')]); requestAnimationFrame(f); }; f(); });
    await touchAt(p, await P(p, 'goalAt', '2,1')); await p.waitForFunction(() => Pot.way, null, { timeout: 5000 }); const w = await get(p, 'way'); ok(w.ids[0] === '0,0|0' && w.ids.length === 3, 'a tap on the tipped nest lights the way from the soil: ' + w.ids.join(' ')); ok(w.stems.join(' ') === 'A0 A1 A0', 'and the twig stems in the order they were used: ' + w.stems.join(' '));
    await p.waitForFunction(() => !Pot.way, null, { timeout: 15000 }); { const s = await p.evaluate(() => seen), ms = s[s.length - 1][0] - s[0][0], order = s.map((x) => x[2]).filter((x, i, a) => x && x !== a[i - 1]); console.log('lit on the pot, in turn', order.join(' '), 'for', Math.round(ms), 'ms'); ok(ms > 1200 && ms < 3200, 'for about 2 s'); }
    ok(await same(p) === was, 'the drawing did not change'); await touchAt(p, await P(p, 'stemAt', w.ids[2])); await p.waitForFunction(() => Pot.way, null, { timeout: 5000 }); ok((await get(p, 'way')).ids.join() === w.ids.join(), 'a tap on the stem in the nest shows the same way'); ok(await same(p) === was, 'and edits nothing');
    await press(p, 'undo'); ok(!(await get(p, 'way')), 'an edit ends it'); await press(p, 'clear'); await still(p); ok(!/see why/.test(await get(p, 'line')), 'the line goes when the nest is free'); await p.context().close();
    { const q = await open('q=0&level=7', small); await stroke(q, WRONG[0]); await stroke(q, WRONG[1]); await q.waitForFunction(() => Pot.nests.some((n) => n.on), null, { timeout: 20000 }); await wait(1500); ok(!/see why/.test(await get(q, 'line')), 'Larch: no line about it'); const k = (await get(q, 'nests')).find((n) => n.on).k; await touchAt(q, await P(q, 'goalAt', k)); await q.waitForFunction(() => Pot.way, null, { timeout: 5000 }); ok(true, 'but the tap works there too'); await q.context().close(); }
    { const q = await open('q=0&level=6', Object.assign({ reducedMotion: 'reduce' }, small)); await stroke(q, [[0, 0], [0, 1], [1, 1]]); await wait(1200); await touchAt(q, await P(q, 'goalAt', '6,-2')); await wait(50); ok(!(await get(q, 'shaking')).length, 'reduced motion: the drop does not shake'); await touchAt(q, await P(q, 'goalAt', '2,1')); await q.waitForFunction(() => Pot.way && Pot.way.n === 0, null, { timeout: 5000 }); ok((await get(q, 'way')).lit.join(' ') === 'A0 A1 A0', 'reduced motion: the whole way at once'); await shot(q, '20-why-calm'); await q.context().close(); }
    { const q = await open('q=0&level=6&slow=6', { deviceScaleFactor: 1.5 }); await stroke(q, [[0, 0], [0, 1], [1, 1]]); await q.waitForFunction(() => Pot.nests.some((n) => n.s >= 1.9), null, { timeout: 60000 }); const lit = q.evaluate(() => new Promise((r) => { const o = []; const f = () => { const w = Pot.way, x = w && w.lit.join(''); if (x && x !== o[o.length - 1]) o.push(x); if (o.length && !w) r(o); else requestAnimationFrame(f); }; f(); })); await touchAt(q, await P(q, 'goalAt', '2,1')); for (const n of [1, 2, 3]) { await q.waitForFunction((n) => Pot.way && Pot.way.n >= n, n, { timeout: 20000 }); await shot(q, '20-why' + n); } { const o = await lit; ok(o.join(' ') === 'A0 A1 A0 A0A1A0', 'the light moves over the pot in the order the stems were used (6 times slower): ' + o.join(' ')); } await q.context().close(); }
  }
  if (part === 'count') { // round 4: no stem to spare on the two lessons, so every answer needs the lesson
    const C = require('./count.js'), a8 = C.answers(8), a10 = C.answers(10); console.log('level 8:', a8.length, 'answers, level 10:', a10.length, 'answers; with the old budgets', C.answers(8, 3).length, 'and', C.answers(10, 4).length);
    ok(a8.length > 0 && a8.every((x) => x.bareTip), 'Horsetail: every answer has a tip without a bud'); ok(a10.length > 0 && a10.every((x) => x.jointBud), 'Hawthorn: every answer has a bud on a joint');
    ok(L[7].budget === 2 && L[9].budget === 3 && L[7].par === 2 && L[9].par === 3, 'budgets 2 and 3, the fewest possible');
    const p = await open('q=0&level=8', small); await stroke(p, [[0, 0], [0, 1]]); await stroke(p, [[0, 0], [1, 0]]); await stroke(p, [[0, 1], [0, 2]]); ok(await get(p, 'used') === 2 && await get(p, 'state') === 'play', 'Horsetail: no third stem, and two stems with two buds do not win'); await tap(p, 1, 0); ok(await get(p, 'state') !== 'play', 'taking the bud off wins');
    await go(p, 10); await stroke(p, [[0, 0], [0, 1], [-1, 2]]); await stroke(p, [[0, 1], [1, 1]]); await stroke(p, [[1, 1], [1, 2]]); ok(await get(p, 'used') === 3 && await get(p, 'state') === 'play', 'Hawthorn: no fourth stem, and the fork alone does not win'); await tap(p, 0, 1); ok(await get(p, 'state') !== 'play', 'a bud on the joint wins');
  }
  if (part === 'first') { // round 4, points 1 and 4: the first touch gets an answer wherever it lands
    const p = await open('q=0', Object.assign({ first: true }, small)), hidden = (id) => p.evaluate((id) => document.getElementById('b-' + id).hidden, id), touchAt = async (a) => { await touch(p, 'touchStart', ...a); await touch(p, 'touchEnd'); }, ghostEnds = () => p.waitForFunction(() => !Pot.hint.ghost, null, { timeout: 30000 });
    await p.evaluate(() => { window.ghostAt = 0; const f = () => { if (Pot.hint.ghost) ghostAt = performance.now() - Pot.stats.first; else requestAnimationFrame(f); }; f(); }); // noted inside the page: this machine needs a quarter of a second for every question from outside
    ok(await get(p, 'num') === 1 && await get(p, 'line') === 'Paint a stem on the pot. Fill the drops.', 'first words: ' + await get(p, 'line')); ok(await p.evaluate(() => document.getElementById('name').title) === '1 of 15', 'the name says 1 of 15');
    ok(await hidden('play') && await hidden('day0') && await hidden('day3') && await get(p, 'row') === 0, 'the day row is hidden on an empty pot');
    await p.waitForFunction(() => window.ghostAt, null, { timeout: 30000 }); { const ms = Math.round(await p.evaluate(() => ghostAt)); ok(ms > 1500 && ms < 3500, 'the ghost stroke plays by itself, ' + ms + ' ms after the first picture'); } ok(await get(p, 'used') === 0, 'and paints nothing'); await ghostEnds();
    // a touch that paints nothing
    await touchAt(await at(p, 1, 2)); ok((await get(p, 'hint')).ghost && await get(p, 'used') === 0, 'a tap in the middle of the pot plays the ghost stroke'); await ghostEnds();
    await touchAt([195, 300]); ok((await get(p, 'hint')).ghost && await get(p, 'used') === 0, 'a tap on the wall plays it too'); await ghostEnds();
    { const d = await p.evaluate(() => Pot.goalAt('0,3')); await touchAt(d); const h = await get(p, 'hint'); ok((await get(p, 'shaking')).includes('0,3') && !h.ghost, 'a tap on an empty drop is answered by the drop alone'); }
    await touchAt(await get(p, 'soilAt')); { const h = await get(p, 'hint'); ok(h.soil && h.wiggle === '0,0' && h.ghost, 'touching the bud in the soil wiggles it together with the painted one'); } await ghostEnds(); await still(p);
    await tap(p, 0, 0); { const h = await get(p, 'hint'); ok(h.soil && h.wiggle === '0,0', 'touching the painted bud wiggles the one in the soil too'); } await ghostEnds(); await still(p); await shot(p, '21-first-empty');
    // a stroke that starts anywhere starts at the bud
    { const a = await at(p, 1, 1), s = (await at(p, 0, 0))[1] - (await at(p, 0, 1))[1]; await run(p, [a, [a[0] - s * 0.87, a[1] - s * 0.5]]); const c = await get(p, 'card'); ok(c.stems.length === 1 && String(c.stems[0]) === '0,0,5', 'a stroke up and to the left in the middle of the pot paints that stem at the bud'); }
    ok(!(await hidden('play')) && !(await hidden('day0')), 'the day row comes with the first stem'); await still(p); ok(await get(p, 'row') === 1, 'and stands'); ok(await get(p, 'line') === 'Fill every drop.', 'then the goal: ' + await get(p, 'line')); await shot(p, '21-first-stem');
    await press(p, 'clear'); ok(await hidden('day0'), 'Clear hides the days again'); await still(p);
    { const s = (await at(p, 0, 0))[1] - (await at(p, 0, 1))[1]; await run(p, [[120, 330], [120 + s * 0.87, 330 - s * 0.5]]); const c = await get(p, 'card'); ok(c.stems.length === 1 && String(c.stems[0]) === '0,0,1', 'a stroke on the wall, up and to the right, paints that stem at the bud'); }
    await stroke(p, [[1, 0], [1, 1]]); ok(await get(p, 'used') === 2, 'with a twig on the pot a stroke starts where the finger is'); await touchAt([195, 300]); ok(!(await get(p, 'hint')).ghost, 'and a tap on the wall no longer plays the ghost');
    await press(p, 'clear'); await wait(3500); ok(!(await get(p, 'hint')).ghost && !(await get(p, 'moving')), 'someone who has painted before is not shown the ghost by itself');
    await p.context().close();
    for (const [w, h] of [[360, 640], [1440, 900]]) { const q = await open('q=0&level=10', { viewport: { width: w, height: h } }); await still(q); await shot(q, `21-name-${w}`); await q.context().close(); }
  }
  if (part === 'rowan') { // round 4, point 3: a white twig that no bud uses says so
    const NO = 'No white bud uses this twig yet.', p = await open('q=0&level=14', small); await still(p); await stroke(p, [[0, 0], [0, 1]]); ok(!(await get(p, 'line')).includes(NO), 'Rowan, pink twig only: nothing about the white one'); await still(p);
    await press(p, 'card'); await still(p); ok(await get(p, 'tab') === 'B' && !(await get(p, 'line')).includes(NO), 'white twig on the pot, still empty: nothing yet');
    await stroke(p, [[0, 0], [0, 1], [-1, 2]]); ok((await get(p, 'line')).endsWith(NO) && !(await get(p, 'clash')), 'white stems and no white bud: ' + await get(p, 'line')); ok((await get(p, 'hint')).card, 'the pink buds on the tile wiggle'); ok(await p.evaluate(() => document.getElementById('live').textContent.includes('No white bud')), 'and the screen reader hears it');
    await p.waitForFunction(() => !Pot.hint.card, null, { timeout: 20000 }); await still(p); await shot(p, '22-rowan-unused');
    await press(p, 'card'); await p.waitForFunction(() => Pot.hint.wiggle === '0,1', null, { timeout: 20000 }); ok(await get(p, 'tab') === 'A', 'after the swap the pink bud on the pot wiggles'); await still(p);
    await tap(p, 0, 1); ok((await get(p, 'card')).buds['0,1'] === 'B' && !(await get(p, 'line')).includes(NO), 'a white bud on the pink twig: the line goes'); await still(p); await shot(p, '22-rowan-used');
    await tap(p, 0, 1); await tap(p, 0, 1); ok((await get(p, 'card')).buds['0,1'] === 'A' && (await get(p, 'line')).includes(NO), 'pink again: the line is back'); await p.context().close();
    for (const [w, h] of [[360, 640], [1440, 900]]) { const q = await open('q=0&level=14', { viewport: { width: w, height: h } }); await stroke(q, [[0, 0], [0, 1]]); await press(q, 'card'); await wait(500); await stroke(q, [[0, 0], [0, 1], [1, 1]]); ok((await get(q, 'line')).includes(NO) && !(await get(q, 'clash')), `${w}x${h}: the line fits`); await q.waitForFunction(() => !Pot.hint.card, null, { timeout: 20000 }); await still(q); await shot(q, `22-rowan-${w}`); await q.context().close(); }
    { const q = await open('q=0&level=13', small); await stroke(q, [[0, 0], [0, 1]]); ok(!(await get(q, 'line')).includes(NO), 'Thistle (fixed white twig): never'); await still(q); await shot(q, '22-thistle-tile'); await q.context().close(); }
  }
  if (part === 'wall') { // round 4, point 6: the root stands where the level has the most room
    for (const [w, h] of [[390, 844], [360, 640], [1440, 900]]) { const p = await open('q=0&level=2', { viewport: { width: w, height: h } }), out = [];
      for (const n of [2, 6, 10]) { await go(p, n); const f = await get(p, 'fit'), lv = L[n - 1], pts = []; for (const g of [...lv.drops, ...lv.nests, ...lv.blooms]) pts.push(await p.evaluate((k) => Pot.goalAt(k), E.key(...g)));
        const a = pts[0], b = pts[pts.length - 1], g0 = [...lv.drops, ...lv.nests, ...lv.blooms], xa = E.toXY(...g0[0]), xb = E.toXY(...g0[g0.length - 1]), step = Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(xa[0] - xb[0], xa[1] - xb[1]); out.push(`${lv.name} ${step.toFixed(1)} px a step, root at ${Math.round(f.rx)}`);
        ok(w > 1000 ? f.rx === 238 && f.S === 48 : f.rx < 232 && f.S > f.was * 1.03, `${w}x${h} ${lv.name}: ` + (w > 1000 ? 'full size beside the column' : `the pot moves left, ${f.was.toFixed(1)} -> ${f.S.toFixed(1)}`));
        ok(pts.every((q) => q[0] > 12 && q[0] < w - 12 && q[1] > 60), 'every goal is on the screen'); ok(f.potLeft > (79 + f.ox) * f.K + 5 && f.potRight < (390 + f.ox) * f.K - 3, 'the pot keeps clear of the tiles and the edge'); ok(!(await get(p, 'clash')), 'the words keep clear');
        await stroke(p, [[0, 0], [0, 1]]); ok(String((await get(p, 'card')).stems) === '0,0,0', 'a stroke lands where the moved pot is'); if (n === 10) { await tap(p, 0, 1); ok(!('0,1' in (await get(p, 'card')).buds), 'and a tap too'); } await still(p); await shot(p, `23-wall-${n}-${w}`); await press(p, 'clear'); }
      console.log(`${w}x${h}: ` + out.join('; ')); await p.context().close(); }
    { const p = await open('q=0&level=6', small); ok(await solve(p, 6), 'Bramble solved on the moved pot'); await until(p, 'won'); await still(p); ok((await get(p, 'zoomed')) === 1, 'and the win view stands as before'); await shot(p, '23-wall-6-won'); await p.context().close(); }
  }
  if (part === 'stop') { // round 4, point 5: a plant says why it stopped
    const watch = (p) => p.evaluate(() => { window.dustSeen = { crumbs: 0, puffs: 0 }; const f = () => { const d = Pot.dust; dustSeen.crumbs = Math.max(dustSeen.crumbs, d.crumbs); dustSeen.puffs = Math.max(dustSeen.puffs, d.puffs); requestAnimationFrame(f); }; f(); }), touchAt = async (p, a) => { await touch(p, 'touchStart', ...a); await touch(p, 'touchEnd'); }, P = (p, f, ...a) => p.evaluate(([f, a]) => Pot[f](...a), [f, a]);
    { const p = await open('q=0&level=2', small); await still(p); await watch(p); await stroke(p, [[0, 0], [1, 0]]); ok(await get(p, 'stubs') === 1, 'Bent Grass, one stem to the right: on day 3 a stem would go underground'); await p.waitForFunction(() => Pot.thuds >= 1, null, { timeout: 30000 }); ok(true, 'a dull thud'); await still(p);
      const t = await p.evaluate(() => dustSeen), d = await get(p, 'dust'); ok(t.puffs === 1 && t.crumbs >= 4, `its tip goes into the soil and throws ${t.crumbs} crumbs`); ok(d.stubs === 1 && d.crumbs === 0 && d.puffs === 0, 'the crumbs are gone, the stub stays'); ok(await get(p, 'standing') === 2, 'the stub is not counted as a stem');
      const n = await get(p, 'thuds'); await press(p, 'day2'); await still(p); ok((await get(p, 'dust')).stubs === 0, 'day 2: it has not stopped yet'); await press(p, 'day3'); await still(p); ok((await get(p, 'dust')).stubs === 1 && await get(p, 'thuds') === n + 1, 'day 3: there it is again'); await press(p, 'undo'); await still(p); ok((await get(p, 'dust')).stubs === 0, 'Undo takes it away'); await p.context().close(); }
    { const p = await open('q=0&level=5', small); await stroke(p, [[0, 0], [0, 1], [0, 2]]); await still(p); ok(await get(p, 'stubs') === 0 && await get(p, 'thuds') === 0, 'Bamboo: a stem that hits a stone still stops at the stone, without crumbs'); await p.context().close(); }
    { const p = await open('q=0&level=2', Object.assign({ reducedMotion: 'reduce' }, small)); await watch(p); await stroke(p, [[0, 0], [1, 0]]); await wait(800); ok((await p.evaluate(() => dustSeen)).crumbs === 0 && (await get(p, 'dust')).stubs === 1, 'reduced motion: the stub without crumbs'); await p.context().close(); }
    // any stem of the plant lights the painted stem it copies
    { const p = await open('q=0&level=4', small), same = async () => JSON.stringify([await get(p, 'cards'), await get(p, 'steps'), await get(p, 'day')]); await stroke(p, [[0, 0], [0, 1], [1, 1]]); await still(p); const was = await same();
      await touchAt(p, await P(p, 'stemAt', '2,1|2')); await p.waitForFunction(() => Pot.way, null, { timeout: 5000 }); let w = await get(p, 'way'); ok(w.ids.join() === '2,1|2' && w.stems.join() === 'A1', 'Elder: a tap on a stem of the plant lights that stem and the second painted stem: ' + w.stems.join()); await p.waitForFunction(() => Pot.way && Pot.way.lit.join() === 'A1', null, { timeout: 5000 }); ok(true, 'on the pot'); await shot(p, '24-stem-lit');
      ok(await p.evaluate(() => /copies stem 2/.test(document.getElementById('live').textContent)), 'and says so'); await p.waitForFunction(() => !Pot.way, null, { timeout: 15000 });
      await touchAt(p, await P(p, 'stemAt', '1,1|1')); await p.waitForFunction(() => Pot.way, null, { timeout: 5000 }); w = await get(p, 'way'); ok(w.ids.join() === '1,1|1' && w.stems.join() === 'A0', 'another stem: the first painted stem'); ok(await same() === was, 'nothing is edited'); await press(p, 'undo'); ok(!(await get(p, 'way')), 'an edit ends the light'); await p.context().close(); }
    { const p = await open('q=0&level=14', small); await stroke(p, [[0, 0], [0, 1]]); await tap(p, 0, 1); await press(p, 'card'); await wait(500); await stroke(p, [[0, 0], [0, 1]]); await still(p); await touchAt(p, await P(p, 'stemAt', '0,1|0')); await p.waitForFunction(() => Pot.way, null, { timeout: 5000 }); ok((await get(p, 'way')).stems.join() === 'B0', 'Rowan: a stem grown by the white bud lights the white twig\'s stem'); await p.context().close(); }
  }
  if (part === 'keep') { // round 4, point 7: a win does not look like a broken rule
    const p = await open('q=0', small);
    for (const n of [7, 11, 13, 6, 9, 14, 15]) { const lv = L[n - 1], cards = Object.fromEntries(Object.entries(lv.solution).filter(([c]) => !(lv.locked && lv.locked[c])));
      await p.evaluate(([id, cards, n]) => { localStorage.setItem('everybud-pot', JSON.stringify({ painted: true, cards: { [id]: cards } })); history.replaceState(0, '', '#q=0&level=' + n); }, [lv.id, cards, n]); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); await still(p); await wait(100);
      const s = await get(p, 'shy'); ok(await get(p, 'state') === 'won' && s.nearest >= 0.8, `level ${n} ${lv.name}: no full flower's head within 0.8 of a step of a nest (nearest ${s.nearest.toFixed(2)}, it was ${s.was.toFixed(2)}; ${s.turned} turned away, ${s.small} kept small)`);
      if ([7, 11, 13].includes(n)) { ok(s.was < 0.8 && s.turned > 0, 'there were flowers on a nest before'); await shot(p, `25-keep-${n}`); } }
    await p.context().close();
  }
  if (part === 'pics15') {
    const p = await open('q=0', { deviceScaleFactor: 1.25 }); for (const n of [1, 10, 12, 13, 14, 15]) for (const won of [0, 1]) { const lv = L[n - 1], cards = Object.fromEntries(Object.entries(lv.solution).filter(([c]) => !(lv.locked && lv.locked[c])));
      await p.evaluate(([id, cards, n]) => { localStorage.setItem('everybud-pot', JSON.stringify({ painted: n > 1, cards: cards ? { [id]: cards } : {} })); history.replaceState(0, '', '#q=0&level=' + n); }, [lv.id, won ? cards : null, n]); await p.reload(); await p.waitForFunction(() => window.Pot && Pot.stats.first); await still(p); await wait(100); await shot(p, `19-level${String(n).padStart(2, '0')}-${won ? 'won' : 'empty'}`); ok(await get(p, 'state') === (won ? 'won' : 'play'), `level ${n} ${won ? 'won' : 'empty'}`); }
  }
  ok(!errors.length, part + ': no console errors ' + [...new Set(errors)].slice(0, 4).join(' | ').slice(0, 1500)); await b.close(); srv.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + part + ' crashed ' + (e.stack || e).slice(0, 900)); process.exit(1); });
