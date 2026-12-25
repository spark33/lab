// node blind.js sitting.json out : replays a sitting on ./play from the start, pictures from step "show" on. See blind-run.sh
const P=require('puppeteer-core'),fs=require('fs'),J=JSON.parse(fs.readFileSync(process.argv[2])),O=process.argv[3]+'/',D=1/60,MAX=48;
const CX=195,CY=548,R=78;   // the hand ring; ring angle 0 = bottom. goes clockwise like the arrow; "counter":true turns the other way
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await p.goto('file://'+__dirname+'/play/index.html?test=1&level='+(J.level||1));await p.waitForFunction(()=>window.GAME&&GAME.w&&window.TICK,{timeout:15000});
const cdp=await p.createCDPSession(),show=J.show||1;
let tag='start',now=0,down=false,ang=0,last=-9,snap=show<=1,clean=0,trips=0;const frames=[];
const xy=a=>{const r=a*Math.PI/180,s=J.counter?1:-1;return{x:CX+s*Math.sin(r)*R,y:CY+Math.cos(r)*R}};
const touch=(type,a)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{...xy(a),id:1,radiusX:8,radiusY:8,force:1}]});
const shot=async x=>{if(!snap)return;last=now;frames.push({n:`${tag}  ${now.toFixed(1)} s${x||''}`,d:await p.screenshot({type:'jpeg',quality:80})})};
// one tick; every event is noted as a player would see or hear it
const SAID={late:'"I\'d already landed!"',soon:'"I wasn\'t up yet!"',goose:'the goose was hit'};
const tick=async()=>{const r=await p.evaluate(d=>{const w=GAME.w,a={c:w.clean,t:w.trips,s:w.state,lv:w},got=[],E=w.events,push=E.push;
  E.push=function(...x){for(const e of x)got.push({e:e.e,why:e.why,i:e.i,say:e.say});return push.apply(this,x)};
  TICK(d);if(w.events===E)delete E.push;const v=GAME.w;return{got,clean:v.clean,trips:v.trips,state:v.state}},D);now+=D;
 let note='';for(const e of r.got){if(e.e==='clean')note+=` clean ${r.clean}`;if(e.e==='trip')note+=` TRIP ${r.trips}: ${e.i===undefined?'':'skipper '+(e.i+1)+' from the front: '}${e.say?'"'+e.say+'"':SAID[e.why]||''}`;
  if(e.e==='flop')note+=' the rope dropped on their heads';if(e.e==='won')note+=' LEVEL WON';if(e.e==='lost')note+=' the bell, level lost'}
 clean=r.clean;trips=r.trips;if(note&&snap)console.log(`${tag} ${now.toFixed(1)} s:${note}`);
 if(/TRIP|WON|bell|heads/.test(note))await shot(note.slice(0,34));return r.state};
const idle=async(s,every)=>{for(let i=0,N=Math.round(s*60);i<N;i++){await tick();if(now-last>=every-1e-6)await shot(down?'':' lifted')}};
const lift=async()=>{if(down){await touch('touchEnd');down=false}};
await idle(.8,9);await shot();
for(const[i,s]of(J.steps||[]).entries()){snap=i+1>=show;tag='step '+(i+1);now=0;last=-9;
 if(s.press){await lift();let q=null;for(let k=0;k<13&&!q;k++){if(k)await idle(.25,1);q=await p.evaluate(t=>{const h=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&b.textContent.trim().toLowerCase()===t.toLowerCase());if(!h)return null;const r=h.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},s.press)} // waits up to 3 s for the button
  if(q)await p.touchscreen.tap(q[0],q[1]);else console.log(tag+': no such button now');await idle(.8,9);await shot();continue}
 if(s.wait){await lift();await idle(s.wait,.5);continue}
 if(!Array.isArray(s.turn)||!s.turn.length){console.log(tag+': not understood');continue}
 if(!down){ang=s.from===undefined?ang:s.from;await touch('touchStart',ang);down=true;await shot(' finger down')}
 let over=false;
 for(let k=0;k<(s.times||1)&&!over;k++)for(const[deg,sec]of s.turn){const N=Math.max(1,Math.round(sec*60)),a0=ang;
  for(let j=1;j<=N;j++){ang=a0+deg*j/N;await touch('touchMove',ang);const st=await tick();if(now-last>=.1-1e-6)await shot();if(st==='won'||st==='lost'){over=true;break}}
  if(over)break}
 if(over){await lift();await idle(2.2,1);await shot()}}
if(down){await idle(.3,.1)}await lift();
// at most MAX pictures: spread evenly, but never drop one that shows an event
const key=f=>/TRIP|WON|bell|heads|finger down/.test(f.n);let keep=frames;
if(frames.length>MAX){const ks=frames.filter(key).slice(-MAX),rest=frames.filter(f=>!key(f)),m=MAX-ks.length,set=new Set(ks);for(let i=0;i<m;i++)set.add(rest[Math.floor(i*rest.length/m)]);keep=frames.filter(f=>set.has(f))}
keep.forEach((f,i)=>fs.writeFileSync(`${O}${String(i).padStart(3,'0')}_${f.n.replace(/[^\w .:!']/g,'').replace(/:/g,'')}.jpg`,f.d));
console.log(`now: ${clean} clean, ${trips} trips`);
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
