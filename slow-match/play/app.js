(()=>{const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),N=10,FLY=.38;
const INK='#14213a',PAPER='#efe4cc',RED='#cf3a26',BLACK='#1d1a18',COL=['#f0b23a','#ef6a4c','#8fc7bd','#f4e6c4','#e79ab0','#9db4e6','#c7d26a'];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let save={};try{save=JSON.parse(localStorage.slowmatch||'{}')}catch(e){}save.done=save.done||{};save.pow=save.pow||{};const keep=()=>{try{localStorage.slowmatch=JSON.stringify(save)}catch(e){}};
const byId=id=>SHOWS.findIndex(s=>s.id===id);
function tonight(){const d=new Date(),k=(d.getMonth()+1)+'-'+d.getDate(),m={'12-23':'wish','12-24':'silent','12-25':'jingle','12-26':'nacht','12-27':'saints','12-31':'syne'};const l=['nacht','saints','syne','wish','silent','jingle'];return byId(m[k]||l[Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5%6])}
let seen=null,no=0,L,P,pow,B,mode='pour',play=null,fails=0,ghost=[],lo,hi,last,parts=[],cols={},G={};
const TEACH={fifth:['Drag from the match to pour powder. Fire burns one square a beat.','A rocket’s number is the beat it must burst on. A rocket stops the fire.'],row:['A straight trail gets there too early. Go the long way round.'],twinkle:['One trail can split. Fire takes every branch.'],birthday:['Powder lights any powder it touches, so leave a gap.'],london:['Fire needs three beats to cross wet ground.'],frere:['Two cats asleep on the ground. Keep the fire away from them.'],deck:['The lamp lights its own fire, on the beat it shows.']};
function load(k){no=k;L=SHOWS[k];P=SM.prep(L);pow=new Array(P.n).fill(0);(save.pow[L.id]||[]).forEach(i=>pow[i]=1);fails=0;ghost=[];play=null;parts=[];footer(true);
 const m=L.rk.map(r=>r[2]);lo=Math.min(...m);hi=Math.max(...m);last=Math.max(...L.rk.map(r=>r[1]));cols={};[...new Set(m)].sort((a,b)=>a-b).forEach((p,i)=>cols[p]=COL[i%COL.length]);
 $('count').textContent=k<N?`Show ${k+1} of ${N}`:'Tonight’s show';$('name').textContent='';$('hint').hidden=true;$('light').textContent='Light it';$('clear').disabled=false;$('clear').textContent='Sweep up';$('prog').hidden=true;$('game').inert=false;
 const t=TEACH[L.id]||[L.cats.length&&(L.cats.length>1?'Let the cats sleep.':'Let the cat sleep.'),L.src[1]&&'The lamp lights its own fire, on the beat it shows.',L.wet.length&&'Fire needs three beats to cross wet ground.'].filter(Boolean);say(t.join(' ')||'Fire burns one square a beat.');update();size()}
function footer(on){$('guess').hidden=on;document.querySelector('footer').inert=!on}
const say=t=>$('say').textContent=t;
function update(){seen=null;B=SM.burn(P,pow);save.pow[L.id]=pow.flatMap((v,i)=>v?[i]:[]);keep()}
function size(){const r=cv.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;g.setTransform(d,0,0,d,0,0);G.w=r.width;G.h=r.height;
 const strip=46;G.s=Math.max(8,Math.floor(Math.min((r.width-20)/L.w,(r.height-strip-Math.max(80,r.height*.24)-14)/L.h,64)));G.gh=G.s*L.h;G.x=Math.round((r.width-G.s*L.w)/2);G.y=Math.round(r.height-G.gh-7);G.sky=G.y-strip-7;G.st=strip}
const cx=i=>G.x+(i%L.w+.5)*G.s,cy=i=>G.y+((i/L.w|0)+.5)*G.s;
const circ=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const txt=(t,x,y,s,f,b)=>{g.fillStyle=f;g.font=`${b?700:400} ${s}px Rockwell,"Roboto Slab",Georgia,serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+s*.05)};
const h2=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
function noteX(b){return G.w*.06+(b-.5)*(G.w*.88)/last}
function noteY(m){return G.sky+9+(hi===lo?.5:1-(m-lo)/(hi-lo))*(G.st-18)}
function draw(now){const beat=play?play.t:-1,b=play?play.B:B,s=G.s;g.fillStyle=PAPER;g.fillRect(0,0,G.w,G.h);g.fillStyle=INK;g.fillRect(0,0,G.w,G.sky+G.st);
 // stars
 for(let i=0;i<34;i++)circ(h2(i,1)*G.w,h2(i,2)*(G.sky-6),h2(i,3)<.2?1.5:.9,'#efe4cc88');
 // tune strip
 g.strokeStyle='#efe4cc44';g.lineWidth=1;for(let q=1;q<=last;q++){g.beginPath();g.moveTo(noteX(q),G.sky+3);g.lineTo(noteX(q),G.sky+G.st-3);g.stroke()}
 if(play&&beat<=last+1){g.fillStyle=PAPER;g.fillRect(noteX(Math.max(.4,Math.min(beat-FLY/L.sec,last+.5)))-1,G.sky,2,G.st)}
 L.rk.forEach(([i,t,m],k)=>{const on=play?beat>=t&&b.rk[k]===t:seen&&seen.rk[k]===t,x=noteX(t),y=noteY(m);circ(x,y,5.5,on?cols[m]:INK);g.strokeStyle=cols[m];g.lineWidth=2;g.stroke()});
 // ground
 for(let i=0;i<P.n;i++){const x=cx(i),y=cy(i);if(L.wet.includes(i)){g.fillStyle='#8fb9b4';g.fillRect(x-s/2+1,y-s/2+1,s-2,s-2);g.strokeStyle='#4f827f';g.lineWidth=1.5;for(const q of[-.22,.3]){g.beginPath();g.moveTo(x-s*.3,y+q*s);g.quadraticCurveTo(x-s*.15,y+q*s-4,x,y+q*s);g.quadraticCurveTo(x+s*.15,y+q*s+4,x+s*.3,y+q*s);g.stroke()}}
  else if(P.kind[i]===0)circ(x,y,1.6,'#1d1a1866');
  if(P.kind[i]===1){g.fillStyle='#a8977b';g.beginPath();for(let q=0;q<7;q++){const a=q/7*6.283,r=s*(.33+h2(i,q)*.1);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.85)}g.closePath();g.fill();g.strokeStyle='#7d6e56';g.lineWidth=1.5;g.beginPath();g.moveTo(x-s*.14,y-s*.08);g.lineTo(x+s*.05,y+s*.05);g.lineTo(x+s*.02,y+s*.17);g.stroke()}}
 ghost.forEach(i=>{if(!pow[i]){g.strokeStyle=RED;g.setLineDash([3,4]);g.lineWidth=2;g.beginPath();g.arc(cx(i),cy(i),s*.3,0,7);g.stroke();g.setLineDash([])}});
 // powder
 const src=i=>P.kind[i]===2;for(let i=0;i<P.n;i++)if(pow[i])for(const j of P.nb[i])if(pow[j]&&j>i||src(j)||P.kind[j]===3&&!(play&&beat>=b.rk[L.rk.findIndex(r=>r[0]===j)])){const f=P.kind[j]===3?.62:1;const burnt=play&&beat>=Math.max(b.at[i],pow[j]||src(j)?b.at[j]:b.at[i]);g.strokeStyle=burnt?'#b5a78c':BLACK;g.lineWidth=P.kind[j]===3?s*.12:s*.3;g.beginPath();g.moveTo(cx(i),cy(i));g.lineTo(cx(i)+(cx(j)-cx(i))*f,cy(i)+(cy(j)-cy(i))*f);g.stroke()}
 for(let i=0;i<P.n;i++)if(pow[i]){const x=cx(i),y=cy(i),t=b.at[i],burnt=play&&beat>=t,c=burnt?'#b5a78c':BLACK;circ(x,y,s*.3,c);for(let q=0;q<7;q++){const a=h2(i,q)*6.28;circ(x+Math.cos(a)*s*(.3+h2(i,q+9)*.12),y+Math.sin(a)*s*(.3+h2(i,q+9)*.12),1.3,c)}
  if(!play&&t<1e9)txt(t,x,y,s*.3,PAPER);
  if(play&&beat>=t-.6&&beat<t+.9)fire(x,y,s*.34,now,i)}
 // match, lamp
 for(const [i,t] of L.src){const x=cx(i),y=cy(i),lit=play&&beat>=t;if(t===0){g.strokeStyle='#c99a5b';g.lineWidth=s*.13;g.lineCap='round';g.beginPath();g.moveTo(x-s*.24,y+s*.3);g.lineTo(x+s*.1,y-s*.12);g.stroke();g.lineCap='butt';circ(x+s*.13,y-s*.16,s*.13,RED);if(lit)fire(x+s*.13,y-s*.2,s*.3,now,i)}
  else{g.fillStyle=RED;g.beginPath();g.ellipse(x,y,s*.36,s*.32,0,0,7);g.fill();g.fillStyle=BLACK;g.fillRect(x-s*.16,y-s*.4,s*.32,s*.09);g.fillRect(x-s*.16,y+s*.3,s*.32,s*.09);txt(t,x,y,s*.36,'#fff',1);if(lit&&beat<t+2)fire(x,y-s*.3,s*.3,now,i)}}
 // cats
 L.cats.forEach((i,k)=>{const x=cx(i),y=cy(i),up=play?beat>=b.cats[k]:seen&&seen.cats[k]<1e9,threat=false;g.fillStyle='#d98d3a';if(up){g.beginPath();g.ellipse(x+s*.08,y+s*.05,s*.2,s*.32,0,0,7);g.fill();circ(x-s*.05,y-s*.22,s*.17,'#d98d3a');ear(x-s*.05,y-s*.3,s);circ(x-s*.11,y-s*.23,2.4,BLACK);circ(x+.01*s,y-s*.23,2.4,BLACK);txt('!',x+s*.32,y-s*.28,s*.4,RED,1)}
  else{g.beginPath();g.ellipse(x,y+s*.07,s*.38,s*.26,0,0,7);g.fill();circ(x-s*.2,y+s*.02,s*.17,'#d98d3a');ear(x-s*.2,y-s*.06,s);g.strokeStyle=BLACK;g.lineWidth=1.5;for(const q of[-.27,-.15]){g.beginPath();g.arc(x+q*s,y+s*.02,s*.04,.2,2.9);g.stroke()}g.strokeStyle='#a8601c';g.lineWidth=2;g.beginPath();g.arc(x+s*.08,y+s*.12,s*.22,.1,2.4);g.stroke();txt(threat?'!':'z',x+s*.24,y-s*.3,s*.3,threat?RED:BLACK,threat)}});
 // rockets
 L.rk.forEach(([i,t,m],k)=>{const x=cx(i),y=cy(i),at=b.rk[k];if(play&&beat>=at){circ(x,y,s*.13,'#b5a78c');return}const ok=!play&&seen&&at===t,off=!play&&seen&&at<1e9&&!ok;
  g.fillStyle='#c99a5b';g.fillRect(x-s*.3,y-s*.02,s*.06,s*.42);g.fillStyle=BLACK;g.beginPath();g.moveTo(x-s*.4,y-s*.24);g.lineTo(x-s*.27,y-s*.46);g.lineTo(x-s*.14,y-s*.24);g.fill();g.fillStyle=cols[m];g.fillRect(x-s*.36,y-s*.24,s*.18,s*.42);g.strokeStyle=BLACK;g.lineWidth=1.3;g.strokeRect(x-s*.36,y-s*.24,s*.18,s*.42);
  circ(x+s*.13,y+s*.02,s*.29,ok?'#2c6e63':'#fffaf0');g.strokeStyle=ok?'#2c6e63':BLACK;g.lineWidth=1.6;g.stroke();txt(t,x+s*.13,y+s*.02,s*.36,ok?'#fff':BLACK,1);
  if(off){circ(x+s*.35,y-s*.31,s*.18,RED);txt(at,x+s*.35,y-s*.31,s*.24,'#fff',1)}});
 // sky
 for(const q of parts){const a=(now-q.t0)/1000;if(a<0)continue;if(a<FLY&&!q.quiet){const e=1-Math.pow(1-a/FLY,2),y=q.y0+(q.y-q.y0)*e;g.strokeStyle=q.c;g.lineWidth=2;g.beginPath();g.moveTo(q.x,y+16);g.lineTo(q.x,y);g.stroke();continue}
  const u=a-(q.quiet?0:FLY),life=q.life;if(u>life||u<0)continue;const e=1-Math.pow(1-Math.min(1,u/.7),3),R=q.r*e,fade=u<life*.5?1:1-(u-life*.5)/(life*.5);g.globalAlpha=Math.max(0,fade);g.strokeStyle=q.c;g.lineCap='round';
  for(const [ring,n] of[[1,14],[.6,9]])for(let z=0;z<n;z++){const an=z/n*6.283+(ring<1?.3:0),dx=Math.cos(an),dy=Math.sin(an),fall=u*u*12;g.lineWidth=ring<1?1.6:2.4;g.beginPath();g.moveTo(q.x+dx*R*ring*.62,q.y+dy*R*ring*.62+fall*.5);g.lineTo(q.x+dx*R*ring,q.y+dy*R*ring+fall);g.stroke();circ(q.x+dx*R*ring,q.y+dy*R*ring+fall,ring<1?1.7:2.6,q.c)}
  g.lineCap='butt';g.globalAlpha=1}
 parts=parts.filter(q=>now-q.t0<4000)}
function ear(x,y,s){g.beginPath();g.moveTo(x-s*.15,y);g.lineTo(x-s*.13,y-s*.17);g.lineTo(x-.02*s,y-s*.08);g.lineTo(x+s*.02,y-s*.08);g.lineTo(x+s*.13,y-s*.17);g.lineTo(x+s*.15,y);g.fill()}
function fire(x,y,r,now,i){const w=calm?0:Math.sin(now/45+i)*r*.18;for(const [k,c] of[[1,'#e2542c'],[.62,'#f5b53b'],[.3,'#fff3cf']]){g.fillStyle=c;g.beginPath();g.moveTo(x+w,y-r*1.5*k);g.quadraticCurveTo(x+r*k*1.3,y,x,y+r*k*.8);g.quadraticCurveTo(x-r*k*1.3,y,x+w,y-r*1.5*k);g.fill()}}
// sound
let A,out,loud=true;function audio(){if(!A){try{A=new (window.AudioContext||webkitAudioContext)();out=A.createGain();out.gain.value=.5;const c=A.createDynamicsCompressor();out.connect(c);c.connect(A.destination)}catch(e){}}if(A&&A.state!=='running')A.resume()}
function tone(m,t,v,len){if(!A||!loud)return;const f=440*Math.pow(2,(m-69)/12);for(const [k,a,ty] of[[1,1,'triangle'],[2,.35,'sine'],[3,.12,'sine']]){const o=A.createOscillator(),q=A.createGain();o.type=ty;o.frequency.value=f*k;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(v*a,t+.006);q.gain.exponentialRampToValueAtTime(.0008,t+len/k**.4);o.connect(q);q.connect(out);o.start(t);o.stop(t+len+.05)}}
let nb;function noise(t,v,len,f){if(!A||!loud)return;if(!nb){nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const s=A.createBufferSource(),q=A.createGain(),l=A.createBiquadFilter();s.buffer=nb;l.type='lowpass';l.frequency.value=f;q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(l);l.connect(q);q.connect(out);s.start(t,Math.random()*.4);s.stop(t+len)}
function bang(m,wall,v,big){const x=G.w*.12+(m===undefined?0:0),t=A?A.currentTime+Math.max(0,(wall-performance.now())/1000):0;tone(m,t,v,big?1.6:1.1);noise(t,v*.4,.35,700)}
// the show
const skyY=m=>Math.max(62,G.sky*(.78-.42*(hi===lo?.5:(m-lo)/(hi-lo))));
function light(){if(play){if(play.over)after();return}audio();const now=performance.now(),b=B;if(!pow.some(Boolean)&&b.rk.every(t=>t===Infinity)){say('Pour some powder first. Start at the match.');return}
 ghost=[];const ok=SM.solved(P,b),end=Math.max(last,...b.rk.filter(t=>t<1e9),...b.cats.filter(t=>t<1e9));play={t0:now+250,B:b,ok,end,t:-1,over:false};say('');$('name').textContent='';$('clear').disabled=true;$('hint').hidden=true;$('light').disabled=true;
 noise(A?A.currentTime+.05:0,.25,.3,5000);L.rk.forEach(([i,,m],k)=>{const t=b.rk[k];if(t===Infinity)return;const w=play.t0+t*L.sec*1000;parts.push({t0:w,x:cx(i),y0:cy(i),y:skyY(m),c:cols[m],r:Math.min(58,G.sky*.27),life:1.5});bang(m,w+FLY*1000,.42)});
 b.cats.forEach(t=>{if(t<1e9)tone(88,A?A.currentTime+.25+t*L.sec:0,.12,.4)})}
function finish(){play.over=true;const b=play.B;if(play.ok){const first=!save.done[L.id];save.done[L.id]=save.done[L.id]||Date.now();keep();if(first)ask();else reveal('Every rocket on its beat.')}
 else miss()}
function ask(){const far=s=>Math.abs(s.rk.length-L.rk.length)+h2(SHOWS.indexOf(s),no+40),pick=[L,...SHOWS.filter(s=>s!==L).sort((a,b)=>far(a)-far(b)).slice(0,5).sort((a,b)=>h2(SHOWS.indexOf(a),no+7)-h2(SHOWS.indexOf(b),no+7)).slice(0,2)].sort((a,b)=>h2(SHOWS.indexOf(a),no)-h2(SHOWS.indexOf(b),no));say('Every rocket on its beat.');
 $('guess').replaceChildren(...pick.map(s=>{const b=document.createElement('button');b.type='button';b.textContent=s.title;b.onclick=()=>{const ok=s===L;save.named=save.named||{};if(ok)save.named[L.id]=1;keep();reveal(ok?'You knew it.':'Not that one. Now you know.')};return b}));const q=document.createElement('p');q.textContent='Every rocket on its beat. Which tune was it?';$('guess').prepend(q);footer(false)}
function reveal(line){footer(true);$('name').innerHTML=`${L.title}<small>${L.who}</small>`;const t0=performance.now()+500,min=Math.min(...L.rk.map(r=>r[1]));
  L.rk.forEach(([i,t,m],k)=>{const w=t0+(t-min)*L.sec*1000;parts.push({t0:w,quiet:1,x:G.w*(.22+.56*(t-min)/Math.max(1,last-min)),y:G.sky*(.74-.16*(k%2)),c:cols[m],r:Math.min(84,G.sky*.36),life:2});bang(m,w,.36,1);bang(m-12,w,.2,1)});
  say(line+(no<N-1?'':no===N-1?' That was the last show on the bill. There’s another every night.':' Another tune tomorrow night.'));play.next=true;$('light').textContent=no<N-1?'Next show':'Programme';$('light').disabled=false;$('clear').disabled=false;$('clear').textContent='Again'}
function miss(){const b=play.B;fails++;let e=0,l=0,n=0;b.rk.forEach((t,k)=>{const w=L.rk[k][1];if(t===Infinity)n++;else if(t<w)e++;else if(t>w)l++});const c=b.cats.filter(t=>t<1e9).length,s=[];const W=n=>n===1?'one rocket':['','','two','three','four','five','six','seven','eight','nine','ten','eleven'][n]+' rockets';if(e)s.push(W(e)+' too early');if(l)s.push(W(l)+' too late');if(n)s.push(W(n)+' never lit');if(c)s.push(c>1?'both cats woke up':'the cat woke up');const m=s.join(', ');say(m[0].toUpperCase()+m.slice(1)+'.');play=null;seen=b;$('light').disabled=false;$('clear').disabled=false;if(fails>=2)$('hint').hidden=false}
function after(){if(no<N-1)load(no+1);else programme()}
function hint(){const sp=new Array(P.n).fill(0);L.sol.forEach(i=>sp[i]=1);const b=SM.burn(P,sp),k=L.rk.map((r,k)=>k).filter(k=>B.rk[k]!==L.rk[k][1]).sort((a,c)=>L.rk[a][1]-L.rk[c][1])[0];if(k===undefined){say('Every rocket is on its beat. Watch the cats.');return}
 ghost=[];let i=P.nb[L.rk[k][0]].find(j=>(sp[j]||P.kind[j]===2)&&b.at[j]+1===L.rk[k][1]);while(i!==undefined&&P.kind[i]!==2){ghost.push(i);const c=i;i=P.nb[c].find(j=>(sp[j]||P.kind[j]===2)&&b.at[j]+P.cost[c]===b.at[c])}say(`One way to reach rocket ${L.rk[k][1]}. The rest is yours.`)}
// pouring
let drag=null;const cellAt=e=>{const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left-G.x)/G.s),y=Math.floor((e.clientY-r.top-G.y)/G.s);return x<0||y<0||x>=L.w||y>=L.h?-1:y*L.w+x};
const put=(i,v)=>{if(P.kind[i]!==0||pow[i]===v)return false;pow[i]=v;update();tick(v,i);return true};
function tick(v,i){if(v){if(B.at[i]<1e9)tone(84,A?A.currentTime:0,.03,.06);noise(A?A.currentTime:0,.05,.05,3000)}else noise(A?A.currentTime:0,.05,.09,900)}
cv.addEventListener('pointerdown',e=>{audio();if(play){if(play.over&&!play.next)play=null;return}const i=cellAt(e);if(i<0)return;cv.setPointerCapture(e.pointerId);drag={path:[i],mine:new Set(),kind:pow[i]?'wait':'pour',at:i};if(!pow[i]&&put(i,1))drag.mine.add(i);if(fails)say('')});
function step(i){const d=drag,p=d.path;if(d.kind==='wait'){d.kind=pow[i]?'erase':'pour';if(d.kind==='erase')put(p[0],0)}
 if(d.kind==='erase'){put(i,0);return}
 if(p.length>1&&p[p.length-2]===i){const l=p.pop();if(d.mine.delete(l))put(l,0);return}
 if(P.kind[i]===1||P.kind[i]===4)return;p.push(i);if(put(i,1))d.mine.add(i)}
cv.addEventListener('pointermove',e=>{if(!drag||play)return;const i=cellAt(e);if(i<0||i===drag.at)return;let a=drag.at,x=a%L.w,y=a/L.w|0;const X=i%L.w,Y=i/L.w|0;while(x!==X||y!==Y){if(Math.abs(X-x)>=Math.abs(Y-y))x+=Math.sign(X-x);else y+=Math.sign(Y-y);step(y*L.w+x)}drag.at=i});
const up=()=>{if(drag&&drag.kind==='wait')put(drag.path[0],0);drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>drag=null);
$('light').onclick=()=>{if(play&&play.next)after();else light()};$('hint').onclick=hint;
$('clear').onclick=()=>{if(play&&play.next){play=null;parts=[];$('name').textContent='';$('clear').textContent='Sweep up';$('light').textContent='Light it';say('');return}pow.fill(0);ghost=[];update();say('')};
$('sound').onclick=()=>{loud=!loud;$('sound').textContent=loud?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',loud)};
function programme(){const n=tonight(),T=SHOWS[n];$('tonight').innerHTML=`<b>Tonight only</b><br>${save.done[T.id]?T.title:'A tune with '+T.rk.length+' rockets'}`;$('tonight').onclick=()=>load(n);
 $('list').innerHTML='';let open=0;while(open<N&&save.done[SHOWS[open].id])open++;if(/all/.test(location.hash))open=N;SHOWS.slice(0,N).forEach((s,k)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML=`<b>${k+1}</b><span>${save.done[s.id]?s.title:'?'}</span><small>${s.rk.length} rockets</small>`;b.disabled=k>open;b.onclick=()=>load(k);li.append(b);$('list').append(li)});$('prog').hidden=false;$('game').inert=true;$('back').focus()}
$('menu').onclick=()=>{if(!play||play.over)programme()};$('back').onclick=()=>{if(play&&play.next)load(no);else{$('prog').hidden=true;$('game').inert=false}};
new ResizeObserver(size).observe(cv);
function loop(now){if(play&&!play.over){play.t=(now-play.t0)/1000/L.sec;if(play.t*L.sec>play.end*L.sec+FLY+1)finish()}draw(now);requestAnimationFrame(loop)}
window.__sm={get L(){return L},get pow(){return pow},get B(){return B},get play(){return play},xy:i=>{const r=cv.getBoundingClientRect();return[r.left+cx(i),r.top+cy(i)]},get s(){return G.s}};
const m=/show=(\w+)/.exec(location.hash);let k=0;while(k<N-1&&save.done[SHOWS[k].id])k++;load(m?(isNaN(m[1])?byId(m[1]):m[1]-1):k);requestAnimationFrame(loop)})();
