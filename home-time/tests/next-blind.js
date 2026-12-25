// node next-blind.js sitting.json out  (needs ./play-next and npm i puppeteer-core). Two extra moves: {"fetch":[ids]} skates through those children, {"swing":g} circles in front of grown-up g.
// Replays the whole sitting; pictures from step "show" on.
const P=require('puppeteer-core'),fs=require('fs'),J=JSON.parse(fs.readFileSync(process.argv[2])),O=process.argv[3]+'/',D=1/30;
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1});
await p.goto('file://'+__dirname+'/play-next/index.html?e=0&seed='+(J.seed||7));await p.waitForFunction(()=>window.__game&&__game.world);
await p.evaluate(sd=>{__game.pause(true);let s=11;Math.random=()=>(s=s*16807%2147483647)/2147483647;__game.start(0,sd);__game.view&&0;__game.advance(1/60)},J.seed||7);
let cue=false,n=0,snap=false,tag='start',now=0,down=false,at=[195,376],seen=0,over=false;
const shot=async(x='')=>{if(snap&&n<(J.max||60))await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${tag}  ${now.toFixed(1)} s${x}.jpg`,type:'jpeg',quality:85});};
const adv=async(q)=>{if(q){await p.mouse.move(q[0],q[1]);at=q;}const r=await p.evaluate((d,from)=>{__game.advance(d);const g=__game.world;const a=g.aim();return{l:__game.log.slice(from),o:g.over,h:!!a&&a.end==='hug'}},D,seen);now+=D;cue=r.h;seen+=r.l.length;over=r.o;
 for(const e of r.l)if(snap)console.log(`${tag} ${now.toFixed(1)} s: `+({join:'a child took the last hand',letgo:e.why==='grip'?'the last child lost their grip':e.n>1?`you let go, ${e.n} children went together`:'you let go, 1 child went',home:e.soft?`hug, +${e.from}`:'home, but the grown-up was bowled over',wrong:'wrong grown-up, sent back',snow:'into a snowbank',climb:'climbed out of the snow',over:`evening over, ${e.home} of ${e.of} home`}[e.e]||e.e));};
snap=!(J.steps||[]).length||(J.show||1)<=1;await shot();
for(const[i,s]of(J.steps||[]).entries()){snap=i+1>=(J.show||1);tag='step '+(i+1);
 if(s.press){if(down){await p.mouse.up();down=false}const ok=await p.evaluate(t=>{const h=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.trim()===t&&(b.closest('#end')?document.getElementById('end').className==='on':1));if(!h)return 0;h.click();return 1},s.press);if(!ok)console.log(tag+': no such button now');now=0;over=false;for(let k=0;k<3;k++)await adv();await shot();continue;}
 for(const q of s.do||[s]){let el=0,nx=.4,due=-1;const run=async(T,f)=>{const N=Math.max(1,Math.round(T/D));for(let k=1;k<=N&&!over;k++){await adv(f?f(k/N):null);el+=D;if(q.liftwhen&&down){if(due<0&&cue)due=el+.2;if(due>=0&&el>=due){await p.mouse.up();down=false;for(let j=0;j<3;j++)await adv();el+=.1;await shot(' lifted');return;}}if(el>=nx-1e-6){nx+=J.every||.4;await shot();}}};
  if(q.lift){if(down){await p.mouse.up();down=false;}await run(.1);continue;}
  if(q.wait){await run(q.wait);continue;}
  if(q.fetch){for(const id of q.fetch)for(let tries=0;tries<4&&!over;tries++){const w=await p.evaluate(i=>{const g=__game.world,k=g.kids[i],L=g.lead;return{x:k.x,y:k.y,s:k.state,lx:L.x,ly:L.y,n:g.line.length}},id);if(w.s!=='loose')break;
   if(!down){await p.mouse.move(w.lx,w.ly);await p.mouse.down();at=[w.lx,w.ly];down=true;}let dx=w.x-w.lx,dy=w.y-w.ly,d=Math.hypot(dx,dy)||1,go=async(x,y)=>{const Z=Math.hypot(x-at[0],y-at[1]),a0=at;await run(Math.max(.1,Z/190),u=>[a0[0]+(x-a0[0])*u,a0[1]+(y-a0[1])*u]);};
   await go(w.x,w.y);let X=w.x+dx/d*(w.n*25+20),Y=w.y+dy/d*(w.n*25+20);if(Math.hypot((X-195)/172,(Y-336)/262)>.55){X=195+(195-w.x)*.3;Y=336+(336-w.y)*.3;}await go(X,Y);}continue;}
  if(q.swing!==undefined){const c=await p.evaluate(i=>{const g=__game.world,f=g.folk[i],k=(g.ev.thick||World.P.thick)-.02,x=195+(f.x-195)*k,y=336+(f.y-336)*k,d=Math.hypot(195-f.x,336-f.y);return[x+(195-f.x)/d*53,y+(336-f.y)/d*53]},q.swing);q.circle=[c[0],c[1],50];q.turns=q.turns||5;q.take=q.take||6;q.liftwhen=1;
   const a0=at,a=Math.atan2(at[1]-c[1],at[0]-c[0]),z=[c[0]+50*Math.cos(a),c[1]+50*Math.sin(a)];await run(Math.max(.1,Math.hypot(z[0]-a0[0],z[1]-a0[1])/250),u=>[a0[0]+(z[0]-a0[0])*u,a0[1]+(z[1]-a0[1])*u]);if(!down)continue;}
  let f,T=q.take||1;
  if(q.circle){const[cx,cy,r]=q.circle,a0=Math.atan2(at[1]-cy,at[0]-cx),A=(q.turns||1)*2*Math.PI;T=Math.max(T,Math.abs(A)*r/900);f=u=>[cx+r*Math.cos(a0+A*u),cy+r*Math.sin(a0+A*u)];}
  else if(q.path){const pts=(down?[at]:[]).concat(q.path);if(pts.length<2)pts.push(pts[0]);const L=[0];for(let k=1;k<pts.length;k++)L.push(L[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));const Z=L[L.length-1]||1;T=Math.max(T,Z/900);f=u=>{let k=1;while(k<pts.length-1&&L[k]<u*Z)k++;const w=(u*Z-L[k-1])/((L[k]-L[k-1])||1);return[pts[k-1][0]+(pts[k][0]-pts[k-1][0])*w,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*w]};}
  else{console.log('step not understood '+JSON.stringify(q));continue;}
  if(!down){const z=f(0);await p.mouse.move(z[0],z[1]);await p.mouse.down();at=z;down=true;}
  await run(T,f);}
 if(over){if(down){await p.mouse.up();down=false}for(let k=0;k<90;k++){await p.evaluate(()=>__game.advance(1/30));}await new Promise(r=>setTimeout(r,700));await shot(' end');}else await shot(' now');}
await b.close();})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
