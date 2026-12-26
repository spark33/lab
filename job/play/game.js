// Drawing and the finger. Everything has the same dark outline and flat colours.
(()=>{'use strict';
const X=WORLD,q=new URLSearchParams(location.search),TEST=q.get('test')==='1',scene=q.get('scene')||'dad',cv=document.getElementById('c'),g=cv.getContext('2d');
const K={line:'#2b1b24',floor:'#6b5358',seam:'#5f494f',wall:'#3f3040',wall2:'#4a394a',moon:'#7d6365',shadow:'#4c3942',pj:'#e0604a',pjd:'#b9463a',cuff:'#f3d9a8',skin:'#efbd95',skind:'#d99a76',hair:'#4a2b23',haird:'#36201d',cream:'#f3d9a8',
 dad:'#5f86a0',dadd:'#48697f',blanket:'#3f7a68',blanket2:'#5c9a80',pillow:'#cdbfae',dhair:'#6d4a35',night:'#1c1626',day:'#f5c983'};
let S=1,ox=0,oy=0,H=844,w,fing=null,off=0;const P=Math.PI;
function size(){const vw=innerWidth,vh=innerHeight,d=Math.min(devicePixelRatio||1,3);S=Math.min(vw/390,vh/640);const h=Math.min(860,vh/S);cv.width=vw*d;cv.height=vh*d;ox=(vw-390*S)/2;oy=(vh-h*S)/2;g.setTransform(d*S,0,0,d*S,d*ox,d*oy);if(!w||Math.abs(h-H)>90){H=h;reset()}}
function reset(){w=X.make({H,scene});GAME.w=w;fing=null}
const path=(pts)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]))};
const fs=(f,lw=3)=>{g.fillStyle=f;g.fill();if(lw){g.lineWidth=lw;g.strokeStyle=K.line;g.stroke()}};
const el=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),r,0,2*P)};
const at=(x,y,a,f,sx=1,sy=sx)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy);f();g.restore()};
const stroke=(c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.stroke()};

// a hand or a foot, pointing along +x
function handShape(s){g.beginPath();g.ellipse(0,0,10.5,10,0,0,2*P);for(const [x,y] of [[10,-7],[13,-2.4],[13,2.6],[10,7]]){g.moveTo(x+4.6,y);g.arc(x,y,4.6,0,2*P)}g.moveTo(3+5,-s*11);g.arc(3,-s*11,5,0,2*P)}
function footShape(s){g.beginPath();g.ellipse(-3,0,13,9,0,0,2*P);g.moveTo(17,-s*4.5);g.arc(11,-s*4.5,6,0,2*P);for(let k=0;k<3;k++){const y=s*(1.5+k*4);g.moveTo(15-k*2+3.6,y);g.arc(12-k*2,y,3.6,0,2*P)}}
function tip(i,x,y,a,sc,fill){at(x,y,a,()=>{const f=i<2?handShape:footShape,s=i%2?1:-1;f(s);if(fill){g.fillStyle=fill;g.fill();return}g.lineJoin='round';stroke(K.line,6);g.fillStyle=K.skin;g.fill();if(i>1){el(-9,0,5,6);g.fillStyle=K.skind;g.fill()}},sc)}
function limbGeo(i){const t=w.tips[i],j=X.joint(w,i),hd=i<2,dx=t.x-j.x,dy=t.y-j.y,d=Math.hypot(dx,dy)||1,L=(hd?92:98),s=(i%2?1:-1)*(hd?1:-1);
 // the bend shows as a soft elbow or knee, always outward; a tight limb is straight
 let nx=-dy/d,ny=dx/d,rx=-Math.sin(w.fwd)*(i%2?1:-1),ry=Math.cos(w.fwd)*(i%2?1:-1);if(nx*rx+ny*ry<0){nx=-nx;ny=-ny}const b=Math.sqrt(Math.max(0,L*L-d*d))*.34+w.wob*Math.sin(w.t*31+i*2)*5,tr=i===w.held&&w.taut?Math.sin(w.t*70)*1.8:0;
 return{t,j,d,L,mx:(j.x+t.x)/2+nx*b+nx*tr*2,my:(j.y+t.y)/2+ny*b+ny*tr*2,tx:t.x+nx*tr,ty:t.y+ny*tr}}
function limb(i,shadow){const o=limbGeo(i),hd=i<2,k=Math.min(1,o.d/o.L),wd=(hd?25:31)-(hd?7:7)*k*k,up=o.t.lift,q=.86,cx=o.mx*2-(o.j.x+o.tx)/2,cy=o.my*2-(o.j.y+o.ty)/2;
 const lx=o.tx,ly=o.ty-up*9,a=Math.atan2(ly-cy,lx-cx),ha=hd?a:angl(a,w.fwd+P*(w.state==='stand'?0:1)+(i%2?.35:-.35),w.state==='stand'?.8:.0),bx=lx-Math.cos(a)*11,by=ly-Math.sin(a)*11;
 g.lineCap='round';
 if(shadow){const s=6*w.high+2;g.beginPath();g.moveTo(o.j.x+s,o.j.y+s*1.3);g.quadraticCurveTo(cx+s,cy+s*1.3,bx+s,by+s*1.3+up*12);stroke(K.shadow,wd+2);tip(i,lx+3+up*2,ly+4+up*15,ha,1,K.shadow);return}
 tip(i,lx,ly,ha,(hd?1.08:1.12)*(1+up*.16));
 const c=()=>{g.beginPath();g.moveTo(o.j.x,o.j.y);g.quadraticCurveTo(cx,cy,bx,by)};
 c();stroke(K.line,wd+6);c();stroke(i%2?K.pj:K.pj,wd);
 // wrinkle lines when bunched, a cuff at the end
 const ca=Math.cos(a),sa=Math.sin(a);g.lineCap='butt';g.beginPath();g.moveTo(bx-ca*1,by-sa*1);g.lineTo(bx+ca*6,by+sa*6);stroke(K.line,wd+4);g.beginPath();g.moveTo(bx,by);g.lineTo(bx+ca*4,by+sa*4);stroke(K.cuff,wd-1);
 g.lineCap='round'}
const angl=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
function torso(shadow){const c=w.chest,h=w.hips,f=w.fwd,L=Math.hypot(c.x-h.x,c.y-h.y),sl=w.slap||0,bu=w.bum||0,flat=1-w.high,sh=31+flat*4+sl*7,bm=35+flat*4+bu*9,wa=27+flat*4+sl*4;
 const s0=X.joint(w,0),s1=X.joint(w,1),h0=X.joint(w,2),h1=X.joint(w,3),ta=Math.atan2(s1.y-s0.y,s1.x-s0.x)-P/2,tb=Math.atan2(h1.y-h0.y,h1.x-h0.x)-P/2;
 const pt=(p,a,x,y)=>[p.x+Math.cos(a)*x-Math.sin(a)*y,p.y+Math.sin(a)*x+Math.cos(a)*y],m={x:(c.x+h.x)/2,y:(c.y+h.y)/2};
 const N=[pt(c,ta,20,0)],S1=pt(c,ta,14,sh-4),S1b=pt(c,ta,-8,sh),W1=pt(m,f,0,wa),B1=pt(h,tb,2,bm),B1b=pt(h,tb,-22,bm-6),Z=pt(h,tb,-27-bu*4,0),B0b=pt(h,tb,-22,-bm+6),B0=pt(h,tb,2,-bm),W0=pt(m,f,0,-wa),S0b=pt(c,ta,-8,-sh),S0=pt(c,ta,14,-sh+4);
 const pts=[N[0],S1,S1b,W1,B1,B1b,Z,B0b,B0,W0,S0b,S0],n=pts.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const sx=shadow?9*w.high+3:0;g.save();g.translate(sx,sx*1.4);g.beginPath();let p=mid(pts[n-1],pts[0]);g.moveTo(...p);for(let i=0;i<n;i++){const e=mid(pts[i],pts[(i+1)%n]);g.quadraticCurveTo(...pts[i],...e)}g.closePath();
 if(shadow){g.fillStyle=K.shadow;g.fill();g.restore();return}
 stroke(K.line,6);g.fillStyle=K.pj;g.fill();g.save();g.clip();
 // yoke, then a buttoned bum flap
 at(h.x,h.y,tb,()=>{g.beginPath();g.moveTo(7,-24);g.lineTo(7,24);g.quadraticCurveTo(-34-bu*5,29,-40,0);g.quadraticCurveTo(-34-bu*5,-29,7,-24);g.closePath();g.fillStyle=K.pjd;g.fill();stroke(K.line,2.5);
  g.beginPath();g.moveTo(-9,0);g.lineTo(-40,0);stroke(K.line,2.5)},1,1+bu*.18);g.restore();
 at(h.x,h.y,tb,()=>{for(const y of [-17,17]){el(1,y,3.6,3.6);fs(K.cream,2)}});
 g.restore()}
function head(shadow){const h=w.head,fl=w.state==='stand'?0:Math.min(1,w.st/.2)*(1-w.high),R=30;
 if(shadow){const s=12*w.high+3;el(h.x+s,h.y+s*1.4,R,R);g.fillStyle=K.shadow;g.fill();return}
 at(h.x,h.y,h.a,()=>{const s=w.face||1;
  for(const y of [-1,1]){if(fl>.5&&y===s)continue;el(1-fl*5,y*28,7,6.5);fs(K.skin)}
  if(fl<.5){el(30,0,5.5,5);fs(K.skin)}
  el(0,0,R,R*.97);fs(K.skin);
  // from above only a slice of face shows; lying down the whole cheek does
  if(fl>.5){g.save();el(0,0,R,R*.97);g.clip();const m=w.state==='hug';
   el(17,-s*9,6.5,5);g.fillStyle='#e58f78';g.fill();for(const y of [-10,8]){g.beginPath();g.arc(10,y,5,-.9,.9);stroke(K.line,2.6)}if(m){g.beginPath();g.arc(17,0,5,-1,1);stroke(K.line,2.6)}else{el(22,0,4.4,6.5);fs('#8c3038',2.4)}g.restore()}
  const b=fl*17;g.beginPath();g.moveTo(13-b,-27+b*.12);g.bezierCurveTo(24-b,-15,9-b,-9,20-b,-2);g.bezierCurveTo(24-b,6,11-b,12,13-b,27-b*.12);g.arc(0,0,29.6,1.12+b*.027,2*P-1.12-b*.027);g.closePath();fs(K.hair);
  g.beginPath();g.arc(-9,1,7,.5,5.2);stroke(K.haird,2.6);
  const f=Math.max(-1,Math.min(1,-(h.vy||0)/260));g.beginPath();g.moveTo(-12,-6);g.quadraticCurveTo(-34,-15+f*5,-41,-6+f*9);g.quadraticCurveTo(-31,-6,-28,1);g.quadraticCurveTo(-35,2,-39,9+f*7);g.quadraticCurveTo(-26,12,-12,7);g.closePath();fs(K.hair)},1+w.high*.06-(w.slap||0)*.08,1+w.high*.06+(w.slap||0)*.1)}

function dadUnder(){const d=w.dad;if(!d)return;const y=d.y,r=d.roll,b=d.breath,hh=47+b*1.6;
 g.fillStyle=K.shadow;g.beginPath();g.roundRect(100,y-hh+10,268,hh*2+2,44);g.fill();
 at(58,d.y0,0,()=>{g.beginPath();g.roundRect(-44,-54,84,108,18);fs(K.pillow)});
 for(const s of [-1,1]){const fy=y+s*19*(1-Math.abs(r)*.4);el(364,fy,12,14);fs(K.skin)}
 g.beginPath();g.roundRect(78,y-hh+3,120,hh*2-6,36);fs(K.dad);
 // head: the face slides round it as he rolls
 const hx=62,hy=y;el(hx,hy,37,36);fs(K.skin);g.save();el(hx,hy,36,35);g.clip();
 const f=r*21;g.beginPath();g.ellipse(hx-29+Math.abs(r)*3,hy-f*.6,22,42,0,0,2*P);fs(K.dhair);el(hx+20,hy+f,17,25);fs(K.dhair,2.5);el(hx+13,hy+f,6,15);g.fillStyle=K.dhair;g.fill();
 const mo=w.dad.state==='mumble'?Math.abs(Math.sin(w.t*13))*6+2:4+b*2.6;el(hx+20,hy+f,mo*.8,7);fs('#8c3038',2.4);
 for(const s of [-1,1]){g.beginPath();g.arc(hx-3,hy+f+s*14,6,-1,1);stroke(K.line,2.8)}g.restore();
 el(hx+6,hy+f*1.12,8,6.5);fs(K.skin);if(Math.abs(r)<.75)for(const s of [-1,1]){if(s*r>.3)continue;el(hx-1,hy+s*36,7,5);fs(K.skin)}
 // blanket with stripes that travel with him
 g.beginPath();g.moveTo(140,y-hh);g.lineTo(330,y-hh+2);g.quadraticCurveTo(362,y-hh+6,360,y);g.quadraticCurveTo(362,y+hh-6,330,y+hh-2);g.lineTo(140,y+hh);g.quadraticCurveTo(130+b,y,140,y-hh);g.closePath();fs(K.blanket);g.save();g.clip();g.fillStyle=K.blanket2;
 for(let k=-3;k<4;k++){const yy=k*34+r*30;g.fillRect(120,y+yy-7,260,13)}g.fillStyle=K.pillow;g.fillRect(130,y-60,20,120);g.beginPath();g.moveTo(150,y-60);g.lineTo(150,y+60);stroke(K.line,2.5);g.restore();
 g.beginPath();g.moveTo(140,y-hh);g.lineTo(330,y-hh+2);g.quadraticCurveTo(362,y-hh+6,360,y);g.quadraticCurveTo(362,y+hh-6,330,y+hh-2);g.lineTo(140,y+hh);g.quadraticCurveTo(130+b,y,140,y-hh);g.closePath();stroke(K.line,3);
 if(w.state!=='hug'){dadArm(112,y+30-r*20,150,y+34-r*22,184,y+8-r*20)}}
function dadArm(x0,y0,x1,y1,x2,y2){g.lineCap='round';g.lineJoin='round';const c=()=>{g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x1,y1,x2,y2)};const a=Math.atan2(y2-y1,x2-x1);tipD(x2+Math.cos(a)*13,y2+Math.sin(a)*13,a);c();stroke(K.line,36);c();stroke(K.dad,30)}
function tipD(x,y,a){at(x,y,a,()=>{handShape(1);stroke(K.line,5);g.fillStyle=K.skin;g.fill()},1.6)}
function hugArms(){const y=w.dad.y,u=w.hugArms||0;if(!u)return;const m=(a,b)=>a+(b-a)*u;dadArm(108,y-40,m(140,170),m(y-74,y-66),m(150,214),m(y-60,y-14));dadArm(108,y+38,m(140,176),m(y+72,y+66),m(150,206),m(y+60,y+18))}

function floor(){g.fillStyle=K.wall;g.fillRect(-ox/S-2,-oy/S-2,cv.width,cv.height);g.fillStyle=K.floor;g.beginPath();g.moveTo(8,H);g.lineTo(8,70);g.quadraticCurveTo(10,52,34,50);g.lineTo(356,50);g.quadraticCurveTo(380,52,382,70);g.lineTo(382,H);g.closePath();g.fill();
 // moonlight falling in from the door
 const z=w.zip;g.fillStyle=K.moon;g.beginPath();g.moveTo(150-z*30,50);g.lineTo(240+z*30,50);g.lineTo(300+z*50,250);g.lineTo(90-z*50,250);g.closePath();g.fill();
 g.beginPath();for(const y of [H*.36,H*.7]){g.moveTo(8,y);g.lineTo(382,y)}stroke(K.seam,3);
 // the door: two flaps and a zip that opens
 g.beginPath();g.rect(60,-60,270,110);fs(K.wall2);g.beginPath();g.moveTo(195,-30);g.quadraticCurveTo(195-z*62,20,195-z*70,50);g.lineTo(195+z*70,50);g.quadraticCurveTo(195+z*62,20,195,-30);fs('#8fa3b8',z>.02?3:0);
 for(const s of [-1,1]){g.beginPath();g.moveTo(195,-30);g.quadraticCurveTo(195+s*z*62,20,195+s*z*70,50);g.setLineDash([4,4]);stroke(K.cream,6);g.setLineDash([])}
 at(195+z*70,44,0,()=>{g.beginPath();g.roundRect(-6,-7,12,22,5);fs(K.cream)})}
function target(){const i=w.held;if(i<0)return;const o=limbGeo(i),t=w.tips[i],cx=o.mx*2-(o.j.x+t.x)/2,cy=o.my*2-(o.j.y+t.y)/2;g.beginPath();g.arc(t.x+3,t.y+8,25,0,2*P);stroke(K.cream,2.5)}
function draw(){floor();const kid=()=>w.tips.map((_,i)=>i),low=kid().filter(i=>w.tips[i].stuck),top=kid().filter(i=>!w.tips[i].stuck).sort((a,b)=>(a===w.held)-(b===w.held)||b-a);
 const shade=l=>{l.forEach(i=>limb(i,true))};
 shade(low);low.forEach(i=>limb(i));dadUnder();target();torso(true);head(true);shade(top);top.forEach(i=>limb(i));
 torso();if(w.state==='hug'){hugArms()}head();
 if(w.dawn>0){g.globalAlpha=w.dawn*.3;g.fillStyle=K.day;g.fillRect(-ox/S-2,-oy/S-2,cv.width,cv.height);g.globalAlpha=1}
 else if(q.get('finger')&&fing){el(fing.x,fing.y,22,22);g.globalAlpha=.35;g.fillStyle='#fff';g.fill();g.globalAlpha=1}}

// the finger. The tip slides out from under it (30 px up) as the drag gets going, so you see where it lands
const LIFT=30,pos=e=>({x:(e.clientX-ox)/S,y:(e.clientY-oy)/S});
function aim(){if(!fing||w.held<0)return;const d=Math.hypot(fing.x-fing.x0,fing.y-fing.y0),k=Math.min(1,d/45);X.move(w,fing.x+fing.dx*(1-k),fing.y+fing.dy*(1-k)-LIFT*k)}
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(fing)return;if(w.state==='hug'&&w.st>5){reset();return}const p=pos(e),i=X.nearest(w,p.x,p.y,44/S);if(i<0||!X.grab(w,i))return;const t=w.tips[i];fing={id:e.pointerId,x:p.x,y:p.y,x0:p.x,y0:p.y,dx:t.x-p.x,dy:t.y-p.y};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!fing||e.pointerId!==fing.id)return;const p=pos(e);fing.x=p.x;fing.y=p.y;aim()});
for(const n of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(fing&&e.pointerId===fing.id){fing=null;X.release(w)}});
for(const n of ['touchstart','touchmove','gesturestart','contextmenu'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
let acc=0,last=0;function tick(dt){acc+=dt;while(acc>=X.DT-1e-9){X.step(w);acc-=X.DT}draw()}
window.GAME={w,box:()=>[ox,oy,S],LIFT,reset};window.TICK=tick;size();addEventListener('resize',()=>{size();draw()});draw();
if(!TEST)requestAnimationFrame(function f(t){tick(Math.min(.05,(t-(last||t))/1000));last=t;requestAnimationFrame(f)})})();
