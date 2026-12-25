// Flat cut paper: figures, things and furniture, ported from work/idea-18/rig.py. Same numbers, same order.
(function(g){
const WALL='#f2dcb8',FLOOR='#cf8f62',FLOOR2='#dba277',CREAM='#fff6e4',INK='#35292f',SKIN='#f7c9a3',RED='#c8483a',GOLD='#efb23e',TEAL='#2f7672',BROWN='#7b4a2d',GREY='#a9a7a3',SHADE='#8a5a40',CLOTH='#86b8ae',BLUE='#5c6f9b',NAVY='#46587f';
const BACK=285,BASE=352,EDGE=400,W=390,PM=[-1,1],PI=Math.PI,sin=Math.sin,cos=Math.cos;
let ctx,B={s:1,x:0,y:0};
class Pen{
  constructor(x=0,y=0,k=1,f=1,t=0){this.m=[x,y,k,f,cos(t),sin(t)]}
  go(x,y){const[X,Y,k,f,c,n]=this.m;return[X+f*k*(x*c-y*n),Y+k*(x*n+y*c)]}
  sub(x,y,k=1,t=0,f=1){const[X,Y]=this.go(x,y);return new Pen(X,Y,this.m[2]*k,this.m[3]*f,t)}
  on(){const[X,Y,k,f,c,n]=this.m,s=B.s;ctx.setTransform(f*k*c*s,k*n*s,-f*k*n*s,k*c*s,B.x+X*s,B.y+Y*s)}
  poly(p,fill){this.on();ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  dot(x,y,r,fill,ry){this.on();ctx.beginPath();ctx.ellipse(x,y,r,ry||r,0,0,7);ctx.fillStyle=fill;ctx.fill()}
  box(x,y,w,h,fill,r=3){this.on();ctx.beginPath();r=Math.min(r,w/2,h/2);ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  ring(x,y,r,w,fill){this.on();ctx.beginPath();ctx.arc(x,y,r,0,7);this.ink(w,fill)}
  line(p,w,fill){this.on();ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));this.ink(w,fill)}
  curve(a,b,c,w,fill){this.on();ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(...b,...c);this.ink(w,fill)}
  ink(w,fill){ctx.lineWidth=w;ctx.strokeStyle=fill;ctx.lineCap=ctx.lineJoin='round';ctx.stroke()}
}
function thing(p,t,bite){
  if(t==='phone'){p.box(-10,-17,20,34,INK,4);p.box(-7.5,-12.5,15,24,'#bfe0dc',1.5);for(let i=0;i<6;i++)p.box(-5.8+i%2*6.4,-10.5+(i>>1)*7,5,5,[RED,GOLD,TEAL][(i*2+(i>>1))%3],1);p.line([[-2.5,-14.8],[2.5,-14.8]],1.2,GREY)}
  else if(t==='bear'||t==='teddy'){const[c,l]=t==='bear'?[BROWN,'#d9a878']:[GOLD,CREAM];
    for(const s of PM){p.dot(s*9,-14,5,c);p.dot(s*9,-14,2.4,l);p.dot(s*11,3,4.5,c,5.5);p.dot(s*8,14,5.2,c);p.dot(s*8,14.5,2.6,l)}
    p.dot(0,6,10,c,10.5);p.dot(0,7,5.5,l,6.5);p.dot(0,-8,11,c,9.5);p.dot(0,-4.5,5,l,4);p.dot(0,-6,2,INK,1.5);for(const s of PM)p.dot(s*4.6,-10,1.6,INK);
    if(t==='teddy')p.poly([[-9,1],[0,3],[9,1],[9,5],[0,3],[-9,5]],RED)}
  else if(t==='rattle'){p.line([[3,3],[12,13]],5,TEAL);p.dot(13,14,5.5,TEAL);p.dot(13,14,2.6,CREAM);p.dot(-4,-5,12,RED);p.poly([[-13.5,.5],[3,-15],[7,-10],[-9,5]],CREAM);p.dot(-8,-11,1.9,GOLD);p.dot(-1,1,1.9,GOLD)}
  else if(t==='duck'){p.poly([[-17,-3],[-6,1],[-8,12]],GOLD);p.dot(0,6,14,GOLD,9.5);p.dot(6,-7,9,GOLD);p.poly([[13,-10],[21,-6],[13,-3]],RED);p.dot(8,-9,1.9,INK);p.curve([-7,4],[-1,11],[5,4],2,'#c98a1e')}
  else if(t==='lid'){p.dot(0,3,18,'#8d8b88',12);p.dot(0,1.5,18,'#c9c7c2',11.5);p.dot(0,1,13,GREY,7.8);p.dot(0,1,11,'#c9c7c2',6.4);p.box(-2.5,-8,5,8,INK,1);p.dot(0,-9,6,INK,4)}
  else if(t==='block'){p.poly([[-13,-7],[-5,-14],[15,-14],[8,-7]],'#f6d48c');p.poly([[8,-7],[15,-14],[15,6],[8,14]],'#bd7f1e');p.poly([[-13,-7],[8,-7],[8,14],[-13,14]],GOLD);p.line([[-7.5,10],[-2.5,-3],[2.5,10]],2.6,RED);p.line([[-5.5,5.5],[.5,5.5]],2.2,RED)}
  else if(t==='sock'){p.poly([[-9,-17],[4,-17],[4,2],[13,7],[15,12],[11,16],[-4,14],[-9,8]],CLOTH);p.poly([[-10,-18],[5,-18],[5,-12],[-10,-12]],RED);p.poly([[-9,-8],[4,-8],[4,-4],[-9,-4]],TEAL);p.poly([[-9,0],[4,0],[5,3],[-9,4]],TEAL);p.poly([[9,5],[13,7],[15,12],[11,16],[7,15]],RED);p.dot(-5,9.5,5,RED)}
  else if(t==='slipper'){p.poly([[-19,2],[19,2],[20,9],[-19,9]],BROWN);p.dot(8,1,12,RED,9);p.poly([[-18,-2],[8,-6],[8,4],[-18,4]],'#9c3a30');p.dot(-13,1,6,'#9c3a30',4);p.dot(8,-8,4.5,CREAM)}
  else if(t==='biscuit'||t==='sausage'){const far=(x,y)=>!bite||Math.hypot(x-9,y+10)>11;
    for(const[rr,c]of[[15.5,'#b8702f'],[13,'#d99447']]){const pts=[];for(let i=0;i<56;i++){const u=i*PI/28;let k=rr+(rr>14?cos(u*14)*.9:0);while(!far(k*cos(u),k*sin(u)))k-=.5;pts.push([k*cos(u),k*sin(u)])}p.poly(pts,c)}
    for(const[x,y]of[[-6,-5],[5,-7],[0,1],[-7,6],[7,5],[1,9]])if(far(x,y))p.dot(x,y,2.4,BROWN);
    if(bite)for(const[x,y]of[[19,9],[23,15],[-19,12],[17,19]])p.dot(x,y,2,'#b8702f')}
  else if(t==='mud'){p.dot(3,16,22,'#5a3a26',4.5);p.poly([[-11,-22],[5,-22],[5,0],[15,3],[19,9],[19,15],[-11,15]],RED);p.box(-12.5,-24,19,6,CREAM,2);p.poly([[-11,6],[-5,3],[0,8],[6,5],[12,9],[18,7],[20,17],[-12,17]],'#5a3a26');p.dot(-5,-5,2.8,'#5a3a26');p.dot(1,-10,1.9,'#5a3a26')}
  else if(t==='cloth'){p.poly([[-24,-15],[24,-15],[26,13],[-26,13]],CLOTH);for(const x of[-17,-3,11])p.box(x,-15,6,28,CREAM,.5);for(const y of[-9,2])p.box(-25,y,50,6,'#5f958a',.5);for(const x of[-17,-3,11])for(const y of[-9,2])p.box(x,y,6,6,RED,.5);for(let k=0;k<14;k++)p.line([[-25+k*3.85,13],[-25+k*3.85,18]],1.6,k%2?CREAM:'#5f958a')}
  else{p.box(-13,-12,26,26,CLOTH,3);p.box(-3,-12,6,26,RED,0);p.box(-13,-2,26,6,RED,0)}
}
function face(p,who,look,mood){const mia=who==='Mia',c=mia?INK:BROWN;
  if(mia){for(const s of PM){p.dot(s*19,-13,8,c);p.dot(s*14.5,-11,3.6,GOLD)}p.dot(0,-3,20.5,c,19)}
  for(const s of PM)p.dot(s*19.5,2,4.2,SKIN);p.dot(0,0,20,SKIN,18.5);
  if(mia)p.poly([[-19,-5],[-13,-15],[0,-19.5],[13,-15],[19,-5],[6,-12],[0,-9],[-6,-12]],c);
  else{p.curve([-3,-17],[-9,-29],[3,-28],4,c);p.curve([3,-28],[8,-25],[3,-21],3.4,c);p.dot(0,-16,8,c,3.5)}
  const x=look*6;
  for(const s of PM){if(mood==='cry'){p.curve([s*7-4,-1],[s*7,-5],[s*7+4,-1],2.2,INK);p.dot(s*13,6,3,'#6fb1c4',4.5);p.dot(s*16,15,2.6,'#6fb1c4',4)}
    else if(mood==='sleep'||mood==='happy'){const v=mood==='sleep'?4:-5;p.curve([s*7-4+x,-1],[s*7+x,-1+v],[s*7+4+x,-1],2.2,INK);p.dot(s*13+x*.4,6.5,3.4,'#ee9f82',2.4)}
    else{p.dot(s*7+x,-1,4.2,CREAM,4.8);p.dot(s*7+x+look*1.8,-1,2.7,INK,3.4);p.dot(s*13+x*.4,6.5,3.4,'#ee9f82',2.4)}}
  if(mood==='cry'){p.dot(0,9,7,INK,6);p.dot(0,12,4,RED,2.6)}else if(mood==='happy'){p.dot(x,9.5,5,INK,4.2);p.dot(x,11.5,3,RED,1.8)}else p.curve([x-4,9],[x,12],[x+4,9],2,RED)}
// w: {dir, look, has, mood}; ph: crawl phase, null when sitting
function baby(p,who,w,ph,bite){const c=who==='Mia'?RED:TEAL,d=w.dir,h=bite||w.has;
  if(ph!=null){const a=sin(ph)*4,b=-a,q=p.sub(0,-Math.abs(sin(ph))*1.5,1,0,d);q.line([[-20,-17],[-15+a,-4],[-27+a,-4]],11,c);q.dot(-29+a,-5,5,SKIN);q.dot(-10,-20,20,c,13);q.dot(-20,-23,13,CREAM,11);
    q.line([[5,-20],[7+b,-5]],9,c);q.dot(9+b,-4,5.5,SKIN,4);face(p.sub(d*11,-36,.92),who,d,w.mood);
    if(h){thing(p.sub(d*25,-23,.95,0,(h==='rattle'||h==='sock')&&d<0?-1:1),h,!!bite);q.line([[8,-18],[18,-16]],6.5,c);q.dot(20,-17,4.4,SKIN)}return}
  for(const s of PM){p.line([[s*8,-9],[s*18,-6]],12,c);p.dot(s*23,-7,5.5,SKIN,7)}
  const q=p.sub(0,-4,1,w.lean||0);                          // the upper half leans towards what he wants
  p.poly([[-18,-12],[18,-12],[15,-2],[-15,-2]],c);q.poly([[-13,-30],[13,-30],[18,-8],[15,2],[-15,2],[-18,-8]],c);q.poly([[-8,-30],[8,-30],[7,-14],[0,-10],[-7,-14]],CREAM);
  const m=w.mood==='cry'?(h?'calm':'cry'):w.mood||'calm';const[fx,fy]=q.go(0,-47),k=p.m[2];face(new Pen(fx,fy,k,p.m[3],(w.lean||0)*.6),who,w.look,m);
  if(h){const x=d*6;thing(q.sub(x,-26,1.05,0,p.m[3]),h,!!bite);for(const s of PM){q.line([[s*14,-24],[s*18,-16],[x+s*12,-19]],7,c);q.dot(x+s*11.5,-20,4.6,SKIN)}}
  else if(m==='cry')for(const s of PM){q.line([[s*13,-25],[s*25,-36]],7.5,c);q.dot(s*27,-39,5,SKIN)}
  else if(w.lean){for(const s of PM){const u=s===Math.sign(w.lean);q.line([[s*13,-25],[s*(u?30:22),u?-26:-15]],7.5,c);q.dot(s*(u?34:25),u?-27:-14,5,SKIN);if(u){q.line([[s*34,-27],[s*40,-31]],2.6,SKIN);q.line([[s*34,-27],[s*41,-26]],2.6,SKIN)}}}
  else for(const s of PM){q.line([[s*13,-25],[s*24,-16]],7.5,c);q.dot(s*27,-15,5,SKIN);q.line([[s*27,-15],[s*31,-19]],2.6,SKIN);q.line([[s*27,-15],[s*32,-14]],2.6,SKIN)}}
// arm: how far her open hand reaches; both: a second hand on the other side
function adult(p,who,d,o){const q=p.sub(0,0,1,0,d),dad=who!=='Mum',ph=!o.sleep&&(o.got||[]).includes('phone'),shirt=dad?NAVY:RED,hair=dad?BROWN:INK,sl=o.sleep;
  if(dad)q.dot(1,-105,19,hair,16);else{q.dot(-3,-100,23,hair,24);q.dot(-17,-119,10,hair)}
  const hand=(s,from)=>{const a=o.arm;q.line([[from,-70],[from+s*15,-60],[s*(a-10),-63]],8.5,shirt);q.dot(s*(a-7),-63,6,SKIN,4.5);for(const[u,v]of[[2,-65],[3,-61.5],[1,-58]])q.line([[s*(a-6),-62],[s*(a+u),v]],2.8,SKIN);q.line([[s*(a-7),-65],[s*(a-4),-70]],3,SKIN)};
  if(o.both&&!sl)hand(-1,-9);
  q.line([[-20,-10],[20,-8]],17,TEAL);q.line([[20,-10],[-12,-5]],13,TEAL);q.dot(26,-7,6,SKIN,5);
  q.poly([[-15,-78],[13,-78],[18,-50],[18,-12],[-22,-12],[-20,-50]],shirt);q.poly([[-4,-84],[8,-84],[8,-74],[2,-69],[-4,-74]],SKIN);
  q.dot(3,-98,17,SKIN,18);if(dad){q.poly([[-15,-98],[-13,-115],[2,-122],[17,-116],[20,-105],[8,-109],[-6,-108]],hair)}else q.poly([[-15,-96],[-12,-115],[4,-121],[18,-113],[20,-103],[8,-110],[-5,-106]],hair);
  for(const x of[4,14])sl?q.curve([x-3,-98],[x,-95],[x+3,-98],2,INK):q.dot(x+(ph?2:0),ph?-97:-98,2.3,INK,2.8);
  if(dad)q.line([[4,-91],[14,-91]],4,hair);if(ph){q.poly([[3,-91],[17,-91],[14,-85],[10,-83],[6,-85]],INK);q.poly([[4.5,-91],[15.5,-91],[14.5,-88.8],[5.5,-88.8]],CREAM)}else q.curve([5,-89],[10,-86],[14,-90],2,RED);q.dot(0,-91,3,'#ee9f82',2.2);
  if(!sl&&!ph)hand(1,9);
  if(!dad){q.dot(-1,-26,22,GOLD,13);q.curve([-20,-24],[-26,-8],[-4,-13],6,'#c98a1e');for(const x of[-9,-2,5])q.line([[x,-38],[x+1,-31]],3,'#c98a1e');
    q.poly([[8,-30],[10,-43],[17,-35]],GOLD);q.poly([[18,-36],[26,-42],[26,-29]],GOLD);q.dot(17,-27,10.5,GOLD,9.5);q.curve([10,-28],[12.5,-25.5],[15,-28],1.6,INK);q.curve([19,-28],[21.5,-25.5],[24,-28],1.6,INK);q.dot(17,-24,1.6,RED)}
  q.line([[-11,-65],[-13,-45],[-2,-36]],8,shirt);q.dot(0,-35,5,SKIN);
  if(sl){q.line([[9,-68],[16,-50],[8,-42]],8.5,shirt);thing(p.sub(d*4,-50,.8),sl);q.dot(8,-41,5,SKIN)}
  else{const g=(o.got||[]).filter(t=>t!=='phone').slice(-2);
    if(ph){if(g.length){thing(p.sub(d*-5,-54,.72),g[g.length-1]);q.line([[-15,-50],[-7,-42]],7,shirt);q.dot(-4,-41,5,SKIN)}   // the rest sits in the crook of her other arm
      q.line([[10,-68],[25,-56],[31,-72]],8.5,shirt);thing(p.sub(d*31,-92,.9,d*.14),'phone');q.dot(31,-77,6,SKIN,5.5);for(const y of[-86,-82,-78])q.line([[36,y],[40.5,y-1]],3.2,SKIN);q.line([[25,-79],[23,-87]],3.6,SKIN)}
    else g.forEach((t,i)=>thing(p.sub(d*(o.arm-9-i*4),-80-i*26),t))}}
function grandpa(p,asleep,ph,has){p.box(-29,-98,58,94,'#9c3a30',13);p.box(-20,-40,40,30,RED,4);p.poly([[-14,-56],[14,-56],[17,-20],[-17,-20]],TEAL);p.poly([[-14,-56],[0,-40],[14,-56],[5,-58],[-5,-58]],CREAM);
  for(const s of PM){p.line([[s*9,-20],[s*11,-5]],10,INK);p.dot(s*13,-3,8,BROWN,4)}
  const q=p.sub(asleep?4:0,asleep?-73+sin(ph*2):-77,1,asleep?.22:0);for(const s of PM)q.dot(s*16,1,6,CREAM,8);q.dot(0,0,17,SKIN,18);q.dot(0,3,4,'#ee9f82');
  if(asleep){for(const s of PM)q.curve([s*7-4,-3],[s*7,1],[s*7+4,-3],2.2,INK);q.dot(0,12,3.4,INK,3)}
  else{for(const s of PM){q.dot(s*7,-2,4.6,CREAM);q.dot(s*7,-2,2.4,INK);q.line([[s*2.5,-6],[s*12,-12]],3.4,INK)}q.dot(0,13,7,INK,5)}
  for(const s of PM)q.dot(s*5.5,8,7,CREAM,3.6);if(has)thing(p.sub(0,-34,.9),has);
  for(const s of PM){p.box(s*25-7,-44,14,42,'#9c3a30',6);if(asleep){p.line([[s*13,-50],[s*18,-38],[s*4,-30]],7.5,TEAL);p.dot(s*4,-29,4.6,SKIN)}else{p.line([[s*13,-50],[s*27,-58],[s*29,-74]],7.5,TEAL);p.dot(s*29,-78,6,SKIN)}}
  if(asleep)[[20,-100,5],[28,-114,7],[38,-131,9]].forEach(([x,y,k],i)=>{y+=sin(ph*2+i)*2;p.line([[x-k/2,y-k],[x+k/2,y-k],[x-k/2,y],[x+k/2,y]],2.2,o.zz||INK)})}
const o={};                                                // o.zz: colour of the z's (cream at night)
function dog(p,d,has,bite,run,sleep,lie){const q=p.sub(0,0,1,0,d),c='#efc88c',far='#b57c47',e=BROWN;
  if(sleep||lie){q.dot(0,-13,28,c,13);q.dot(-10,-17,13,e,8);q.curve([-25,-10],[-38,-4],[-26,0],6,e);q.line([[4,-3],[22,-3]],7,far);q.dot(24,-15,14,c,12);q.dot(37,-10,10,c,7);q.dot(45,-14,4,INK,3.4);q.poly([[12,-26],[21,-28],[18,-3],[8,-2]],e);if(sleep)q.curve([25,-17],[28.5,-14],[32,-17],2.2,INK);else{q.dot(28,-18,4,CREAM);q.dot(29,-18,2.9,INK)}if(sleep||bite||has)thing(q.sub(54,-7,.8),sleep||bite||has,!!(sleep||bite));return}
  for(const[x,k]of[[-20,-7],[-12,3],[10,-3],[18,7]]){const z=run==null?k*.3:k*1.8*cos(run+(k>0?1.5:0));q.line([[x,-26],[x+z,-3]],6.5,x===-20||x===18?c:far)}
  const u=run==null?0:sin(run)*3;q.curve([-23,-36],[-36,-42+u],[-34,-58+u],6,e);q.dot(-1,-32,25,c,11.5);q.dot(-8,-36,12,e,7.5);q.line([[16,-36],[22,-52]],14,c);q.line([[13,-42],[25,-40]],4.5,RED);
  q.dot(24,-60,14,c,13);q.dot(37,-55,10,c,7);q.dot(45,-59,4,INK,3.4);q.poly([[12,-72],[22,-74],[18,-48],[8,-46]],e);q.dot(28,-63,4,CREAM);q.dot(29,-63,2.9,INK);
  if(has||bite)thing(q.sub(42,-44,.85),bite||has,!!bite);else{q.poly([[32,-50],[43,-50],[43,-36],[39,-32],[34,-36]],RED);q.line([[38,-49],[38,-39]],1.2,'#8e2f26')}}
function cot(q){q.curve([23,-60],[30,-122],[0,-112],3.4,TEAL);q.line([[-15,-108],[15,-108]],2.6,TEAL);
  for(const[x,l,c]of[[-14,10,GOLD],[0,14,RED],[14,10,GOLD]]){q.line([[x,-108],[x,-108+l]],1.4,INK);q.poly([...Array(10)].map((_,i)=>[x+(i%2?6.5:3)*sin(i*PI/5),-103+l+(i%2?6.5:3)*cos(i*PI/5)]),c)}
  q.box(-27,-62,7,60,CREAM,3);q.box(20,-62,7,60,CREAM,3);q.dot(-23.5,-63,5,GOLD);q.dot(23.5,-63,5,GOLD);q.box(-25,-57,50,5,CREAM,1);q.box(-25,-24,50,5,CREAM,1);for(const x of[-14,-5,4,13])q.box(x-1.5,-55,3.5,34,CREAM,1);
  q.box(-24,-13,48,11,CLOTH,3);q.box(-28,-5,56,8,CREAM,2);q.poly([[3,-13],[24,-13],[24,-3],[3,-3]],GOLD)}
function sofa(p){p.box(-28,-58,80,60,SHADE,1);p.box(-28,-128,90,64,'#9c3a30',12);p.box(-20,-92,80,22,RED,6);p.box(-32,-76,90,20,'#9c3a30',5);p.box(-36,-102,16,46,RED,7);p.box(-30,-58,6,62,INK,1);p.box(-8,-118,26,26,GOLD,5)}
function lump(p,h,w){const N=24,pts=[];for(let i=0;i<=N;i++)pts.push(i===N?[w,0]:[-w+2*w*i/N,-h*Math.pow(sin(PI*i/N),.55)]);pts.push([w+2,4],[w*.4,1],[0,5],[-w*.5,1],[-w-2,4]);p.poly(pts,CLOTH);   // the same checks as in the pocket, cut to the shape
  ctx.save();ctx.clip();const xs=[],ys=[];for(let x=-31;x<w+4;x+=14)xs.push(x);for(let y=-6;y>-h-6;y-=11)ys.push(y);for(const x of xs)p.box(x,-h-2,6,h+9,CREAM,0);for(const y of ys)p.box(-w-3,y,2*w+6,5,'#5f958a',0);for(const x of xs)for(const y of ys)p.box(x,y,6,5,RED,0);ctx.restore();
  for(let k=0;k<12;k++){const x=-w+w*2*k/11;p.line([[x,3],[x,8]],1.6,k%2?CREAM:'#5f958a')}}
// the garden up to x, seen past the end of the wall
function yard(p,x,top){const e=x+14;p.box(0,top,e,BACK-top,'#cfe3dc',0);p.dot(24,BACK-150,11,GOLD);for(const[a,b,r]of[[34,-104,9],[45,-108,11],[56,-104,8]])p.dot(a,BACK+b,r,CREAM,r*.7);for(let a=2;a<e-8;a+=15)p.dot(a,BACK-8,11,TEAL,15);p.box(0,BACK-8,e,8,TEAL,0);
  p.box(0,BACK,x,EDGE+4-BACK,'#5f958a',0);for(const[a,b]of[[10,14],[34,24],[50,10],[14,62],[40,78],[8,98],[32,106]])p.line([[a-3,BACK+b-5],[a,BACK+b],[a+3,BACK+b-6]],1.8,TEAL);for(const[a,b,c]of[[22,92,RED],[12,80,GOLD],[42,98,CREAM]])p.dot(a,BACK+b,2.8,c);p.box(e-4,top,8,BACK-top+41,SHADE,0)}
function door(p){p.line([[14,-190],[-14,-132]],7,SHADE);p.line([[-14,-132],[-14,26]],7,SHADE)}
function gate(p){const a=[14,-34],b=[-14,24];for(let i=0;i<6;i++){const x=a[0]+(b[0]-a[0])*i/5,y=a[1]+(b[1]-a[1])*i/5;p.line([[x,y],[x,y-54]],i%5?2.4:5,NAVY)}for(const h of[6,52])p.line([[a[0],a[1]-h],[b[0],b[1]-h]],4.5,NAVY);p.dot(b[0],b[1]-57,4,GOLD)}
function clang(p,k=1){p.poly([...Array(18)].map((_,i)=>[(i%2?34:21)*k*cos(i*PI/9),(i%2?27:16)*k*sin(i*PI/9)]),GOLD)}
// your hand from above; origin is the middle of the thing it holds, top: how far up the arm goes
function hand(p,v,top){p.line([[v*48,-top],[v*20,-52]],17,BLUE);p.line([[v*20,-48],[v*12,-32]],14,SKIN);for(const u of[-9,-2,6])p.line([[v*10,-32],[v*u,-12]],5.5,SKIN)}
function windowp(p,night){p.box(-34,-27,68,54,SHADE,2);p.box(-29,-22,58,44,night?'#2b3352':'#cfe3dc',1);p.poly([[-29,22],[-8,-4],[8,11],[17,2],[29,22]],night?'#24504f':TEAL);p.dot(15,-11,night?6:5,night?CREAM:GOLD)}
function pocket(p,hw,h){p.poly([[-hw,0],[hw,0],[hw-5,h-15],[hw-22,h],[-hw+22,h],[-hw+5,h-15]],BLUE);p.poly([[-hw-3,-4],[hw+3,-4],[hw+2,8],[-hw-2,8]],NAVY);const n=Math.floor((2*hw-30)/14);for(let i=0;i<n;i++)p.line([[-n*7+4+i*14,15],[-n*7+10+i*14,15]],1.5,GOLD)}
g.Art={Pen,set:(c,b)=>{ctx=c;B=b},o,thing,face,baby,adult,grandpa,dog,cot,sofa,lump,yard,door,gate,clang,hand,windowp,pocket,C:{WALL,FLOOR,FLOOR2,CREAM,INK,SKIN,RED,GOLD,TEAL,BROWN,GREY,SHADE,CLOTH,BLUE,NAVY},BACK,BASE,EDGE,W};
})(window);
