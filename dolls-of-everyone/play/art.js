// Everything drawn: cut-out people, their dolls, wool, mats, the room. One square is 72 units; a person's feet are at 0,0.
(function(){
const C=72,FLOOR='#eed6ae',FLOOR2='#e7cb9e',JOIN='#cfac7b',WALL='#6b4639',WALLT='#94695a',INK='#3b2c33',CREAM='#fffaf0',SKIN='#f7c9a3';
const COL={G:'#d63c2e',D:'#2f7d46',M:'#8b3fa0',B:'#1f93d1'},PALE={G:'#f3b5a6',D:'#a9cfa9',M:'#d3b0dc',B:'#a9d6ec'},DEEP={G:'#e58f80',D:'#80b385',M:'#b98bc6',B:'#7cbfe0'},DARK={G:'#a82a1f',D:'#1f5b31',M:'#662a78',B:'#1670a3'},HAIR={G:'#b5562a',D:'#5d3a22',M:'#2b2230',B:'#e0a83c'};
// head y, r, body top, bottom, half top, half bottom, doll foot y, doll scale
const B={G:[-45,12.5,-34,-9,8,17,-4,.47],D:[-64,13,-52,-15,17,15,-20,.385],M:[-58,12.5,-46,-9,9,18,-14,.41],B:[-33,13.5,-22,-4,12,14,2,.5]};
let g,tint=null;const c=x=>tint||x;
const line=(p,w,k)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.lineWidth=w;g.lineCap=g.lineJoin='round';g.strokeStyle=c(k);g.stroke()},
 dot=(x,y,r,k,ry)=>{g.beginPath();g.ellipse(x,y,r,ry||r,0,0,7);g.fillStyle=c(k);g.fill()},
 poly=(p,k)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=c(k);g.fill()},
 box=(x,y,w,h,k,r)=>{g.beginPath();g.roundRect(x,y,w,h,r||0);g.fillStyle=c(k);g.fill()},
 curve=(a,m,b,w,k)=>{g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...m,...b);g.lineWidth=w;g.lineCap='round';g.strokeStyle=c(k);g.stroke()},
 sub=(x,y,k,f,turn)=>{g.save();g.translate(x,y);if(turn)g.rotate(turn);if(k!==1)g.scale(k,k);f();g.restore()},SS=[-1,1];
function head(w,happy){const r=B[w][1],h=HAIR[w];
  if(w==='G'){for(const s of SS){line([[s*11,1],[s*17,8],[s*18,17]],6.5,h);dot(s*18,17,3.4,COL.G);dot(s*18.5,21,3,h)}dot(0,-1.5,r+1.6,h)}
  if(w==='M'){dot(0,-r-4,7,h);dot(0,-.5,r+2.4,h);box(-r-2.2,0,2*r+4.4,10,h,4)}
  if(w==='D')dot(0,-2,r+1.5,h);
  if(w==='B'){dot(0,0,r+2.6,COL.B);for(const s of SS)dot(s*11.5,-11.5,5,COL.B)}
  dot(0,1,r-.8,SKIN);
  if(w==='G')poly([[-11.5,-2],[-9,-9],[0,-12.5],[9,-9],[11.5,-2],[3,-7],[0,-9],[-3,-7]],h);
  if(w==='M')poly([[-12,0],[-10,-8],[0,-13],[10,-8],[12,0],[5,-7],[-3,-8]],h);
  if(w==='D'){poly([[-12,-3],[-10,-10],[0,-13.5],[10,-10],[12,-3],[8,-7],[-8,-7]],h);poly([[-12,0],[-8,4],[8,4],[12,0],[11,10],[5,16],[-5,16],[-11,10]],h)}
  if(w==='B')curve([-1,-9],[6,-12],[3,-5],2.2,h);
  if(w!=='D')for(const s of SS)dot(s*7.6,4.5,2.2,'#f2a58c');for(const s of SS)if(w==='B')curve([s*4.8-2.4,-.4],[s*4.8,2.6],[s*4.8+2.4,-.4],1.7,INK);else dot(s*4.6,0,1.7,INK);
  const y=w==='D'?7.5:6,k=w==='D'?CREAM:INK;if(happy)curve([-5,y-1],[0,y+5],[5,y-1],2,k);else line([[-3,y+.5],[3,y+.5]],1.7,k)}
function body(w){const[,,t,b,a,q]=B[w],k=COL[w];
  for(const s of SS){const x=s*(w==='D'?8:6);line([[x,b-3],[x,-4]],w==='D'?9:6,w==='D'?'#3d4a66':w==='B'?k:SKIN);dot(x+s*1.5,-2.5,w==='D'?6:4.6,w!=='B'?INK:COL.B,3.2)}
  poly([[-a,t+3],[-a+4,t],[a-4,t],[a,t+3],[q,b],[-q,b]],k);
  if(w==='G')box(-q,b-5,2*q,4,CREAM,1);
  if(w==='D')for(const y of[t+14,t+25])box(-a+.8,y,2*a-1.6,4,'#9fd08c',.5);
  if(w==='M')for(const[x,y]of[[-9,b-5],[0,b-5],[9,b-5],[-6,b-14],[6,b-14]])dot(x,y,1.9,'#f3d35c');
  if(w==='B')dot(0,(t+b)/2+2,8,'#d8effa',8)}
// the small copy, feet at 0,0, with a pale cut-out edge
function doll(w,big=1){const k=B[w][7]*big,one=()=>{body(w);const a=B[w][4],t=B[w][2];for(const s of SS){line([[s*a,t+5],[s*(a+8),t+17]],6,COL[w]);dot(s*(a+9),t+19,4,SKIN)}sub(0,B[w][0],1,()=>head(w))};
  if(!tint){tint=CREAM;for(let i=0;i<8;i++)sub(2*Math.cos(i*Math.PI/4),2*Math.sin(i*Math.PI/4),k,one);tint=null}sub(0,0,k,one)}
// o: held, happy, wave (0..1 up), wag (angle), reach
function person(w,o={}){const[hy,,t,,a,,dy]=B[w],dark=DARK[w],up=w==='B'?0:o.wave||0;
  if(o.self)wool(-1);body(w);sub(0,hy,1,()=>head(w,o.happy));
  const arm=(s,e,h)=>{line([[s*(a-1),t+5],e,h],5.5,dark);dot(...h,4,SKIN)},high=s=>{const r=(o.wag||0)*s,e=[s*(a+9),t+4],h=[e[0]+s*5+r*14,t-18*up+14*(1-up)];arm(s,e,h)};
  if(o.held){sub(0,dy,1,()=>doll(o.held));const y=dy-11;arm(-1,[-(a+7),(t+y)/2+5],[-9.5,y]);if(up)high(1);else arm(1,[a+7,(t+y)/2+5],[9.5,y])}
  else if(up)SS.forEach(high);else for(const s of SS)arm(s,[s*(a+7),t+15],[s*(a+(o.reach?10:9)),t+(o.reach?12:24)]);
  if(o.self)wool(1,w)}
// wool wound round somebody who holds their own doll: the back half first, the front half over the clothes
function wool(front,w='G'){const k=COL[w];for(const[y,r,q]of[[-22,25,-.16],[-15,28,.1],[-8,25,-.05]])for(const[wd,cl]of[[5.4,CREAM],[2.8,k]]){g.beginPath();g.ellipse(0,y,r,7,q,front>0?0:Math.PI,front>0?Math.PI:Math.PI*2);g.lineWidth=wd;g.strokeStyle=cl;g.lineCap='butt';g.stroke()}}
const mid=p=>[p[0]*C+C/2,p[1]*C+C-9];
const bend=(a,b,k)=>[(a[0]+b[0])/2-(b[1]-a[1])*k,(a[1]+b[1])/2+(b[0]-a[0])*k],along=(a,m,b,n=16)=>Array.from({length:n+1},(_,j)=>{const t=j/n;return[0,1].map(i=>(1-t)**2*a[i]+2*t*(1-t)*m[i]+t*t*b[i])});
// how each string hangs in a resting room, so that it stays clear of other people and other strings
function bends(L,st){const at=st.p.map(mid),out={},used=[];if(L.shelf)at.push(mid(L.shelf));st.h.forEach((w,i)=>{if(!w||i>=at.length)return;const j=L.who.indexOf(w);if(i===j)return;const a=[at[i][0],at[i][1]-12],e=[at[j][0],at[j][1]-3],near1=Math.hypot(a[0]-e[0],a[1]-e[1])<C*1.3;let best=null;
    for(const k of near1?[.6,-.6,.85,-.85]:[.18,-.18,.32,-.32,.5,-.5]){const q=along(a,bend(a,e,k),e);let far=99,nr=99,cost=Math.abs(k)*20;for(const[x,y]of q){at.forEach((o,m)=>{if(m!==i&&m!==j)far=Math.min(far,Math.hypot(x-o[0],y-o[1]+22))});if(x<4||y<4||x>L.w*C-4||y>L.h*C-4)cost+=12}for(const[x,y]of q.slice(5,12))for(const o of used)for(const[u,v]of o)nr=Math.min(nr,Math.hypot(x-u,y-v));cost+=Math.max(0,38-far)*3+Math.max(0,16-nr)*2;if(!best||cost<best[0])best=[cost,k,q]}
    used.push(best[2]);out[w]=best[1]});return out}
function string(a,e,k,w,taut=0,shake=0){const m=bend(a,e,k*(1-taut)),r=along(a,[m[0]+shake,m[1]+shake],e),n=taut*2;line(r,6+n,CREAM);line(r,3.2+n,COL[w]);line([[e[0]-6,e[1]],[e[0]+6,e[1]]],5.6,CREAM);line([[e[0]-6,e[1]],[e[0]+6,e[1]]],3.2,COL[w])}
function floor(L){box(-10,-10,L.w*C+20,L.h*C+20,WALL,7);
  for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){const X=x*C,Y=y*C;box(X,Y,C+.5,C+.5,(x+y)%2?FLOOR2:FLOOR);for(const i of[1,2])line([[X,Y+i*C/3],[X+C,Y+i*C/3]],.8,'#e0c08c');line([[X,Y],[X+C,Y]],1.4,JOIN);line([[X,Y],[X,Y+C]],1.4,JOIN)}}
function mats(L,p){for(const w in L.goal){const[x,y]=L.goal[w],X=x*C,Y=y*C;box(X+3,Y+3,C-6,C-6,COL[w],9);box(X+7,Y+7,C-14,C-14,PALE[w],6);if(!p.some(q=>Math.hypot(q[0]-x,q[1]-y)<.5)){tint=DEEP[w];sub(X+C/2-5,Y+C-9,.72,()=>{body(w);sub(0,B[w][0],1,()=>head(w))});tint=null}}}
function walls(L){for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++)if(L.walls.has(x+','+y)&&!(L.shelf&&L.shelf[0]===x&&L.shelf[1]===y)){const X=x*C,Y=y*C,low=y+1<L.h&&(!L.walls.has(x+','+(y+1))||L.shelf&&L.shelf[0]===x&&L.shelf[1]===y+1);box(X,Y,C+.5,C+.5,WALL);box(X+1.5,Y+1.5,C-3,C-(low?19:3),WALLT,4)}
  if(L.shelf){const X=L.shelf[0]*C,Y=L.shelf[1]*C;box(X+1,Y+1,C-2,C-2,'#a4692f',5);box(X+8,Y+8,C-16,C-21,'#4f331c',2);box(X+1,Y+C-15,C-2,8,'#d19a55',2)}}
function badges(L){for(const w in L.goal){const[x,y]=L.goal[w];sub(x*C+C-13,y*C+C-12,1,()=>{dot(0,0,13,COL[w]);dot(0,0,11,CREAM);sub(0,0,.52,()=>head(w,true))})}}
function star(r,k){poly(Array.from({length:16},(_,i)=>{const q=i%2?r:r*.46;return[q*Math.cos(i*Math.PI/8),q*Math.sin(i*Math.PI/8)]}),k)}
// a bump: p 0..1, on the blocked side of the square
function puff(at,d,p){const[x,y]=mid(at),[dx,dy]=d,q=Math.min(1,p*3),f=p>.6?1-(p-.6)/.4:1;g.save();g.globalAlpha*=f;g.translate(x+dx*C/2,y+dy*C/2-(dy<0?40:26));for(const s of[-1,-.45,.45,1]){const o=(12+22*p);dot(-dx*8*p+(dy?s*o:0),-dy*8*p+(dx?s*o:0),7-3*p,CREAM)}star(15*q,INK);star(11.5*q,'#ffd23c');g.restore()}
// v: p (squares, may be between), h, who poses, air {doll: [x,y,big]}, k bends, taut, puff
function room(ctx,L,v){g=ctx;tint=null;floor(L);mats(L,v.p);walls(L);
  const at=v.p.map(mid),n=at.length,off=v.off||[],pos=at.map((a,i)=>off[i]?[a[0]+off[i].x,a[1]+off[i].y]:a),sh=L.shelf&&mid(L.shelf),air=v.air||{};
  for(const t of v.trail||[])foot(t);
  const place=(w,i)=>air[w]?[air[w][0],air[w][1]-8]:i<n?[pos[i][0],pos[i][1]-12]:sh&&[sh[0],sh[1]-12];
  v.h.forEach((w,i)=>{if(!w)return;const j=L.who.indexOf(w),a=place(w,i);if(!a||i===j&&!air[w])return;const t=v.taut&&v.taut.w===w?v.taut:null;string(a,[pos[j][0],pos[j][1]-3],v.k&&v.k[w]!=null?v.k[w]:.3,w,t?t.n:0,t?t.shake:0)});
  const s=v.h[n];if(sh&&s&&!air[s])sub(sh[0],sh[1]-6,1.25,()=>doll(s));
  [...L.who.keys()].sort((a,b)=>pos[a][1]-pos[b][1]).forEach(i=>{const w=L.who[i],o=off[i]||{},h=v.h[i];g.save();g.translate(pos[i][0],pos[i][1]-(o.hop||0));if(o.turn)g.rotate(o.turn);const k=w==='D'?.93:1;g.scale(k*(o.sx||1),k*(o.sy||1));person(w,{held:h&&!air[h]?h:null,reach:!!(h&&air[h]),self:h===w&&!air[h],happy:v.happy&&v.happy[i],wave:o.wave,wag:o.wag});g.restore()});
  badges(L);if(v.puff)puff(v.puff.at,v.puff.d,v.puff.p);
  for(const w in air)sub(air[w][0],air[w][1]+13,air[w][2],()=>doll(w))}
function foot({w,a,b,n}){const[x,y]=mid(a),[u,v]=mid(b),m=Math.hypot(u-x,v-y)||1,dx=(u-x)/m,dy=(v-y)/m;for(let i=0;i<4;i++){const s=(i+.2)/4;if(s>n)break;const o=i%2?5:-5;g.save();g.globalAlpha*=.8;sub(x+(u-x)*s-dy*o,y-3+(v-y)*s+dx*o,1,()=>{dot(0,0,6.4,CREAM,4.2);dot(0,0,4.8,COL[w],2.8)},Math.atan2(dy,dx));g.restore()}}
// the last picture: the family at home, the dolls all on the shelf. 360 x 400
function home(ctx,who,t=9){g=ctx;tint=null;box(0,0,360,400,WALL,10);box(10,10,340,262,'#c9674f',4);for(let x=26;x<350;x+=36)line([[x,14],[x,268]],3,'#bd5a44');box(10,262,340,14,CREAM);box(10,276,340,114,FLOOR,3);for(const y of[304,332,360])line([[10,y],[350,y]],1.4,JOIN);
  const n=who.length,W=Math.max(150,n*58),s=180-W/2;box(s-8,58,W+16,82,'#a4692f',5);box(s,66,W,62,'#4f331c',2);box(s-14,126,W+28,12,'#d19a55',3);who.forEach((w,i)=>sub(180+(i-(n-1)/2)*56,127,1.9,()=>doll(w)));
  line([[322,300],[322,176]],5,INK);dot(322,302,17,INK,5);poly([[306,146],[338,146],[348,184],[296,184]],'#ffd98a');box(26,166,46,58,'#d19a55',3);box(31,171,36,48,'#a9d6ec');line([[49,171],[49,219]],3,'#d19a55');line([[31,194],[67,194]],3,'#d19a55');
  dot(180,350,128,COL.D,30);dot(180,350,118,PALE.D,25);
  const gap=n>3?56:64;who.map((w,i)=>[w,i]).forEach(([w,i])=>{const up=w==='G'||i===n-1;sub(180+(i-(n-1)/2)*gap,352+(w==='B'||w==='G'?6:0),1.65,()=>person(w,{happy:true,wave:up?1:0,wag:up&&t<9?Math.sin(t*7)*.35:0}))})}
window.Art={C,COL,room,home,bends,mid,head(ctx,w,x,y,k,h){g=ctx;tint=null;sub(x,y,k,()=>head(w,h))}};
})();
