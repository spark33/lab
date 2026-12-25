(function(){
const V=window.LEVELS,B=window.Behind,A=window.Art,C=A.C,$=i=>document.getElementById(i),KEY='behind-your-back',calm=matchMedia('(prefers-reduced-motion: reduce)');
let done=0,sound=false;try{const s=JSON.parse(localStorage.getItem(KEY))||{};done=Math.min(V.length,s.done|0);sound=!!s.sound}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({done,sound}))}catch(e){}};
let no=0,L,G,seq=[],res=null,over=null,mode='play',beats=[],bi=-1,timer=0,cur=null,drag=null,pick=null,hot=null,touched=false,hintT=0,hold=false;
// ---------- words
const NAME={mum:'Mum',dad:'Dad',granny:'Granny',boy:'the boy',sister:'the sister',bday:'the birthday girl',dog:'the dog'},TAG={mum:'Mum',dad:'Dad',granny:'Granny',boy:'Boy',sister:'Sister',bday:'Birthday girl',dog:'Dog'},up=s=>s[0].toUpperCase()+s.slice(1),nm=w=>NAME[w];
function tell(){const t=told();return L.visitors.length===1?up(t.replace('Everybody is in. ','')):t}
function told(){const evs=res.events.flat(),c=evs.filter(e=>e[0]==='caught'),g=L.goal;
  if(over==='won')return L.won_words||(c.length?`${up(nm(c[0][2]))} saw. ${up(nm(c[0][1]))} is caught.`:'Nobody saw a thing.');
  if(c.length){const[,a,b,h]=c[0],it=b==='bday'?'her present':'the biscuit';return('catch'in g&&a!==g.catch)?`${up(nm(b))} caught ${nm(a)} instead.`:`${up(nm(b))} saw ${it} ${h==='mirror'?'in the mirror':h==='open'?'at the door':'from behind'}.`}
  if('catch'in g&&L.room.includes(g.catch+'+present'))return'Everybody is in. She never saw her present.';if('catch'in g)return`Everybody is in. Nobody caught ${nm(g.catch)}.`;
  if(evs.some(e=>e[0]==='eat'))return'The dog ate the biscuit.';
  const h=res.end.find(x=>x&&x[1]==='biscuit');if(g.has==='dog')return h?`Everybody is in. ${up(nm(h[0]))} still has it.`:'The dog got nothing.';
  return h?`Everybody is in. ${up(nm(h[0]))} ${L.room.includes(h[0]+'+biscuit')?'still ':''}has the biscuit.`:'Nobody has the biscuit.'}
// ---------- what happens, as a row of pictures
function rest(){const R=B.play(Object.assign({},L,{visitors:[]}),[]).frames[0].room;return R.map(c=>c&&{who:c.who,face:0,thing:c.thing,hold:c.thing?'front':null,mood:'calm',paper:(c.who==='mum'||c.who==='dad')&&!c.thing})}
function film(sq){if(!sq.length)return[{kind:'start',figs:rest(),ms:0}];
  const r=B.play(L,sq),fs=r.frames,st=fs.map((f,i)=>f.kind==='arrive'?i:-1).filter(i=>i>=0),mine=fs.slice(st[st.length-1]),p=sq[sq.length-1][1],out=[],mood={},before=sq.length>1?null:rest();
  const figs=(f,m={})=>f.room.map((c,i)=>{if(!c)return null;const o={who:c.who,face:c.faces||0,thing:c.thing,hold:c.thing?(c.hidden?'behind':'front'):null,mood:mood[i]||'calm'};return Object.assign(o,m[i])});
  const settle=F=>{const v=F[p];if(v&&!v.face&&v.mood==='calm'){let b=0,q=99;F.forEach((o,i)=>{if(o&&i!==p&&o.hold==='front'&&o.face===Math.sign(p-i)&&Math.abs(i-p)<q&&!F.slice(Math.min(i,p)+1,Math.max(i,p)).some(Boolean)){q=Math.abs(i-p);b=Math.sign(i-p)}});if(b){v.look=b;if(B.KIDS.includes(v.who)||v.who==='dog')v.mood='stare'}}return F};
  const wide=f=>Object.fromEntries(f.room.map((c,i)=>[i,i!==p?{mood:'wide'}:{}]));
  for(const f of mine){const k=f.kind;
    if(k==='arrive')out.push({kind:k,figs:before?figs(f).map((o,i)=>o&&i!==p?before[i]:o):figs(f),ms:150,land:p,snd:'door'});
    else if(k==='turn')out.push({kind:k,figs:figs(f,wide(f)),ms:270,hop:1,snd:'turn'});
    else if(k==='hide')out.push({kind:k,figs:figs(f,wide(f)),ms:430,snd:'hide'});
    else if(k==='take'){const d=f.to-f.frm;mood[f.frm]='robbed';delete mood[f.to];out.push({kind:'grab',figs:figs(f,{[f.to]:{hold:'grab',mood:'calm'},[f.frm]:{mood:'robbed'}}),ms:300,jab:f.to,d:-d,snd:'take'});out.push({kind:k,figs:figs(f),ms:340,snd:'hide'})}
    else if(k==='eat'){mood[f.frm]='robbed';out.push({kind:'bite',figs:figs(f,{[f.to]:{hold:'grab',thing:'biscuit'},[f.frm]:{mood:'robbed'}}),ms:330,jab:f.to,d:f.frm-f.to,snd:'take'});mood[f.to]='lick';out.push({kind:k,figs:figs(f),ms:360,snd:'eat'})}
    else if(k==='seen_harmless'){if(f.room[f.by].who!=='granny')continue;mood[f.by]='wink';out.push({kind:'wink',figs:figs(f),ms:480,snd:'wink'})}
    else if(k==='caught'){const last=out[out.length-1],glare=(last.glare||[]).concat(f.mirror?[[f.holder,f.by]]:[]);mood[f.holder]='caught';mood[f.by]=f.room[f.by].who==='bday'?'stare':'cross';out.push({kind:k,figs:figs(f,{[f.by]:{face:f.holder>f.by?1:-1}}),ms:800,jab:f.by,d:f.holder>f.by?1:-1,glare,snd:'caught'})}}
  const op=r.events[r.events.length-1].find(e=>e[0]==='caught'&&e[3]==='open');if(op){const f=mine[mine.length-1];mood[p]='caught';f.room.forEach((c,i)=>{if(c&&c.who===op[2])mood[i]='cross'});out.push({kind:'caught',figs:figs(f),ms:800,snd:'caught'})}
  const e=out[out.length-1];if(e.kind!=='caught'){const f=mine[mine.length-1];out.push({kind:'rest',figs:settle(figs(f)),ms:0})}
  return out}
// ---------- drawing
const goal=()=>{const t=mode==='end'?'Nobody has seen anything.':L.goal_words;$('say').textContent=t;$('say').className=t.length>52?'long':''};
function layout(){goal();const r=$('room').getBoundingClientRect();G=A.geo(L,r.width,r.height);G.left=r.left;G.top=r.top;$('plate').setAttribute('viewBox',`0 0 ${r.width} ${r.height}`)}
const free=()=>L.room.map((s,i)=>s||seq.some(q=>q[1]===i)?-1:i).filter(i=>i>=0),waiting=()=>L.visitors.map((v,i)=>i).filter(i=>!seq.some(q=>q[0]===i));
function draw(b=cur){cur=b;const on=mode==='play'&&!over&&(drag&&drag.moved||pick!==null);let s=A.room(L,G)+A.spots(L,G,free(),on,hot);
  const order=b.figs.map((o,i)=>i).filter(i=>b.figs[i]).sort((x,y)=>pri(b.figs[x])-pri(b.figs[y]));
  for(const i of order){const o=b.figs[i];s+=A.fig(o,G.x(i),G.base,G.k,b.fresh?(b.land===i?'land':b.hop&&i!==b.land?'hop':b.jab===i?'jab':''):'')}
  for(const[h,y]of b.glare||[])s+=A.glare(L,G,h,y,b.figs[h].who,b.figs[y].who,b.figs[h].thing);$('plate').innerHTML=s;b.fresh=false}
const pri=o=>o.hold==='grab'?3:o.hold==='behind'?2:o.mood==='cross'?1:0;
function places(){const f=free(),box=$('places');box.innerHTML='';if(over||mode!=='play')return;for(const i of f){const e=document.createElement('button'),w=Math.max(44,G.c),x=Math.max(0,Math.min(G.w-w,G.x(i)-w/2));e.type='button';e.dataset.p=i;e.style.cssText=`left:${x}px;width:${w}px`;e.setAttribute('aria-label','Place '+(i+1)+', empty');box.append(e)}}
function door(){const box=$('door');box.innerHTML='';const big=Math.max(...L.visitors.map(v=>A.tall[v.split('+')[0]]))+16;
  if(over||mode==='end'||!waiting().length){box.className='shut';box.innerHTML=`<svg viewBox="-46 -172 92 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M-44 0V-170H44V0Z" fill="${C.ink}"/><path d="M-38 0V-164H38V0Z" fill="${C.wall}"/><path d="M-26 -92V-150H26V-92ZM-26 -16V-76H26V-16Z" fill="${C.dark}"/><circle cx="30" cy="-84" r="4.5" fill="${C.paper}"/></svg>`;return}box.className='';for(const i of waiting()){const w=L.visitors[i].split('+'),e=document.createElement('button');e.type='button';e.dataset.v=i;e.setAttribute('aria-label',TAG[w[0]]+' at the door');if(pick===i)e.className='pick';
    e.innerHTML=`<svg viewBox="-46 ${-big} 92 ${big}" preserveAspectRatio="xMidYMax meet"><path class="leaf" d="M-40 0V${-big+2}H40V0Z" fill="${C.wall}"/><path d="M-40 -2H40" stroke="${C.ink}" stroke-width="4"/>${A.fig({who:w[0],face:0,thing:w[1],mood:'calm'},0,-3,1)}</svg><span>${TAG[w[0]]}</span>`;box.append(e)}}
const say=t=>{$('line').textContent=t};
const idleLine=()=>{const w=waiting();return pick!==null?'Now tap an empty place.':seq.length?(w.length===1?'One more at the door.':(['','','Two','Three','Four'][w.length]||w.length)+' more at the door.'):no===0?'Somebody at the door. Let her in.':w.length===1?'Somebody at the door.':(['','','Two','Three','Four','Five'][w.length]||w.length)+' at the door, in any order.'};
function ui(){places();door();const n=$('next');n.hidden=!(over==='won'||mode==='end')||busy();n.textContent=mode==='end'?'From the start':no===V.length-1?'The end':'Next';$('undo').disabled=!seq.length||mode==='end';$('again').disabled=!seq.length||mode==='end';
  $('undo').className=$('again').className=over==='miss'&&!busy()?'call':'';if(!busy())say(mode==='end'?'Six biscuits, and one dog who knows.':over?tell():idleLine());$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound)}
// ---------- running it
const busy=()=>bi>=0;
function show(){const b=beats[bi];b.fresh=!calm.matches;draw(b);noise(b.snd);if(hold)return;clearTimeout(timer);timer=setTimeout(step,b.ms)}
function step(){if(bi<0)return;if(++bi>=beats.length){bi=-1;end();return}show()}
function end(){clearTimeout(timer);bi=-1;cur=beats[beats.length-1];cur.fresh=false;draw(cur);if(over==='won'){done=Math.max(done,no+1);save();noise('win')}ui();hintLater()}
function finish(){if(busy()){hold=false;end()}}
function let_in(v,p){finish();if(over||mode!=='play'||!waiting().includes(v)||!free().includes(p))return false;touched=true;pick=null;hot=null;seq=[...seq,[v,p]];judge();beats=film(seq);bi=0;say('');ui();show();return true}
function judge(){res=B.play(L,seq);const caught=res.why.startsWith('caught');over=caught||seq.length===L.visitors.length?(res.outcome==='win'?'won':'miss'):null}
function to(sq){clearTimeout(timer);bi=-1;hold=false;seq=sq;pick=null;hot=null;drag=null;judge();if(!seq.length)over=null;const f=film(seq);draw(f[f.length-1]);ui();hintLater()}
function open(n){mode='play';no=n;L=V[n];touched=false;$('panel').hidden=true;$('levels').setAttribute('aria-expanded',false);layout();to([])}
function ending(){mode='end';L={room:['','','','','','',''],pad:.45,visitors:[],goal:{safe:1},mirror:null};seq=[];over=null;bi=-1;pick=null;layout();const w=['mum','boy','dad','sister','granny','bday','dog'];draw({figs:w.map(x=>x==='dog'?{who:x,face:0,mood:'calm',look:-1}:{who:x,face:1,thing:'biscuit',hold:'behind',mood:x==='granny'?'wink':'calm'})});ui()}
// ---------- hand hint, first level only
function hintLater(){clearTimeout(hintT);$('hand').classList.remove('go');if(no||touched||mode!=='play'||done)return;hintT=setTimeout(()=>{const b=document.querySelector('#door button');if(!b||touched||busy()||!$('panel').hidden)return;const r=b.getBoundingClientRect(),h=$('hand'),x=r.left+r.width/2-10,y=r.top+r.height*.4;h.style.left=x+'px';h.style.top=y+'px';h.style.setProperty('--dx',(G.left+G.w*.5-10-x)+'px');h.style.setProperty('--dy',(G.top+G.base-46-y)+'px');h.classList.add('go')},3500)}
// ---------- fingers
const at=(x,y)=>{if(y<G.top-20||y>G.top+G.h+4||x<G.left-10||x>G.left+G.w+10)return null;let b=null,d=G.c*.75;for(const i of free()){const q=Math.abs(G.left+G.x(i)-x);if(q<d){d=q;b=i}}return b},LIFT=34;
function watch(x,y){document.querySelectorAll('#plate .fig').forEach(f=>{const m=f.getScreenCTM(),dx=(x-m.e)*+f.dataset.f,dy=y-(m.f-70*G.k),l=Math.hypot(dx,dy)||1;f.querySelectorAll('.pu').forEach(p=>p.setAttribute('transform',`translate(${(dx/l*2.6).toFixed(1)} ${(dy/l*3).toFixed(1)})`))})}
document.addEventListener('pointerdown',e=>{if(e.button)return;$('hand').classList.remove('go');const b=e.target.closest('#door button');if(busy()&&e.target.closest('#room'))e.preventDefault();if(!b||over)return;finish();const v=+b.dataset.v;touched=true;clearTimeout(hintT);drag={v,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;finish();drag.moved=true;pick=null;const w=L.visitors[drag.v].split('+');$('ghost').innerHTML=A.fig({who:w[0],face:0,thing:w[1],mood:'calm'},0,0,G.k);const b=document.querySelector(`#door button[data-v="${drag.v}"]`);if(b)b.classList.add('gone');hot=null;draw()}
  const x=e.clientX,y=e.clientY-LIFT;$('ghost').style.transform=`translate(${x}px,${y+40*G.k}px)`;const h=at(x,y);if(h!==hot){hot=h;draw()}watch(x,y)});
const drop=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;$('ghost').innerHTML='';const p=hot;hot=null;if(d.moved){skipClick=performance.now();if(e.type==='pointerup'&&p!==null&&let_in(d.v,p))return;draw();ui();if(e.type==='pointerup')say('Let go over an empty place.')}};let skipClick=-1e9;
document.addEventListener('pointerup',drop);document.addEventListener('pointercancel',drop);
$('door').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||performance.now()-skipClick<30)return;finish();if(over)return;const v=+b.dataset.v;pick=pick===v?null:v;touched=true;draw();ui();if(e.detail===0&&pick!==null){const q=document.querySelector('#places button');q&&q.focus()}});
$('room').addEventListener('click',e=>{if(performance.now()-skipClick<30)return;const b=e.target.closest('#places button');if(b&&pick!==null){let_in(pick,+b.dataset.p);return}if(busy()){hold=false;step();return}if(b&&!over){const w=waiting();if(e.detail===0&&w.length===1){let_in(w[0],+b.dataset.p);return}say('Pick somebody at the door first.')}});
$('undo').onclick=()=>{if(seq.length)to(seq.slice(0,-1))};$('again').onclick=()=>to([]);$('next').onclick=()=>{if(mode==='end')open(0);else if(no===V.length-1)ending();else open(no+1)};
const panel=v=>{finish();$('panel').hidden=!v;$('levels').setAttribute('aria-expanded',v);if(v){$('dots').innerHTML='';V.forEach((l,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i+1;b.disabled=i>done;b.setAttribute('aria-label',`Level ${i+1}, ${l.name}`);if(i===no&&mode==='play')b.className='now';b.onclick=()=>open(i);$('dots').append(b)});$('shut').focus({preventScroll:true})}else $('levels').focus({preventScroll:true})};
$('levels').onclick=()=>panel(true);$('shut').onclick=()=>panel(false);$('sound').onclick=()=>{sound=!sound;save();if(sound)noise('door');ui()};
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Escape'){if(!$('panel').hidden)panel(false);else if(pick!==null){pick=null;draw();ui()}return}if(!$('panel').hidden)return;if(e.key==='u'||e.key==='z'){$('undo').click();return}if(e.key==='r'){$('again').click();return}
  const d={ArrowRight:1,ArrowLeft:-1,ArrowUp:'up',ArrowDown:'down'}[e.key];if(!d)return;e.preventDefault();const a=document.activeElement;if(d==='up'||d==='down'){const q=document.querySelector(d==='up'?'#places button':'#door button');q&&q.focus();return}const box=a.closest&&a.closest('#places,#door')||$('door'),l=[...box.querySelectorAll('button')];if(l.length)l[(l.indexOf(a)+d+l.length)%l.length].focus()});
// a finger's tap counts when it lifts: a browser swallows the click when a tap follows a drag closely
let tapAt=null,tapped=-1e9;document.addEventListener('pointerdown',e=>{tapAt=e.pointerType==='touch'?{x:e.clientX,y:e.clientY,b:e.target.closest('button')||e.target}:null});
document.addEventListener('pointerup',e=>{const t=tapAt;tapAt=null;if(!t||!t.b.isConnected||t.b.disabled||Math.hypot(e.clientX-t.x,e.clientY-t.y)>8)return;tapped=performance.now();t.b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}))});
document.addEventListener('click',e=>{if(e.isTrusted&&e.detail&&performance.now()-tapped<400){e.stopPropagation();e.preventDefault()}},true);
// ---------- sound
let ac;function noise(k){if(!sound||!k)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();const t=ac.currentTime,n=(f,g,d,at=0,ty='triangle',v=.16)=>{const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(g,t+at+d);a.gain.setValueAtTime(v,t+at);a.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(a).connect(ac.destination);o.start(t+at);o.stop(t+at+d)};
  ({door:()=>{n(130,55,.1,0,'triangle',.4);n(95,50,.12,.09,'triangle',.4)},turn:()=>{n(420,900,.07);n(300,640,.07,.02)},hide:()=>n(500,190,.12),take:()=>n(700,1250,.07),eat:()=>[0,.1,.2].forEach(a=>n(210,90,.06,a,'square',.07)),wink:()=>n(1200,1700,.09),caught:()=>{n(220,215,.16,0,'square',.07);n(165,160,.32,.17,'square',.07)},win:()=>{n(440,440,.12,.1);n(660,660,.26,.23)}}[k])()}catch(e){}}
addEventListener('resize',()=>{if(mode==='end'){ending();return}layout();draw();places();door();hintLater()});
$('hand').innerHTML=A.hand;
window.__behind={LIFT,levels:V,state:()=>({no,mode,seq,over,busy:busy(),beat:bi>=0?beats[bi].kind:null,line:$('line').textContent,done,pick,end:res&&res.end}),open,finish,play:let_in,ending,place:i=>({x:G.left+G.x(i),y:G.top+G.base-60*G.k}),
  film(n,sq,kind){open(n);sq.slice(0,-1).forEach(q=>{let_in(...q);finish()});hold=true;let_in(...sq[sq.length-1]);if(kind==='end'){finish();return true}bi=typeof kind==='number'?(kind<beats.length?kind:-1):beats.findIndex(b=>b.kind===kind);if(bi<0){bi=0;finish();return false}show();return true},kinds(n,sq){L=V[n];return film(sq).map(b=>b.kind)}};
if(done>=V.length)done>0&&open(0);else open(done);
})();
