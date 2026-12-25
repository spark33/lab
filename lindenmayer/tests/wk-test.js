// Every Bud on Playwright WebKit. Run next to site/ served on :8123.
// REAL: page.touchscreen.tap (WebKit's own touch path) and page.mouse. SYNTHETIC: every touch drag, sent as PointerEvent + TouchEvent from script.
const { webkit, devices } = require('playwright');
const url = 'http://localhost:8123/index.html', errs = []; let fails = 0, passes = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? passes++ : fails++; };
const DIRS = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]];
(async () => {
  const b = await webkit.launch(); console.log('webkit', b.version());
  const page = async (opt, init) => {
    const c = await b.newContext(opt), p = await c.newPage(); p.setDefaultTimeout(8000); if (init) await p.addInitScript(init);
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(e.stack || String(e)));
    return p;
  };
  const goto = async (p, h) => { await p.goto('about:blank'); await p.goto(url + h); await p.waitForTimeout(80); };
  const st = (p) => p.evaluate(() => ({ used: EveryBud.used, ok: EveryBud.ok, bloomed: EveryBud.bloomed, segs: EveryBud.segs, steps: EveryBud.steps, tab: EveryBud.tab, card: EveryBud.card }));
  const at = (p, n) => p.evaluate((n) => EveryBud.at(...n), n);
  const rest = (p) => p.waitForFunction(() => !EveryBud.busy, null, { timeout: 15000 });
  const hit = async (p, touch, sel) => { const r = await p.locator(sel).boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2; touch ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await p.waitForTimeout(50); };
  const tapNode = async (p, touch, n) => { const q = await at(p, n); touch ? await p.touchscreen.tap(...q) : await p.mouse.click(...q); await p.waitForTimeout(40); };
  async function stroke(p, touch, nodes, end = 'up') {
    const xy = []; for (const n of nodes) xy.push(await at(p, n));
    const path = [xy[0]]; for (let i = 1; i < xy.length; i++) for (let k = 1; k <= 5; k++) path.push([0, 1].map((j) => xy[i - 1][j] + (xy[i][j] - xy[i - 1][j]) * k / 5));
    if (!touch) { await p.mouse.move(...path[0]); await p.mouse.down(); for (const q of path.slice(1)) await p.mouse.move(...q); await p.mouse.up(); return; }
    return p.evaluate(async ([path, end]) => {
      const el = document.elementFromPoint(...path[0]), r = { target: el.id, touch: true, prevented: true };
      const fire = (type, [x, y], done) => {
        el.dispatchEvent(new PointerEvent('pointer' + type, { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: done ? 0 : 1 }));
        const tt = { down: 'touchstart', move: 'touchmove', up: 'touchend', cancel: 'touchcancel' }[type];
        try { const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y, pageX: x, pageY: y }); const e = new TouchEvent(tt, { bubbles: true, cancelable: true, touches: done ? [] : [t], targetTouches: done ? [] : [t], changedTouches: [t] }); el.dispatchEvent(e); if (!done && !e.defaultPrevented) r.prevented = false; } catch (e) { r.touch = String(e); }
      };
      fire('down', path[0]); for (const q of path.slice(1)) { fire('move', q); await new Promise(requestAnimationFrame); } fire(end, path[path.length - 1], true); return r;
    }, [path, end]);
  }
  async function solve(p, touch, t) { // chains of stems as one stroke, then taps for buds
    const c = (await p.evaluate(() => EveryBud.level)).solution[t], chains = [];
    for (const [q, r, d] of c.stems) { const e = [q + DIRS[d][0], r + DIRS[d][1]], last = chains[chains.length - 1]; if (last && last[last.length - 1].join() === [q, r].join()) last.push(e); else chains.push([[q, r], e]); }
    for (const ch of chains) await stroke(p, touch, ch);
    for (const k of new Set([...Object.keys((await st(p)).card.buds), ...Object.keys(c.buds)])) for (let i = 0; i < 3 && (await st(p)).card.buds[k] !== c.buds[k]; i++) await tapNode(p, touch, k.split(',').map(Number));
    return Math.max(...chains.map((c) => c.length - 1));
  }
  const still = (p) => p.evaluate(() => scrollX === 0 && scrollY === 0 && (!window.visualViewport || Math.abs(visualViewport.scale - 1) < .01) && document.scrollingElement.scrollHeight <= innerHeight && document.scrollingElement.scrollWidth <= innerWidth);
  const ip = devices['iPhone 13'], sizes = {
    phone: ip, se: { ...ip, viewport: { width: 375, height: 553 }, deviceScaleFactor: 2 },
    land: devices['iPhone 13 landscape'], seland: { ...ip, viewport: { width: 667, height: 331 }, deviceScaleFactor: 2 }, notch: devices['iPhone 13 landscape'], tabbar: { ...ip, viewport: { width: 750, height: 300 } }, big: { ...ip, viewport: { width: 932, height: 368 } }, desk: { viewport: { width: 1440, height: 900 } } };
  const only = (process.env.SIZES || '').split(',').filter(Boolean); // SIZES=phone,se runs those only
  for (const tag in sizes) if (!only.length || only.includes(tag)) try {
    const touch = tag !== 'desk', p = await page(sizes[tag]);
    if (tag === 'notch') await p.route('**/style.css', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/env\(safe-area-inset-(left|right)\)/g, '47px').replace(/env\(safe-area-inset-bottom\)/g, '21px') }); });
    await goto(p, '#level=1');
    console.log('--', tag, JSON.stringify(await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio, EveryBud.S, matchMedia('(hover:hover)').matches])));
    // layout, every level
    const bad = [], low = [];
    for (let i = 1; i <= 15; i++) for (const s of ['', '&solve']) {
      await p.goto(url + '#level=' + i + s); await p.waitForTimeout(40);
      const m = await p.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(), t = r('tools'), pd = r('pad'), g = r('garden'), d = r('days'); return { tools: Math.round(t.bottom), pad: [pd.top, pd.bottom, pd.width].map(Math.round), garden: Math.round(g.height), days: Math.round(d.bottom), h: innerHeight, S: Math.round(EveryBud.S), clip: [...document.querySelectorAll('#app button:not([hidden])')].filter((b) => { const q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1); }).map((b) => b.id || b.textContent) }; });
      if (m.tools > m.h + 1 || m.pad[1] > m.h || m.days > m.h + 1 || m.clip.length || m.pad[1] > m.h - 44 || m.garden < 60) bad.push(i + s + JSON.stringify(m)); low.push(m.garden);
    }
    ok(!bad.length, tag + ' all 15 levels fit, smallest garden ' + Math.min(...low) + ' ' + bad.slice(0, 5).join(' | ') + (bad.length > 5 ? ' +' + (bad.length - 5) : ''));
    if (['notch', 'tabbar', 'big'].includes(tag)) { await goto(p, '#level=15&solve'); await p.screenshot({ path: `out/${tag}.png` }); await hit(p, true, '#plotsBtn'); const x = await p.evaluate(() => document.getElementById('grid').getBoundingClientRect().left); if (tag === 'notch') ok(x >= 47, 'sheet clears the notch ' + x); await p.context().close(); continue; }
    // edits
    await goto(p, '#level=4'); await p.evaluate(() => localStorage.clear()); await goto(p, '#level=4');
    const info = await stroke(p, touch, [[0, 0], [0, 1], [1, 1], [1, 2]]); if (touch) console.log('drag', JSON.stringify(info));
    let s = await st(p); ok(s.used === 3, tag + ' one stroke draws three stems: ' + s.used); await p.screenshot({ path: `out/${tag}-stroke.png` });
    let was = s.card.buds['1,2']; await tapNode(p, touch, [1, 2]); s = await st(p); ok(s.card.buds['1,2'] !== was && s.steps === 2, `${tag} tap on tip changes its bud once ${was}->${s.card.buds['1,2']}, steps ${s.steps}`);
    const a = await at(p, [1, 1]), c = await at(p, [1, 2]); const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; touch ? await p.touchscreen.tap(...mid) : await p.mouse.click(...mid); await p.waitForTimeout(40);
    ok((await st(p)).used === 2, tag + ' tap cuts a stem'); await hit(p, touch, '#undo'); ok((await st(p)).used === 3, tag + ' Undo'); await hit(p, touch, '#clear'); ok((await st(p)).used === 0, tag + ' Clear'); await hit(p, touch, '#undo'); ok((await st(p)).used === 3, tag + ' Undo after Clear');
    await hit(p, touch, '#clear');
    if (touch) { await stroke(p, true, [[0, 0], [0, 1], [1, 1]], 'cancel'); s = await st(p); ok(s.used === 2 && s.steps > 0, tag + ' pointercancel keeps the stems and an undo step'); await stroke(p, true, [[0, 1], [0, 2]]); ok((await st(p)).used === 3, tag + ' next stroke works after a cancel'); }
    await goto(p, '#level=1'); await hit(p, touch, '#clear'); await stroke(p, touch, [[0, 0], [0, 1], [0, 2]]); s = await st(p); if (!s.card.buds['0,2']) await tapNode(p, touch, [0, 2]); await rest(p);
    const ag = await p.isVisible('#again'); await p.screenshot({ path: `out/${tag}-again.png` }); const line = await p.textContent('#text'); if (ag) await hit(p, touch, '#again'); s = await st(p); ok(ag && s.used === 2 && !s.bloomed && await p.textContent('#text') === line, tag + ' Try again (shown ' + ag + ')');
    if (tag === 'phone') { // WebKit's own pointer path with capture, leaving the pad mid-drag
      const q = [await at(p, [0, 0]), await at(p, [0, 1])]; await p.mouse.move(...q[0]); await p.mouse.down(); await p.mouse.move(...q[1], { steps: 6 }); await p.mouse.move(q[1][0], 60, { steps: 6 }); await p.mouse.up(); ok((await st(p)).used >= 1 && (await st(p)).steps > 0, 'phone real pointer drag that leaves the pad still ends');
      ok(await p.evaluate(() => ['touchstart', 'touchmove'].every((t) => { const e = new Event(t, { bubbles: true, cancelable: true }); document.getElementById('pad').dispatchEvent(e); return e.defaultPrevented; })), 'pad prevents touchstart and touchmove');
    }
    // revision 3: growth, routes, hints
    await goto(p, '#level=2'); await hit(p, touch, '#clear').catch(() => {}); await stroke(p, touch, [[0, 0], [0, 1]]); let pl = await p.evaluate(() => EveryBud.playing); const g = await p.locator('#garden').boundingBox(); touch ? await p.touchscreen.tap(g.x + 20, g.y + 20) : await p.mouse.click(g.x + 20, g.y + 20); await p.waitForTimeout(50); ok(pl && !(await p.evaluate(() => EveryBud.playing)) && (await st(p)).segs === 3, tag + ' stroke plays the growth, a tap stops it');
    await goto(p, '#level=6'); await stroke(p, touch, [[0, 0], [0, 1], [1, 1]]); await rest(p); let w = await p.evaluate(() => EveryBud.trace); ok(w && w[0][0] === 0 && w[0][1] === 0, tag + ' nest route by itself');
    const sp = await p.evaluate(() => EveryBud.spot(1, 1)); touch ? await p.touchscreen.tap(...sp) : await p.mouse.click(...sp); await p.waitForTimeout(50); w = await p.evaluate(() => EveryBud.trace); ok(w && w.length === 2, tag + ' tapped stem shows its route ' + JSON.stringify(w)); await p.screenshot({ path: `out/${tag}-route.png` });
    for (let i = 0; i < 12; i++) await tapNode(p, touch, [1, 1]); await hit(p, touch, '#hint'); await hit(p, touch, '#hint'); ok(await p.isVisible('#skip') && await p.evaluate(() => document.querySelectorAll('#pad .dash').length) > 0, tag + ' Hint and Skip'); await p.screenshot({ path: `out/${tag}-hint.png` }); await hit(p, touch, '#skip'); await p.waitForTimeout(80); ok(p.url().endsWith('level=7'), tag + ' Skip goes on');
    // solve
    for (const n of tag === 'phone' ? [1, 2, 4, 5, 8, 10, 12] : [1, 5]) { await goto(p, '#level=' + n); await hit(p, touch, '#clear').catch(() => {}); const len = await solve(p, touch, 'A'); s = await st(p); await rest(p); ok(s.ok && await p.isVisible('#next'), `${tag} solved level ${n}, longest stroke ${len}, Next shown`); if (n < 3 || n === 5) await p.screenshot({ path: `out/${tag}-solved-${n}.png` }); }
    await goto(p, '#level=5'); await hit(p, touch, '#days button:nth-of-type(1)'); await rest(p); const d0 = (await st(p)).segs, on = await p.getAttribute('#days button:nth-of-type(1)', 'aria-pressed'); await hit(p, touch, '#days button:nth-of-type(3)'); await rest(p); ok(on === 'true' && (await st(p)).segs > d0, tag + ' day buttons'); await p.screenshot({ path: `out/${tag}-day.png` });
    await hit(p, touch, '#next'); await p.waitForTimeout(100); ok(p.url().endsWith('level=6'), tag + ' Next');
    // two cards, tabs
    await goto(p, '#level=14'); await solve(p, touch, 'A'); await hit(p, touch, '#tabs [data-c=B]'); ok((await st(p)).tab === 'B', tag + ' tab B');
    console.log(tag, 'focus ring after tapping a tab:', await p.evaluate(() => !!document.querySelector('#tabs :focus-visible'))); await p.screenshot({ path: `out/${tag}-tabs.png` });
    await solve(p, touch, 'B'); s = await st(p); await rest(p); ok(s.ok, tag + ' two-card level solved'); await p.screenshot({ path: `out/${tag}-two.png` });
    // sheet
    await hit(p, touch, '#plotsBtn'); ok(await p.isVisible('#plots'), tag + ' All plots opens'); const ring = await p.evaluate(() => document.getElementById('closePlots').matches(':focus-visible')); ok(!ring, tag + ' no focus ring on Close after a tap or click'); await p.waitForTimeout(150); await p.screenshot({ path: `out/${tag}-plots.png` });
    ok(await p.evaluate(() => { const e = document.getElementById('plots'); e.scrollTop = 200; return e.scrollHeight <= e.clientHeight || e.scrollTop > 0; }), tag + ' sheet scrolls'); await p.evaluate(() => { document.getElementById('plots').scrollTop = 0; });
    await hit(p, touch, '#closePlots'); ok(!(await p.isVisible('#plots')), tag + ' Close'); await hit(p, touch, '#plotsBtn'); await hit(p, touch, '#grid li:nth-child(3) button'); await p.waitForTimeout(80); ok(p.url().endsWith('level=3') && !(await p.isVisible('#plots')), tag + ' a plot opens from the sheet');
    ok(await still(p), tag + ' page never scrolled or zoomed');
    const done = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('every-bud-1')).done).length); ok(done >= 3, tag + ' progress saved ' + done);
    // revision 4: free plot, press, replay, open, remove, ending, mute
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('every-bud-1')); Levels.forEach((l) => { s.done[l.id] = l.solution; s.best[l.id] = l.par; s.cards[l.id] = l.solution; }); delete s.cards.free; localStorage.setItem('every-bud-1', JSON.stringify(s)); });
    const rested = () => p.waitForFunction(() => EveryBud.growing === 0, null, { timeout: 9000 }), growing = () => p.evaluate(() => EveryBud.growing), saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('every-bud-1')));
    await goto(p, '#free'); await stroke(p, touch, [[0, 0], [0, 1], [1, 1]]); await stroke(p, touch, [[0, 1], [-1, 2]]); await rest(p); await p.screenshot({ path: `out/${tag}-free.png` }); await hit(p, touch, '#press'); await p.reload(); await p.waitForTimeout(100); ok((await st(p)).used === 3 && (await saved()).pressed.length === 1, tag + ' free plot: draw, press, reload');
    ok(await p.evaluate(() => { const q = document.getElementById('press').getBoundingClientRect(); return q.width >= 44 && q.height >= 44 && q.right <= innerWidth && q.bottom <= innerHeight; }), tag + ' Press fits');
    await goto(p, '#level=15'); await rest(p); await hit(p, touch, '#next'); const eg = await growing(); await p.waitForTimeout(1200); await p.screenshot({ path: `out/${tag}-end.png` }); await rested(); ok(eg === 16, tag + ' ending grows every plant ' + eg);
    await hit(p, touch, '#grid li:nth-child(1) .pic'); ok(await growing() === 1, tag + ' a tapped plant replays'); await hit(p, touch, '#mute2'); ok((await saved()).mute === true, tag + ' mute'); await hit(p, touch, '#mute2'); console.log(tag, 'sound', await p.evaluate(() => [EveryBud.sound, EveryBud.notes].join(' ')));
    const last = async (s) => { await p.locator(s).scrollIntoViewIfNeeded(); await hit(p, touch, s); }; await last('#grid .drop'); ok((await saved()).pressed.length === 0, tag + ' Remove'); await last('#grid .gone button'); ok((await saved()).pressed.length === 1, tag + ' Undo'); await last('#grid .open'); await p.waitForTimeout(100); ok(p.url().endsWith('#free') && !(await p.isVisible('#plots')), tag + ' Open'); ok(await still(p), tag + ' still not scrolled or zoomed');
    if (tag === 'phone') {
      await goto(p, '#level=15'); await p.evaluate(() => { const l = document.getElementById('again'); l.hidden = false; });
      console.log('targets under 44:', await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => [b.id || b.parentNode.id + ' ' + b.textContent.trim(), b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5)).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`).join(', ')));
      console.log('css', await p.evaluate(() => { const g = (s, k) => getComputedStyle(document.querySelector(s))[k]; return JSON.stringify({ pad: g('#pad', 'touchAction'), body: g('body', 'touchAction'), html: g('html', 'touchAction'), select: g('#text', 'webkitUserSelect'), over: g('body', 'overscrollBehaviorY') }); }));
      // rotate and back
      await goto(p, '#level=2'); await p.setViewportSize({ width: 750, height: 342 }); await p.waitForTimeout(200); await p.setViewportSize(sizes.phone.viewport); await p.waitForTimeout(200); await stroke(p, true, [[0, 0], [0, 1]]); ok(await p.evaluate(() => Math.abs(document.getElementById('pad').viewBox.baseVal.width - document.getElementById('pad').getBoundingClientRect().width) < 1), 'phone rotate and back keeps the pad true');
    }
    await p.context().close();
  } catch (e) { ok(false, tag + ' threw ' + String(e).slice(0, 400)); }
  try { const p = await page(ip, () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } })); await goto(p, '#level=1'); await solve(p, true, 'A'); ok((await st(p)).ok, 'plays with storage blocked'); } catch (e) { ok(false, 'storage ' + e); }
  ok(!errs.length, 'no console errors ' + [...new Set(errs)].slice(0, 4).join(' | '));
  console.log(`${passes} passed, ${fails} failed`); await b.close(); process.exit(fails ? 1 : 0);
})();
