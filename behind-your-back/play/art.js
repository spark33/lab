// All drawing. A person stands with feet at 0,0 and faces right; flip for left. Yellow belongs to the biscuit alone.
(function(){
const C={wall:'#2c7560',leaf:'#276a57',dark:'#1d5445',ink:'#14231f',red:'#d23f2c',deep:'#a42c1e',paper:'#fbfaf5',skin:'#f6bfa8',blush:'#e8705a',blue:'#9ed0e0',bisc:'#ffc928',grey:'#c9d0cb'};
const line=(p,w,c,x='')=>`<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`,sh=(d,c,x='')=>`<path d="${d}" fill="${c}"${x}/>`,el=(x,y,a,b,c,e='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${e}/>`;
const at=(x,y,s,k=1,t=0)=>`<g transform="translate(${x} ${y}) rotate(${t}) scale(${k})">${s}</g>`;
function thing(t){if(t==='biscuit'){let p='';for(let i=0;i<12;i++){const a=i*Math.PI/6;p+=el((12.5*Math.cos(a)).toFixed(1),(12.5*Math.sin(a)).toFixed(1),4.6,4.6,C.ink)}let q='';for(let i=0;i<12;i++){const a=i*Math.PI/6;q+=el((12.2*Math.cos(a)).toFixed(1),(12.2*Math.sin(a)).toFixed(1),2.9,2.9,C.bisc)}
    return p+q+el(0,0,13,13,C.bisc)+[[-5,-5],[5,-5],[0,1],[-6,6],[6,6]].map(a=>el(a[0],a[1],1.9,1.9,C.ink)).join('')}
  return sh('M-15-13H15V14H-15Z',C.ink)+sh('M-13-11H13V12H-13Z',C.blue)+sh('M-3-11H3V12H-3ZM-13-2.500H13V3H-13Z',C.paper)+sh('M0-11C-14-26-17-10 0-11C14-26 17-10 0-11Z',C.paper,` stroke="${C.ink}" stroke-width="2"`)}
const eye=(x,y,m,look=0)=>{const big=m==='wide'||m==='caught'||m==='stare';if(m==='wink')return line(`M${x-6} ${y+1}Q${x} ${y-7} ${x+6} ${y+1}`,3.2,C.ink);
  const rx=big?6.2:5,ry=big?7.4:5.8,dy=m==='robbed'?3:0;return el(x,y,rx+.7,ry+.7,C.ink)+el(x,y,rx,ry,'#fff')+`<g class="pu"><ellipse cx="${x+look*2.6}" cy="${y+dy}" rx="${big?2.3:2.7}" ry="${big?2.6:3.2}" fill="${C.ink}"/></g>`};
const D={mum:{sh:-104,hy:-129,r:17,w:12,sl:C.red},dad:{sh:-108,hy:-134,r:17,w:15,sl:C.paper},granny:{sh:-84,hy:-106,r:17,w:15,sl:C.ink},boy:{sh:-50,hy:-72,r:18,w:11,sl:C.paper},sister:{sh:-49,hy:-71,r:18,w:11,sl:C.blue},bday:{sh:-49,hy:-71,r:18,w:11,sl:C.paper}};
const tall={mum:152,dad:156,granny:136,boy:106,sister:96,bday:118,dog:76};
function body(w,side){const d=D[w],f=side?1:0,shoe=x=>side?sh(`M${x-5}-7H${x+4}Q${x+14}-6 ${x+14} 0H${x-5}Z`,C.ink):el(x+(x>0?2:-2),-3,7.500,4.5,C.ink),leg=(x,h,c,t)=>line(`M${x} ${-h}V-5`,t,c)+shoe(x);
  if(w==='mum')return leg(-6,40,C.skin,7)+leg(6,40,C.skin,7)+sh('M-10-108Q0-112 10-108L12-76L25-34Q0-27-25-34L-12-76Z',C.red)+[[-12,-44],[0,-40],[12,-44],[-6,-56],[7,-57],[0,-72]].map(a=>el(a[0],a[1],2.5,2.5,C.paper)).join('')+line('M-11-77H11',4,C.ink);
  if(w==='dad')return sh('M-14-62H14L13-4H2L0-44L-2-4H-13Z',C.red)+line('M-7-50V-8M7-50V-8',1.6,C.deep)+shoe(-8)+shoe(8)+sh('M-15-106Q0-116 15-106L16-58H-16Z',C.paper)+(f?sh('M8-108L14-106L16-72L10-66L7-74Z',C.ink):sh('M-4-111H4L6-74L0-66L-6-74Z',C.ink))+line('M-16-59H16',5,C.ink);
  if(w==='granny')return shoe(-7)+shoe(7)+sh('M-13-86Q0-92 13-86L21-7H-21Z',C.blue)+line('M-17-22H17M-19-13H19',2.4,C.ink)+sh('M-15-87Q0-95 15-87L20-52L0-40L-20-52Z',C.ink)+line('M-17-52L0-43L17-52',2,C.paper,' stroke-dasharray="1 5"');
  if(w==='boy')return leg(-6,20,C.skin,7)+leg(6,20,C.skin,7)+sh('M-12-34H12L13-17H1L0-22L-1-17H-13Z',C.ink)+sh('M-11-54Q0-58 11-54L12-30H-12Z',C.paper)+line('M-11-47H11M-12-39H12',4.4,C.red,' stroke-linecap="butt"');
  if(w==='sister')return leg(-6,20,C.skin,7)+leg(6,20,C.skin,7)+sh('M-10-54Q0-58 10-54L20-16Q0-10-20-16Z',C.blue)+line('M-17-22Q0-17 17-22',3,C.ink);
  return leg(-6,20,C.skin,7)+leg(6,20,C.skin,7)+sh('M-10-54Q0-58 10-54L22-15Q0-8-22-15Z',C.paper)+[[-12,-20],[0,-17],[12,-20],[-6,-30],[7,-31],[0,-43]].map(a=>el(a[0],a[1],2.8,2.8,C.red)).join('')}
function head(w,side,m,look){const{hy:y,r}=D[w],sk=m==='caught'?C.red:C.skin,mc=C.ink;let back='',s='',top='';const hair={mum:C.ink,dad:C.ink,granny:C.paper,boy:C.ink,sister:C.red,bday:C.ink}[w];
  if(side){
    if(w==='mum')back=sh(`M8 ${y-20}Q-24 ${y-28}-24 ${y+2}Q-24 ${y+20}-13 ${y+21}L2 ${y+16}Z`,hair);
    if(w==='granny')back=el(-17,y-12,9,9,hair,` stroke="${C.ink}" stroke-width="1.6"`);
    if(w==='sister')back=line(`M-14 ${y+2}Q-27 ${y+4}-25 ${y+20}`,9,hair)+el(-24,y+21,4,4,C.ink);
    if(w==='bday')back=sh(`M4 ${y-19}Q-25 ${y-24}-23 ${y+4}Q-23 ${y+24}-29 ${y+28}Q-10 ${y+30}-2 ${y+12}Z`,hair);
    s=el(0,y,r,r,sk)+sh(`M${r-4} ${y-5}L${r+9} ${y+4}Q${r+8} ${y+8} ${r-3} ${y+8}Z`,sk);
    s+={mum:sh(`M13 ${y-13}Q0 ${y-26}-14 ${y-14}L-18 ${y+6}Q-5 ${y+4}-3 ${y-8}Z`,hair),dad:sh(`M15 ${y-12}Q2 ${y-25}-14 ${y-14}Q-20 ${y-4}-16 ${y+8}L-9 ${y+7}L-7 ${y-7}Z`,hair)+sh(`M4 ${y+6}Q14 ${y+2} 21 ${y+10}Q12 ${y+14} 3 ${y+11}Z`,hair),granny:sh(`M14 ${y-12}Q0 ${y-25}-15 ${y-14}Q-20 ${y}-15 ${y+7}Q-6 ${y-3} 14 ${y-12}Z`,hair),boy:sh(`M15 ${y-10}L20 ${y-22}L9 ${y-19}L6 ${y-31}L-3 ${y-20}L-12 ${y-29}L-13 ${y-16}L-25 ${y-15}L-17 ${y-3}L-15 ${y+7}L-7 ${y-6}Z`,hair),sister:sh(`M16 ${y-10}Q2 ${y-27}-15 ${y-13}L-18 ${y+5}Q-6 ${y+2}-1 ${y-9}Z`,hair),bday:sh(`M16 ${y-9}Q2 ${y-25}-15 ${y-13}L-18 ${y+7}Q-6 ${y+3}-3 ${y-8}Z`,hair)}[w];
    s+=eye(8,y-2,m,m==='robbed'?-.4:.5);
    if(w==='granny')s+=`<circle cx="8" cy="${y-2}" r="9" fill="none" stroke="${C.red}" stroke-width="2.2"/>`+line(`M-1 ${y-2}H-12`,2,C.red);
    if(m==='cross')s+=line(`M0 ${y-14}L15 ${y-8}`,4,C.ink);if(m==='caught')s+=line(`M2 ${y-13}L13 ${y-15}`,3,C.ink);
    if(w!=='dad'||m==='cross')s+=m==='wide'||m==='caught'||m==='stare'?el(12,y+11.5,3,3.6,mc):m==='cross'?line(`M7 ${y+14}Q12 ${y+8} 16 ${y+12}`,2.8,w==='dad'?C.paper:mc):m==='robbed'?line(`M7 ${y+13}Q11 ${y+9} 15 ${y+12}`,2.6,mc):line(`M6 ${y+10}Q11 ${y+15} 16 ${y+10}`,2.6,mc)}
  else{
    if(w==='mum')back=sh(`M-21 ${y+20}Q-28 ${y-25} 0 ${y-24}Q28 ${y-25} 21 ${y+20}Z`,hair);if(w==='granny')back=el(0,y-21,10,9,hair,` stroke="${C.ink}" stroke-width="1.6"`);
    if(w==='sister')back=line(`M-15 ${y+2}Q-28 ${y+4}-26 ${y+20}M15 ${y+2}Q28 ${y+4} 26 ${y+20}`,9,hair)+el(-26,y+21,4,4,C.ink)+el(26,y+21,4,4,C.ink);if(w==='bday')back=sh(`M-22 ${y+24}Q-28 ${y-24} 0 ${y-22}Q28 ${y-24} 22 ${y+24}Z`,hair);
    s=el(0,y,r,r,sk);const cap=sh(`M-${r+1} ${y-1}Q-${r+1} ${y-22} 0 ${y-22}Q${r+1} ${y-22} ${r+1} ${y-1}Q8 ${y-7} 5 ${y-13}Q-6 ${y-6}-${r+1} ${y-1}Z`,hair);
    s+=w==='boy'?sh(`M-19 ${y-4}L-25 ${y-15}L-15 ${y-17}L-12 ${y-29}L-3 ${y-20}L5 ${y-31}L9 ${y-19}L21 ${y-21}L19 ${y-4}Q0 ${y-14}-19 ${y-4}Z`,hair):cap;
    s+=eye(-7.5,y,m==='wink'?'calm':m,look)+eye(7.5,y,m,look)+el(0,y+6,2.6,2,C.blush);
    if(w==='granny')s+=`<path d="M-15.500 ${y}a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M-1.500 ${y}a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0" fill="none" stroke="${C.red}" stroke-width="2"/>`;
    if(w==='dad')s+=sh(`M-11 ${y+12}Q-6 ${y+5} 0 ${y+8}Q6 ${y+5} 11 ${y+12}Q0 ${y+13}-11 ${y+12}Z`,hair);
    if(m==='cross')s+=line(`M-14 ${y-13}L-3 ${y-9}M14 ${y-13}L3 ${y-9}`,3.6,C.ink);
    if(w!=='dad')s+=m==='stare'||m==='wide'?el(0,y+12,3,3.4,mc):m==='cross'?line(`M-5 ${y+14}Q0 ${y+9} 5 ${y+14}`,2.6,mc):line(`M-5 ${y+10}Q0 ${y+15} 5 ${y+10}`,2.6,mc)}
  if(w==='bday')top=sh(`M-15 ${y-13}L-18 ${y-36}L-8 ${y-25}L0 ${y-40}L8 ${y-25}L18 ${y-36}L15 ${y-13}Q0 ${y-19}-15 ${y-13}Z`,C.red)+el(0,y-21,2.6,2.6,C.paper);
  if(m==='caught')top+=line(`M-20 ${y-24}L-27 ${y-32}M0 ${y-(w==='bday'?44:33)}v-10M20 ${y-24}L27 ${y-32}`,4,C.paper);
  return[back,s+top]}
function arm(w,pts,bare){const d=D[w],p='M'+pts.map(a=>a.join(' ')).join('L'),h=pts[pts.length-1];return line(p,11,C.ink)+line(p,7.5,d.sl)+el(h[0],h[1],6.2,6.2,C.ink)+el(h[0],h[1],4.8,4.8,C.skin)}
function dog(o){const side=!!o.face,m=o.mood,eat=o.hold==='grab',w=C.paper;let s=line('M-14-10Q-32-12-29-30',6,C.ink)+sh('M-19 0Q-24-28-6-38L10-42L15 0Z',w)+sh('M-19-2Q-23-24-8-35Q2-18-6-2Z',C.ink)+line('M10-24V-4',9,w)+el(13,-3,8,4,w)+el(-8,-3,10,4,w)+line('M11-22V-6',1.6,C.ink);
  const x=eat?8:0;
  if(side)s+=`<g transform="translate(${x} ${eat?4:0})">`+el(6,-52,15,14,w)+sh('M10-60Q32-58 34-49Q32-41 12-42Z',w)+el(33,-52,4.4,3.8,C.ink)+sh('M2-64Q-13-66-12-42Q-4-36 2-46Z',C.ink)+eye(12,-56,m==='lick'?'wink':m,.5)+(eat?at(34,-40,thing('biscuit'),.95):m==='lick'?sh('M22-43Q30-44 33-50Q41-42 33-36Q25-34 22-43Z',C.red,` stroke="${C.ink}" stroke-width="1.6"`):line('M17-43Q25-41 31-45',2,C.ink))+line('M-5-39Q6-34 16-39',5.500,C.red)+'</g>';
  else s+=el(2,-52,16,15,w)+sh('M-10-64Q-25-62-21-40Q-13-38-10-50ZM14-64Q29-62 25-40Q17-38 14-50Z',C.ink)+eye(-4,-55,m,o.look||0)+eye(8,-55,m,o.look||0)+el(2,-45,8,6,'#fff')+el(2,-48,4.4,3.2,C.ink)+line('M-10-37Q2-32 14-37',5.500,C.red);
  if(m==='lick')s+=[[30,-24],[38,-30],[36,-16],[26,-12]].map(a=>el(a[0],a[1],2.4,2.4,C.bisc)).join('');return s}
function person(o){const w=o.who;if(w==='dog')return dog(o);const side=!!o.face,d=D[w],y=d.sh+5,kid=d.sh>-60,m=o.mood||'calm',b=body(w,side),[hb,hf]=head(w,side,m,o.look||0),drop=kid?17:24;let under='',over='';
  if(o.paper)return b+hb+hf+sh(`M-27 ${d.hy-12}L0 ${d.hy-7}L27 ${d.hy-12}V${d.sh+27}L0 ${d.sh+32}L-27 ${d.sh+27}Z`,C.paper,` stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"`)+line(`M0 ${d.hy-7}V${d.sh+32}M-21 ${d.hy-2}L-6 ${d.hy+1}M6 ${d.hy+1}L21 ${d.hy-2}`,2.4,C.ink)+line([10,17,24,31].map(q=>`M-21 ${d.hy+q}L-6 ${d.hy+q+3}M6 ${d.hy+q+3}L21 ${d.hy+q}`).join(''),1.8,'#8f9b95')+el(-27,d.sh+4,5,6,C.skin,` stroke="${C.ink}" stroke-width="1.600"`)+el(27,d.sh+4,5,6,C.skin,` stroke="${C.ink}" stroke-width="1.600"`);
  const sx=side?-1:d.w-2;
  if(side){
    if(m==='cross')over=(o.thing?at(24,y+drop-4,thing(o.thing)):'')+arm(w,[[2,y],[20,y+1],[33,y-1]])+line(`M34 ${y-2}L45 ${y-4}`,7,C.ink)+line(`M34 ${y-2}L45 ${y-4}`,4.2,C.skin);
    else if(o.hold==='behind')over=arm(w,[[-3,y],[-17,y+drop*.45],[-25,y+drop]]),under=at(-32,y+drop,thing(o.thing));
    else if(o.hold==='front')over=at(29,y+drop-10,thing(o.thing))+arm(w,[[2,y],[8,y+drop-4],[19,y+drop-6]]);
    else if(o.hold==='grab')over=arm(w,[[2,y],[16,y+4],[29,y+2]])+at(35,y-1,thing(o.thing));
    else if(m==='robbed')over=arm(w,[[-3,y],[-17,y+drop*.45],[-27,y+drop-2]])+line(`M-30 ${y+drop-5}l-6-5M-32 ${y+drop-1}l-8 0M-30 ${y+drop+3}l-6 5`,2.6,C.paper);
    else over=arm(w,[[1,y],[5,y+drop*.7],[8,y+drop*1.25]]);
    // the held thing sits in front of everything: it is the game
    if(o.hold==='behind')return hb+b+hf+over+under+`<g>${el(-23,y+drop+3,4.6,4.6,C.ink)+el(-23,y+drop+3,3.3,3.3,C.skin)}</g>`;
    return hb+b+hf+over}
  if(o.thing)over=arm(w,[[-sx-1,y+1],[-sx-8,y+drop*.7],[-11,y+drop]])+arm(w,[[sx+1,y+1],[sx+8,y+drop*.7],[11,y+drop]])+at(0,y+drop-3,thing(o.thing));
  else if(m==='cross')over=arm(w,[[-sx,y+1],[-sx-6,y+drop*1.2]])+(o.look<0?arm(w,[[-sx,y+1],[-sx-18,y]]):arm(w,[[sx,y+1],[sx+18,y]]));
  else over=arm(w,[[-sx,y+1],[-sx-7,y+drop*1.2]])+arm(w,[[sx,y+1],[sx+7,y+drop*1.2]]);
  return hb+b+hf+over}
const fig=(o,x,y,k,cls='',st='')=>`<g class="fig" data-w="${o.who}" data-f="${o.face<0?-1:1}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((o.face<0?-1:1)*k).toFixed(3)} ${k.toFixed(3)})"><g class="${cls}" style="${st}">${person(o)}</g></g>`;
function geo(L,w,h){const n=L.room.length+(L.pad||0),m=L.mirror,mw=m?Math.min(34,w*.085):0,pad=26,wide=Math.min(w-mw-pad*(m?1:2),n*150),free=(w-mw-pad*(m?1:2)-wide)/2,x0=(m==='L'?mw:pad)+free,c=wide/n,k=Math.min(c/61,(h-34)/166),fl=Math.min(h*.24,76),base=h-Math.max(16,fl*.42);return{n:L.room.length,c,k,base,floor:h-fl,mw,w,h,x:i=>x0+c*(i+.5+(L.pad||0)),mx:m==='L'?mw/2:w-mw/2}}
function mirrorBox(G,R){const s=R?-1:1,X=x=>R?G.w-x:x,t=G.base-150*G.k,b=G.base-26*G.k,w=G.mw;return{X,t,b,w}}
function room(L,G){const{w,h,floor:f,k}=G;let s=`<rect width="${w}" height="${h}" fill="${C.wall}"/>`;
  const st=46;for(let r=0,y=18;y<f;y+=st,r++)for(let x=(r%2)*st/2+6;x<w+20;x+=st)s+=sh(`M${x} ${y+12}Q${x-10} ${y} ${x} ${y-13}Q${x+10} ${y} ${x} ${y+12}Z`,'#276a57')+line(`M${x} ${y+14}V${y-7}`,1.4,'#2c7560');
  const head=G.base-160*k;if(head>74){const pw=Math.min(head*.95,150),ph=pw*.68,px=w*.62-pw/2,py=(head-ph)/2;s+=`<rect x="${px-4}" y="${py-4}" width="${pw+8}" height="${ph+8}" fill="${C.ink}"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${C.paper}"/><rect x="${px+3}" y="${py+2}" width="${pw-3}" height="${ph-2}" fill="${C.blue}"/>`+sh(`M${px} ${py+ph}V${py+ph*.7}Q${px+pw*.3} ${py+ph*.3} ${px+pw*.55} ${py+ph*.72}Q${px+pw*.8} ${py+ph*.45} ${px+pw} ${py+ph*.6}V${py+ph}Z`,C.dark)+el(px+pw*.76,py+ph*.27,ph*.12,ph*.12,C.red);
    const lx=w*.2;s+=line(`M${lx} 0V${head*.42}`,3,C.ink)+sh(`M${lx-10} ${head*.4}H${lx+10}L${lx+34} ${head*.4+34}H${lx-34}Z`,C.red)+line(`M${lx-6} ${head*.4+3}H${lx+14}L${lx+37} ${head*.4+36}H${lx-29}Z`,1.8,C.ink)+el(lx,head*.4+35,9,6,C.paper)}
  s+=`<rect y="${f-9}" width="${w}" height="9" fill="${C.paper}"/><rect y="${f}" width="${w}" height="${h-f}" fill="${C.dark}"/>`;
  if(L.mirror){const m=mirrorBox(G,L.mirror==='R'),X=m.X;s+=sh(`M${X(0)} ${m.t-10}L${X(m.w+3)} ${m.t+6}V${m.b-10}L${X(0)} ${m.b+10}Z`,C.ink)+sh(`M${X(0)} ${m.t-4}L${X(m.w-2)} ${m.t+10}V${m.b-14}L${X(0)} ${m.b+3}Z`,C.blue)+line(`M${X(5)} ${m.t+38}L${X(m.w-8)} ${m.t+20}M${X(5)} ${m.t+50}L${X(m.w-14)} ${m.t+36}`,3.5,C.paper)}
  return s}
function spots(L,G,free,on,hot){let s='';for(let i=0;i<G.n;i++){const e=free.includes(i),x=G.x(i),r=Math.min(G.c*.43,44);s+=el(x,G.base-1,r,r*.27,e?(hot===i?C.red:on?C.paper:'#3f8a74'):'#184638',e&&on?` stroke="${C.paper}" stroke-width="3"`:'');if(e&&on)s+=line(`M${x} ${G.base-46}V${G.base-20}M${x-8} ${G.base-28}L${x} ${G.base-19}L${x+8} ${G.base-28}`,4.5,C.paper)}return s}
// the sight line that gives somebody away: eyes, mirror, hidden hand
function glare(L,G,H,by,who,wby,t){const m=mirrorBox(G,L.mirror==='R'),X=m.X,ey=D[wby]?D[wby].hy:-55,hy=D[who].sh+(D[who].sh>-60?22:29),s=L.mirror==='R'?1:-1,mx=X(m.w*.5),my=(m.t+m.b)/2-6*G.k,tx=G.x(H)+s*46*G.k;
  return sh(`M${X(0)} ${m.t-4}L${X(m.w-2)} ${m.t+10}V${m.b-14}L${X(0)} ${m.b+3}Z`,C.paper)+at(mx,my,thing(t),Math.min(1,m.w/30))+line(`M${G.x(by)+s*16*G.k} ${G.base+(ey-3)*G.k}L${X(m.w)} ${my-10}L${tx} ${G.base+hy*G.k}`,4,C.paper,' stroke-dasharray="2 9"')+el(tx,G.base+hy*G.k,1,1,C.paper)}
const hand=line('M14 30V9a4 4 0 0 1 8 0V24',13,C.ink)+sh('M13 8a5 5 0 0 1 10 0V21L33 24Q37 26 36 32L33 45H15L5 31Q3 26 8 25L13 29Z',C.paper,` stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"`);
window.Art={C,fig,room,geo,spots,glare,thing,hand,tall,D,at};
})();
