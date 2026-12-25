// node bots.js [--n=100] [--tune] [--only=3,4] : noisy players on ../play/world.js (or ./play). Prints win % per level.
const fs=require('fs'),World=require(fs.existsSync(__dirname+'/play')?'./play/world.js':'../play/world.js');
const arg=k=>{const a=process.argv.find(a=>a.startsWith('--'+k));return a?(a.split('=')[1]||'1'):null};
const N=+(arg('n')||100),only=arg('only')?arg('only').split(',').map(Number):World.LEVELS.map(l=>l.id);
const rngOf=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const G=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185*r());
const SP=.15,TM=.06,RT=.25,RS=.05,D=1/60;
// a player: start(ctx) at each turn, speed(ctx) in deg/s
const plan=f=>()=>({start(c){let p=360;this.i=0;this.w=f(c).map(([e,v])=>{const g=e<p?1:-1,vv=Math.max(20,v*(1+SP*G(c.r)));p=e;return[e<=0?-1e9:e-g*vv*TM*G(c.r),vv,g]})},
 speed(c){while(this.i<this.w.length-1){const[e,,g]=this.w[this.i];if(g>0?c.phi<=e:c.phi>=e)this.i++;else break}const[,v,g]=this.w[this.i];return v*g}});
// over the top at v1, creep from 115 at cr, whip a reaction time after everybody is seen up (mode 2) or crouching (mode 1)
const creep=(m,v1,cr)=>()=>({start(c){this.go=null;this.a=v1*(1+SP*G(c.r));this.b=cr*(1+SP*G(c.r));this.r=Math.max(.12,RT+RS*G(c.r))},
 speed(c){const ok=s=>s.state==='air'||(m===1&&s.state==='windup');if(this.go===null&&c.w.phi<=200&&c.w.skippers.every(ok))this.go=c.t+this.r;
  if(this.go!==null&&c.t>=this.go)return 900;return c.phi>115?this.a:this.b}});
function run(lv,mk,seed,why){const w=World.create(lv),p=mk(),c={w,r:rngOf(seed*7919+13),phi:360,v:0,t:0,turn:0};
 w.finger(0);p.start(c);let was='play';
 while(c.t<60){c.t+=D;
  if(w.state==='tripped'){w.finger(null);w.step(D);if(w.state!=='tripped'){c.phi=360;c.v=0;c.turn=0;w.finger(0);p.start(c)}w.events.length=0;continue}
  if(c.off>0){c.off-=D;w.finger(null);w.step(D);w.events.length=0;if(c.off<=0&&w.state==='play'){c.phi=360;c.v=0;w.finger(0);p.start(c)}continue}
  const v=Math.max(-900,Math.min(900,p.speed(c)));c.v+=Math.max(-5000*D,Math.min(5000*D,v-c.v));c.phi=Math.min(360,c.phi-c.v*D);
  w.finger(((360-c.phi)%360+360)%360);w.step(D);
  for(const e of w.events){if(e.e==='clean'){c.phi+=360;c.turn++;if(p.rest)c.off=p.rest;p.start(c)}else if(why&&(e.e==='trip'||e.e==='flop')){const k=e.e==='flop'?'flop':(e.i===undefined?'':w.skippers[e.i].kind+' ')+e.why;why[k]=(why[k]||0)+1}}
  w.events.length=0;if(w.state==='won')return[1,c.t,w.trips];if(w.state==='lost')return[0,c.t,w.trips]}
 return[0,c.t,w.trips]}
const rate=(lv,mk,n,s0=1)=>{let k=0;for(let i=0;i<n;i++)k+=run(lv,mk,s0*1000+i)[0];return Math.round(100*k/n)};
const flat=(...w)=>()=>w,odd=(a,b)=>c=>{const s=c.w.skippers[0];return(s.next==='big')!==(s.state==='air')?b:a},mid=(a,b)=>c=>c.w.mid&&c.w.mid.state==='on'?b:a,midLate=(a,b)=>c=>c.w.mid&&c.w.mid.state==='on'&&(c.w.trips||c.w.freed)?b:a,goose=(a,b)=>c=>c.w.goose&&c.w.goose.state==='crossing'?b:a;
// intended plans, by level id
const P={1:[[[0,300]]],2:[[[0,450]]],3:[[[55,280],[103,240],[0,300]]],4:[[[0,400]],[[270,45],[0,500]]],5:[[[240,105],[0,600]],[[0,474]]],
 6:[[[0,600]],[[0,210]]],7:[[[85,420],[0,240]],[[0,165]]],8:[[[85,150],[0,700]],[[95,350],[0,85]]],9:[[[50,250],[105,250],[0,330]]]};
const mkP=(id,q)=>plan(id===4?goose(q[0],q[1]):id===6?odd(q[0],q[1]):q[1]?mid(q[0],q[1]):flat(...q[0]));
// rests after every turn: finger off for .8 s, then the same rhythm from the ground
const rest=w=>()=>{const p=plan(flat(...w))();p.rest=.8;return p};
const SPEED=[110,130,160,190,240,300,400,520,700],rh=[];
for(const a of[130,200,300,350,450,600])for(const b of[130,170,230,300,600])for(const k of[235,150,100,65])if(a!==b)rh.push([[k,a],[0,b]]);
const best=(lv,list,mk)=>{const s=list.map(x=>[rate(lv,mk(x),15),x]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(([,x])=>[rate(lv,mk(x),N,7),x]);return s.sort((a,b)=>b[0]-a[0])[0]};
if(arg('tune')){for(const id of only){const lv=World.LEVELS[id-1],r=rngOf(id);let q=P[id],b=rate(lv,mkP(id,q),60,3);
  for(let i=0;i<150;i++){const z=q.map(w=>w.map(([e,v])=>[e<=0?0:Math.round(e+G(r)*10),Math.round(v*(1+.15*G(r)))])),x=rate(lv,mkP(id,z),60,3);if(x>b){b=x;q=z}}
  console.log('tune',id,rate(lv,mkP(id,P[id]),200,9),'->',rate(lv,mkP(id,q),200,9),JSON.stringify(q))}process.exit()}
if(arg('sweep')){const lv=JSON.parse(JSON.stringify(World.LEVELS[6])),[a,b]=lv.skippers,out=[];
 for(const A of[.6,.65,.7])for(const C of[60,75,90])for(const d of[.14,.18,.22])if((A*50+C+d*100|0)%4===+arg('part')){a.A=A;b.C=C;b.d=d;let p=[0];
  for(const k of[C+5,C+25])for(const u of[350,420,500])for(const v of[170,200,240,300]){const x=rate(lv,plan(flat([k,u],[0,v])),30,3);if(x>p[0])p=[x,[[k,u],[0,v]]]}
  const c=best(lv,[[2,300,60],[2,600,60],[2,300,150],[2,600,150],[2,450,100]],q=>creep(...q)),s=best(lv,SPEED,v=>plan(flat([0,v])));
  console.log('sweep',A,C,d,'plan',p[0]&&rate(lv,plan(flat(...p[1])),N,9),JSON.stringify(p[1]),'creep',c[0],c[1]+'','steady',s[0],s[1])}process.exit()}
const ONE=[[65,350],[0,170]];
for(const id of only){const lv=World.LEVELS[id-1],why={};let k=0,t=0;for(let i=0;i<N;i++){const x=run(lv,mkP(id,P[id]),7000+i,why);k+=x[0];t+=x[1]}
 const s=best(lv,SPEED,v=>plan(flat([0,v]))),c2=best(lv,[[2,300,60],[2,600,60],[2,300,150],[2,600,150],[2,450,100]],a=>creep(...a)),c1=best(lv,[[1,300,60],[1,600,60],[1,300,150],[1,600,150]],a=>creep(...a)),r=best(lv,rh,w=>plan(flat(...w)));
 console.log(`${id} ${lv.name} | plan ${Math.round(100*k/N)} (${(t/N).toFixed(1)} s) | steady ${s[0]} @${s[1]} | creep-up ${c2[0]} @${c2[1].slice(1)} | creep-crouch ${c1[0]} | one rhythm 350/170 ${rate(lv,plan(flat(...ONE)),N,7)} | own best rhythm ${r[0]} ${JSON.stringify(r[1])} | rests ${(x=>x[0]+' '+JSON.stringify(x[1]))(best(lv,[...rh,...SPEED.map(v=>[[0,v]])],rest))} | ${P[id][1]&&lv.mid?`old blind ${rate(lv,plan(flat(...P[id][0])),N,7)} new blind ${rate(lv,plan(flat(...P[id][1])),N,7)} after a trip ${rate(lv,plan(midLate(...P[id])),N,7)} | `:''}plan stops ${JSON.stringify(why)}`)}
