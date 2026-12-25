// cause of problem 3: hold the line until the cue first says hug, lift d seconds later, see what happened. node next-promise.js [world.js]
const W=require(require('path').resolve(process.argv[2]||__dirname+'/../play-next/world.js')).World,P=W.P,DT=W.DT;
for(const d of [0,.05,.1,.15,.2,.24]){const c={};let N=0,anyH=0;
 for(let ev=0;ev<5;ev++)for(let s=1;s<=40;s++){const g=W.make(ev,s);const R=30+s%4*12,om=(4+s%3)*(s&1?1:-1);
  const same=g.kids.filter(k=>k.who===g.kids[0].who).slice(0,1+s%3);const n0=g.line.length;
  same.forEach((k,i)=>{k.state='line';k.x=k.px=g.lead.x;k.y=k.py=g.lead.y+P.link*(n0+i);g.line.push(k);});
  g.kids.forEach(k=>{if(k.state==='loose'){k.x=P.cx;k.y=P.cy;k.cool=99}});
  g.press(g.lead.x,g.lead.y);let on=-1,id=-1,t=0,was=true;const f=g.folk[same[0].who],ux=P.cx-f.x,uy=P.cy-f.y,q=1-(P.thick-.02),cx=f.x+ux*q+ux/Math.hypot(ux,uy)*R,cy=f.y+uy*q+uy/Math.hypot(ux,uy)*R;
  for(;t<8&&!g.over;t+=DT){g.move(cx+R*Math.cos(om*t),cy+R*Math.sin(om*t));g.step();const T=g.line[g.line.length-1];if(on<0&&t>1&&T.id!==undefined){const a=g.aim();const h=!!a&&a.end==='hug';if(h&&!was){on=t;id=T.id}was=h}if(on>=0&&t-on>=d-1e-9)break;}
  if(on<0)continue;N++;const T=g.line[g.line.length-1],a=g.aim();let why=T.id!==id?'other tail':!a?'none':a.end==='hug'?'line still hug':'rerun '+a.end;const m=g.tailRun();
  g.events.length=0;g.lift();for(let i=0;i<1200&&!g.over;i++)g.step();const h=g.events.filter(e=>e.e==='home'&&e.soft).length;if(h)anyH++;const k=why+(h>=m?' -> all hug':h?' -> some hug':' -> miss');c[k]=(c[k]||0)+1;}
 console.log('lift',d.toFixed(2),'s late: hug',anyH+'/'+N,JSON.stringify(c));}
