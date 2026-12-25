(function(){
const V=LEVELS,A=window.Art,{Level,D}=window.Dolls,C=A.C,$=i=>document.getElementById(i),KEY='dolls-of-everyone',calm=matchMedia('(prefers-reduced-motion: reduce)'),NAME={G:'you',D:'Dad',M:'Mum',B:'your brother'};
let done=0,sound=false;try{const s=JSON.parse(localStorage.getItem(KEY))||{};done=Math.min(V.length,s.done|0);sound=!!s.sound}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({done,sound}))}catch(e){}};
// run: the swipe being shown. busy until run.busy (input waits), still drawn until run.end
let no=0,L,st,past=[],won=false,ending=false,run=null,queued=null,deaf=0,party=0,face=1,raf=0,W=0,H=0,dpr=1,u=1,ox=0,oy=0,shot=null;
const cv=$('room'),g=cv.getContext('2d'),stage=$('stage'),now=()=>performance.now(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),cap=s=>s[0].toUpperCase()+s.slice(1),sin=x=>Math.sin(clamp(x,0,1)*Math.PI),soft=x=>(1-Math.cos(clamp(x,0,1)*Math.PI))/2;
function say(t,w){if($('line').textContent!==t)$('line').textContent=t;$('line').className=w?'won':''}
// ---------- the timing of one swipe
function plan(a,d){const{st:b,ev}=L.step(a,d),n={},goes=ev.filter(e=>e.k==='go'),far=Math.max(0,...L.who.map((_,i)=>goes.filter(e=>e.i===i).length)),S=far>1?98:130,at=i=>(n[i]||0)*S+(i===L.g?0:45);let total=0,hit=null,swap=null;
  for(const e of ev){e.t=at(e.i);if(e.k==='go'){e.S=S;n[e.i]=(n[e.i]||0)+1;total=Math.max(total,e.t+S)}else if(e.k==='hit'){hit=e;const w=a.h[e.i],o=w?L.who.indexOf(w):-1;e.o=o!==e.i?o:-1;total=Math.max(total,e.t)}else{swap=e;e.t=Math.max(e.t,total);total=e.t+350}}
  return{a,b,ev,d,goes,hit,swap,total,S,busy:hit?Math.max(total,hit.t+130):total,end:hit?Math.max(total,hit.t+560):total,ka:A.bends(L,a),kb:A.bends(L,b),told:{}}}
const lean=(h,i)=>h[i]===L.who[i]?.12*face:0;
// the room at moment t of a swipe
function view(R,t){const p=R.a.p.map(q=>q.slice()),off=p.map(()=>({x:0,y:0})),[dx,dy]=D[R.d],swapped=R.swap&&t>=R.swap.t+350,h=swapped?R.b.h:R.a.h,trail=[];
  for(const e of R.goes){const x=(t-e.t)/e.S;if(x<=0)continue;const q=R.S<130?clamp(x,0,1)*.75+soft(x)*.25:soft(x);p[e.i]=[e.a[0]+(e.b[0]-e.a[0])*q,e.a[1]+(e.b[1]-e.a[1])*q];if(x<1){off[e.i].hop=sin(x)*4;off[e.i].turn=(e.b[0]-e.a[0])*.05}if(t<R.total+260)trail.push({w:L.who[e.i],a:e.a,b:e.b,n:clamp(x,0,1)})}
  const v={p,h,off,trail,k:{}},m=R.total?clamp(t/R.total,0,1):1;for(const w in R.ka)v.k[w]=R.ka[w];for(const w in R.kb)v.k[w]=w in R.ka?R.ka[w]+(R.kb[w]-R.ka[w])*(R.swap?clamp((t-R.swap.t)/350,0,1):m):R.kb[w];
  for(let i=0;i<p.length;i++)off[i].turn=(off[i].turn||0)+(R.swap&&t>=R.swap.t&&!swapped?0:lean(h,i));
  if(R.hit&&t>=R.hit.t){const e=R.hit,x=(t-e.t)/230,s=sin(x),o=off[e.i];o.x+=dx*s*11;o.y+=dy*s*(dy<0?6:9);o.sx=1-(dx?.17:-.12)*s;o.sy=1+(dx?.07:-.15)*s;v.puff={at:p[e.i],d:[dx,dy],p:clamp((t-e.t)/520,0,1)};if((t-e.t)>=520)v.puff=null;
    if(e.o>=0){const y=(t-e.t-40)/220,q=off[e.o],z=t-e.t,n=z<60?z/60:z<400?1:Math.max(0,1-(z-400)/160);q.x+=dx*(sin(y)*7);q.y+=dy*sin(y)*6;q.turn+=-dx*sin(y)*.13;v.taut={w:R.a.h[e.i],n,shake:z<300?Math.sin(z/14)*2.5*(1-z/300):0}}}
  if(R.swap&&t>=R.swap.t&&!swapped){const e=R.swap,x=(t-e.t)/350,s=soft(x),P=i=>{const q=i<p.length?A.mid(p[i]):A.mid(L.shelf);return[q[0],q[1]-26]},a=P(e.i),b=P(e.o),ar=sin(x);v.air={};off[e.i].x+=dx*ar*7;off[e.i].y+=dy*ar*4;if(off[e.o]){off[e.o].x-=dx*ar*5;off[e.o].y-=dy*ar*3}
    for(const[f,z,w]of[[a,b,R.a.h[e.i]],[b,a,R.a.h[e.o]]])if(w){const X=(z[0]-f[0])/C,Y=(z[1]-f[1])/C,o=30*ar;v.air[w]=[f[0]+(z[0]-f[0])*s-Y*o,f[1]+(z[1]-f[1])*s-Math.abs(X)*(X>0?1:-1)*o,1+.45*ar]}}
  return v}
const homeNow=(q)=>L.who.map((w,i)=>{const m=L.goal[w];return!!m&&Math.abs(m[0]-q[i][0])+Math.abs(m[1]-q[i][1])<.2});
function rest(){const v={p:st.p,h:st.h,off:st.p.map((_,i)=>({x:0,y:0,turn:lean(st.h,i)})),k:A.bends(L,st)};v.happy=homeNow(st.p);
  if(won){const t=party?(now()-party)/1000:9;v.off.forEach((o,i)=>{const z=t-i*.12;o.turn=0;o.wave=clamp(z/.18,0,1);o.wag=z<1.7?Math.sin(z*11)*.5:.15;o.hop=z>0&&z<.7?Math.abs(Math.sin(z/.35*Math.PI))*7:0})}return v}
function paint(v){g.save();g.translate(ox,oy);g.scale(u,u);A.room(g,L,v);g.restore()}
function draw(){if(!W||!L)return;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  if(ending){const k=Math.min((W-20)/360,(H-12)/400);g.save();g.translate((W-360*k)/2,(H-400*k)/2);g.scale(k,k);A.home(g,cast(),party?(now()-party)/1000:9);g.restore();return}
  if(run){const t=run.hold!=null?run.hold:now()-run.t0;if(run.calm){const s=clamp(t/170,0,1),v=run.still;paint(v);if(s<1&&shot){g.save();g.globalAlpha=1-s;g.setTransform(1,0,0,1,0,0);g.drawImage(shot,0,0);g.restore()}return}const v=view(run,t);v.happy=homeNow(v.p);return paint(v)}
  paint(rest())}
function layout(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);u=Math.min((W-16)/(L.w*C+20),(H-14)/(L.h*C+30),1.9);ox=(W-L.w*C*u)/2;oy=(H-(L.h*C+30)*u)/2+20*u;draw()}
const cast=()=>['D','G','B','M'].filter(w=>V.some(v=>v.rows.join('').includes(w)));
// ---------- the clock
const wake=()=>{if(!raf)raf=requestAnimationFrame(tick)};
function tick(){raf=0;let more=false;if(run&&run.hold==null){const t=now()-run.t0,R=run;if(!R.calm){R.goes.forEach((e,i)=>{if(t>=e.t+e.S*.5&&!R.told[i]){R.told[i]=1;noise(e.i===L.g?'step':'step2')}});if(R.hit&&t>=R.hit.t&&!R.told.h){R.told.h=1;noise('thump');buzz(18)}if(R.swap&&t>=R.swap.t&&!R.told.s){R.told.s=1;noise('swap')}}
    if(t>=R.busy&&!R.over){R.over=true;settle(R)}if(run===R&&t>=R.end){run=null;shot=null}more=true}
  if(party){if(now()-party>2600)party=0;more=true}draw();if(more)wake()}
const buzz=n=>{if(navigator.vibrate)try{navigator.vibrate(n)}catch(e){}};
function settle(R){if(R.swap)deaf=now()+250;if(L.won(st)&&!won){won=true;run=null;queued=null;done=Math.max(done,no+1);save();party=calm.matches?0:now();say('Everyone is home!',1);noise('home');ui()}
  if(queued){const d=queued;queued=null;if(!R.swap&&!won)go(d)}}
function finish(){if(run&&run.hold==null&&!run.over){const R=run;R.over=true;queued=null;settle(R)}run=null;shot=null}
// ---------- playing
function words(R){const own=(w,i)=>w===L.who[i]?(i===L.g?'your own doll':'his own doll').replace('his',w==='M'?'her':'his'):w==='G'?'your doll':NAME[w]+'’s doll',nm=i=>NAME[L.who[i]];
  if(R.swap){const e=R.swap,mine=R.b.h[L.g],them=R.b.h[e.o];if(e.o>=L.who.length)return cap([them&&`you put ${own(them,L.g)} on the shelf`,mine&&`${them?'':'you '}take ${own(mine,L.g)}`].filter(Boolean).join(' and ')||'the shelf is empty')+'.';if(!mine&&!them)return`${cap(nm(e.o))} has no doll to swap.`;return`You swap. ${mine?`You hold ${own(mine,L.g)}`:'Your hands are empty'}, ${nm(e.o)} ${them?`holds ${own(them,e.o)}`:'holds nothing'}.`}
  if(R.hit){const e=R.hit,me=e.i===L.g,by=e.by==='wall'?'the wall':e.by==='shelf'?'the shelf':NAME[e.by],s=`${cap(nm(e.i))} ${me?'are':'is'} stopped by ${by}`;const n=R.goes.filter(q=>q.i===L.g).length;if(!me&&n)return`You take ${n===1?'one step':n+' steps'}, then ${nm(e.i)} is stopped by ${by}${e.o===L.g?', so you stop too':''}.`;if(e.o<0)return s+'.';const moved=R.goes.some(q=>q.i===e.o),o=e.o===L.g;return`${s}, so ${nm(e.o)} ${moved?(o?'stop too':'stops too'):(o?'stay':'stays put')}.`}
  const both=new Set(R.goes.map(e=>e.i));return both.size>1?`You step, and ${nm([...both].find(i=>i!==L.g))} steps too.`:'You step.'}
function go(d){if(won||ending||!$('panel').hidden)return;if(run&&!run.over){queued=d;return}if(now()<deaf)return;
  const R=plan(st,d);if(D[d][0])face=D[d][0];run=null;if(calm.matches){shot=document.createElement('canvas');shot.width=cv.width;shot.height=cv.height;draw();shot.getContext('2d').drawImage(cv,0,0)}
  if(L.key(R.b)!==L.key(st))past.push(st);st=R.b;R.t0=now();if(calm.matches){R.calm=true;R.busy=180;R.end=R.hit?900:180;R.still=view(R,R.hit?R.hit.t+100:R.total+300);R.still.off.forEach(o=>{o.x=o.y=o.hop=0;o.sx=o.sy=1});R.still.p=R.b.p;if(R.still.taut)R.still.taut.shake=0;R.still.happy=homeNow(R.b.p)}
  run=R;say(words(R));ui();wake()}
function undo(){finish();if(!past.length)return;won=false;party=0;st=past.pop();deaf=0;say(past.length?'One step back.':'Back at the start.');ui();draw()}
function again(){finish();if(!past.length)return;past=[];won=false;party=0;st=L.start;say('Back at the start.');ui();draw()}
function open(i){no=clamp(i|0,0,V.length-1);L=new Level(V[no]);st=L.start;past=[];won=ending=false;run=queued=shot=null;party=deaf=0;face=1;say('');panel(false);ui();layout()}
function next(){if(ending)return panel(true);if(no===V.length-1)return theEnd();open(no+1)}
function theEnd(){finish();ending=true;won=false;party=calm.matches?0:now();say('Goodnight, dolls.');ui();layout();wake()}
function describe(){const w=i=>NAME[L.who[i]],q=st.p.map((p,i)=>`${w(i)} at column ${p[0]+1}, row ${p[1]+1}, holding ${st.h[i]?(st.h[i]==='G'?'your':cap(NAME[st.h[i]])+'’s')+' doll':'nothing'}`),m=Object.entries(L.goal).map(([k,p])=>`${k==='G'?'your':cap(NAME[k])+'’s'} mat at column ${p[0]+1}, row ${p[1]+1}`);return cap([...q,...m].join('; '))+'.'}
function ui(){$('name').textContent=ending?'Everyone is home':`${no+1}. ${V[no].name.replace(/^\d+[.\s]*/,'')}`;$('help').textContent=ending?'All the dolls are back on the shelf.':L.help;$('next').hidden=!(won||ending);$('next').textContent=ending?'Play again':'Next';$('undo').hidden=$('again').hidden=won||ending;$('undo').className=$('again').className=past.length?'':'off';$('levels').hidden=ending;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);cv.setAttribute('aria-label',ending?'The family at home, all the dolls on the shelf':describe())}
function panel(on){const p=$('panel');if(on){finish();const d=$('dots');d.innerHTML='';V.forEach((v,i)=>{const e=document.createElement('button'),ok=i<done;e.type='button';e.disabled=i>done;e.className=(ok?'done':'')+(i===no&&!ending?' here':'');e.textContent=i+1;e.setAttribute('aria-label',`Level ${i+1}, ${v.name.replace(/^\d+[.\s]*/,'')}${ok?', solved':i>done?', not open yet':''}`);if(ok){const c=document.createElement('canvas');c.width=c.height=90;A.head(c.getContext('2d'),i%2?'D':'G',45,38,2.1,true);e.append(c)}e.onclick=()=>open(i);d.append(e)})}
  const was=!p.hidden;p.hidden=!on;document.querySelector('main').inert=!!on;$('levels').setAttribute('aria-expanded',!!on);if(on)$('shut').focus();else if(was)(ending?$('next'):$('levels')).focus({preventScroll:true});draw()}
// ---------- hands
let touch=null;const way=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'R':'L'):(y>0?'D':'U');
stage.addEventListener('pointerdown',e=>{if(e.button||touch)return;touch={id:e.pointerId,x:e.clientX,y:e.clientY,t:now()};try{stage.setPointerCapture(e.pointerId)}catch(_){}if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()});
stage.addEventListener('pointermove',e=>{if(!touch||touch.id!==e.pointerId||touch.used)return;const x=e.clientX-touch.x,y=e.clientY-touch.y;if(Math.hypot(x,y)>22){touch.used=true;go(way(x,y))}});
stage.addEventListener('pointerup',e=>{if(!touch||touch.id!==e.pointerId)return;const q=touch;touch=null;if(q.used||won||ending)return;const x=e.clientX-q.x,y=e.clientY-q.y;if(Math.hypot(x,y)>12)return go(way(x,y));const r=stage.getBoundingClientRect(),m=st.p[L.g],a=(e.clientX-r.left-ox)/u/C-m[0]-.5,b=(e.clientY-r.top-oy)/u/C-m[1]-.5,far=Math.max(Math.abs(a),Math.abs(b)),off=Math.min(Math.abs(a),Math.abs(b));if(far>.5&&far<1.6&&off<.55)go(way(a,b))});
stage.addEventListener('pointercancel',()=>{touch=null});stage.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});stage.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(!$('panel').hidden){if(e.key==='Escape')panel(false);return}const d={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',w:'U',s:'D',a:'L',d:'R'}[e.key.length===1?e.key.toLowerCase():e.key];if(d){e.preventDefault();if(!e.repeat)go(d)}else if(e.key==='z'||e.key==='Backspace')undo();else if(e.key==='r')again();else if(e.key==='Enter'&&(won||ending)&&!e.repeat&&!(document.activeElement&&document.activeElement.tagName==='BUTTON'))next()});
$('undo').onclick=undo;$('again').onclick=again;$('next').onclick=next;$('levels').onclick=()=>panel(true);$('shut').onclick=()=>panel(false);$('sound').onclick=()=>{sound=!sound;save();ui();noise('step')};
// ---------- sound
let ac;function noise(k){if(!sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();const t=ac.currentTime,
  tone=(a,b,d,v,w=0)=>{const o=ac.createOscillator(),q=ac.createGain();o.type='sine';o.frequency.setValueAtTime(a,t+w);o.frequency.exponentialRampToValueAtTime(b,t+w+d);q.gain.setValueAtTime(v,t+w);q.gain.exponentialRampToValueAtTime(.001,t+w+d);o.connect(q).connect(ac.destination);o.start(t+w);o.stop(t+w+d)},
  felt=(d,v,f,w=0)=>{const n=Math.ceil(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),q=ac.createGain();l.type='lowpass';l.frequency.value=f;q.gain.value=v;s.buffer=b;s.connect(l).connect(q).connect(ac.destination);s.start(t+w)};
  ({step:()=>felt(.06,.35,700),step2:()=>felt(.07,.4,380),thump:()=>{tone(120,52,.14,.4);felt(.09,.5,320)},swap:()=>{felt(.16,.22,1500);felt(.06,.35,600,.3)},home:()=>{tone(392,392,.35,.12);tone(523,523,.5,.12,.16)}})[k]()}catch(e){}}
let rs=0;new ResizeObserver(()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(layout)}).observe(stage);
// ---------- hooks for the tests
function play(m){run=null;party=0;for(const d of m){if(won)break;const n=L.step(st,d).st;if(L.key(n)!==L.key(st))past.push(st);st=n;if(D[d][0])face=D[d][0];won=L.won(st)}say(won?'Everyone is home!':'',won);ui();draw()}
// beats of a swipe worth a still picture: while walking, at the bump, while swapping
function beats(R){const b=[],last=Math.max(0,...R.goes.map(e=>e.t+e.S)),r=Math.max(0,...L.who.map((_,i)=>R.goes.filter(e=>e.i===i).length));if(r===1)b.push(['mid',R.S*.6+20]);else if(r===2)b.push(['mid',R.S*.7],['mid2',R.S*1.7]);else if(r>2)b.push(['mid',R.S*.7],['mid2',R.S*(r/2+.4)]);if(R.hit)b.push(['bump',R.hit.t+100]);if(R.swap)b.push(['swap',R.swap.t+175]);if(!R.hit&&!R.swap)b.push(['done',last+20]);return b}
function film(n,m,k){open(n);if(k==='end'){play(m);return true}play(m.slice(0,-1));if(won)return false;const d=m[m.length-1],R=plan(st,d),b=beats(R).find(x=>x[0]===k);if(!b&&typeof k!=='number')return false;if(D[d][0])face=D[d][0];R.hold=b?b[1]:k;R.t0=0;run=R;say(words(R));past.push(st);st=R.b;ui();draw();return true}
// one swipe as a row of small pictures
function strip(n,path,d,w=170){if(no!==n)open(n);run=null;won=false;st=L.start;face=1;for(const q of path){st=L.step(st,q).st;if(D[q][0])face=D[q][0]}const R=plan(st,d);if(D[d][0])face=D[d][0];const b=beats(R),k=w/(L.w*C+24),h=Math.ceil((L.h*C+36)*k),c=document.createElement('canvas');c.width=b.length*(w+6);c.height=h;const q=c.getContext('2d');q.fillStyle='#3d262b';q.fillRect(0,0,c.width,h);b.forEach(([,t],i)=>{q.save();q.beginPath();q.rect(i*(w+6),0,w+4,h);q.clip();q.translate(i*(w+6)+12*k,24*k);q.scale(k,k);const v=view(R,t);v.happy=homeNow(v.p);A.room(q,L,v);q.restore()});return{img:c.toDataURL('image/webp',.55),line:words(R)}}
window.__dolls={open,play,film,strip,theEnd,panel,levels:V,geo:()=>{const r=stage.getBoundingClientRect();return{x:r.left+ox,y:r.top+oy,c:C*u}},state:()=>({no,key:L.key(st),moves:past.length,won,ending,busy:!!(run&&!run.over),deaf:now()<deaf,line:$('line').textContent,done})};
open(Math.min(done,V.length-1));
})();
