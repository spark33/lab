// a short check in Safari's engine (WebKit): draw, drag, tap and tap, next level, ending. Run by wk-ship.sh.
const{webkit,devices}=require('playwright'),V=require('./play/levels.js'),B=require('./play/engine.js'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await webkit.launch(),c=await b.newContext({...devices['iPhone 13']}),p=await c.newPage();let errs=0;p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});p.on('console',m=>console.log('CONSOLE',m.text()));
const S=()=>p.evaluate(()=>__behind.state()),idle=()=>p.waitForFunction(()=>!__behind.state().busy);
await p.goto('file://'+__dirname+'/play/index.html');await wait(300);await p.screenshot({path:'out/wk-open.png'});const w=[0,1,2,3,4].map(q=>[0,q]).find(m=>!V[0].room[m[1]]&&B.play(V[0],[m]).outcome==='win');
const q=await p.evaluate(w=>{const z=__behind.place(w[1]),r=document.querySelector('#door button').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,z.x,z.y+__behind.LIFT]},w);
await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[2],q[3],{steps:6});await wait(100);await p.screenshot({path:'out/wk-drag.png'});await p.mouse.up();await wait(500);await p.screenshot({path:'out/wk-move.png'});await idle();console.log('drag:',(await S()).over);
await p.tap('#undo');await p.touchscreen.tap(q[0],q[1]);await wait(80);await p.touchscreen.tap(q[2],q[3]);await wait(80);await idle();console.log('tap and tap:',(await S()).over);
await p.tap('#sound');await p.tap('#next');await wait(80);console.log('level',(await S()).no+1);await p.tap('#levels');await wait(80);await p.tap('#shut');
await p.evaluate(()=>__behind.ending());await wait(200);await p.screenshot({path:'out/wk-end.png'});console.log('errors',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
