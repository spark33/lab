// Drawing, input and sound. The rules live in world.js.
(()=>{'use strict';
const $=i=>document.getElementById(i),cv=$('c'),main=cv.getContext('2d',{alpha:false}),bg=document.createElement('canvas'),T=World.T,INK='#33201c',{sin,cos,abs,min,max,PI,hypot,exp,sqrt,atan2}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
let g=main,end=null,w,level=0,losses=0,clock=0,lt=0,paused=false,log=[],rest=null,px=null,py=null,speed=0,fx=[],lay=0,over=null,finger=null,S=1,OX=0,OY=0;
const look={},LAY=.75;
// ---------- shapes
const rnd=n=>{const v=sin(n*127.1)*43758.5453;return v-Math.floor(v)};
function ink(fill,lw=2.2,st=INK){if(fill){g.fillStyle=fill;g.fill()}if(lw){g.strokeStyle=st;g.lineWidth=lw;g.stroke()}}
function el(x,y,rx,ry,fill,lw,seed=1,rot=0,st){const N=11,p=[];for(let i=0;i<N;i++){const a=i/N*2*PI,k=1+(rnd(seed*13+i)-.5)*.07,X=cos(a)*rx*k,Y=sin(a)*ry*k;p.push([x+X*cos(rot)-Y*sin(rot),y+X*sin(rot)+Y*cos(rot)])}
 g.beginPath();for(let i=0;i<=N;i++){const a=p[i%N],b=p[(i+1)%N],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;i?g.quadraticCurveTo(a[0],a[1],mx,my):g.moveTo(mx,my)}g.closePath();ink(fill,lw,st)}
function poly(p,fill,lw,st){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.lineJoin='round';ink(fill,lw,st)}
function path(d,col,lw,edge){const P=new Path2D(d);g.lineCap=g.lineJoin='round';if(edge){g.strokeStyle=INK;g.lineWidth=lw+edge*2;g.stroke(P)}g.strokeStyle=col;g.lineWidth=lw;g.stroke(P)}
const shape=(d,fill,lw=2.2)=>{const P=new Path2D(d);g.lineJoin=g.lineCap='round';g.fillStyle=fill;g.fill(P);if(lw){g.strokeStyle=INK;g.lineWidth=lw;g.stroke(P)}};
// ---------- things: base point at 0,0, drawn in units where the radius is 20
const D={
roast(){shape('M-29 -5Q-28 -13 -19 -13L21 -14Q29 -13 30 -5L31 3Q30 11 21 12L-20 12Q-30 11 -29 2Z','#c8964f');shape('M29 -5L41 -6Q46 -2 41 4L30 4Z','#c8964f');path('M-25 7L-19 7M-12 8L-3 8M6 7L13 8M20 6L25 6','#8f6230',2);
 path('M15 -14L30 -25','#f6e8cd',7,2);el(32,-29,4.5,4,'#f6e8cd',2,3);el(29,-23,4,3.6,'#f6e8cd',0,4);
 shape('M-23 0Q-27 -19 -11 -28Q6 -35 18 -22Q26 -10 19 1Q0 9 -23 0Z','#a04b25');shape('M-17 -12Q-14 -24 -2 -26Q6 -27 11 -22Q-4 -22 -17 -12Z','#cf7a3d',0);path('M-10 -27Q-3 -12 -8 3M3 -29Q11 -14 6 3','#f0d9a8',2)},
sausages(){el(0,0,27,14,'#dfe6e2',2.2,5);el(0,-1,20,9,'#b9c9c8',0,6);const s='#bf4d2f';path('M-17 -5Q-12 -14 -3 -9',s,9,2);path('M1 -9Q9 -16 17 -7',s,9,2);path('M-12 3Q-1 -5 11 3',s,9,2);path('M-3 -9L1 -9M17 -6L12 2',INK,2.5);path('M-14 -8Q-11 -12 -7 -11M4 -11Q9 -14 13 -10M-7 0Q0 -4 6 0','#ec8f62',2.2);path('M-20 -4L-25 -9M-13 4L-18 8',INK,2)},
pudding(){el(0,2,23,11,'#dfe6e2',2.2,7);shape('M-17 1Q-15 -14 -11 -20L11 -20Q15 -14 17 1Q0 9 -17 1Z','#f2c65c');shape('M-12 -20Q0 -27 12 -20Q15 -13 12 -11Q9 -8 7 -13Q3 -15 1 -9Q-3 -7 -5 -14Q-9 -15 -10 -10Q-15 -10 -12 -20Z','#7c3a1c');el(0,-27,5,5,'#cf2f2c',2,8);path('M1 -31Q3 -37 8 -38',INK,1.8)},
glass(){el(0,0,18,9,'#cfe0e2',2.2,9);path('M-11 1Q-5 6 5 5','#ffffff',3);path('M0 -2L0 -27','#cfe0e2',4,1.8);shape('M-15 -57Q-20 -30 0 -26Q20 -30 15 -57Z','#cfe0e2');shape('M-16 -45Q-15 -29 0 -28Q15 -29 16 -45Z','#8d1f38',0);el(0,-45,15.5,3.6,'#b03350',0,2);el(0,-57,15,4,'#e8f1ef',2,3);path('M-10 -50L-10 -40','#ffffff',3)},
plate(){el(0,1,25,15,'#eef0e8',2.4,11);el(0,0,19,10.5,null,2.6,12,0,'#3f6f94');el(0,0,13,7,'#d8dfdb',0,13);path('M-18 5Q-10 12 2 12.5','#ffffff',2.8);path('M5 -4L9 -2','#ffffff',2.6)},
candle(){el(0,1,19,10,'#d8a13a',2.2,14);path('M15 0Q25 -5 21 5','#d8a13a',3.4,1.6);path('M-11 5Q-5 8 2 8','#fbe39a',2.6);shape('M-7 -1L-7 -52Q0 -56 7 -52L7 -1Q0 3 -7 -1Z','#f3e7cf');path('M4 -51L4 -40','#d9c6a2',3);path('M0 -54L0 -58',INK,2);const f=sin(clock*11)*1.6;shape(`M-5 -62Q${-3+f} -72 ${f*1.4} -78Q${5+f} -70 5 -62Q0 -55 -5 -62Z`,'#f08a2c',1.8);shape(`M-2 -62Q0 -69 1 -69Q3 -64 2 -61Q0 -59 -2 -62Z`,'#fbe08a',0)},
orange(o){const a=(o.x||0)/14;el(0,-15,18,18,'#ee8a26',2.3,15,a);el(-6,-22,5,3.6,'#f9b25c',0,16,-.6);g.save();g.translate(0,-15);g.rotate(a);path('M9 6L9 6M3 11L3 11M-8 7L-8 7M11 -3L11 -3','#b85e12',2);shape('M0 -15Q6 -25 14 -20Q9 -13 0 -15Z','#5d8248',1.8);g.restore()},
cat(o){const b=1+sin(clock*2.2)*.025,wake=o.wake>.3;g.save();g.scale(1,b);el(1,-8,25,17,'#7d8791',2.4,17);path('M4 -24Q6 -18 3 -14M12 -22Q15 -16 12 -11M19 -17Q21 -12 18 -8','#55606b',3.2);path('M23 -2Q22 11 2 9Q-7 9 -9 5','#7d8791',8,2);path('M-3 9L-9 5','#55606b',7);g.restore();
 shape('M-25 -14L-24 -26L-16 -20Z','#7d8791');shape('M-4 -14L-3 -25L-12 -20Z','#7d8791');el(-14,-10,13,10.5,'#8c96a0',2.3,18);if(wake){el(-19,-11,3,3,'#f3d45a',1.4,1);el(-9,-11,3,3,'#f3d45a',1.4,1);path('M-19 -12L-19 -10M-9 -12L-9 -10',INK,1.8)}else path('M-22 -11Q-19 -8 -16 -11M-12 -11Q-9 -8 -6 -11',INK,2);shape('M-16 -7L-12 -7L-14 -5Z','#e39a93',0)}
};
function thing(kind,x,y,r,o){g.save();g.translate(x,y);const z=r/20*({glass:1.2,sausages:1.15,pudding:1.2,candle:1.15}[kind]||1);g.scale(z,z);
 if(!o.fly){o.free?el(0,4,26,12.5,'#1d0f0ad0',0,20):el(3,3,24,12,'#33201c55',0,20)}
 if(o.lean){g.transform(1,0,o.lean,1,0,0)}if(o.rot)g.rotate(o.rot);(D[kind]||D.plate)(o);g.restore()}
function elbow(p){const s=p.x<195?-1:1,r=p.r,x=p.x,y=p.y,ex=s<0?-40:430;g.save();el(x+4,y+4,r*1.25,r*.7,'#33201c55',0,3);const q=r*1.25;
 path(`M${ex} ${y-74}L${x} ${y-4}`,'#3f6f94',q,2.4);path(`M${x} ${y-4}L${x-s*3} ${y-62}`,'#3f6f94',q*.92,2.4);path(`M${ex} ${y-74}L${x} ${y-4}L${x-s*3} ${y-60}`,'#3f6f94',q*.9);
 path(`M${x-q*.42} ${y-58}L${x+q*.36} ${y-60}`,'#f6e8cd',6,1.8);el(x-s*4,y-78,q*.5,q*.55,'#e2a77f',2.3,6);path(`M${x-s*13} ${y-82}L${x-s*16} ${y-92}M${x-s*5} ${y-88}L${x-s*6} ${y-98}`,'#e2a77f',6,1.8);el(x,y-1,q*.3,q*.24,'#6d97b5',0,5);g.restore()}
// ---------- cloth
const drop=y=>{const d=y-T.b;return d<=0?y:d<70?T.b+d*.76:T.b+53+(d-70)*.2};
const BASE=[[244,230,203],[222,138,116],[196,58,44]],memo={};
const tone=(i,f)=>{const q=Math.round(f*25),k=i*100+q;return memo[k]||(memo[k]='rgb('+BASE[i].map((v,j)=>min(255,Math.round(v*(q<25?(q/25)**[.8,1.1,1.35][j]:q/25)))).join()+')')};
function cut(p,Y){const a=[],b=[];for(let i=0;i<p.length;i++){const q=p[i],n=p[(i+1)%p.length];(q[1]<=Y?a:b).push(q);if((q[1]<=Y)!==(n[1]<=Y)){const t=(Y-q[1])/(n[1]-q[1]),m=[q[0]+(n[0]-q[0])*t,Y];a.push(m);b.push(m)}}return[a,b]}
// cells of one tone in one row are painted in one go; rows stay in order because a bunched cloth overlaps itself
const pots=new Map();
function fillq(p,c){if(p.length<3)return;const a=pots.get(c);a?a.push(p):pots.set(c,[p])}
function pour(){g.lineWidth=.9;for(const[c,l]of pots){g.beginPath();for(const p of l){for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],drop(p[i][1])):g.moveTo(p[i][0],drop(p[i][1]));g.closePath()}g.fillStyle=g.strokeStyle=c;g.fill();g.stroke()}pots.clear()}
function cloth(){const c=w.cloth,C=c.cols,R=c.rows,k=lay<LAY?1-(1-lay/LAY)**3:1,Y0=T.t-20,YY=Float64Array.from(c.y);for(let i=C;i<YY.length;i++)if(YY[i]>T.b-1||YY[i-C]>T.b)YY[i]=max(YY[i],YY[i-C]+5);
 const at=i=>k<1?[c.x[i]+sin(c.y[i]*.05+lay*14)*7*(1-k),Y0+(c.y[i]-Y0)*k]:[c.x[i],YY[i]];
 const edge=[];for(let i=0;i<C;i++)edge.push(at(i));for(let r=1;r<R;r++)edge.push(at(r*C+C-1));for(let i=C-2;i>=0;i--)edge.push(at((R-1)*C+i));for(let r=R-2;r>0;r--)edge.push(at(r*C));
 g.beginPath();edge.forEach((p,i)=>{const X=p[0]+4,Y=drop(p[1])+5;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fillStyle='#2a1712';g.fill();
 const folds=[];g.lineJoin='bevel';
 for(let r=0;r<R-1;r++,pour())for(let i=0;i<C-1;i++){const a=r*C+i,q=[at(a),at(a+1),at(a+C+1),at(a+C)],rw=rest.x[a+1]-rest.x[a],rh=rest.y[a+C]-rest.y[a];
  const W=(hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])+hypot(q[2][0]-q[3][0],q[2][1]-q[3][1]))/2/rw,H=(hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])+hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))/2/rh;
  let ar=0;for(let j=0;j<4;j++){const m=q[j],n=q[(j+1)%4];ar+=m[0]*n[1]-n[0]*m[1]}ar=abs(ar)/2/(rw*rh);
  const f=k<1?1:ar<.96?mix(.6,.98,clamp((ar-.2)/.76,0,1)):min(1.1,1+(ar-1)*.9),col=(r&1)+(i&1);
  const[up,dn]=cut(q,T.b);fillq(up,tone(col,f));if(dn.length>2){const[h,fl]=cut(dn,T.b+70);fillq(h,tone(col,f*.84));fillq(fl,tone(col,f*.94))}
  if(k===1){if(H<.72&&H<=W)folds.push([q[0],q[3],q[1],q[2],1-H]);else if(W<.72)folds.push([q[0],q[1],q[3],q[2],1-W])}}
 g.lineCap='round';g.strokeStyle='#7c2420';for(const f of folds){const m=(a,b)=>[(a[0]+b[0])/2,drop((a[1]+b[1])/2)],a=m(f[0],f[1]),b=m(f[2],f[3]);g.lineWidth=1+f[4]*2.4;g.beginPath();g.moveTo(mix(a[0],b[0],.08),mix(a[1],b[1],.08));g.lineTo(mix(a[0],b[0],.86),mix(a[1],b[1],.86));g.stroke()}
 g.beginPath();edge.forEach((p,i)=>{const Y=drop(p[1]);i?g.lineTo(p[0],Y):g.moveTo(p[0],Y)});g.closePath();g.lineJoin='round';g.strokeStyle=INK;g.lineWidth=2.4;g.stroke();
 g.beginPath();for(let i=0;i<C;i++){const p=at((R-1)*C+i),Y=drop(p[1])-3;i?g.lineTo(p[0],Y):g.moveTo(p[0],Y)}g.strokeStyle='#fbf2de';g.lineWidth=3;g.stroke()}
// ---------- the dog
const dog={x:195,y:572,ox:0,oy:0,rx:290,ry:620,vx:0,vy:0,dir:1,pull:0,run:0,happy:0,sad:0,lump:-1,a:-1.2,ear:0,px:195};
const COAT='#b9682f',DARK='#8a4420',TAN='#e0a35c';
function moveDog(dt){const d=dog,b=w.bite;let mx,my;
 if(b){mx=b.x;my=drop(b.y)+2;d.pull+=(clamp(b.pull||0,0,1)-d.pull)*(1-exp(-dt*14));if(!d.bit){d.ox=d.x-mx;d.oy=d.y-my}d.bit=true;const k=exp(-dt*26);d.ox*=k;d.oy*=k;d.x=mx+d.ox;d.y=my+d.oy}
 else{d.bit=false;d.pull*=exp(-dt*6);d.x+=((end?184:clamp(d.x,50,340))-d.x)*(1-exp(-dt*(end?3:6)));d.y+=(574-d.y)*(1-exp(-dt*7))}
 if(d.x<160)d.dir=1;else if(d.x>230)d.dir=-1;
 const cx=d.x+d.dir*34,tx=cx+d.dir*(58+100*(b?clamp(d.pull*.9+(b.y-T.b)/480,0,1):0)),ty=min(646,d.y+62+d.pull*10),n=max(1,Math.ceil(dt/.008)),h=dt/n;
 for(let i=0;i<n;i++){d.vx+=((tx-d.rx)*190-d.vx*19)*h;d.vy+=((ty-d.ry)*190-d.vy*19)*h;d.rx+=d.vx*h;d.ry+=d.vy*h}d.rx=clamp(d.rx,26,364);
 const v=(d.x-d.px)/max(dt,.001);d.px=d.x;d.run+=abs(v)*dt*.09+abs(d.vx)*dt*.05;d.ear+=(clamp(-v*.0016,-.7,.7)-d.ear)*(1-exp(-dt*10));
 d.happy=max(0,d.happy-dt);d.sad=max(0,d.sad-dt);if(d.lump>=0){d.lump+=dt*1.7;if(d.lump>1)d.lump=-1}
 let a;if(b)a=atan2(-.95+d.pull*.55,-d.dir*(.55+d.pull*.4));else{let f=null,m=1e9;for(const i of w.items)if(i.state==='on'&&World.KINDS[i.kind].food){const q=hypot(i.x-d.x,i.y-d.y);if(q<m){m=q;f=i}}a=f?atan2(min(-50,f.y-d.y),clamp(f.x-d.x,-150,150)):-PI/2-d.dir*.6;if(d.sad&&!end)a=-PI/2-d.dir*1.75}
 let da=a-d.a;while(da>PI)da-=2*PI;while(da<-PI)da+=2*PI;d.a+=da*(1-exp(-dt*13))}
function drawDog(){const d=dog,s=d.dir,hop=d.happy>0?abs(sin(clock*13))*7:0,ca=cos(d.a),sa=sin(d.a),bit=!!w.bite,mx=d.x,my=d.y-hop,sx=mx-ca*31,sy=my-sa*31,cx=sx+s*17,cy=min(630,sy+23),rx=d.rx,ry=min(638,d.ry-14)-hop*.6;
 const len=hypot(rx-cx,ry-cy),th=clamp(35*sqrt(76/max(40,len)),22,38),gy=max(cy,ry)+th*.5+9;
 g.fillStyle='#33201c55';g.beginPath();g.ellipse((cx+rx)/2,min(660,gy+1),len/2+22,7,0,0,7);g.fill();
 const leg=(x,y,ph,c)=>{const q=sin(d.run*1.5+ph)*min(9,2+abs(d.vx)*.03),br=bit?-s*(5+d.pull*11):0,lift=max(0,cos(d.run*1.5+ph))*min(5,abs(d.vx)*.02);path(`M${x} ${y}L${x+q+br} ${gy-3-lift}`,c,9,2);path(`M${x+q+br} ${gy-3-lift}l${-s*5} 0`,TAN,8,2)};
 leg(cx+s*7,cy+8,2,DARK);leg(rx-s*7,ry+6,0,DARK);
 const wag=sin(clock*(d.happy>0?34:bit?9:7))*(d.happy>0?17:d.sad?1:bit?4:7),ty=d.sad?14:-22;path(`M${rx+s*th*.35} ${ry-4}Q${rx+s*24} ${ry-4+ty*.3} ${rx+s*29+wag} ${ry-6+ty}`,COAT,6,2);
 const qx=(cx+rx)/2,qy=(cy+ry)/2+clamp(16-d.pull*20-(len-80)*.1,-4,12),B=`M${cx} ${cy}Q${qx} ${qy} ${rx} ${ry}`,N=`M${sx} ${sy}L${cx} ${cy}`;
 const lump=d.lump>=0?(u=>[(1-u)*(1-u)*cx+2*u*(1-u)*qx+u*u*rx,(1-u)*(1-u)*cy+2*u*(1-u)*qy+u*u*ry])(d.lump):null;
 path(N,INK,th*.72+4.6);path(B,INK,th+4.6);if(lump)el(lump[0],lump[1],19,th*.5+8,COAT,4.6,2);path(N,COAT,th*.72);path(B,COAT,th);if(lump)el(lump[0],lump[1],19,th*.5+8,COAT,0,2);
 path(`M${cx+s*6} ${cy+th*.3}Q${qx} ${qy+th*.34} ${rx-s*4} ${ry+th*.3}`,TAN,th*.2);path(`M${mix(cx,rx,.2)} ${mix(cy,qy,.4)-th*.27}Q${qx} ${qy-th*.33} ${mix(cx,rx,.8)} ${mix(qy,ry,.7)-th*.27}`,'#d07f40',3);
 leg(cx-s*3,cy+9,0,COAT);leg(rx+s*3,ry+7,2.6,COAT);
 path(`M${sx+s*4-8} ${sy+15}L${sx+s*8+8} ${sy+14}`,'#e8b23a',5,1.7);
 // head in its own frame: nose towards +x
 const flip=ca*s>0&&!bit?-s:-s;g.save();g.translate(sx,sy);g.rotate(d.a);if(flip<0)g.scale(1,-1);
 shape('M-15 -4Q-13 -16 1 -15Q12 -13 17 -7L29 -5Q35 -2 33 4Q30 9 18 9L2 13Q-13 12 -15 -4Z',COAT,2.3);shape('M12 3L31 3Q30 8 18 8L4 11Q5 5 12 3Z',TAN,0);
 el(32,-3,4.4,4,INK,0,3);if(d.sad){path('M3 -7L9 -4',INK,2.6)}else if(d.happy>0||(bit&&d.pull>.55))path('M2 -5Q6 -10 10 -5',INK,2.6);else{el(6,-6,4,4.2,'#fff8e8',1.5,4);el(7.4,-6.6,2,2.3,INK,0,5)}
 if(!bit)path(d.sad?'M17 7Q22 3 27 6':'M16 6Q23 10 30 4',INK,2);
 g.restore();
 // the ear hangs by gravity, or lies flat when something smashed
 g.save();g.translate(sx+s*5-ca*2,sy-7);g.rotate(d.sad?-s*1.35:d.ear+(bit?-s*d.pull*.75:0)+(d.happy>0?sin(clock*26)*.4:0));shape(d.sad?'M-5 0Q-8 19 0 25Q8 20 6 0Z':'M-7 -1Q-13 18 -4 27Q6 31 9 18Q10 6 6 -1Q0 -5 -7 -1Z',DARK,2.2);g.restore();
 if(bit){poly([[mx-9,my-8],[mx+8,my-9],[mx+5,my+3],[mx-4,my+4]],tone(2,.9),2);path(`M${mx-5} ${my+3}L${mx+5} ${my+2}`,'#fbf2de',3)}}
// ---------- room: painted once into bg by size()
function room(){const A=-1600,W=3600;g.fillStyle='#2d3b47';g.fillRect(A,A,W,A*-1+74);g.fillStyle='#46605f';g.fillRect(A,74,W,1400);g.fillStyle='#22303a';g.fillRect(A,68,W,7);
 g.strokeStyle='#3c5453';g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();g.moveTo(A,152.5+i*98);g.lineTo(A+W,143.5+i*98);g.stroke()}
 poly([[232,10],[300,9],[301,58],[231,59]],'#18222e',4,'#6b4a35');path('M266 10L266 58M233 35L300 34','#6b4a35',3);el(283,22,6,6,'#f1e3b4',0,3);
 for(const x of[112,278]){shape(`M${x-36} 112L${x-33} 80Q${x} 70 ${x+34} 80L${x+37} 112Z`,'#7a4a2f',2.4);path(`M${x-14} 84L${x-15} 108M${x+14} 84L${x+15} 108`,'#4a2819',4)}
 g.fillStyle='#2c4042';g.fillRect(T.l+6,T.b+16,T.r-T.l-12,82);for(const x of[T.l+2,T.r-18]){poly([[x,T.b+16],[x+16,T.b+16],[x+13,T.b+92],[x+3,T.b+92]],'#5b3422',2.2)}
 poly([[T.l-6,T.t-7],[T.r+5,T.t-6],[T.r+7,T.b],[T.l-7,T.b+1]],'#643a26',2.6);g.strokeStyle='#4d2a1b';g.lineWidth=2;for(let i=1;i<6;i++){const y=T.t+i*60;g.beginPath();g.moveTo(T.l-5,y);g.quadraticCurveTo(190,y+3,T.r+5,y-1);g.stroke();path(`M${60+i*37} ${y-31}q28 -4 58 1M${290-i*31} ${y-17}q22 3 40 0`,'#734630',2)}
 poly([[T.l-7,T.b],[T.r+7,T.b],[T.r+6,T.b+19],[T.l-6,T.b+20]],'#8a5535',2.6);path(`M${T.l-3} ${T.b+4}L${T.r+3} ${T.b+3.5}`,'#b37a4d',2.4)}
// the strip of cloth he has in his teeth, from the bite to the far hem: bright until the pull starts, then it fades
let bited=0,bitAt=null;
function biteLine(){const c=w.cloth,C=c.cols,b=w.bite;if(bitAt!==b){bitAt=b;bited=0;b.x0=b.x;b.y0=b.y}const m=hypot(b.x-b.x0,b.y-b.y0);bited=max(bited,m);const al=clamp(1.25-bited/70,0,1);if(!al||!b.cols)return;
 let d='';for(let j=0;j<c.rows;j++){const p=j*C+b.cols[0],q=j*C+b.cols[1],y=(c.y[p]+c.y[q])/2;if(y>T.b-1)break;d+=(d?'L':'M')+((c.x[p]+c.x[q])/2)+' '+y}
 if(d.includes('L')){g.save();g.globalAlpha=al;g.setLineDash([9,8]);path(d,'#fff6e0',4,1.6);g.restore()}}
// ---------- one frame of the picture
function draw(){const q=cv.width/ cv.clientWidth||1;g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(q*S,0,0,q*S,q*OX,q*OY);if(!end)cloth();
 // skid marks: the cloth's travel under a thing that is not following
 for(const i of w.items){const l=look[i.id];if(i.state==='on'&&l&&l.sk>.12){const n=hypot(l.cx,l.cy)||1,L=min(30,n*.055+6)*min(1,l.sk*1.4),ux=l.cx/n,uy=l.cy/n;for(const k of[-.75,0,.75]){const X=i.x-uy*i.r*k+ux*i.r*1.05,Y=i.y+ux*i.r*k*.6+uy*i.r*.75;if(Y<T.b)path(`M${X} ${Y}L${X+ux*L} ${min(T.b,Y+uy*L)}`,k?'#6e1f1c':'#fff6e0',3)}}}
 const S2=[...w.items.filter(i=>i.state==='on').map(i=>[i.y,i]),...(w.pins||[]).map(p=>[p.y,p,1])].sort((a,b)=>a[0]-b[0]);
 if(w.bite)biteLine();
 for(const[,i,pin]of S2){const k=clamp((lay-.35-(i.id||0)*.035)/.22,0,1),up=(1-k)*(1-k)*170;if(!k)continue;if(pin){g.save();g.translate(0,-up);elbow(i);g.restore();continue}
  const l=look[i.id]||{},sl=l.sk||0,rat=sl>.12&&i.kind!=='orange'?sin(clock*62+i.id)*.09*sl:0;thing(i.kind,i.x,i.y-up-sin((l.set||0)*PI)*6,i.r,{x:i.x,free:i.on===false,rot:rat+(l.rock||0),lean:clamp((l.lx||0),-.35,.35),wake:l.wake})}
 for(const i of w.items){const f=look[i.id]&&look[i.id].free;if(i.state==='on'&&f>0&&f<.45)for(let n=0;n<7;n++){const a=PI+n/6*PI,q=f/.45,R=i.r+7+q*9,z=(1-q)*9;path(`M${i.x+cos(a)*R} ${i.y+sin(a)*R*.8}L${i.x+cos(a)*(R+z)} ${i.y+sin(a)*(R+z)*.8}`,'#fff6e0',3,1.2)}}
 if(end)paw();drawDog();
 for(const f of fx){const u=f.t/f.d;if(f.k==='eat'){const e=min(1,u),x=mix(f.x,dog.x,e),y=mix(f.y,dog.y,e)-sin(e*PI)*34;thing(f.kind,x,y,f.r*mix(1,.45,e*e),{fly:1,rot:e*1.3,x})}
  else if(f.k==='fall'&&f.kind==='cat'){const q=min(f.t,f.d);thing('cat',f.x+f.vx*q,f.y+q*q*900-sin(clamp((f.t-f.d)/.25,0,1)*PI)*16,f.r,{wake:1})}
  else if(f.k==='fall'){thing(f.kind,f.x+f.vx*f.t,f.y+f.t*f.t*900,f.r,{fly:1,rot:f.s*f.t*7,x:f.x})}
  else if(f.k==='tip'){thing(f.kind,f.x,f.y,f.r,{rot:f.s*min(1,u*u*1.2)*1.5,x:f.x})}
  else if(f.k==='bits'){const e=1-(1-min(1,u*1.6))**3;for(let n=0;n<11;n++){const a=n/11*2*PI+rnd(n+f.x),R=(16+rnd(n*3+1)*34)*e,X=f.x+cos(a)*R,Y=f.y+sin(a)*R*.45-sin(e*PI)*rnd(n+7)*30,z=4+rnd(n*5)*6;g.save();g.translate(X,Y);g.rotate(n+e*4);poly([[-z,-z*.6],[z*.8,-z*.4],[0,z]],f.kind==='glass'&&n%3===0?'#8d1f38':f.kind==='candle'?'#f3e7cf':'#dfeaea',1.8);g.restore()}
   if(u<.3)for(let n=0;n<8;n++){const a=n/8*2*PI+.2;path(`M${f.x+cos(a)*22} ${f.y+sin(a)*13}L${f.x+cos(a)*(34+u*50)} ${f.y+sin(a)*(20+u*30)}`,'#fff6e0',3.4)}}}
 // name, dots, hint
 const L=w.level;g.fillStyle='#f6e8cd';g.font='17px Georgia,"Times New Roman",serif';g.textAlign='left';g.fillText(L.name||'',16,27);
 World.LEVELS.forEach((_,i)=>{g.beginPath();g.arc(20+i*12,43,i===level?4:2.8,0,7);g.fillStyle=i===level?'#f0b93f':i<level?'#f6e8cd':'#66757c';g.fill()});
 const lost=over&&over.s==='lost'&&WHY[w.why],tip=lost||(end?end.say:L.hint||(losses>=2&&L.help));if(lost||(tip&&!w.bite&&!bitten&&!over&&lay>=LAY)){g.textAlign='center';g.font='italic 18px Georgia,"Times New Roman",serif';const W=g.measureText(tip).width/2+13;const Y=lost?-396:0;poly([[195-W,531+Y],[195+W,529+Y],[195+W+2,559+Y],[195-W-2,561+Y]],'#f6e8cd',2.2);g.fillStyle=INK;g.fillText(tip,195,551+Y)}}
// ---------- the ending: a bare table, and the cat does what cats do
const NUDGE=[3.6,4.6,5.6],ROAST=[66,78,34],CAT=[50,56,20],soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},pushed=(t,by)=>NUDGE.reduce((s,n,j)=>s+by[j]*soft((t-n-.32)/.42),0);
function ending(){start(World.LEVELS.length-1);level=World.LEVELS.length;w=World.create({name:'Monday',items:[{kind:'roast',x:186,y:306},{kind:'cat',x:286,y:252}],pins:[]});for(const i of w.items)i.on=false;end={t:0,n:0,say:''}}
function tickEnd(dt){const e=end,t=e.t+=dt,[roast,cat]=w.items;
 cat.y=252+pushed(t,CAT);look[cat.id]={wake:t>2.9&&t<6.9?1:0};
 if(roast.state==='on'){roast.y=306+pushed(t,ROAST);look[roast.id]={rock:t>5.2?sin((t-5.2)*15)*.09*exp((5.2-t)*3):0};if(roast.y>T.b){roast.state='eaten';happen({e:'eaten',id:roast.id});fx[fx.length-1].d=.4}}
 if(t<4.7)dog.sad=dt+.1;
 if(e.n<3&&t>NUDGE[e.n]+.32){e.n++;snd.set()}
 e.say=t>.8&&t<3.5?"They've stopped using a tablecloth.":t>7.4?'The end.':'';
 if(t>7.4&&!e.rang){e.rang=true;snd.won()}
 if(t>8&&!e.done){e.done=true;$('next').textContent='Play again';$('next').hidden=false;try{localStorage.tcLevel=0}catch(_){}}}
function paw(){const t=end.t,j=t<NUDGE[1]?0:t<NUDGE[2]?1:2,u=t-NUDGE[j],k=soft(u/.32)*(1-soft((u-.8)/.35));if(k<=0)return;
 const c=w.items[1],x0=c.x-22,y0=c.y+7,x=mix(x0-6,212,k),y=mix(y0+4,306+pushed(t,ROAST)-27,k),mx=(x0+x)/2-3,my=(y0+y)/2-16*k;
 path(`M${x0} ${y0}Q${mx} ${my} ${x} ${y}`,'#7d8791',14,2.4);el(x-1,y+1,10.5,9,'#8c96a0',2.4,4);path(`M${x-5} ${y+3}l-1 4M${x} ${y+4}l0 4`,INK,1.6)}
// ---------- sound
let ac,out,rus,muted=false;try{muted=localStorage.tcMute==='1'}catch(e){}
function audio(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();out.gain.value=muted?0:.5;out.connect(ac.destination);
 const n=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;audio.n=n;const s=ac.createBufferSource();s.buffer=n;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=.6;rus=ac.createGain();rus.gain.value=0;s.connect(f);f.connect(rus);rus.connect(out);rus.f=f;s.start()}
function tone1(f0,f1,d,v,type='sine',wait=0){if(!ac)return;const t=ac.currentTime+wait,o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(e);e.connect(out);o.start(t);o.stop(t+d)}
function hiss(d,v,fr){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),e=ac.createGain();s.buffer=audio.n;f.type='highpass';f.frequency.value=fr;e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(e);e.connect(out);s.start(t);s.stop(t+d)}
const snd={clink(){const f=2100+Math.random()*700;tone1(f,f*.99,.16,.1);tone1(f*1.52,f*1.5,.09,.06)},smash(){hiss(.35,.5,2500);for(let i=0;i<6;i++)tone1(1800+i*430,1500+i*400,.2,.1,'triangle',i*.035)},gulp(){tone1(330,95,.17,.5);tone1(120,210,.1,.35,'sine',.17)},won(){tone1(392,392,.18,.22,'triangle',.2);tone1(587,587,.32,.22,'triangle',.36)},thud(){tone1(130,60,.12,.4)},set(){tone1(260,170,.07,.22,'triangle')}};
const WHY={bare:'No cloth under it. He can\'t reach it now.',candle:'The candle went over.',glass:'A glass went over.',plate:'A plate went over.',cat:'The cat went over.'};
// ---------- time
let clink=0,bitten=false;
function start(i){i=((i%World.LEVELS.length)+World.LEVELS.length)%World.LEVELS.length;if(i!==level)losses=0;level=i;w=World.create(level);lt=0;lay=0;bitten=false;over=null;finger=null;fx=[];speed=0;for(const k in look)delete look[k];
 rest={x:Float64Array.from(w.cloth.x),y:Float64Array.from(w.cloth.y)};px=Float64Array.from(rest.x);py=Float64Array.from(rest.y);dog.sad=0;dog.bit=false;end=null;$('next').textContent='Next';$('next').hidden=$('again').hidden=true;try{localStorage.tcLevel=level}catch(e){}}
function happen(e){log.push({...e,t:+lt.toFixed(3),level});const i=w.items.find(q=>q.id===e.id);
 if(e.e==='eaten'&&i)fx.push({k:'eat',kind:i.kind,x:i.x,y:i.y,r:i.r,t:0,d:.26});
 if(e.e==='smash'&&i){dog.sad=1.6;if(i.y<T.b-4)fx.push({k:'tip',kind:i.kind,x:i.x,y:i.y,r:i.r,t:0,d:.3,s:(i.id%2?1:-1),stay:1});else fx.push({k:'fall',kind:i.kind,x:i.x,y:i.y,r:i.r,vx:(i.vx||0)*.3,t:0,d:.3,s:(i.vx||0)<0?-1:1})}
 if(e.e==='knock')snd.clink();
 if(e.e==='won'||e.e==='lost')$('again').hidden=true;if(e.e==='won')over={s:'won',t:0};if(e.e==='lost'){over={s:'lost',t:0};losses++;dog.sad=1.6}}
function fxStep(dt){for(const f of fx.slice()){f.t+=dt;if(f.t<f.d||f.done)continue;f.done=1;if(f.k==='eat'){dog.lump=0;dog.happy=1.1;snd.gulp()}if(f.kind==='cat'&&f.k!=='eat'){f.stay=1;snd.thud();tone1(520,880,.28,.12,'sawtooth',.05);continue}if(f.k==='fall'||f.k==='tip'){snd.smash();fx.push({k:'bits',kind:f.kind,x:f.k==='tip'?f.x+f.s*50:f.x+f.vx*f.d,y:f.k==='tip'?f.y:f.y+f.d*f.d*900,t:0,d:.9})}}
 fx=fx.filter(f=>!f.done||f.stay||f.k==='bits')}
function tick(dt){clock+=dt;lt+=dt;lay+=dt;if(end){if(rus)rus.gain.setTargetAtTime(0,ac.currentTime,.03);tickEnd(dt);fxStep(dt);moveDog(dt);return}w.step(dt);
 const c=w.cloth,N=c.x.length;let v=0;const near=i=>{let m=1e9,b=0;for(let k=0;k<N;k++){const q=(c.x[k]-i.x)**2+(c.y[k]-i.y)**2;if(q<m){m=q;b=k}}return m<1600?b:-1};
 clink-=dt;for(const i of w.items){if(i.state!=='on')continue;const l=look[i.id]||(look[i.id]={sk:0,cx:0,cy:0,lx:0,wake:0,vx:0}),b=near(i),ux=b<0?0:(c.x[b]-px[b])/dt,uy=b<0?0:(c.y[b]-py[b])/dt,rel=hypot(ux-i.vx,uy-i.vy),s=(i.slip||0)*clamp(rel/70,0,1);
  l.sk+=(s-l.sk)*(1-exp(-dt*(s>l.sk?40:9)));if(rel>20){l.cx=ux-i.vx;l.cy=uy-i.vy}l.lx+=(clamp((ux-i.vx)*.0011,-.3,.3)*(s>.1?1:0)-l.lx)*(1-exp(-dt*16));l.wake=max(l.wake-dt*.6,min(1,hypot(i.vx,i.vy)/160));
  const edge=World.KINDS[i.kind].breaks?clamp((i.y-(T.b-26))/16,0,1):0,loose=World.KINDS[i.kind].food&&i.on?clamp((1.35-i.hold)/.3,0,1):0,tee=max(edge,loose*.7,clamp(((i.strain||0)-.45)/.4,0,1));
  l.tee=(l.tee||0)+(tee-(l.tee||0))*(1-exp(-dt*(tee>(l.tee||0)?30:5)));l.rock=sin(clock*15+i.id*2)*.15*l.tee;
  if(l.was&&i.on===false){l.set=1;snd.set()}l.was=i.on;l.set=max(0,(l.set||0)-dt*5);l.free=i.on===false?(l.free||0)+dt:0;
  if(s>.3&&clink<=0&&(i.kind==='glass'||i.kind==='plate')){snd.clink();clink=.11}}
 for(let k=0;k<N;k++)v+=abs(c.x[k]-px[k])+abs(c.y[k]-py[k]);v/=N*dt;px.set(c.x);py.set(c.y);speed+=(v-speed)*(1-exp(-dt*20));if(rus){rus.gain.setTargetAtTime(min(.5,speed*.0016),ac.currentTime,.03);rus.f.frequency.setTargetAtTime(600+min(2600,speed*5),ac.currentTime,.03)}
 for(const e of w.events.splice(0))happen(e);
 fxStep(dt);moveDog(dt);
 if(over){const p=over.t;over.t+=dt;if(over.s==='won'){dog.happy=max(dog.happy,.2);if(p<.05&&over.t>=.05)snd.won();if(over.t>=.9)$('next').hidden=false}else if(over.t>=(w.why==='bare'||w.why==='candle'?1.9:1.5))start(level)}}
// ---------- finger
const pt=e=>[(e.clientX-OX)/S,(e.clientY-OY)/S];
cv.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(finger!==null||end)return;if(over){if(over.s!=='lost'||over.t<.2)return;start(level)}finger=e.pointerId;try{cv.setPointerCapture(finger)}catch(_){}lay=max(lay,LAY+.6);bitten=true;w.grab(...pt(e))});
cv.addEventListener('pointermove',e=>{if(e.pointerId===finger)w.move(...pt(e))});
const up=e=>{if(e.pointerId===finger){finger=null;w.release();$('again').hidden=!!over}};for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,up);
addEventListener('contextmenu',e=>e.preventDefault());
$('next').onclick=()=>{audio();end?start(0):level===World.LEVELS.length-1?ending():start(level+1);if(paused)draw()};
$('again').onclick=()=>{audio();losses++;start(level);if(paused)draw()};
const face=()=>{$('mon').style.display=muted?'none':'';$('moff').style.display=muted?'':'none';$('mute').setAttribute('aria-label',muted?'Sound off':'Sound on')};face();
$('mute').onclick=()=>{muted=!muted;audio();if(out)out.gain.value=muted?0:.5;face();try{localStorage.tcMute=muted?'1':'0'}catch(e){}};
function size(){const W=innerWidth,H=innerHeight,q=min(2,devicePixelRatio||1);cv.width=bg.width=W*q;cv.height=bg.height=H*q;S=min(W/390,H/664);OX=(W-390*S)/2;OY=(H-664*S)/2;
 g=bg.getContext('2d',{alpha:false});const k=cv.width/W;g.setTransform(k*S,0,0,k*S,k*OX,k*OY);room();g=main;if(w)draw()}
addEventListener('resize',size);
let last=0;function loop(t){requestAnimationFrame(loop);const dt=min(.05,(t-last)/1000);last=t;if(paused||dt<=0)return;tick(dt);draw()}
window.__game={get world(){return w},get level(){return level},log,pause(b){paused=!!b;if(b&&rus)rus.gain.value=0},advance(dt){if(dt>0)tick(dt);draw()},start(i){start(i);draw()},ending(){ending();draw()}};
let e=new URLSearchParams(location.search).get('e');if(e===null)try{e=localStorage.tcLevel}catch(_){}start(+e||0);size();requestAnimationFrame(loop);
})();
