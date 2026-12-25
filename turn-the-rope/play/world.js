// You Turn the Rope: the rules. Same file in node and browser. No drawing, no random, no clock.
// pos = degrees travelled since the last slap (0 bottom, 180 top); phi = 360 - pos.
(function(root){
const R={need:6,lives:3,vmax:900,acc:5000,       // the rope follows the finger, at most this quick (deg/s, deg/s2)
 flopV:100,flopLo:140,flopHi:220,flopGrace:.08,  // slower than flopV between these phis for flopGrace s = flop (was 120 with no grace)
 trip:1.3,land:.14,grab:8,sub:.004};             // grab: from rest the rope waits until the finger has moved this many degrees
// mid: something about somebody changes once. at = clean count from which it holds; from clean at-1 the sign shows (one whole turn ahead).
// then: that skipper's habit afterwards. bounce: goes again this long after landing, without looking at the rope (C and d only for the first turn from rest)
// C cue angle (deg before the bottom), d windup s, A air s. Changed from rope-levels.json: see "was"
const LEVELS=[
 {id:1,name:'First go',hint:'Draw circles on the ring',skippers:[{kind:'easy',C:130,d:.2,A:.6}]},
 {id:2,name:'Nerves',skippers:[{kind:'nervous',C:200,d:.1,A:.5}]},
 {id:3,name:'In two minds',skippers:[{kind:'doubter',C:80,d:.12,A:.5,looks:2}]},
 {id:4,name:'Goose',goose:{after:[1,3,5],cross:1.6},skippers:[{kind:'nervous',C:200,d:.1,A:.6}]},
 {id:5,name:'Out of puff',need:7,mid:{at:4,kind:'wind',why:'late',say:"Faster, I'm flying!",early:'Wait, still breathing in!'},
  skippers:[{kind:'puffer',C:200,d:.12,A:.5,tiredA:.07,rest:.55,then:{C:300,d:.25,A:.5,bounce:.12}}]}, // tiredA was .12: a fast whip slipped through it
 {id:6,name:'The show-off',skippers:[{kind:'showoff',C:200,d:.1,A:.4,big:{C:200,d:.75,A:.42}}]}, // was A .5 small and .5 big: creep-then-whip won
 {id:7,name:'A bird!',mid:{at:3,kind:'bird',why:'soon',say:"Slowly! It's on my head!",early:"It's still flying!"},
  skippers:[{kind:'nervous',C:200,d:.1,A:.65,then:{C:200,d:.95,A:.5}},{kind:'dreamer',C:60,d:.18,A:.5}]}, // was A .78 and dreamer d .22: creep-then-whip won
 {id:8,name:'Grandpa and Tom',mid:{at:2,kind:'hands',why:'soon',say:'I jump with Tom now. Give me time!',early:"I haven't got his hand yet!"},
  skippers:[{kind:'stiff',C:230,d:.88,A:.5,then:{C:80,d:.6,A:.65}},{kind:'hopper',C:80,d:.04,A:.26,then:{C:80,d:.6,A:.65}}]},
 {id:9,name:'Grandpa, and her',skippers:[{kind:'stiff',C:80,d:.6,A:.55,soon:'I start later now. Give me time!'},{kind:'doubter',C:80,d:.12,A:.55,looks:2}]}];
for(const l of LEVELS)l.need=l.need||R.need; // 7 on level 5: resting after every turn costs a trip per turn once she bounces, three of them
const wrap=a=>{a%=360;return a>180?a-360:a<=-180?a+360:a},clamp=(x,a,b)=>x<a?a:x>b?b:x;
class W{
 // from = clean turns kept from a lost go: the sign is showing at once
 constructor(l,from){this.level=l;this.state='ready';this.clean=this.from0=from||0;this.freed=false;this.trips=0;this.time=0;this.events=[];this.goose=null;this.mid=null;
  this.f=null;this.tgt=0;this.from=0;this.vf=0;
  this.skippers=l.skippers.map(o=>({kind:o.kind,o,state:'stand',t:0,T:0,h:0,looks:0,tired:0,decided:null,n:0,landed:-9}));
  this.reset();this.gooseWait();if(from)this.midway()}
 get phi(){return clamp(360-this.pos,0,360)}
 // everybody stands again, rope at rest just past the bottom
 reset(){this.pos=.1;this.speed=0;this.held=0;this.slow=0;this.vf=0;
  if(this.f!=null)this.tgt=this.from=this.pos+wrap(this.f-this.pos);
  this.atRest=true;
  for(const s of this.skippers){this.to(s,'stand',0);s.looks=0;s.jumped=false;s.h=0;s.run=0;s.go=false;this.nx(s)}} // n and landed stay: stopping the rope on purpose must not wipe a habit
 nx(s){if(s.o.big)s.next=s.n%2?'big':'small'}
 to(s,state,T){s.state=state;s.t=0;s.T=T}
 gooseWait(){const g=this.level.goose;if(!g)return;const a=g.after;
  // she stands at the side one turn ahead, and stays (also after a trip) until she has been let through
  if(a.includes(this.clean)||a.includes(this.clean+1))this.goose={x:0,state:'waiting'}}
 gooseGo(){const g=this.level.goose;if(this.goose&&g.after.includes(this.clean)){this.goose.state='crossing';this.goose.x=0;this.ev({e:'goose'})}}
 ev(e){this.events.push(e)}
 // tied to the clean count, like the goose: a trip neither takes the change back nor hides the sign
 midway(){const m=this.level.mid;if(!m)return;
  if(this.clean===m.at-1){this.mid={kind:m.kind,state:'sign',t:0};this.ev({e:'sign',kind:m.kind})}
  else if(this.clean===m.at){this.mid={kind:m.kind,state:'on',t:0};for(const s of this.skippers)if(s.o.then)s.decided=null; // the old mark on the ring no longer holds
   this.ev({e:'change',kind:m.kind})}}
 after(s){return this.mid&&this.mid.state==='on'&&s.o.then||null}
 cue(s,i,C,d,A){s.looks=0;s.decided=C;s.jumped=true;s.air=A;this.to(s,'windup',d);this.ev({e:'cue',i})}
 finger(a){
  if(a==null){this.f=null;this.let=true;this.lift=false;return}
  if(this.lift){this.f=a;this.tgt=this.from=this.pos;this.held=0;return} // still the old touch, see w.lift
  if(this.f==null){this.tgt=this.from=this.pos+wrap(a-this.pos);this.vf=0;this.held=0}
  else{const d=wrap(a-this.f);this.tgt+=d;this.held+=d}
  this.f=a}
 step(dt){if(!(dt>0))return;const n=Math.ceil(dt/R.sub-1e-9),h=dt/n,m=(this.tgt-this.from)/n,raw=m/h;this.from=this.tgt-m*n;
  for(let i=0;i<n;i++){this.from=i===n-1?this.tgt:this.from+m;this.sub(h,raw)}
  this.from=this.tgt}
 sub(h,raw){this.time+=h;if(this.mid)this.mid.t+=h;
  if(this.state==='won'||this.state==='lost'){this.bodies(h);return}
  if(this.state==='tripped'){this.wait-=h;this.speed=0;for(const s of this.skippers)s.t+=h;
   if(this.wait<=0){this.state='play';this.reset();this.gooseGo()}return}
  if(this.state==='ready'){if(this.f==null||Math.abs(this.held)<R.grab)return;this.state='play'}
  // rope
  let want,p0=this.pos;
  if(this.f==null&&this.pos>320&&this.speed>150)want=this.speed; // let go just before the bottom: it swings through
  else if(this.f==null){const back=this.pos<180,end=back?.1:356,x=end-this.pos;want=clamp(x*7,-420,420);
   if(Math.abs(x)<3&&!this.atRest&&!this.skippers.some(q=>q.run&&this.after(q)&&this.after(q).bounce)){this.reset();return}}
  else if(this.atRest&&Math.abs(this.held)<R.grab)want=0;
  else{this.vf+=(raw-this.vf)*Math.min(1,h/.03);let e=this.from-this.pos;
   if(e>360){e-=360;this.tgt-=360;this.from-=360}else if(e<-360){e+=360;this.tgt+=360;this.from+=360}
   want=this.vf+Math.sign(e)*Math.min(Math.abs(e)*14,Math.sqrt(1.4*R.acc*Math.abs(e)))}
  want=clamp(want,-R.vmax,R.vmax);this.speed+=clamp(want-this.speed,-R.acc*h,R.acc*h);this.pos+=this.speed*h;
  if(this.pos<.05){this.pos=.05;if(this.speed<0)this.speed=0}
  if(this.pos>12)this.atRest=false;
  const a=360-p0,b=360-this.pos;
  // skippers make up their minds as the rope comes down past their angle
  this.skippers.forEach((s,i)=>{const m=this.after(s),q=m||(s.o.big&&s.n%2?s.o.big:s.o),C=q.C;
   if(m&&m.bounce&&s.run)return; // she is bouncing by herself
   if((s.state==='stand'||s.state==='land')&&a>C&&b<=C){s.looks++;
    if(s.looks>=(s.o.looks||1)){
     s.puffed=!m&&!!s.o.rest&&s.n>0&&this.time-s.landed<s.o.rest; // still true while the sign shows: she is only breathing in
     this.cue(s,i,C,q.d,s.puffed?s.o.tiredA:q.A)}}});
  this.bodies(h);if(this.state!=='play')return;
  if(this.goose&&this.goose.state==='crossing'){this.goose.x=Math.min(1,this.goose.x+h/this.level.goose.cross);
   if(this.goose.x>=1){this.goose=null;this.ev({e:'gooseGone'})}}
  // flop
  if(this.f!=null&&b>R.flopLo&&b<R.flopHi&&Math.abs(this.speed)<R.flopV){this.slow+=h;
   if(this.slow>=R.flopGrace){this.ev({e:'flop'});this.stop();return}}else this.slow=0;
  if(this.pos<359)return; // 359: a finger that stops right at the bottom has brought the rope there
  // the bottom
  this.ev({e:'slap'});
  let i=this.skippers.findIndex(s=>s.state!=='air'),why=null;
  if(i>=0){const s=this.skippers[i];why=s.jumped&&s.state!=='windup'?'late':'soon'}
  else if(this.goose&&this.goose.state==='crossing')why='goose';
  if(why){this.pos=360;this.trip(why,i);return}
  this.clean++;this.let=false;this.pos-=360;this.tgt-=360;this.from-=360;
  for(const s of this.skippers){s.looks=0;s.jumped=false;s.run++;s.go=true}
  this.ev({e:'clean'});
  if(this.clean>=this.level.need){this.state='won';this.speed=0;this.goose=null;this.ev({e:'won'});return}
  this.midway();if(!this.goose)this.gooseWait();this.gooseGo()}
 // the first trip after a change is free, once, unless the finger was lifted during that turn (else resting after every turn beats level 5)
 trip(why,i){const m=this.level.mid,s=this.skippers[i],free=!!m&&!this.freed&&this.mid&&this.mid.state==='on'&&this.clean===m.at&&!this.let,e={e:'trip',why,missed:!!this.missed,free};
  if(free)this.freed=true;else this.trips++;
  if(why==='goose')this.goose=null; // she has had enough and runs off, so one mistake costs one trip
  else{e.i=i;if(this.after(s)&&why===m.why)e.say=m.say;else if(this.mid&&this.mid.state==='sign'&&s.o.then&&why==='late')e.say=m.early;
   else if(why==='soon'&&s.o.soon)e.say=s.o.soon;
   else if(s.o.looks>1&&why==='soon'&&!s.jumped)e.say='That was only one!';
   for(const q of this.skippers)if(q.state!=='air')this.to(q,'caught',R.trip)}
  this.ev(e);
  if(this.trips>=R.lives){this.state='lost';this.speed=0;this.ev({e:'lost'})}else this.stop()}
 stop(){this.state='tripped';this.lift=this.f!=null;this.wait=R.trip;this.speed=0;if(this.goose){this.goose.x=0;this.goose.state='waiting'}
  for(const s of this.skippers)if(s.state!=='caught'){this.to(s,'stand',0);s.h=0}}
 bodies(h){this.skippers.forEach((s,i)=>{s.t+=h;
   if(s.state==='windup'&&s.t>=s.T)this.to(s,'air',s.air);
   else if(s.state==='air'&&s.t>=s.T){const q=this.after(s);
    if(q&&q.bounce&&s.run&&s.jumped&&this.state==='play'){this.to(s,'land',R.land);this.missed=true;this.trip('late',i);this.missed=false;return} // she came down and the rope never came
    this.to(s,'land',R.land);s.n++;s.landed=this.time;this.nx(s)}
   else if(s.state==='land'&&s.t>=s.T){const m=this.after(s);
    if(m&&m.bounce&&s.go&&this.state==='play'){s.go=false;this.cue(s,i,this.phi,m.bounce,m.A)}else this.to(s,'stand',0)}
   const u=s.t/(s.T||1);s.h=s.state==='air'?Math.min(1,s.T/.6)*4*u*(1-u):0;
   if(s.o.rest)s.tired=s.n>0&&!this.after(s)?clamp(1-(this.time-s.landed)/s.o.rest,0,1):0})}
}
const World={R,LEVELS,create:(l,from)=>new W(typeof l==='object'?l:LEVELS[l],from)};
if(typeof module!=='undefined'&&module.exports)module.exports=World;else root.World=World;
})(typeof window!=='undefined'?window:globalThis);
