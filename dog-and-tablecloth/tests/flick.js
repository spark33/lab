// node flick.js <shard> : how often "flick both corners in, then pull down the middle" (what players I and J found) wins, per layout and plate grip
require('./play/world.js');
const W=globalThis.World,DT=1/60,sh=+process.argv[2];let seed=991+sh*77;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<20;i++)rnd();const u=(a,b)=>a+rnd()*(b-a);
function stroke(w,s){const D=Math.hypot(s.dx,s.dy);let p=0,v=0;w.grab(s.x,s.y);while(p<D&&w.state==='play'){v=Math.min(s.v,v+s.v*DT/.07);p=Math.min(D,p+v*DT);w.move(s.x+s.dx*p/D,s.y+s.dy*p/D);w.step(DT)}for(let i=0;i<6;i++)w.step(DT);w.release();for(let i=0;i<60&&w.state==='play';i++)w.step(DT)}
const V=[];const two=(y,l=90,r=300,p=250)=>[{kind:'pudding',x:195,y:p},{kind:'plate',x:l,y},{kind:'plate',x:r,y}];
for(const g of[450,330])for(const[n,it]of[['two y380 (now)',two(380)],['two y350',two(350)],['two y320',two(320)],['two wide y350',two(350,65,325)],['two y350 food 290',two(350,75,315,290)],['one left y380',two(380).slice(0,2)],['one left y350',two(350,75).slice(0,2)],['one middle-left',[{kind:'pudding',x:195,y:240},{kind:'plate',x:140,y:370}]]])V.push([g,n,it]);
V.forEach(([g,n,items],i)=>{if(i%4!==sh)return;W.KINDS.plate.grip=g;const out=[];
 for(const flicks of[0,2])for(const mv of[110,210,340]){let k=0,why={};const N=26;for(let q=0;q<N;q++){const w=W.create({name:n,items,pins:[]});
  if(flicks){const a=u(140,230),b=u(140,230),f=u(550,1000);stroke(w,{x:u(35,60),y:505,dx:a,dy:u(30,65),v:f});if(items.length>2&&w.state==='play')stroke(w,{x:u(330,355),y:505,dx:-b,dy:u(30,65),v:f})}
  for(let j=0;j<7&&w.state==='play';j++)stroke(w,{x:195+u(-12,12),y:510,dx:u(-8,8),dy:u(110,148),v:mv*u(.85,1.15)});
  if(w.state==='won')k++;else why[w.why||'none']=(why[w.why||'none']||0)+1}
  out.push(`${flicks?'flick':'plain'}@${mv}: ${Math.round(100*k/N)}% ${JSON.stringify(why)}`)}
 console.log(`grip ${g} ${n}\n   `+out.join('\n   '))});
