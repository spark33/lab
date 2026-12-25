// One sitting on the real build, on a clock the script turns by hand, so every still is exact. go.json = {"level":n,"do":["touch Bo","tap Joy","tap Ada"],"film":150,"view":[390,664]}
// film: a still every so many ms. Without it: two stills per asking (he asks, she answers) and the floor after each tap.
const P=require('puppeteer-core'),J=JSON.parse(require('fs').readFileSync('go.json')),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=(await b.pages())[0],[w,h]=J.view||[390,664];p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.setViewport({width:w,height:h,deviceScaleFactor:1.5,hasTouch:true,isMobile:true});
await p.evaluateOnNewDocument(done=>{let t=0,q=[];performance.now=()=>t;window.requestAnimationFrame=f=>q.push(f);window.__step=async ms=>{for(let u=0;u<ms;u+=10){t+=10;const r=q;q=[];r.forEach(f=>f(t));await new Promise(r=>setTimeout(r,0))}};if(done)localStorage.setItem('say-no-to-the-frog',JSON.stringify({done}))},(J.level||1)-1);
await p.goto('file://'+__dirname+'/play/index.html');await wait(200);let n=0;const step=ms=>p.evaluate(ms=>__step(ms),ms),st=()=>p.evaluate(()=>__frog()),shot=t=>p.screenshot({path:'out/'+String(n++).padStart(3,'0')+' '+t.replace(/[^\w ,'-]/g,'')+'.png'});
const mid=s=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
await shot('start');console.log('at the start:',(await st()).say);
for(const d of J.do||[]){const[v,who]=d.split(' ');if(v==='touch'){await p.touchscreen.tap(...await mid(`.frog[data-f=${who}] .hit`));await wait(50);await shot('touched '+who);continue}
 if((await st()).over){console.log('the level is over; '+d+' did nothing');break}
 await p.touchscreen.tap(...await mid(`.lady[data-l=${who}] .hit`));await wait(20);let was='',ms=0;
 if(J.film){while((await st()).busy&&ms<14000){await shot(ms+'ms');await step(J.film);ms+=J.film}}
 else{await shot('tapped '+who);while((await st()).busy&&ms<20000){const s=(await st()).say;if(s!==was){was=s;await step(/asks/.test(s)?400:130);await shot(s)}else{await step(20);ms+=20}}}
 await step(300);await shot('after '+who);const s=await st();console.log('after tapping '+who+':',s.say,s.over==='won'?'| SOLVED':'');
 if(s.over==='won'){await wait(500);await shot('won')}}
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
