// node blind.js sitting.json out : replays a sitting on ./play, pictures from step "show" on. See howto.md
const P=require('puppeteer-core'),fs=require('fs'),J=JSON.parse(fs.readFileSync(process.argv[2])),O=process.argv[3]+'/',D=1/60;
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1});
await p.goto('file://'+__dirname+'/play/index.html?e=0');await p.waitForFunction(()=>window.__game);
await p.evaluate(()=>{__game.pause(true);}).catch(()=>{});await p.evaluate(l=>__game.start(l),(J.level||1)-1);
let n=0,snap=false,tag='start',seen=0,down=false,at=[0,0],now=0;
const shot=async x=>{if(snap&&n<48)await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${tag}  ${now.toFixed(1)} s${x||''}.jpg`,type:'jpeg',quality:82})};
const NAME={slip:'starts to slide',eaten:'EATEN',smash:'went over the edge or fell: the family hears',knock:'got bumped',won:'LEVEL WON',lost:'level lost, the table is laid again'};
const adv=async k=>{const r=await p.evaluate((k,d,s)=>{for(let i=0;i<k;i++)__game.advance(d);return{l:__game.log.slice(s).map(e=>({e:e.e,k:e.id===undefined?'':(__game.world.items[e.id]||{}).kind})),s:__game.world.state}},k,D,seen);seen+=r.l.length;now+=k*D;if(snap)for(const e of r.l)console.log(`${tag} ${now.toFixed(1)} s: ${e.k} ${NAME[e.e]||e.e}`);return r.s};
const run=async(T,f)=>{const N=Math.max(1,Math.round(T*60));let nx=0,ev=Math.max(.25,T/7);for(let i=1;i<=N;i+=2){if(f){const q=f(Math.min(1,(i+1)/N));await p.mouse.move(q[0],q[1]);at=q}const s=await adv(2);if(i/60>=nx){await shot(down?' pulling':'');nx+=ev}if(f&&s!=='play'){await shot(' '+s);return true}}return false};
snap=(J.show||1)<=1;await adv(50);await shot();
for(const[i,s]of(J.steps||[]).entries()){snap=i+1>=(J.show||1);tag='step '+(i+1);now=0;
 if(s.press){const ok=await p.evaluate(t=>{const h=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.trim()===t);if(!h)return 0;h.click();return 1},s.press);if(!ok)console.log(tag+': no such button now');await adv(50);await shot();continue}
 if(s.tap){await p.mouse.click(s.tap[0],s.tap[1]);await adv(50);await shot();continue}
 if(s.wait){await run(s.wait);continue}
 const pts=s.path;if(!pts||pts.length<2){console.log(tag+': not understood');continue}
 const L=[0];for(let k=1;k<pts.length;k++)L.push(L[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));const Z=L[L.length-1]||1,T=Math.max(s.take||1,Z/1800);
 await p.mouse.move(pts[0][0],pts[0][1]);await p.mouse.down();down=true;await shot(' finger down');
 const over=await run(T,u=>{let k=1;while(k<pts.length-1&&L[k]<u*Z)k++;const w=(u*Z-L[k-1])/((L[k]-L[k-1])||1);return[pts[k-1][0]+(pts[k][0]-pts[k-1][0])*w,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*w]});
 await p.mouse.up();down=false;await adv(over?90:30);await shot(' after')}
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
