// Draws every go of some levels once, so a player can look goes up in no time. LV="1,2" node all-goes.js -> out/<level>/<taps>/NN caption.png + say.txt
const P=require('puppeteer-core'),fs=require('fs'),R=require('./play/engine.js'),V=require('./play/levels.js'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const go=async(lv,taps)=>{const L=V[lv-1],c=await b.createBrowserContext(),p=await c.newPage(),dir='out/'+lv+'/'+(taps.join('-')||'start');fs.mkdirSync(dir,{recursive:true});p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.setViewport({width:390,height:664,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await p.evaluateOnNewDocument(done=>{let t=0,q=[];performance.now=()=>t;window.requestAnimationFrame=f=>q.push(f);const C=new MessageChannel();let K;C.port1.onmessage=()=>K();window.__step=async(ms,by=20)=>{for(let u=0;u<ms;u+=by){t+=by;const r=q;q=[];r.forEach(f=>f(t));await new Promise(r=>{K=r;C.port2.postMessage(0)})}};if(done)localStorage.setItem('say-no-to-the-frog',JSON.stringify({done}))},lv-1);
await p.goto('file://'+__dirname+'/play/index.html');await wait(60);let n=0,words=[];const step=(ms,by)=>p.evaluate((a,b)=>__step(a,b),ms,by),st=()=>p.evaluate(()=>__frog()),shot=t=>p.screenshot({path:dir+'/'+String(n++).padStart(2,'0')+' '+t.replace(/[^\w ,'-]/g,'')+'.png'}),mid=s=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
if(!taps.length){await shot('level '+lv);words.push((await st()).say)}
for(let i=0;i<taps.length;i++){const last=i===taps.length-1;await p.touchscreen.tap(...await mid(`.lady[data-l=${taps[i]}] .hit`));await wait(20);
 if(!last){while((await st()).busy)await step(400,50);continue}
 let was='',s;while((s=await st()).busy){if(s.say!==was){was=s.say;words.push(was);await step(/asks/.test(was)?420:140);await shot(was)}else await step(20)}
 await step(300);s=await st();await wait(s.over==='won'?120:0);await shot('after');words.push('THE SCREEN NOW SAYS: '+s.say+(s.over==='won'?'  [solved]':''))}
fs.writeFileSync(dir+'/say.txt',words.join('\n')+'\n');
const s=await st();if(!s.over)for(const f of Object.keys(L.frogs))if(Object.values(s.now).includes(f)){await p.touchscreen.tap(...await mid(`.frog[data-f=${f}] .hit`));await wait(20);await p.screenshot({path:dir+'/touch-'+f+'.png'})}
await c.close()};
const jobs=[];for(const lv of process.env.LV.split(',').map(Number)){const L=V[lv-1],N=Object.keys(L.ladies);jobs.push([lv,[]]);for(const a of N){jobs.push([lv,[a]]);const r=R.tap(L,R.start(L),a);if(L.taps>1&&!R.won(L,r.now))for(const c of N)if(r.now[c])jobs.push([lv,[a,c]])}}
const all=jobs.length;await Promise.all([1,2,3,4].map(async()=>{while(jobs.length)await go(...jobs.shift())}));console.log('goes drawn:',all);await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
