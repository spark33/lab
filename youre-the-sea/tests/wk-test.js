// Safari's engine: every level won with real pointer events by the plans in bots.js (no hand error), the ending, the strip, narrow screens. Run by wk-ship.sh
const{webkit,devices}=require('playwright'),fs=require('fs');(async()=>{const src=fs.readFileSync(__dirname+'/bots.js','utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('cut '+a);return src.slice(i,j)};
const brain="const REST=40,S=90,F=300,DEEP=60,GRIP=25;"+cut('const see','let bad')+cut('function solo','function rate')+';window.P=P;window.see=see;';
const b=await webkit.launch();let errs=0,wins=0;
const page=async(l,q='&test=1')=>{const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});p.on('console',m=>{if(m.type()==='error'){errs++;console.log('CONSOLE',m.text())}});
 await p.goto('file://'+__dirname+'/play/index.html?level='+l+q,{waitUntil:'commit',timeout:15000});await p.waitForFunction(()=>window.GAME&&GAME.w&&window.TICK,null,{timeout:15000});
 await p.evaluate(b=>{(0,eval)('(function(){'+b+'})()');const cv=document.getElementById('c'),ev=(t,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,cancelable:true,clientX:195,clientY:y}));
  // moves the finger so that the edge follows [height, speed] steps, 0.25 s of looking between waves
  window.drive=(next,max)=>{const k=GAME.box()[2]*490/600;let y=600,f=GAME.w.edge,q=[],n=0,wait=0,tgt=f,sp=0;ev('pointerdown',y);for(let i=0;i<max*60;i++){const w=GAME.w;if(w.state==='won'||w.state==='lost')break;
   if(Math.abs(f-tgt)<1){if(q.length){[tgt,sp]=q.shift();tgt=Math.max(5,Math.min(600,tgt))}else if((wait-=1/60)<=0){q=(next(w,n++)||[]).slice();wait=.25}}
   const d=Math.max(-sp/60,Math.min(sp/60,tgt-f));f+=d;y-=d*k;ev('pointermove',y);TICK(1/60)}ev('pointerup',y);const w=GAME.w;return w.state+' '+(w.why||'')+' '+w.t.toFixed(1)+' s'};
  window.rest=s=>{for(let i=0;i<s*60;i++)TICK(1/60)};window.level=l=>{rest(.3);return drive((w,n)=>P[l-1](see(w),n),60)}},brain);return p};
const some=async ls=>{for(const l of ls){const p=await page(l),r=await p.evaluate(l=>level(l),l);if(/^won/.test(r))wins++;console.log('level',l,r);
 if(l===11){await p.evaluate(()=>rest(2));await p.screenshot({path:'out/wk-11.png'});await p.tap('#next');console.log('after 11:',await p.evaluate(()=>document.getElementById('name').textContent+', party '+!!GAME.w.party));
  console.log('ending:',await p.evaluate(()=>{let i=0;return drive(w=>w.beat===1?[[360,90]]:w.beat===2?(w.tod.st==='hand'||w.tod.st==='walk'?[[90,120]]:[[w.tod.y,80]]):[[240,100],[150,100]],40)}));await p.evaluate(()=>rest(2));await p.screenshot({path:'out/wk-end.png'});await p.tap('#next');console.log('then:',await p.evaluate(()=>document.getElementById('name').textContent))}
 await p.context().close()}};
const strip=async()=>{for(const[w,h]of[[320,568],[375,553],[390,664],[430,760],[844,390]]){const p=await page(9);await p.setViewportSize({width:w,height:h});await p.tap('#mute');const r=await p.evaluate(()=>{const s=drive((w,n)=>n<1?[[330,90],[45,90]]:[],6);const R=e=>{const r=e.getBoundingClientRect();return[r.left,r.right,r.top,r.bottom].map(Math.round)};const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&b.getBoundingClientRect().height).map(b=>b.textContent+' '+R(b));return[s,'stuck '+GAME.w.stuck,'name '+R(document.getElementById('name'))].concat(bs).join(' | ')});console.log(w+'x'+h,r);if(w===320)await p.screenshot({path:'out/wk-strip.png'});await p.context().close()}
 // untouched clock, a thumb that drags
 const p=await page(1,'');const t=await p.evaluate(()=>new Promise(d=>{let n=0,a=performance.now();requestAnimationFrame(function f(){if(++n<90)requestAnimationFrame(f);else d((performance.now()-a)/90)})}));console.log('live frame, five pages at once',t.toFixed(1),'ms');await p.context().close()};
await Promise.all([some([1,4,7]),some([2,5,8]),some([3,6,9]),some([10]),some([11]),strip()]);
console.log('WebKit wins',wins,'of 11, errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
