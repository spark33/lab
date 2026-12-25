(function(){
const V=window.LEVELS,E=window.Baby,A=window.Art,C=A.C,{Pen,BACK,BASE,EDGE}=A,$=i=>document.getElementById(i),KEY='whats-in-your-mouth',copy=x=>JSON.parse(JSON.stringify(x));
const cv=$('paper'),ctx=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)');
let done=0;try{done=Math.min(V.length,(JSON.parse(localStorage.getItem(KEY))||{}).done|0)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({done}))}catch(e){}};
let no=0,L,S,past=[],F,anim=null,over=null,drag=null,pick=null,mode='play',touched=0,fixed=null,shiftT=0,layout={},wonAt=0,quick=1,last=0,back=null;
const now=()=>fixed!=null?fixed:performance.now()/1000;
const X=q=>6+378/L.n*(q-.5);

// ---------- words
const NAME={bear:'the bear',teddy:'the teddy',lid:'the pan lid',mud:'the muddy boot',cloth:'the blanket',block:'the block',phone:'the phone'},the=t=>NAME[t]||'the '+t;
const kindOf=i=>L.who.find(w=>w.id===i).kind,he=i=>i==='Baby'?'He':i==='Dog'?'The dog':i;
const label=w=>({baby:w.id==='Baby'?'the baby':w.id,dog:'the dog'}[w.kind]||w.id);
function tell(ev,win){
  if(win){const of=k=>L.goal.filter(c=>c[0]===k),h=of('has'),[a]=of('at'),[ate]=of('ate'),[nap]=of('asleep'),dog=of('at').find(c=>kindOf(c[1])==='dog'),hers=c=>c[1]==='Mum'?'her '+c[2]:the(c[2]),m=a&&L.who.find(w=>w.kind==='adult'&&w.at===a[2]);
    if(dog)return`They're in the cot. The dog is ${(L.garden||[]).includes(dog[2])?'in the garden':'outside'}.`;if(nap)return`He's in the cot and ${nap[1]} is asleep.`;
    if(ate)return h[0]?`${h[0][1]} has ${hers(h[0])}. ${ate[1]} ate his biscuit.`:`${ate[1]==='Baby'?'The baby':ate[1]} ate it all.`;
    if(h[1])return`${h[0][1]} has ${hers(h[0])}, the baby has Bear.`;if(a)return m?`He is with ${m.id}, and no mud.`:`He is in the cot${h[0]?', with his '+h[0][2]:''}.`;return`${he(h[0][1])} has ${hers(h[0])}.`}
  const bad=L.goal.filter(c=>!E.holds(S,c));
  if(ev.some(e=>e[0]==='wake'))return'The lid clanged too close to Grandpa.';
  for(const c of bad)if(c[0]==='never'&&ev.some(e=>e[0]==='take'&&e[2]===c[2]))return`${he(c[1])} got hold of ${the(c[2])}.`;
  let out='';ev.forEach((e,k)=>{if(e[0]==='take'){const d=ev.slice(0,k).reverse().find(x=>x[0]==='drop'&&x[1]===e[1]);const first=!ev.slice(0,k).some(x=>x[0]==='take'&&x[1]===e[1]),ate=ev.slice(0,k).find(x=>x[0]==='eat'&&x[1]===e[1]);out=ate?`${he(e[1])} ate ${the(ate[2])} and ${d&&d[2]===e[2]?`picked ${the(e[2])} up again`:`picked up ${the(e[2])}`}.`:d&&first?`${he(e[1])} swapped ${the(d[2])} for ${the(e[2])}.`:`${he(e[1])} picked up ${the(e[2])}.`}
    if(e[0]==='eat'){const d=ev[k-1],e2=d&&d[0]==='tidy'?ev[k-2]:d;out=`${he(e[1])} ${e2&&e2[0]==='drop'?'dropped '+the(e2[2])+' and ate':'ate'} ${the(e[2])}.`}});
  if(out)return out;const s=ev.find(e=>e[0]==='stare');if(s)return`${he(s[1])} couldn't get past the gate.`;return ev[0][1]==='cloth'?'Nobody moved.':'Nobody wanted it.'}
const line=t=>{$('line').textContent=t};

// ---------- sound
let ac=null,on=false;
function tone(f,t,d,v,type){const o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function hiss(t,d,v,f){const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;g.gain.value=v;s.connect(q).connect(g).connect(ac.destination);s.start(t)}
function noise(n){if(!on||!ac)return;try{const t=ac.currentTime+.01;
  if(n==='rattle')for(let i=0;i<4;i++)hiss(t+i*.08,.05,.35,5200);if(n==='crunch')for(let i=0;i<3;i++)hiss(t+i*.13,.09,.5,1500);
  if(n==='clang')for(const[f,v]of[[523,.12],[1187,.1],[1733,.07],[2410,.05]])tone(f,t,1.1,v,'triangle');
  if(n==='soft')tone(190,t,.12,.18);if(n==='win')[392,494,587].forEach((f,i)=>tone(f,t+i*.13,.6,.13))}catch(e){}}

// ---------- the room as it looks now
function look(s){const f={who:{},loose:copy(s.loose),cloths:[...s.cloths],fx:[],eat:{}};for(const i in s.who){const w=s.who[i];f.who[i]={id:i,kind:w.kind,at:w.at,x:w.at,has:w.has,got:[...w.got],dir:w.at<=L.n/2?1:-1,look:0,go:false}}
  for(const i in f.who){const w=f.who[i],near=q=>Object.values(f.who).some(v=>v!==w&&v.at===q);if(w.kind==='dog'&&near(w.at+w.dir)&&!near(w.at-w.dir)&&w.at-w.dir>0&&w.at-w.dir<=L.n)w.dir=-w.dir}   // the dog keeps his nose clear
  settle(f,s);return f}
function settle(f,s){const seen=f.loose.filter(x=>!f.cloths.includes(x[1]));for(const i in f.who){const w=f.who[i];w.lean=0;w.mood='calm';if(w.kind!=='baby')continue;
  const wants=L.goal.find(c=>c[0]==='has'&&c[1]===i);if(wants&&!w.has)w.mood='cry';
  if(!w.has&&!f.cloths.includes(w.at)&&seen.length){let b=null,bd=99;for(const x of seen){const d=Math.abs(w.at-x[1]);if(d<=bd){bd=d;b=x}}if(b[1]!==w.at){w.dir=w.look=b[1]>w.at?1:-1;w.lean=.2*w.dir;w.mood='calm'}}}}
function rest(f){const n=L.n,spots={};for(const i in f.who)if(!f.who[i].go)(spots[f.who[i].at]=spots[f.who[i].at]||[]).push(i);let lane=0;const yard=q=>(L.garden||[]).includes(q);
  for(const i in f.who){const w=f.who[i],inw=w.at<=n/2?1:-1;let x=0,y=0;w.tk=1;w.lie=false;
    if(w.go){if(w.kind==='dog')y=-13;else y=4+9*lane++}
    else{const here=spots[w.at],mate=here.filter(j=>j!==i).map(j=>f.who[j].kind),two=here.filter(j=>f.who[j].kind==='baby');
      if(w.kind==='adult')x=-inw*4;else if(w.kind==='dog'){if(mate.length){x=inw*10;y=46;w.dir=inw;w.lie=true}else if(yard(w.at)){x=-7;y=-14;w.tk=.72;w.dir=1}}   // he lies down in front, below their feet
      else if(w.kind==='baby'){if(mate.some(k=>k!=='baby'&&k!=='dog'))y=14;if(mate.includes('adult'))x=inw*16;if(mate.includes('sleeper')||mate.includes('awake'))x=inw*18;if(mate.includes('dog')&&!y)y=-9;
        if(two.length>1){const m=X(w.at)+x;x+=Math.max(55,Math.min(335,m))-m+(two.indexOf(i)*2-1)*23;y+=two.indexOf(i)*9}if(w.at===L.cot&&y===0)y=-5}}
    w.tx=x;w.ty=y;if(w.ox==null){w.ox=x;w.oy=y;w.k=w.tk}}return spots}

// ---------- one move, laid out in time
const PACE=3.3;
function plan(r){const acts=[],segs=[],holds=[];let t=.3;const put=(a,f)=>acts.push([a,f]);
  r.beats.forEach((b,k)=>{const T=t;let end=T,tw=T,rival=0;put(T,()=>{for(const i in F.who){const w=F.who[i];w.lean=0;if(w.kind==='baby'&&!F.cloths.includes(w.at)&&(k===0||!w.has)&&w.at!==b.at){w.dir=w.look=b.at>w.at?1:-1;w.mood='calm'}}});
    for(const e of b.ev)if(e[0]==='go'){const d=Math.abs(e[3]-e[2])/(PACE*(kindOf(e[1])==='dog'?2:1));segs.push({i:e[1],a:e[2],b:e[3],t0:T,t1:T+d});put(T,()=>{const w=F.who[e[1]];w.go=true;w.dir=w.look=e[3]>e[2]?1:-1});put(T+d,()=>{const w=F.who[e[1]];w.go=false;w.at=w.x=e[3]});end=Math.max(end,T+d);if(e[1]===b.win)tw=T+d;else if(e[3]===b.at)rival=1}
    if(b.win){holds.push(rival&&kindOf(b.win)==='dog'?[tw+.05,.4]:[tw,rival?.3:.1]);const z=tw+.001;let long=.3;
      b.ev.forEach((e,j)=>{
        if(e[0]==='drop'){put(z,()=>{F.who[e[1]].has=null;F.loose.push([e[2],e[3]]);F.fx.push({k:'fall',t:e[2],p:e[3],at:clock()});if(e[2]!=='lid')noise('soft')});long=.4;if(e[2]==='lid'){put(z+.22,()=>{F.fx.push({k:'clang',p:e[3],at:clock()},{k:'ring',p:e[3],at:clock()});noise('clang')});long=1.05}}
        if(e[0]==='wake'){put(z+.66,()=>{F.who[e[1]].kind='awake'});long=1.25}   // the lid lands, the rings reach him, he wakes
        if(e[0]==='tidy'){const p=b.at;put(z+.3,()=>{cut(e[2],p);F.fx.push({k:'fly',t:e[2],p,to:e[1],at:clock()})});put(z+.68,()=>F.who[e[1]].got.push(e[2]));long=.8}
        if(e[0]==='take')put(z,()=>{cut(e[2],b.at);const w=F.who[e[1]];w.has=e[2];w.look=0;noise(e[2]==='rattle'?'rattle':'soft')});
        if(e[0]==='eat'){put(z,()=>{cut(e[2],b.at);F.eat[e[1]]=e[2];F.who[e[1]].look=0;noise('crunch')});put(z+.6,()=>{delete F.eat[e[1]]});long=Math.max(long,.62)}});
      end=Math.max(end,tw+long)}
    else{end+=.35}
    t=end+.08});
  if(!r.beats.length||!segs.length)t+=.35;acts.sort((a,b)=>a[0]-b[0]);const real=t+holds.reduce((a,h)=>a+h[1],0);return{acts,segs,holds,end:t,k:Math.max(1,real/3)}}
const cut=(t,p)=>{for(let i=F.loose.length-1;i>=0;i--)if(F.loose[i][0]===t&&F.loose[i][1]===p){F.loose.splice(i,1);return}};
const clock=()=>anim?anim.tau:0;
function step(){if(!anim)return;const n=now(),dt=Math.max(0,n-anim.last);anim.last=n;anim.run+=dt*anim.k*quick;
  let r=anim.run;for(const[a,d]of anim.holds){if(r>a+d)r-=d;else if(r>a)r=a}                 // hold still on the moment that decides it
  advance(r)}
function advance(r){anim.tau=r;for(const s of anim.segs)if(r>=s.t0&&r<s.t1){const u=(r-s.t0)/(s.t1-s.t0),x=s.a+(s.b-s.a)*u;F.who[s.i].x=calm.matches?Math.round(x):x}
  while(anim.acts.length&&anim.acts[0][0]<=r)anim.acts.shift()[1]();if(r>=anim.end)land()}
function land(){const ev=anim.ev;anim=null;quick=1;F=look(S);for(const i in F.who)if(back&&back[i])F.who[i].dir=back[i];
  if(E.won(L,S)){over='won';wonAt=now();for(const i in F.who){const w=F.who[i];if(w.kind==='baby'){w.mood='happy';w.lean=0;w.look=0}}line(tell(ev,true));noise('win');if(no+1>done){done=no+1;save()}}
  else{line(tell(ev,false));if(S.used>=L.moves||!S.pocket.length)over='miss'}
  buttons();if(over==='won'&&keys)$('next').focus()}
function finish(){if(anim){const h=anim;while(anim===h&&h.acts.length)h.acts.shift()[1]();if(anim)land()}}
function play(t,p){if(anim)finish();if(over||!S.pocket.includes(t)){line(over==='miss'?'That was the last one. Undo to try again.':'');return false}
  let r;try{r=E.move(L,S,t,p)}catch(e){line({tie:'They would both get there at once. Try another place.','under the sofa':"You can't reach under the sofa.",'on the blanket':'Nothing goes on top of the blanket.'}[e.message]||"That can't go there.");noise('soft');pick=null;buttons();return false}
  past.push(S);S=r.S;pick=null;touched=1;F.fx=[];if(t==='cloth')F.cloths.push(p);else F.loose.push([t,p]);line('');
  back=null;anim={...plan(r),ev:r.ev,run:0,tau:0,last:now()};F.fx.push({k:'put',t,p,at:0});buttons();return true}

// ---------- levels
function open(n){no=n;L=V[n];mode='play';if(!n)touched=0;S=E.start(L);past=[];anim=null;over=null;pick=drag=null;quick=1;F=look(S);$('say').textContent=L.say.replace(/([.!?]) (?=[A-Z])/g,'$1\n');line(L.note||'');shiftT=now();places();buttons();size()}
function ending(){mode='end';anim=null;over=null;pick=drag=null;$('say').textContent='Everyone is asleep.';line('And everyone has something to hold.');buttons();places()}
function undo(){if(anim)finish();if(!past.length)return;S=past.pop();over=null;pick=null;F=look(S);line(past.length?'':L.note||'');buttons();if(keys&&!past.length)$('things').children[0].focus()}
function places(){const r=$('room');r.textContent='';if(mode==='end')return;for(let p=1;p<=L.n;p++){const b=document.createElement('button');b.type='button';b.dataset.p=p;b.onclick=()=>tapPlace(p);r.append(b)}names()}
function names(){for(const b of $('room').children){const p=+b.dataset.p,x=[];for(const i in S.who){const w=S.who[i];if(w.at===p)x.push(S.cloths.includes(p)&&w.kind==='baby'?label({id:i,kind:w.kind})+' under a blanket':label({id:i,kind:w.kind})+(w.has?' with '+the(w.has):w.kind==='sleeper'?' asleep':''))}for(const[t,q]of S.loose)if(q===p)x.push(the(t));if(L.cot===p)x.push('the cot');if((L.sofas||[]).includes(p))x.push('the sofa');if((L.garden||[]).includes(p))x.push('the garden');if(S.cloths.includes(p))x.push('the blanket');if((L.gates||[]).includes(p))x.push('a gate after it');b.setAttribute('aria-label',`Place ${p}: ${x.join(', ')||'empty'}`)}}
let sig='';
function buttons(){const h=$('things'),end=mode==='end',won=over==='won',g=end||won?'-':no+':'+S.pocket,same=g===sig;sig=g;if(!same)h.textContent='';   // keep the buttons while a finger may be on them
  if(!end&&!won)S.pocket.forEach((t,k)=>{const b=same?h.children[k]:document.createElement('button');b.type='button';b.dataset.t=t;b.dataset.k=k;b.setAttribute('aria-label',the(t).replace('the ','')+(pick===k?', picked. Choose a place':', in your pocket'));b.setAttribute('aria-pressed',pick===k);b.onpointerdown=e=>grab(e,k);b.onclick=e=>{if(performance.now()-lastUp>600)choose(k)};if(!same)h.append(b)});
  const left=L.moves-S.used;$('only').textContent=!end&&!won&&!over&&left>0&&left<S.pocket.length?`Only ${['','one','two','three','four'][left]||left} of them`:'';
  $('next').hidden=!(end||won);$('next').textContent=end?'Play again':'Next';$('undo').disabled=end||!past.length;$('undo').className=over==='miss'?'main':'';$('again').disabled=end||(!past.length);if(!end)names()}
let lastUp=-1e9,keys=false;
function choose(k){if(anim)finish();if(over){line(over==='miss'?'That was the last one. Undo to try again.':'');return}pick=pick===k?null:k;touched=1;buttons();if(pick!=null){line('Now choose a place.');if(keys)$('room').children[Math.floor(L.n/2)].focus()}else{line('');if(keys){const b=$('things').children[k];b&&b.focus()}}}
function tapPlace(p){if(performance.now()-lastUp<60)return;if(anim){return}if(over==='miss'){line('That was the last one. Undo to try again.');return}if(over)return;if(pick==null){line('Pick something from your pocket first.');return}const ok=play(S.pocket[pick],p);if(ok&&keys)$('undo').focus()}
function grab(e,k){if(e.button)return;if(anim)finish();e.preventDefault();lastUp=performance.now();if(over){if(over==='miss')line('That was the last one. Undo to try again.');return}if(drag)return;
  drag={k,t:S.pocket[k],id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,far:false}}
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.x=e.clientX;drag.y=e.clientY;if(!drag.far&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>7){drag.far=true;pick=null;touched=1;line('');buttons2()}});
const buttons2=()=>{for(const b of $('things').children)b.setAttribute('aria-pressed',false)};
addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;lastUp=performance.now();if(!d.far){drag=null;choose(d.k);return}d.x=e.clientX;d.y=e.clientY;const p=under();drag=null;if(p)play(d.t,p);else line('Drop it on the floor.')});
addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.id)drag=null});
addEventListener('pointerdown',()=>{keys=false;if(anim)quick=3},true);
addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{keys=true;if(anim)quick=3;const b=document.activeElement,set=b&&(b.parentNode===$('room')||b.parentNode===$('things'))?[...b.parentNode.children]:null;
  if(set&&/^Arrow/.test(e.key)){const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,i=set.indexOf(b);if(d&&set[i+d])set[i+d].focus();if(e.key==='ArrowUp'&&b.parentNode===$('things'))$('room').children[0].focus();if(e.key==='ArrowDown'&&b.parentNode===$('room')&&$('things').children[0])$('things').children[0].focus();e.preventDefault()}
  if(e.key==='Escape'){if(!$('panel').hidden)shut();else if(pick!=null){pick=null;line('');buttons()}}});
const LIFT=46;                                             // the thing rides above the finger
function under(){const o=layout,x=(drag.x-o.x)/o.s,y=(drag.y-LIFT-o.y)/o.s;if(y>EDGE+34||y<BACK-150||x<-14||x>404)return 0;return Math.max(1,Math.min(L.n,Math.floor((x-6)/(378/L.n))+1))}
$('undo').onclick=undo;$('again').onclick=()=>{if(anim)finish();const k=past.length;if(k)open(no)};
$('next').onclick=()=>{if(mode==='end'){open(0);return}if(no+1<V.length)open(no+1);else ending();if(keys){const b=$('things').children[0];b&&b.focus()}};
$('levels').onclick=()=>{if(anim)finish();const d=$('dots');d.textContent='';V.forEach((l,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i+1;b.disabled=i>done;b.setAttribute('aria-label',`Level ${i+1}${i<done?', solved':i>done?', not open yet':''}`);if(i===no&&mode==='play')b.setAttribute('aria-current','true');b.onclick=()=>{open(i);shut()};d.append(b)});$('panel').hidden=false;document.querySelector('main').inert=true;$('levels').setAttribute('aria-expanded','true');$('shut').focus({focusVisible:keys})};
function shut(){$('panel').hidden=true;document.querySelector('main').inert=false;$('levels').setAttribute('aria-expanded','false');if(keys)$('levels').focus()}$('shut').onclick=shut;
$('sound').onclick=()=>{on=!on;if(on){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}$('sound').textContent=on?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',on);noise('rattle')};

// ---------- drawing
function size(){const d=Math.min(3,devicePixelRatio||1);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);const r=$('room').getBoundingClientRect(),s=Math.min(r.width/390,r.height/232),H=Math.min(r.height,s*560);
  layout={d,s,x:r.x+(r.width-390*s)/2,y:r.bottom-(EDGE+4)*s-(r.height-H)*.35,h:H};layout.top=layout.y+(EDGE+4)*s-H;
  for(const b of $('room').children){const p=+b.dataset.p,c=378/L.n*s;b.style.cssText=`left:${layout.x-r.x+6*s+c*(p-1)}px;width:${c}px;top:${layout.top-r.y}px;height:${H}px`}}
const at=(x,y,k,f,t)=>new Pen(x,y,k,f,t);
function room(t){const n=L?L.n:7,c=378/n,o=layout,night=mode==='end',top=BACK-(o.h/o.s-(EDGE+4-BACK)),p=at();
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(o.x*o.d,o.top*o.d,390*o.s*o.d,o.h*o.d);ctx.clip();
  p.box(0,top,390,BACK-top,night?'#3a4566':C.WALL,0);p.box(0,BACK-9,390,9,night?'#8a90a8':C.CREAM,0);p.box(0,BACK,390,EDGE+4-BACK,night?'#4a3440':C.SHADE,0);
  for(let i=0;i<n;i++)p.box(6+c*i+1,BACK,c-2,EDGE-BACK,(night?['#7d5650','#875f56']:[C.FLOOR,C.FLOOR2])[i%2],0);
  if(top<40){ctx.save();p.on();ctx.beginPath();ctx.rect(!night&&L.garden?6+c*L.garden[0]+16:-6,top,420,BACK-top);ctx.clip();bunting(p,top+16,night);ctx.restore()}
  if(night){sleepers(t,top);ctx.restore();return}
  const hard=[],mark=drag&&drag.far?under():0,sel=pick!=null&&!drag;
  const tall=Object.values(F.who).filter(w=>w.kind!=='baby'&&w.kind!=='dog').map(w=>X(w.at)),room0=205-top;if(room0>75){const big=Math.min(1.7,Math.max(1,room0/150)),m=tall.reduce((a,b)=>a+b,0)/(tall.length||1),wx=!tall.length?195:m>195?150:240;A.windowp(at(wx,top<40?top+Math.max(150,room0*.52):top+room0*.52,big))}
  for(const i in F.who){const w=F.who[i];if(w.kind==='sleeper'||w.kind==='awake'){const h=(EDGE-BACK)/4;for(let q=Math.max(1,w.at-2);q<=Math.min(n,w.at+2);q++){hard.push(q);for(let k=0;k<8;k++)p.box(X(q)-c/2+1+k%2*(c/2-1),BACK+(k>>1)*h,c/2-1,h,(k+(k>>1))%2?'#b9b6b1':C.WALL,0)}}}   // hard tiles: where he can hear
  for(const q of L.garden||[])A.yard(p,6+c*q,top);
  const no0=q=>(L.sofas||[]).includes(q)||F.cloths.includes(q);
  if(sel)for(let q=1;q<=n;q++)if(!no0(q)){p.on();ctx.globalAlpha=.55;p.dot(X(q),EDGE-9,5,hard.includes(q)?C.SHADE:C.CREAM);ctx.globalAlpha=1}
  if(mark){const x=X(mark)-c/2+1;if(no0(mark)){p.box(x,BACK,c-2,EDGE-BACK,'#a8694a',0)}else{p.box(x,BACK,c-2,EDGE-BACK,C.CREAM,0);p.box(x+4,BACK+4,c-10,EDGE-BACK-8,'#f3c998',0)}}
  if(L.cot)A.cot(at(X(L.cot),BASE+4));for(const q of L.sofas||[])A.sofa(at(X(q),BASE+8));
  const T=clock();F.fx=F.fx.filter(f=>anim&&T-f.at<({fly:.38,clang:.6,ring:.85}[f.k]||.3));
  for(const f of F.fx)if(f.k==='clang'){const u=Math.min(1,(T-f.at)/.1);A.clang(at(X(f.p)+(f.p<n?20:-24),EDGE-20),.6+.5*u)}
    else if(f.k==='ring')[0,1,2].forEach(j=>{const u=calm.matches?(j+1)/3:(T-f.at-j*.14)/.5;if(u>0&&u<=1)p.ring(X(f.p)+(f.p<n?20:-24),EDGE-20,2.05*c*u,4.5-2.5*u,C.NAVY)})   // two places far, the same as he hears
  const spots=rest(F),ease=fixed!=null?1:Math.min(1,(now()-last)*11),ord={adult:0,sleeper:0,awake:0,dog:1,baby:2};
  const all=Object.values(F.who);for(const w of all){w.ox+=(w.tx-w.ox)*ease;w.oy+=(w.ty-w.oy)*ease;w.k+=(w.tk-w.k)*ease}
  all.sort((a,b)=>(a.ty>30)-(b.ty>30)||ord[a.kind]-ord[b.kind]||a.ty-b.ty);const arms=c+4,tucked=q=>over==='won'&&q===L.cot;
  for(const w of all){let x=X(w.x)+w.ox,y=BASE+w.oy;const inw=w.at<=n/2?1:-1;
    if(w.kind==='adult'){A.adult(at(x,y),w.id,inw,{got:w.got,arm:arms,both:w.at>1&&w.at<n});continue}
    if(w.kind==='sleeper'||w.kind==='awake'){A.grandpa(at(x+inw*4,y),w.kind==='sleeper',calm.matches?0:t);continue}
    if(w.kind==='dog'){if(w.k>.9){const m=F.eat[w.id]||w.has?60:50;x=w.dir>0?Math.max(40,Math.min(x,W0-m)):Math.max(m,Math.min(x,W0-40))}A.dog(at(x,y,w.k),w.dir,w.has,F.eat[w.id],w.go?w.x*6:null,null,w.lie);continue}
    if(F.cloths.includes(w.at)&&!w.go&&!tucked(w.at))continue;
    const low=w.go||(L.sofas||[]).includes(w.at),v={dir:w.dir,look:w.look,has:w.has,mood:w.mood,lean:0};
    if(!low){if(w.lean)v.lean=w.lean*(calm.matches?1:.85+.25*Math.sin(t*3));else if(drag&&drag.far){const g=(drag.x-o.x)/o.s;v.look=Math.abs(g-x)<16?0:g>x?1:-1}
      if(over==='won'&&!calm.matches){const u=t-wonAt;y-=u<1.4?Math.abs(Math.sin(u*7))*6*(1-u/1.4):0}x=Math.max(33,Math.min(W0-33,x))}
    A.baby(at(x,y),w.id,v,low?w.x*7:null,F.eat[w.id])}
  const lie={};for(const[a,q]of F.loose)(lie[q]=lie[q]||[]).push(a);
  for(const q in lie){if(F.cloths.includes(+q))continue;const ts=lie[q],m=ts.length,busy=!!spots[q],side=+q<n?1:-1;ts.forEach((a,j)=>{let x=X(+q)+(m>1?(j-(m-1)/2)*24:busy?20*side:0),y=busy||m>1?EDGE-17:BASE-((L.sofas||[]).includes(+q)?10:-4);const f=F.fx.find(f=>(f.k==='fall'||f.k==='put')&&f.t===a&&f.p===+q);
      p.dot(x,y+15,16,C.SHADE,3.5);if(f){const u=Math.min(1,(T-f.at)/.22);y-=(f.k==='put'?26:22)*(1-u*u)}A.thing(at(x,y),a)})}
  for(const q of F.cloths){const kid=all.some(w=>w.at===q&&w.kind==='baby'&&!w.go),f=F.fx.find(f=>f.k==='put'&&f.p===q&&f.t==='cloth'),u=f?Math.min(1,(T-f.at)/.22):1;A.lump(at(X(q),(kid?BASE+10:BASE+22)-(1-u)*40),kid?tucked(q)?36:82:lie[q]?35:12,kid?32:28)}
  for(const f of F.fx)if(f.k==='fly'){const u=Math.min(1,(T-f.at)/.36),w=F.who[f.to],d=w.at<=n/2?1:-1,x0=X(f.p)+20,y0=EDGE-17,ph=f.t==='phone',x1=X(w.at)+d*(ph?27:arms-13),y1=BASE-(ph?92:80+24*Math.min(1,w.got.length));A.thing(at(x0+(x1-x0)*u,y0+(y1-y0)*u-Math.sin(u*3.14)*12),f.t)}
  for(const g of L.gates||[]){if((L.garden||[]).includes(g))A.door(at(6+c*g,BASE+8));A.gate(at(6+c*g,BASE+8))}
  if(over==='won'){const u=calm.matches?.6:Math.min(1,(t-wonAt)/1.6);if(u<1||calm.matches)for(const w of all)if(w.kind==='baby')[-1,0,1].forEach(j=>heart(at(X(w.at)+w.ox+j*20,BASE-88-u*36-(j?0:10),(j?.8:1)*Math.min(1,u*5)*(u>.8?(1-u)*5:1)),j?C.GOLD:C.RED))}
  ctx.restore()}
const W0=390,heart=(p,c)=>{p.dot(-3.4,-2,4.4,c);p.dot(3.4,-2,4.4,c);p.poly([[-7.6,-.5],[7.6,-.5],[0,8.5]],c)};
function bunting(p,y,night){const f=u=>[-6+402*u,y+4*46*u*(1-u)*.5],c=night?['#7d3f45','#8f7747','#2b5a5c']:[C.RED,C.GOLD,C.TEAL];p.curve([-6,y],[195,y+46],[396,y],2,night?'#8a90a8':C.CREAM);for(let i=0;i<11;i++){const[a,b]=f((i+.2)/11),[d,e]=f((i+.8)/11);p.poly([[a,b],[d,e],[(a+d)/2,(b+e)/2+24]],c[i%3])}}
function sleepers(t,top){if(calm.matches)t=0;A.o.zz=C.CREAM;{const h=205-top;A.windowp(at(196,top<40?top+Math.max(150,h*.52):Math.max(168,top+36),h>190?1.7:1),true)};A.adult(at(42,BASE),'Mum',1,{sleep:'phone',arm:50});A.grandpa(at(338,BASE),true,t,'lid');
  const br=Math.sin(t*1.6)*.02;A.baby(at(112,BASE+16),'Mia',{dir:1,look:0,has:'bear',mood:'sleep',lean:.1+br});A.baby(at(170,BASE+8),'Ben',{dir:1,look:0,has:'rattle',mood:'sleep',lean:-.12-br});A.dog(at(238,BASE+30),1,null,null,null,'biscuit');A.o.zz=null}
function pocketArt(t){if(mode==='end'||over==='won')return;const bs=[...$('things').children],r=$('pocket').getBoundingClientRect(),n=bs.length,m=r.x+r.width/2,hw=Math.max(66,36*n+16);A.set(ctx,{s:layout.d,x:0,y:0});
  bs.forEach((b,k)=>{if(drag&&drag.far&&drag.k===k||!k&&hint(t)>=0)return;const q=b.getBoundingClientRect(),up=pick===k||(drag&&drag.k===k);const p=at(q.x+q.width/2,q.y+(up?27:37),1.45);if(up)p.dot(0,2,25,'#f2dcb8',23);if(over)ctx.globalAlpha=.45;A.thing(p,b.dataset.t);ctx.globalAlpha=1});
  A.pocket(at(m,r.y+62),hw,r.height-66)}
function carried(t){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(0,layout.top*layout.d,cv.width,cv.height);ctx.clip();carry(t);ctx.restore()}
const hint=t=>{const u=(t-shiftT-2.2)%4.2;return no===0&&mode==='play'&&!touched&&!over&&!anim&&$('panel').hidden&&$('things').children[0]&&t-shiftT>=2.2&&u<=3?u:-1};
function carry(t){A.set(ctx,{s:layout.d,x:0,y:0});const s=Math.max(1,layout.s);
  if(drag&&drag.far){const y=drag.y-LIFT;A.hand(at(drag.x,y,s),drag.x>innerWidth/2?-1:1,Math.max(120,y/s+60));A.thing(at(drag.x,y,s*1.05),drag.t);return}
  const u=hint(t);if(u>=0){const b=$('things').children[0],q=b.getBoundingClientRect(),x0=q.x+q.width/2,y0=q.y+37,x1=layout.x+195*layout.s,y1=layout.y+(BASE-8)*layout.s;let k=calm.matches?1:Math.max(0,Math.min(1,(u-.4)/1.3));k=k*k*(3-2*k);const w=u>1.7&&!calm.matches?Math.sin((u-1.7)*4)*54*layout.s:0;
    const x=x0+(x1-x0)*k+w,y=y0+(y1-y0)*k;ctx.globalAlpha=Math.min(1,(3-u)*4);A.thing(at(x,y,1.45+(s-1.45)*k),b.dataset.t);ctx.globalAlpha=Math.min(1,u*4,(3-u)*4);A.hand(at(x,y,s),1,Math.max(120,y/s+60));ctx.globalAlpha=1}}
function draw(){const t=now(),o=layout;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);A.set(ctx,{s:o.s*o.d,x:o.x*o.d,y:o.y*o.d});room(t);pocketArt(t);carried(t);last=t}
function frame(){try{step();draw()}finally{requestAnimationFrame(frame)}}
addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe($('room'));
window.__baby={levels:V,open,ending,play,undo,finish(){finish();draw()},draw,clock(s){if(anim&&(fixed==null||s==null))anim.last=s==null?performance.now()/1000:s;fixed=s;if(s!=null){step();draw()}},
  state:()=>({no,mode,over,busy:!!anim,quick,S,line:$('line').textContent,pocket:S.pocket,past:past.length,pick,done,dragging:!!drag}),place:p=>({x:layout.x+X(p)*layout.s,y:layout.y+(BASE+10)*layout.s}),LIFT};
if(done>=V.length){open(V.length-1);ending()}else open(done);requestAnimationFrame(frame);
})();
