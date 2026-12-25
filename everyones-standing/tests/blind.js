// node blind.js sitting.json out : replays one try on ./play, pictures from step "show" on. See blind-run.sh and howto.md
const P=require('puppeteer-core'),fs=require('fs'),J=JSON.parse(fs.readFileSync(process.argv[2])),O=process.argv[3]+'/',MAX=48;
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await p.goto('file://'+__dirname+'/play/index.html?test=1&level='+(J.level||1));await p.waitForFunction(()=>window.GAME&&GAME.w&&window.TICK,{timeout:15000});
// n ticks at most; stops early at an event the player would notice, or at the signal
await p.evaluate(()=>{window.GO=(n,sig)=>{let got=[],hit=false,i=0;const w=GAME.w,was=w.v;
 for(;i<n&&!hit&&!got.length;){const v0=w.v;const E=w.events,push=E.push;E.push=function(...x){for(const e of x)got.push({e:e.e,i:e.i,hit:e.hit,kind:e.i>=0&&w.bodies[e.i]?w.bodies[e.i].kind:''});return push.apply(this,x)};
  TICK(1/60);i++;if(w.events===E)delete E.push;
  if(sig==='stopped'&&w.v<=0||sig==='slow'&&w.v<80||sig==='fast'&&w.v>=390||sig==='sign'&&w.left<=400)hit=true}
 return{i,got,hit,state:GAME.w.state,left:Math.round(w.left)}}});
const cdp=await p.createCDPSession(),show=J.show||1;let tag='start',now=0,all=0,last=-9,snap=show<=1,down=false;const frames=[];
const touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:195+80*q,y:560,id:1,radiusX:8,radiusY:8,force:1}]});
const shot=async(x,key)=>{if(!snap)return;last=now;frames.push({key:!!key,n:`${tag}  ${now.toFixed(1)} s${x||''}`,d:await p.screenshot({type:'jpeg',quality:80})})};
const NAME={orange:'orange',crate:'crate',pram:'pram',man:'man',balloon:'balloon',sleeper:'sleeper'};
const word=e=>{const k=NAME[e.kind]||'';return{slip:`${k} starts to slide`,rest:`${k} comes to rest`,wall:`${k} bumps the wall`+(e.hit>75?' hard':''),fell:'MAN FELL',baby:'BABY WOKE',tip:'head tips over',touch:'BALLOON TOUCHED',won:'WON',lost:'LOST',bell:'somebody rings the bell'}[e.e]};
const SIG={slides:'slip',rests:'rest',bumps:'wall',tips:'tip',touches:'touch'};
// run for s seconds or 0.2 s past the signal; pictures every "every" seconds
const go=async(s,sig,every)=>{let left=Math.round(s*60),late=-1;while(left>0){const n=Math.min(left,late>=0?late:999,Math.max(1,Math.round((every-(now-last))*60)));
  const r=await p.evaluate((n,g)=>GO(n,g),n,late<0?sig:'');now+=r.i/60;all+=r.i/60;left-=r.i;if(late>=0)late-=r.i;
  const ws=r.got.map(word).filter(Boolean);if(ws.length&&snap){console.log(`${tag} ${now.toFixed(1)} s: ${ws.join(', ')}`);if(/FELL|WOKE|TOUCHED|WON|LOST|tips/.test(ws.join()))await shot(' '+ws.join(' ').slice(0,30),1)}
  if(sig&&late<0&&(r.hit||r.got.some(e=>e.e===SIG[sig])))late=12;
  if(now-last>=every-.009)await shot();if(late===0)return'signal';if(r.state==='won'||r.state==='lost')return r.state}return sig?'never':''};
await go(.3,'',9);await shot(' before touching',1);
for(const[i,s]of(J.steps||[]).entries()){snap=i+1>=show;tag='step '+(i+1);now=0;last=-9;const q=s.lever===undefined?0:Math.max(-1,Math.min(1,+s.lever));
 if(q){if(!down)await touch('touchStart',0);down=true;await touch('touchMove',q)}else if(down){await touch('touchEnd');down=false}
 const r=await go(Math.min(15,s.for||(s.until?15:1)),s.until||'',.4);if(r==='never')console.log(`${tag}: waited ${s.for||15} s, that never happened`);
 if(r==='won'||r==='lost'){if(down)await touch('touchEnd');snap=true;tag='end';now=0;last=-9;for(let k=0;k<4;k++){await p.evaluate(()=>{for(let i=0;i<30;i++)TICK(1/60)});now+=.5}await shot('',1);console.log(`${r.toUpperCase()} after ${all.toFixed(1)} s`);break}
 if(i===J.steps.length-1)await shot(' now',1)}
let keep=frames;if(frames.length>MAX){const ks=frames.filter(f=>f.key).slice(-MAX),rest=frames.filter(f=>!f.key),m=MAX-ks.length,set=new Set(ks);for(let i=0;i<m;i++)set.add(rest[Math.floor(i*rest.length/m)]);keep=frames.filter(f=>set.has(f))}
keep.forEach((f,i)=>fs.writeFileSync(`${O}${String(i).padStart(3,'0')}_${f.n.replace(/[^\w .]/g,'')}.jpg`,f.d));
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
