// node heap.js <play folder> : replays player 17's moves in one build and takes each picture at 390x844 and 1440x900, some also at dusk and at night. For before and after.
const fs = require('fs'), dir = process.argv[2]; let src = fs.readFileSync('rig.js', 'utf8');
const swap = (a, b) => { if (!src.includes(a)) throw new Error('rig.js changed: ' + a); src = src.replace(a, b); };
swap("'/play/index.html", "'/" + dir + "/index.html"); swap("process.argv[2]", "'moves.txt'"); swap("path: 'out/last.png'", "path: 'out/" + dir + "-last.png'");
swap("await p.screenshot({ path: 'out/' + (a[0] || 'shot' + n).replace(/[^\\w-]/g, '') + '.png' }); }",
  "const pic = async x => p.screenshot({ path: 'out/" + dir + "-' + a[0] + x + '.png' }), size = async (w, h, d) => { await p.setViewport({ width: w, height: h, deviceScaleFactor: d, hasTouch: true, isMobile: true }); await nap(300); await go(.2); await nap(900); }; await pic(''); if (a[1]) { const day = await p.evaluate(() => __f.V.dayGoal); for (const [d, x] of [[.62, '-dusk'], [.95, '-night']]) { await p.evaluate(d => { __f.day = d; }, d); await go(.1); await nap(500); await pic(x); } await p.evaluate(d => { __f.day = d; }, day); await go(.1); } await size(1440, 900, 1); await pic('-desk'); await size(390, 844, 2); }");
fs.writeFileSync('rig-' + dir + '.js', src); require('./rig-' + dir + '.js');
