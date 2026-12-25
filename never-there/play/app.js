(function(){
const V=window.LEVELS,N=window.Never,A=window.Art,C=A.C,$=i=>document.getElementById(i),KEY='never-there',calm=matchMedia('(prefers-reduced-motion: reduce)'),WHOLE=[0,12,0,14];
let done=0,sound=false,best=[];try{const s=JSON.parse(localStorage.getItem(KEY))||{};done=Math.min(V.length,s.done|0);sound=!!s.sound;best=Array.isArray(s.best)?s.best:[]}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({done,sound,best}))}catch(e){}};
// mode: aim (dragging edges), run (the print moves), done (at rest), end (contact sheet)
let no=0,L,mode='aim',crop=WHOLE.slice(),seen=crop.slice(),last=null,R=null,whole=null,run=null,drag=null,bump={},toldStop=false,touched=false,hint=0,raf=0,f=0,still=null,sheet=0;
const cv=$('photo'),g=cv.getContext('2d'),stage=$('stage');let W=0,H=0,D=1,u=30,ox=0,oy=0;
const now=()=>performance.now(),ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),say=t=>{if($('line').textContent!==t)$('line').textContent=t};
function layout(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;D=Math.min(3,window.devicePixelRatio||1);cv.width=Math.round(W*D);cv.height=Math.round(H*D);u=Math.min((W-24)/12,(H-20)/14);ox=(W-u*12)/2;oy=(H-u*14)/2;draw()}
// ---------- sound
let ac;function noise(k){if(!sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();const t=ac.currentTime,tone=(a,b,d,v=.12,ty='triangle',w=0)=>{const o=ac.createOscillator(),q=ac.createGain();o.type=ty;o.frequency.setValueAtTime(a,t+w);o.frequency.exponentialRampToValueAtTime(b,t+w+d);q.gain.setValueAtTime(v,t+w);q.gain.exponentialRampToValueAtTime(.001,t+w+d);o.connect(q).connect(ac.destination);o.start(t+w);o.stop(t+w+d)},hiss=(d,v,w=0)=>{const n=ac.sampleRate*d,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),q=ac.createGain();q.gain.value=v;s.buffer=b;s.connect(q).connect(ac.destination);s.start(t+w)};
  ({tick:()=>tone(900,700,.03,.05),stop:()=>tone(150,90,.09,.16),shut:()=>{hiss(.04,.3);hiss(.06,.2,.09)},land:()=>{tone(130,60,.12,.25);hiss(.05,.08)},won:()=>{for(const w of[0,.17,.34])hiss(.07,.16,w);tone(420,640,.16,.08,'triangle',.5)},bitten:()=>{tone(210,90,.14,.2,'sawtooth');tone(240,80,.16,.2,'sawtooth',.18)},missed:()=>tone(300,170,.3,.09)})[k]()}catch(e){}}
// ---------- drawing
const at=(x,y)=>[ox+x*u,oy+(14-y)*u];
function frameOf(cr){const w=cr[1]-cr[0],h=cr[3]-cr[2],b=Math.max(8,Math.min(W,H)*.028),k=Math.min((W-2*b-8)/w,(H-2*b-8)/h);return{u:k,b,x:(W-w*k)/2,y:(H-h*k)/2}}
function drawPrint(z,ff,opt={},jolt=0){const e=frameOf(crop),s={u,b:0,x:ox+crop[0]*u,y:oy+(14-crop[3])*u},m=(a,b)=>a+(b-a)*z;A.print(g,L,R,crop,m(s.x,e.x),m(s.y,e.y)+jolt,m(s.u,e.u),m(s.b,e.b),ff,opt)}
function draw(){if(!L||!W)return;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
  if(mode==='end')return drawSheet();
  if(mode==='run'||mode==='done'){const s=still||{z:1,f:R.frames.length-1,opt:{result:1,lunge:.12,chew:1.57}};return drawPrint(s.z,s.f,s.opt,s.jolt)}
  g.save();g.translate(ox,oy);g.scale(u,u);A.scene(g,L,A.view(L,whole,0),WHOLE);g.restore();
  const[l,r,b,t]=seen,[x0,y0]=at(l,t),[x1,y1]=at(r,b);g.fillStyle='rgba(28,24,20,.66)';g.beginPath();g.rect(ox,oy,12*u,14*u);g.rect(x0,y0,x1-x0,y1-y0);g.fill('evenodd');
  if(last&&last.join()!==crop.join()){const[a,b2]=at(last[0],last[3]),[c,d]=at(last[1],last[2]);for(const q of[[a,b2,c,b2],[c,b2,c,d],[c,d,a,d],[a,d,a,b2]])A.pencil(g,...q,2,q[0]|0,.6)}
  if(drag||stage.contains(document.activeElement)&&document.activeElement.matches('.edge:focus-visible')){g.beginPath();for(let i=1;i<12;i++)if(i>l&&i<r){const x=ox+i*u;g.moveTo(x,y0);g.lineTo(x,y1)}for(let i=1;i<14;i++)if(i>b&&i<t){const y=oy+i*u;const yy=oy+(14-i)*u;g.moveTo(x0,yy);g.lineTo(x1,yy)}g.lineWidth=3;g.strokeStyle='rgba(38,33,29,.16)';g.stroke();g.lineWidth=1.2;g.strokeStyle='rgba(255,255,255,.62)';g.stroke()}
  const k=e=>{const q=bump[e];if(!q)return 0;const p=(now()-q)/260;return p>1?0:Math.sin(p*Math.PI*3)*(1-p)*6},X0=x0+k('l'),X1=x1+k('r'),Y0=y0+k('t'),Y1=y1+k('b'),w=Math.max(3.5,u*.13),on=e=>drag&&drag.e.includes(e)?1.5:1;
  A.pencil(g,X0,Y0,X1,Y0,w*on('t'),1);A.pencil(g,X1,Y0,X1,Y1,w*on('r'),2);A.pencil(g,X1,Y1,X0,Y1,w*on('b'),3);A.pencil(g,X0,Y1,X0,Y0,w*on('l'),4);
  const mx=(X0+X1)/2,my=(Y0+Y1)/2,h=w*2.7,q=u*.55,z=u*.75;A.pencil(g,mx-q,Y0,mx+q,Y0,h,5);A.pencil(g,mx-q,Y1,mx+q,Y1,h,6);A.pencil(g,X0,my-q,X0,my+q,h,7);A.pencil(g,X1,my-q,X1,my+q,h,8);
  for(const[x,y,a,c]of[[X0,Y0,1,1],[X1,Y0,-1,1],[X0,Y1,1,-1],[X1,Y1,-1,-1]]){A.pencil(g,x,y,x+a*z,y,h*.85,9);A.pencil(g,x,y,x,y+c*z,h*.85,10)}
  if(hint){const p=clamp((now()-hint)/1900,0,1),m=ease(clamp((p-.2)/.55,0,1)),y=oy+m*2.4*u,al=Math.min(1,p*6,(1-p)*6);A.pencil(g,x0,y,x1,y,w,12,al*.6);hand(mx+4,y,u*1.5,al)}}
function hand(x,y,s,al){g.save();g.globalAlpha=al;g.translate(x,y);g.scale(s/20,s/20);g.beginPath();g.moveTo(-4,2);g.quadraticCurveTo(0,-4,4,2);g.lineTo(4,14);g.quadraticCurveTo(20,14,20,22);g.lineTo(18,38);g.lineTo(-4,38);g.quadraticCurveTo(-10,30,-15,24);g.quadraticCurveTo(-14,18,-4,24);g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=2.4;g.lineJoin='round';g.strokeStyle='#211d19';g.stroke();g.restore()}
function drawSheet(){const n=V.length,wide=W>H*1.1,cols=wide?5:W>H*.95?4:H/W>1.25?3:4,rows=Math.ceil(n/cols),cw=(W-20)/cols,ch=(H-12)/rows,p=sheet?(now()-sheet)/110:99,s=Math.min(cw,ch);for(let i=0;i<n;i++){if(i>p)break;const c=best[i],row=Math.floor(i/cols),inRow=row===rows-1?n-row*cols:cols,cx=W/2+(i%cols-(inRow-1)/2)*cw,cy=6+row*ch+ch/2;if(!c)continue;const w=c[1]-c[0],h=c[3]-c[2],k=Math.min((cw-14)/w,(ch-14)/h),q=N.play(V[i],c);A.print(g,V[i],q,c,cx-w*k/2,cy-h*k/2,k,3.5,q.frames.length-1,{result:1,chew:sheet?1.57+Math.max(0,p-i)*.9:1.57});
    if(i===n-1){const a=w*k/2+3,b=h*k/2+3;for(const[x,y,X,Y]of[[-a,-b,a,-b],[a,-b,a,b],[a,b,-a,b],[-a,b,-a,-b]])A.pencil(g,cx+x,cy+y,cx+X,cy+Y,3,i+Math.round(x),1)}}}
// ---------- the clock
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
function tick(){raf=0;let more=false;const t=now();
  if(mode==='aim'){for(let i=0;i<4;i++){const d=crop[i]-seen[i];if(Math.abs(d)>.01&&!calm.matches){seen[i]+=d*.45;more=true}else seen[i]=crop[i]}for(const e in bump)if(t-bump[e]<270)more=true;if(hint){if(t-hint>1900)hint=0;more=true}}
  if(mode==='run')more=step(t);if(mode==='end'&&sheet){if(t-sheet>110*(V.length+22))sheet=0;more=true}
  draw();if(more)wake()}
function plan(){const n=R.frames.length-1,ids=Object.keys(R.frames[0]);let m=0;const stop={};for(let i=0;i<n;i++)for(const id of ids){const a=R.frames[i][id],b=R.frames[i+1][id];if(a&&b&&a[2]!==b[2]){m=i+1;stop[id]=[i+1,Math.sign(b[2]-a[2])]}}return{m,stop}}
const beats=()=>{const n=R.frames.length-1;return[...new Set([0,Math.round(n/3),Math.round(n*2/3)])].filter(x=>x<n)};
function shoot(){if(mode!=='aim')return;touched=true;hint=0;drag=null;seen=crop.slice();R=N.play(L,crop);const p=plan();last=crop.slice();mode='run';say('');noise('shut');
  const slow=calm.matches;run={t0:now(),...p,z:slow?0:480,hold:slow?350:110,T:p.m?Math.min(1000,260+p.m*105):150,rest:slow?100:R.outcome==='missed'?200:560,landed:{},slow};if(slow)run.T=Math.max(1,p.m)*170;f=0;
  if(!slow&&$('flash').animate)$('flash').animate([{opacity:.95},{opacity:.95,offset:.2},{opacity:0}],{duration:300,easing:'ease-out'});ui();wake()}
function step(t){const q=run,a=t-q.t0,n=R.frames.length-1,burst=Object.values(R.frames[0]).some(v=>v[6]==='burst'),b=a-q.z-q.hold;
  if(b<0){f=0;still={z:q.z?ease(clamp(a/q.z,0,1)):1,f:0,opt:{}};return true}
  const inv=k=>q.T*Math.pow(k/Math.max(1,q.m),1/1.55);
  if(b<q.T+q.rest){let ff=q.m?q.m*Math.pow(clamp(b/q.T,0,1),1.55):0;if(q.slow)ff=Math.floor(ff+1e-6);f=Math.min(ff,n);const sq={};let jolt=0;if(!q.slow)for(const id in q.stop){const[k,d]=q.stop[id],e=b-inv(k);if(e>=0){if(!q.landed[id]){q.landed[id]=1;noise('land')}if(e<230){const y=Math.sin(e/230*Math.PI);if(!['stone','shelf','branch','post','seesaw'].includes(L.objs[id][0]))sq[id]=-d*y*.17;jolt=Math.max(jolt,y*3.5)*1}}}
    const over=b>=q.T;if(over&&!q.told){q.told=1;noise(R.outcome)}const e=b-q.T;still={z:1,f:over?n:f,jolt:q.stop&&Object.values(q.stop).some(s=>s[1]>0)&&!Object.values(q.stop).some(s=>s[1]<0)?-jolt:jolt,opt:over?{result:1,chew:q.slow?1.57:e/60,lunge:q.slow?.12:.12+.22*Math.sin(clamp(e/200,0,1)*Math.PI),squash:sq}:{squash:sq,burst:burst&&b<90}};return true}
  finish();return false}
function finish(){if(mode!=='run')return;mode='done';still=null;f=R.frames.length-1;if(R.outcome==='won'){best[no]=crop.slice();done=Math.max(done,no+1);save()}ui();draw()}
// ---------- edges
const I={l:0,r:1,b:2,t:3},lim=e=>e==='l'?[0,crop[1]-N.MINW]:e==='r'?[crop[0]+N.MINW,12]:e==='b'?[0,crop[3]-N.MINH]:[crop[2]+N.MINH,14];
function put(e,v){const[a,b]=lim(e),x=clamp(Math.round(v),a,b),i=I[e],inner=e==='l'||e==='b'?v>b+.55:v<a-.55;if(x!==crop[i]){crop[i]=x;noise('tick');if(navigator.vibrate)try{navigator.vibrate(4)}catch(_){}edges()}
  if(inner){if(!(drag&&drag.hit[e])){bump[e]=now();if(drag)drag.hit[e]=1;noise('stop');if(navigator.vibrate)try{navigator.vibrate(25)}catch(_){}if(!toldStop){toldStop=true;say('That’s as small as a photo gets.')}}}else if(drag)drag.hit[e]=0;wake()}
function edges(){const[l,r,b,t]=crop,p={t:at((l+r)/2,t),b:at((l+r)/2,b),l:at(l,(b+t)/2),r:at(r,(b+t)/2)};for(const e in p){const n=$('e-'+e),[a,z]=e==='l'?[0,4]:e==='r'?[8,12]:e==='b'?[0,7]:[7,14];n.style.left=clamp(p[e][0],22,W-22)+'px';n.style.top=clamp(p[e][1],22,H-22)+'px';n.setAttribute('aria-valuemin',a);n.setAttribute('aria-valuemax',z);n.setAttribute('aria-valuenow',crop[I[e]]);const k={l,r:12-r,b,t:14-t}[e];n.setAttribute('aria-valuetext',k?k+(k===1?' square in':' squares in'):'not cropped')}}
function grab(x,y){const[l,r,b,t]=crop,[x0,y0]=at(l,t),[x1,y1]=at(r,b),d={l:Math.abs(x-x0),r:Math.abs(x-x1),t:Math.abs(y-y0),b:Math.abs(y-y1)},h=d.l<d.r?'l':'r',v=d.t<d.b?'t':'b',k=Math.max(26,u*.95);if(d[h]<k&&d[v]<k)return h+v;return d[h]/(1)<d[v]?h:v}
stage.addEventListener('pointerdown',ev=>{if(ev.button)return;ev.preventDefault();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(mode==='run')return finish();if(mode!=='aim'||drag)return;touched=true;hint=0;const r=stage.getBoundingClientRect(),x=ev.clientX-r.left,y=ev.clientY-r.top;drag={id:ev.pointerId,e:grab(x,y),x,y,from:crop.slice(),hit:{}};try{stage.setPointerCapture(ev.pointerId)}catch(e){}if($('line').textContent)say('');wake()});
stage.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.id)return;const r=stage.getBoundingClientRect(),dx=(ev.clientX-r.left-drag.x)/u,dy=(ev.clientY-r.top-drag.y)/u;for(const e of drag.e)put(e,drag.from[I[e]]+(e==='l'||e==='r'?dx:-dy))});
for(const k of['pointerup','pointercancel'])stage.addEventListener(k,ev=>{if(drag&&ev.pointerId===drag.id){drag=null;wake()}});
stage.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('keydown',ev=>{if(!$('panel').hidden){if(ev.key==='Escape')panel(false);return}const a=document.activeElement,edge=a&&a.classList.contains('edge')?a.id[2]:null,m={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[ev.key];
  if(m&&mode==='aim'){ev.preventDefault();touched=true;hint=0;if(!edge){$('e-'+(m[1]?'t':m[0]>0?'l':'r')).focus();wake()}const e=edge||(m[1]?'t':m[0]>0?'l':'r'),q=e==='l'||e==='r'?m[0]:m[1];if(q){const[lo,hi]=lim(e),v=crop[I[e]]+q;put(e,v);if((e==='l'||e==='b')?v===hi+1:v===lo-1){bump[e]=now();noise('stop');if(!toldStop){toldStop=true;say('That’s as small as a photo gets.')}}}}
  else if(ev.key==='Enter'&&(!a||a===document.body||edge)){ev.preventDefault();if(mode==='aim')shoot();else if(mode==='run')finish();else if(mode==='done'&&!ev.repeat)(R.outcome==='won'?next:undo)()}
  else if((ev.key==='z'||ev.key==='Backspace')&&mode==='done')undo()});
for(const e of'trbl')for(const k of['focus','blur'])$('e-'+e).addEventListener(k,wake);
// ---------- words and buttons
function ui(){const end=mode==='end',won=mode==='done'&&R.outcome==='won';stage.className=mode==='aim'?'':'done';$('name').textContent=end?'Fourteen photos, fourteen fish.':no===0?'What you crop out was never there.':L.name;$('goal').textContent=end?'Nobody will ever ask what was left out.':L.words;
  $('shutter').hidden=mode==='done'||end;$('shutter').disabled=mode==='run';$('undo').hidden=mode!=='done';$('undo').className=won?'':'main';$('next').hidden=!(won||end);$('next').className='main';$('next').textContent=end?'From the start':no===V.length-1?'The prints':'Next';
  if(mode==='done')say(R.why);else if(end)say('');$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);cv.setAttribute('aria-label',end?'Your fourteen prints':mode==='aim'?'The whole photo: '+Object.keys(L.objs).join(', '):'Your print')}
function open(i){no=clamp(i|0,0,V.length-1);L=V[no];whole=N.play(L,WHOLE);mode='aim';crop=WHOLE.slice();seen=crop.slice();last=null;R=null;still=null;drag=null;hint=0;sheet=0;f=0;say('');panel(false);ui();layout();edges();if(no===0&&!done&&!touched&&!calm.matches)setTimeout(()=>{if(!touched&&no===0&&mode==='aim'){hint=now();wake()}},700)}
function undo(){if(mode!=='done')return;mode='aim';crop=WHOLE.slice();seen=crop.slice();still=null;say('');ui();layout();edges()}
function next(){if(mode==='end')return open(0);if(no===V.length-1)return ending();open(no+1)}
function ending(){mode='end';sheet=calm.matches?0:now();ui();layout();wake()}
function panel(on){const p=$('panel');if(on){const d=$('dots');d.innerHTML='';V.forEach((lv,i)=>{const e=document.createElement('button');e.type='button';const ok=i<done;e.disabled=i>done;e.className=ok?'done':'';e.setAttribute('aria-label',`Level ${i+1}, ${lv.name}${ok?', solved':i>done?', not open yet':''}`);if(ok&&best[i]){const c=document.createElement('canvas');c.width=c.height=200;const w=best[i][1]-best[i][0],h=best[i][3]-best[i][2],k=184/Math.min(w,h),q=N.play(lv,best[i]);A.print(c.getContext('2d'),lv,q,best[i],100-w*k/2,100-h*k/2,k,0,q.frames.length-1,{result:1,chew:1.57});e.append(c);const b=document.createElement('b');b.textContent=i+1;e.append(b)}else e.textContent=i+1;e.onclick=()=>open(i);d.append(e)})}
  const was=!p.hidden;p.hidden=!on;document.querySelector('main').inert=!!on;$('levels').setAttribute('aria-expanded',!!on);if(on)$('shut').focus();else if(was)$('levels').focus({preventScroll:true})}
$('shutter').onclick=shoot;$('undo').onclick=undo;$('next').onclick=next;$('levels').onclick=()=>{finish();panel(true)};$('shut').onclick=()=>panel(false);$('sound').onclick=()=>{sound=!sound;save();ui();noise('tick')};
let rs=0;new ResizeObserver(()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(()=>{layout();edges()})}).observe(stage);
// ---------- hooks for the tests
function film(i,cr,k){if(no!==i||mode!=='aim')open(i);hint=0;touched=true;crop=cr.slice();seen=crop.slice();last=crop.slice();R=N.play(L,crop);const b=beats();if(k!=='end'&&!(k<b.length)){return false}
  if(k==='end'){mode='done';still=null;f=R.frames.length-1}else{mode='run';run={t0:Infinity};f=b[k];still={z:1,f,opt:{}}}if(k!=='end')say('');ui();draw();return true}
// one picture of a whole press, for all-goes: the beats small, the end big
function strip(i,cr){const lv=V[i];const keep=[no,L,R];R=N.play(lv,cr);const b=beats(),r=R;[no,L,R]=keep;const c=document.createElement('canvas'),q=c.getContext('2d'),s=190,B=330;c.width=b.length*s+B;c.height=B;q.fillStyle='#f3b61f';q.fillRect(0,0,c.width,B);const w=cr[1]-cr[0],h=cr[3]-cr[2],pr=(x,z,ff,o)=>{const k=Math.min((z-20)/w,(z-20)/h);A.print(q,lv,r,cr,x+(z-w*k)/2,(B-h*k)/2,k,z>200?7:4,ff,o)};b.forEach((x,j)=>pr(j*s,s,x,{}));pr(b.length*s,B,r.frames.length-1,{result:1,chew:1.57,lunge:.12});return{img:c.toDataURL('image/jpeg',.6),line:r.why,outcome:r.outcome}}
window.__never={levels:V,open,crop:c=>{if(mode!=='aim')open(no);hint=0;touched=true;crop=c.slice();seen=crop.slice();edges();draw()},film,strip,ending,finish,geo:()=>{const r=stage.getBoundingClientRect();return{x:r.left+ox,y:r.top+oy,u}},state:()=>{const b=R?beats():[];return{no,mode,crop:crop.slice(),line:$('line').textContent,outcome:mode==='done'?R.outcome:'',beat:mode==='done'?'end':b.filter(x=>x<=f).length-1,beats:b.length,done}}};
open(Math.min(done,V.length-1));
})();
