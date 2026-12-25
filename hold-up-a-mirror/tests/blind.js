// node blind.js out : plays sitting.json (a blind player's tries) on ./play with a real pointer; pictures of every glass, moment and result
const P=require('puppeteer-core'),fs=require('fs');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];let k0=0,bad=0;
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text())});
const shot=async t=>p.screenshot({path:`${O}${String(k0++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:88}),ev=(f,...a)=>p.evaluate(f,...a),tick=s=>ev(s=>TICK(s),s);
const must=(ok,t)=>{if(!ok){bad++;console.log('BAD '+t)}};
const open=async(l,W=390,H=664)=>{await p.setViewport({width:W,height:H,deviceScaleFactor:1});await p.goto('file://'+__dirname+`/play/index.html?test=1&level=${l}`);await tick(.1)};
const px=async q=>ev(q=>{const r=GAME.box();return[r.left+q[0]*GAME.k,r.top+q[1]*GAME.k]},q);
// from where the glass is to the wanted edge: turn by the knob, turn round, drag; like a person, no exact numbers set
const aim=async(E,letgo=true)=>{let L=await ev(()=>({...GAME.L}));let da=((E.a-L.a+270)%180+180)%180-90;
 if(Math.abs(da)>.5){// pull the glass in first, then turn by the knob
  let a=await px([90,70]),z=await px([50,70]);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...z,{steps:4});await p.mouse.up();await tick(.3);L=await ev(()=>({...GAME.L}));
  const q=await ev(()=>GAME.knob()),c=[L.x,L.y],r=Math.hypot(q[0]-c[0],q[1]-c[1]),t0=Math.atan2(q[1]-c[1],q[0]-c[0]);await p.mouse.move(...await px(q));await p.mouse.down();for(let i=1;i<=8;i++){const t=t0+da*Math.PI/180*i/8;await p.mouse.move(...await px([c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)]))}await p.mouse.up();await tick(.3)}
 const keep=await ev(E=>{const h=World.hp(E),g=World.hp(GAME.L);return h[2]*g[2]+h[3]*g[3]>0},E);if(!keep)await p.click('#turn');
 const d=await ev(E=>{const h=World.hp(E),D=World.hpd(h,[GAME.L.x,GAME.L.y]);return[-h[2]*D,-h[3]*D]},E),s=await px([50-d[0]/2,64-d[1]/2]),q=await px([50+d[0]/2,64+d[1]/2]);await p.mouse.move(...s);await p.mouse.down();await p.mouse.move(...q,{steps:6});
 const off=await ev(E=>Math.abs(World.hpd(World.hp(E),[GAME.L.x,GAME.L.y])),E);must(off<1,'the edge does not follow the finger, off by '+off.toFixed(2));if(letgo){await p.mouse.up();await tick(.4)}};
const finish=async(name,moment)=>{const reflected=await ev(()=>JSON.stringify(World.mirror(GAME.things,GAME.L).map(c=>[c.kind,c.path])));await p.click('#press');await tick(.1);if(name==='6 win')await shot(name+' fold');if(name==='10 win 2'){}
 must(reflected===await ev(()=>JSON.stringify(GAME.res.raw.map(c=>[c.kind,c.path]))),name+' print differs from the reflection');
 let i=0;while(await ev(()=>GAME.phase)==='fold'&&i++<30)await tick(.02);if(await ev(()=>GAME.phase)==='moment'){await tick(.55);if(moment)await shot(name+' moment');while(await ev(()=>GAME.phase)==='moment'&&i++<200)await tick(.05)}await tick(name==='10 win 2'?1.5:.6)};
try{const S=JSON.parse(fs.readFileSync(__dirname+'/sitting.json','utf8'));let t=0;for(const T of S.tries){t++;await open(T.level);const nm=`${t}: level ${T.level}`;if(!(T.steps||[]).length){await shot(nm+' first look');continue}let pr=0;
 for(const q of T.steps){if(await ev(()=>GAME.phase!=='aim'&&!!(GAME.res&&(GAME.res.over||GAME.res.judged.ok)))&&T.level<11)break;
  if(q==='press'){pr++;await finish(nm+` press ${pr}`,true);await tick(.5);await shot(nm+` after press ${pr}`);await tick(1.5)}
  else{const box=await ev(()=>{const r=GAME.box();return[r.left,r.top,GAME.k]}),w=q.edge.map((v,i)=>(v-box[i%2])/box[2]),E=await ev((w,k)=>World.edge(...w,k),w,q.keep);await aim(E,false);await tick(.02);await shot(nm+' glass');await p.mouse.up();await tick(.4)}}
 console.log(nm+':',pr?await ev(()=>wish.textContent+' -> '+(line.offsetParent?line.textContent:'one more press')):'not pressed')}}catch(x){console.log('STOPPED '+x.message)}
await b.close()})();
