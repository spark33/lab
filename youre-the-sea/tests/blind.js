// node blind.js sitting.json out : plays one try on ./play with a real touch, about 12 pictures and a log of what can be seen. See blind-run.sh and howto.md
const P=require('puppeteer-core'),fs=require('fs'),J=JSON.parse(fs.readFileSync(process.argv[2])),O=process.argv[3]+'/',MAX=12,TK=1/60;
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await p.goto('file://'+__dirname+'/play/index.html?test=1&level='+(J.level||1));await p.waitForFunction(()=>window.GAME&&GAME.w&&window.TICK&&window.EDGE_Y,{timeout:15000});
// one tick; reports the events before the game empties them, and the foam
await p.evaluate(()=>{window.ONE=()=>{const w=GAME.w,got=[],E=w.events,push=E.push;E.push=function(...x){for(const e of x)got.push({e:e.e,k:e.i>=0&&w.bodies[e.i]?w.bodies[e.i].kind:''});return push.apply(this,x)};
 TICK(1/60);delete E.push;return{got,fast:w.fast,state:w.state,edge:EDGE_Y(w.edge),v:w.v}};
 window.SPOT=n=>{const w=GAME.w,of=(k,g,m)=>{const b=w.bodies.filter(b=>b.kind===k)[m||0];return b?EDGE_Y(g?b.goal:b.y):null};
  return{edge:EDGE_Y(w.edge),sea:EDGE_Y(5),boy:of('ball',1),ball2:of('ball',0,1),girl:of('ball',1,1),mum:of('toddler',1),fisherman:of('boat',1),parasol:of('bather',1),sunbather:of('bather')}[n]??of(n)}});
const cdp=await p.createCDPSession(),show=J.show||1,frames=[];let tag='start',all=0,last=0,snap=show<=1,down=false,fy=0,fast=false,end='';
const touch=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:195,y:fy,id:1,radiusX:8,radiusY:8,force:1}]});
const shot=async(x,key)=>{if(!snap)return;last=all;frames.push({key:key||0,n:`${all.toFixed(1)} s  ${tag}${x?'  '+x:''}`,d:await p.screenshot({type:'jpeg',quality:80})})};
const WORD={float:{ball:'the ball floats',boat:'the boat floats'},left:{ball:'the ball stays on the sand',boat:'the boat stops',turtle:'the turtle is left on the sand'},grip:{turtle:'the turtle digs in'},go:{turtle:'the turtle rides out'},
 run:{toddler:'the toddler runs'},turn:{toddler:'the toddler turns round'},hop:{bather:'the sunbather moves up'},wet:{bather:'the sunbather gets wet feet',castle:'the castle gets wet'},
 ok:{ball:'the boy has his ball',boat:'the boat is where it belongs',turtle:'the turtle is home',toddler:'mum has the toddler',bather:'the sunbather is happy'},notok:{boat:'the boat is not where it belongs any more',bather:'the sunbather is not happy any more'}};
const SIG={'ball floats':'float ball','ball left':'left ball','boy has ball':'ok ball','boat floats':'float boat','boat stops':'left boat','turtle digs':'grip turtle','turtle rides':'go turtle','turtle left':'left turtle','turtle home':'ok turtle',
 'toddler runs':'run toddler','toddler turns':'turn toddler','toddler caught by mum':'ok toddler','sunbather wet':'wet bather','sunbather moves':'hop bather','castle wet':'wet castle',foam:'foam','foam gone':'foam gone'};
// one tick: true if the signal was seen in it
const tick=async sig=>{const r=await p.evaluate(()=>ONE());all+=TK;const ws=[],ids=r.got.map(e=>e.e+' '+e.k);
 for(const e of r.got)if(WORD[e.e]&&WORD[e.e][e.k])ws.push(WORD[e.e][e.k]);
 for(const e of r.got)if(e.e==='stuck')ws.push('somebody is about to say something at the bottom of the screen');
 if(r.fast!==fast){fast=r.fast;ws.unshift(fast?'white foam':'foam gone');ids.push(fast?'foam':'foam gone')}
 if(r.state==='won'||r.state==='lost')end=r.state;
 if(ws.length&&snap)console.log(`${all.toFixed(1)} s (${tag}): ${ws.join(', ')}`);
 const big=ids.some(x=>/^(stuck|ok|left|hop|run|wet|go|notok)/.test(x));if(end||big)await shot(ws.filter(x=>!/foam/.test(x)).join(', ').slice(0,34),end?3:2);else if(all-last>=.5)await shot();
 return sig&&ids.includes(sig)};
const where=t=>{if(typeof t==='number'||/^\d+(\.\d+)?$/.test(t))return Promise.resolve(+t);const m=/^\s*([a-z]+2?)\s*([+-]\s*\d+)?\s*$/i.exec(t);
 return m?p.evaluate(n=>SPOT(n),m[1].toLowerCase()).then(y=>y==null?null:y-(m[2]?+m[2].replace(/\s/g,''):0)):Promise.resolve(null)};
for(let i=0;i<12;i++)await tick();await shot('before touching',3);
for(const[i,s]of(J.steps||[]).entries()){snap=i+1>=show;tag='step '+(i+1);const sig=s.until?SIG[s.until]:'';if(s.until&&!sig)console.log(`${tag}: I don't know the signal "${s.until}"`);
 let to=null,late=-1,n=0,room=Math.round(60*Math.min(20,s.for||s.wait||(sig?10:0)));
 if(s.to!==undefined){to=await where(s.to);if(to===null){console.log(`${tag}: there is no "${s.to}" here, step skipped`);continue}to=Math.max(5,Math.min(659,to));
  if(!down){fy=Math.max(20,Math.min(650,await p.evaluate(()=>EDGE_Y(GAME.w.edge))));down=true;await touch('touchStart')}}
 if(s.lift&&down){await touch('touchEnd');down=false}
 const sp=Math.max(10,Math.min(1500,+s.speed||100))*TK;
 for(;!end&&n<1800;n++){if(to!==null&&Math.abs(to-fy)>.01){fy+=Math.max(-sp,Math.min(sp,to-fy));await touch('touchMove')}else if(late<0&&n>=room)break;
  if(late===0)break;if(late>0)late--;if(await tick(late<0?sig:''))late=12}                  // 0.2 s to react
 if(sig&&late<0&&!end)console.log(`${tag}: "${s.until}" did not happen`);
 if(end)break;await shot(i===J.steps.length-1?'now':'',i===J.steps.length-1?3:1)}
if(end){if(down)await touch('touchEnd');snap=true;const at=all;tag='end';last=1e9;for(let i=0;i<100;i++)await p.evaluate(()=>TICK(1/60));all+=100*TK;await shot('',3);console.log(`${end.toUpperCase()} after ${at.toFixed(1)} s`)}
// about 12: the most telling ones, the gaps filled evenly
let keep=frames;if(frames.length>MAX){const set=new Set();for(const k of[3,2,1,0]){const f=frames.filter(f=>f.key===k),m=Math.min(f.length,MAX-set.size);for(let i=0;i<m;i++)set.add(f[Math.floor(i*f.length/m)])}keep=frames.filter(f=>set.has(f))}
keep.forEach((f,i)=>fs.writeFileSync(`${O}${String(i).padStart(3,'0')}_${f.n.replace(/[^\w ,.]/g,'')}.jpg`,f.d));
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
