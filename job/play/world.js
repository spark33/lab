// Out of the Tent: the body and the floor. No DOM, fixed 1/60 step, deterministic. Units: floor is 390 wide, y down.
(function(root){'use strict';
const DT=1/60,W=390,LH=0,RH=1,LF=2,RF=3,NAMES=['left hand','right hand','left foot','right foot'];
const B={arm:86,leg:88,armUp:92,legUp:98,torso:[50,78],shoulder:25,hip:19,handAhead:38,footBehind:42,k:165,c:13,headK:210,headC:13,
 lifted:.38,strain:.42,shift:11,margin:13,wobRate:1.15,wobBack:2.4};
const cl=(v,a,b)=>v<a?a:v>b?b:v,len=Math.hypot,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
const isHand=i=>i<2,side=i=>i%2?1:-1;
function angMix(a,b,t){let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t}
function hull(p){p=p.slice().sort((a,b)=>a.x-b.x||a.y-b.y);const cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),h=[];
 for(const pass of [p,p.slice().reverse()]){const s=h.length;for(const q of pass){while(h.length>=s+2&&cr(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop()}return h}
// how far c is outside the hull of the planted tips (negative inside), and the way out
function outside(pts,c){const h=hull(pts);let best={d:-1e9,x:0,y:0};if(h.length<3){const a=pts[0],d=len(c.x-a.x,c.y-a.y)||1;return{d:20,x:(c.x-a.x)/d,y:(c.y-a.y)/d}}
 for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],ex=b.x-a.x,ey=b.y-a.y,l=len(ex,ey)||1,nx=ey/l,ny=-ex/l,d=(c.x-a.x)*nx+(c.y-a.y)*ny;if(d>best.d)best={d,x:nx,y:ny}}return best}

function make(o){o=o||{};const H=o.H||844,cx=W/2,cy=H-172;
 const w={W,H,t:0,n:0,state:'stand',st:0,events:[],flops:0,moves:0,held:-1,target:{x:0,y:0},strain:0,taut:false,wob:0,out:-99,fall:{x:0,y:-1},high:1,fwd:-Math.PI/2,
  chest:{x:cx,y:cy,vx:0,vy:0},hips:{x:cx,y:cy+66,vx:0,vy:0},head:{x:cx,y:cy-34,vx:0,vy:0,a:-Math.PI/2},tips:[],zip:0,dawn:0,dad:null};
 const home=[[-58,-36],[56,-42],[-44,106],[46,110]];
 for(let i=0;i<4;i++)w.tips.push({x:cx+home[i][0],y:cy+home[i][1],lift:0,stuck:false,from:null,to:null,tug:0});
 if(o.scene==='dad')w.dad={y0:H*.47,y:H*.47,roll:0,dir:0,state:'sleep',st:0,breath:0,x0:26,x1:362,half:46};
 return w}
const emit=(w,type,more)=>{w.events.push(Object.assign({type,t:w.t},more))};
// shoulders and hips: across the spine, twisted part of the way toward the line between the two tips
function joint(w,i){const h=isHand(i),p=h?w.chest:w.hips,f=w.fwd,a=w.tips[h?0:2],b=w.tips[h?1:3];
 let tw=Math.atan2(b.y-a.y,b.x-a.x)-(f+Math.PI/2);tw=Math.atan2(Math.sin(tw),Math.cos(tw));if(Math.abs(tw)>1.57)tw=0;const ang=f+Math.PI/2+cl(tw,-.9,.9)*.42,r=(h?B.shoulder:B.hip)*side(i);
 return{x:p.x+Math.cos(ang)*r,y:p.y+Math.sin(ang)*r}}
const onDad=(w,p,pad)=>!!w.dad&&p.x>w.dad.x0-pad&&p.x<w.dad.x1+pad&&Math.abs(p.y-w.dad.y)<w.dad.half+pad;

function nearest(w,x,y,r){let b=-1,bd=r||44;w.tips.forEach((t,i)=>{const d=len(t.x-x,t.y-y);if(d<bd){bd=d;b=i}});return b}
function grab(w,i){if(i<0||w.held>=0||w.state!=='stand')return false;const t=w.tips[i];if(t.stuck){t.tug=1;emit(w,'limbStuck',{limb:i});return false}
 w.held=i;w.target={x:t.x,y:t.y};w.moves++;emit(w,'grab',{limb:i});return true}
function move(w,x,y){if(w.held>=0)w.target={x:cl(x,14,W-14),y:cl(y,14,w.H-14)}}
function release(w){const i=w.held;if(i<0)return;const t=w.tips[i];w.held=-1;w.taut=false;w.strain=0;emit(w,'plant',{limb:i,x:t.x,y:t.y});
 if(w.dad&&onDad(w,t,-2)&&w.dad.state==='sleep'){const d=w.dad;d.dir=isHand(i)?(w.hips.y>=d.y?1:-1):(w.chest.y>=d.y?1:-1);if(Math.abs(t.y-d.y)>30)d.dir=t.y>d.y?1:-1;d.state='mumble';d.st=0;emit(w,'dadMumble',{limb:i})}}
function flop(w){if(w.held>=0){w.held=-1;w.taut=false;w.strain=0}
 w.flops++;w.st=0;const f=w.fwd,hug=onDad(w,w.chest,6)||onDad(w,w.hips,2);w.state=hug?'hug':'flop';emit(w,'flop',{onDad:hug});if(hug)emit(w,'dadHug');
 const s=w.flops%2?1:-1,dx=w.fall.x*20,dy=w.fall.y*20;w.a0=f;w.a1=hug?Math.PI+.42:f+s*.14;w.c0={x:w.chest.x,y:w.chest.y};
 w.c1=hug?{x:158,y:w.dad.y0-6}:{x:cl(w.chest.x+dx,70,W-70),y:cl(w.chest.y+dy,70,w.H-120)};w.face=s;
 const ang=hug?[-.75,1.0,-2.75,2.5]:s>0?[-.62,1.45,-2.7,2.25]:[-1.45,.62,-2.25,2.7];
 w.tips.forEach((t,i)=>{t.from={x:t.x,y:t.y};const L=isHand(i)?84:78,a=w.a1+ang[i],c=w.c1,h=isHand(i)?0:62,r=(isHand(i)?22:17)*side(i),n=w.a1+Math.PI/2;
  t.to=t.stuck?{x:t.x,y:t.y}:{x:c.x-Math.cos(w.a1)*h+Math.cos(n)*r+Math.cos(a)*L,y:c.y-Math.sin(w.a1)*h+Math.sin(n)*r+Math.sin(a)*L};
  if(!hug){t.to.x=cl(t.to.x,14,W-14);t.to.y=cl(t.to.y,14,w.H-14)}t.lift=0})}
const kick=t=>t<0?0:Math.exp(-5.5*t)*Math.sin(17*t);

function lying(w){const hug=w.state==='hug',t=w.st,fall=hug?.34:.17,e=Math.min(1,t/fall),q=e*e,up=hug?1e9:1.35;
 w.high=t<up?1-q:ease((t-up)/.5);w.wob=t<fall?1:0;const a=angMix(w.a0,w.a1,hug?ease(t/.7):q);w.fwd=a;
 w.chest.x=mix(w.c0.x,w.c1.x,q);w.chest.y=mix(w.c0.y,w.c1.y,q);const L=64+10*kick(t-fall);w.hips.x=w.chest.x-Math.cos(a)*L;w.hips.y=w.chest.y-Math.sin(a)*L;
 w.head.a=a+w.face*1.35*(t<up?ease((t-.04)/.16):1-ease((t-up)/.35));const hl=33+9*kick(t-fall);w.head.x=w.chest.x+Math.cos(a)*hl;w.head.y=w.chest.y+Math.sin(a)*hl;
 // hands and feet arrive late, one after the other, and one foot bounces twice
 w.tips.forEach((p,i)=>{const late=[.02,.06,.13,.19][i],g=cl((t-late)/(fall+.06),0,1),k=kick(t-late-fall-.06),o=1-(1-g)*(1-g);p.x=mix(p.from.x,p.to.x,o)+w.face*k*7;p.y=mix(p.from.y,p.to.y,o)+k*5;p.lift=g<1?Math.sin(g*Math.PI)*.8:Math.abs(k)*(isHand(i)?.5:1.1)});
 w.slap=kick(t-fall);w.bum=kick(t-fall-.1);
 if(!hug&&t>=up){const u=ease((t-up)/.5),c=Math.cos(a),s=Math.sin(a);w.tips.forEach((p,i)=>{if(p.stuck)return;const f=isHand(i)?38:-106,l=side(i)*(isHand(i)?57:45),hx=cl(w.chest.x+c*f-s*l,14,W-14),hy=cl(w.chest.y+s*f+c*l,14,w.H-14);p.x=mix(p.to.x,hx,u);p.y=mix(p.to.y,hy,u);p.lift=Math.sin(u*Math.PI)*.3});
  if(t>=up+.5){w.state='stand';w.st=0;w.high=1;w.slap=w.bum=0;w.out=-99;for(const m of [w.chest,w.hips,w.head])m.vx=m.vy=0;w.tips.forEach(p=>p.lift=0)}}
 if(hug){w.dawn=ease((t-2.6)/2.6);w.hugArms=ease((t-.45)/.6)}}

function standing(w){const T=w.tips,h=w.held;w.high=1;w.slap=w.bum=0;
 if(h>=0){const t=T[h],j=joint(w,h),R=isHand(h)?B.armUp:B.legUp,dx=w.target.x-j.x,dy=w.target.y-j.y,d=len(dx,dy)||1,m=Math.min(d,R),was=w.taut;
  w.strain=cl(d-R,0,90);w.taut=d>R-1;if(w.taut&&!was)emit(w,'taut',{limb:h});const f=.5;t.x+=(j.x+dx/d*m-t.x)*f;t.y+=(j.y+dy/d*m-t.y)*f;t.lift+=(1-t.lift)*.25;w.pull={x:dx/d,y:dy/d}}
 T.forEach((t,i)=>{if(i!==h)t.lift*=.7;t.tug*=.93});
 const avg=(a,b)=>{const wa=a===h?B.lifted:1,wb=b===h?B.lifted:1;return{x:(T[a].x*wa+T[b].x*wb)/(wa+wb),y:(T[a].y*wa+T[b].y*wb)/(wa+wb)}};
 const ha=avg(0,1),fe=avg(2,3);let vx=ha.x-fe.x,vy=ha.y-fe.y,l=len(vx,vy);if(l<30){vx=Math.cos(w.fwd);vy=Math.sin(w.fwd)}else{vx/=l;vy/=l}
 const ct={x:ha.x-vx*B.handAhead,y:ha.y-vy*B.handAhead},ht={x:fe.x+vx*B.footBehind,y:fe.y+vy*B.footBehind};
 if(h>=0){// weight goes off the lifted limb, then the reach drags it back out
  let sx=0,sy=0;T.forEach((t,i)=>{if(i!==h){sx+=t.x/3;sy+=t.y/3}});const mx=(w.chest.x+w.hips.x)/2,my=(w.chest.y+w.hips.y)/2,d=len(sx-mx,sy-my)||1,s=Math.min(B.shift,d);
  for(const p of [ct,ht]){p.x+=(sx-mx)/d*s;p.y+=(sy-my)/d*s}
  const a=w.strain*B.strain,near=isHand(h)?ct:ht,far=isHand(h)?ht:ct;near.x+=w.pull.x*a;near.y+=w.pull.y*a;far.x+=w.pull.x*a*.55;far.y+=w.pull.y*a*.55}
 // the wobble itself: chest and bum swing opposite ways, wider and faster as it gets worse
 w.phase=(w.phase||0)+DT*(9+7*w.wob);const sw=Math.sin(w.phase)*w.wob,nx=-vy,ny=vx;ct.x+=nx*sw*20;ct.y+=ny*sw*20;ht.x-=nx*sw*26;ht.y-=ny*sw*26;
 for(const [m,t] of [[w.chest,ct],[w.hips,ht]]){m.vx+=((t.x-m.x)*B.k-m.vx*B.c)*DT;m.vy+=((t.y-m.y)*B.k-m.vy*B.c)*DT;m.x+=m.vx*DT;m.y+=m.vy*DT}
 for(let k=0;k<4;k++){const dx=w.chest.x-w.hips.x,dy=w.chest.y-w.hips.y,d=len(dx,dy)||1,e=(d-cl(d,B.torso[0],B.torso[1]))/2;w.chest.x-=dx/d*e;w.chest.y-=dy/d*e;w.hips.x+=dx/d*e;w.hips.y+=dy/d*e;
  T.forEach((t,i)=>{if(i===h)return;const j=joint(w,i),L=isHand(i)?B.arm:B.leg,ax=t.x-j.x,ay=t.y-j.y,q=len(ax,ay);if(q>L){const m=isHand(i)?w.chest:w.hips,s=(q-L)*.8;m.x+=ax/q*s;m.y+=ay/q*s;m.vx*=.93;m.vy*=.93}})}
 w.fwd=Math.atan2(w.chest.y-w.hips.y,w.chest.x-w.hips.x);
 const H=w.head,c=Math.cos(w.fwd),s=Math.sin(w.fwd),lx=h>=0?(T[h].x-w.chest.x):0,ly=h>=0?(T[h].y-w.chest.y):0,hx=w.chest.x+c*34+lx*.05+nx*sw*-10,hy=w.chest.y+s*34+ly*.05+ny*sw*-10;
 H.vx+=((hx-H.x)*B.headK-H.vx*B.headC)*DT;H.vy+=((hy-H.y)*B.headK-H.vy*B.headC)*DT;H.x+=H.vx*DT;H.y+=H.vy*DT;
 let look=w.fwd;if(h>=0){const a=Math.atan2(T[h].y-H.y,T[h].x-H.x);let d=Math.atan2(Math.sin(a-w.fwd),Math.cos(a-w.fwd));look+=cl(d,-1,1)*.6}look+=Math.sin(w.phase*1.3)*w.wob*.5;H.a=angMix(H.a,look,.14);
 // balance
 if(h>=0){const com={x:w.chest.x*.5+w.hips.x*.5,y:w.chest.y*.5+w.hips.y*.5},o=outside(T.filter((_,i)=>i!==h),com);w.out=o.d-B.margin;
  if(w.out>0){if(w.wob<.02)emit(w,'wobble');w.fall={x:o.x,y:o.y};w.wob+=DT*cl(.35+w.out/14,0,B.wobRate)}else w.wob-=DT*B.wobBack}
 else{w.out=-99;w.wob-=DT*B.wobBack*1.3}
 w.wob=cl(w.wob,0,1);if(w.wob>=1)flop(w);
 const z=T.some((t,i)=>isHand(i)&&i!==w.held&&t.y<84&&Math.abs(t.x-W/2)<130);if(z&&!w.zipOn){emit(w,'reachedZip');w.zipOn=true}if(!z&&w.chest.y>200)w.zipOn=false}

function dad(w){const d=w.dad;if(!d)return;d.st+=DT;d.breath=Math.sin(w.t*1.7);if(w.state==='hug'){d.roll*=.93;d.y=d.y0+d.roll*44;w.tips.forEach(t=>t.stuck=false);return}
 if(d.state==='mumble'&&d.st>.7){d.state='roll';d.st=0;emit(w,'dadRoll',{dir:d.dir})}
 else if(d.state==='roll'){d.roll=d.dir*ease(d.st/1.2);if(d.st>.6)w.tips.forEach((t,i)=>{if(i!==w.held&&!t.stuck&&t.lift<.3&&t.x>d.x0+60&&onDad(w,t,-4)){t.stuck=true;emit(w,'limbStuck',{limb:i})}});if(d.st>1.2){d.state='side';d.st=0}}
 else if(d.state==='side'&&d.st>3.2){d.state='back';d.st=0}
 else if(d.state==='back'){d.roll=d.dir*(1-ease(d.st/1.2));if(d.st>.7)w.tips.forEach(t=>t.stuck=false);if(d.st>1.2){d.state='sleep';d.st=0;d.roll=0}}
 d.y=d.y0+d.roll*44}
function step(w){w.t+=DT;w.n++;w.st+=DT;w.state==='stand'?standing(w):lying(w);dad(w);w.zip+=((w.zipOn?1:0)-w.zip)*.08}
root.WORLD={make,step,grab,move,release,nearest,joint,onDad,flop,outside,B,DT,NAMES};
if(typeof module!=='undefined')module.exports=root.WORLD})(typeof window!=='undefined'?window:globalThis);
