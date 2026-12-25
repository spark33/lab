// Safari's engine: real-time drags with a real clock, pictures at several sizes. Run by wk.sh.
const{webkit,devices}=require('playwright'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await webkit.launch();let errs=0;const c=await b.newContext({...devices['iPhone 13']}),p=await c.newPage();
p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});p.on('console',m=>{if(m.type()==='error'){errs++;console.log('CONSOLE',m.text())}});
await p.goto('file://'+__dirname+'/play/index.html?e=0');await p.waitForFunction(()=>window.__game);await wait(1200);
const st=()=>p.evaluate(()=>__game.world.state+' '+__game.world.level.name);
const fps=await p.evaluate(()=>new Promise(r=>{let n=0,t0=performance.now();const f=()=>{n++;performance.now()-t0<1500?requestAnimationFrame(f):r(n/1.5)};requestAnimationFrame(f)}));console.log('frames a second',fps.toFixed(0));
await p.screenshot({path:'out/wk-1.png'});
for(let k=0;k<5&&(await st()).startsWith('play');k++){await p.mouse.move(195,480);await p.mouse.down();for(let i=1;i<=40;i++){await p.mouse.move(195,480+i*4.4);await wait(20)}await p.mouse.up();await wait(500)}
console.log('after slow pulls:',await st());await wait(1500);await p.screenshot({path:'out/wk-won.png'});
await p.click('#next');await wait(900);console.log('after Next:',await st());
for(const[w,h]of[[320,568],[375,553],[390,664],[430,739],[768,1024],[1440,900]]){await p.setViewportSize({width:w,height:h});await p.evaluate(()=>__game.start(9));await wait(1100);await p.screenshot({path:`out/wk-${w}.png`});console.log(w,await p.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return e.id+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)}).join(' | ')))}
await p.setViewportSize({width:390,height:664});await p.evaluate(()=>{__game.start(10);__game.world.items.forEach(i=>{i.state='eaten'})});await wait(1800);await p.screenshot({path:'out/wk-last.png'});console.log('last level:',await st());if(await p.isVisible('#next')){await p.click('#next');await wait(900);console.log('after the last:',await st(),'button',await p.isVisible('#next'));await p.screenshot({path:'out/wk-end-1.png'});const t0=Date.now();await p.waitForSelector('#next',{state:'visible',timeout:25000});console.log('the end after',((Date.now()-t0)/1000+.9).toFixed(1),'s, button:',await p.textContent('#next'));await p.screenshot({path:'out/wk-end-2.png'});await p.click('#next');await wait(900);console.log('after Play again:',await st())}
console.log('errors',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
