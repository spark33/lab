// node ending-look.js out : the ending (?level=12) played by three players with pointer events (calm, fast, one that taps and lets go), stills of each beat, seconds to 'won'.
// A plan gives the wanted speed of the finger in world px/s (+ up), or null for a lifted finger.
const P=require('puppeteer-core');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text())});let n=0;
const shot=async t=>{await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:88})};
const open=async(l,W=390,H=664)=>{await p.setViewport({width:W,height:H,deviceScaleFactor:1});await p.goto('file://'+__dirname+`/play/index.html?test=1&level=${l}`);
 await p.evaluate(()=>{window.T=0;window.still=0;window.gap=0;window.run=(plan,until,max)=>{const cv=document.getElementById('c'),S=GAME.box()[2],ev=(t,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,cancelable:true,clientX:innerWidth/2,clientY:y}));
  for(let i=0;i<max*60;i++){const w=GAME.w,s=plan(w);if(s===null){if(window.on){ev('pointerup',fy);window.on=0}}else{if(!window.on){window.fy=innerHeight*.9;ev('pointerdown',fy);window.on=1}fy-=s/60*S*490/600;ev('pointermove',fy)}
   TICK(1/60);T+=1/60;if(until(w))return `T ${T.toFixed(1)} beat ${w.beat} ${w.state} edge ${w.edge.toFixed(0)} v ${w.v.toFixed(0)} tod ${w.tod.st} ${w.tod.y.toFixed(0)} hops ${w.tod.hops} lamps ${w.lit}`}return 'TIMEOUT '+GAME.w.state+' beat '+GAME.w.beat+' edge '+GAME.w.edge.toFixed(0)+' tod '+GAME.w.tod.st}})};
const run=(plan,until,max=30)=>p.evaluate((a,b,m)=>run(new Function('w','return '+a),new Function('w','return '+b),m),plan,until,max);
const say=async(t,r)=>{console.log(t,await r);await shot(t)};
const go=v=>`w.beat===1?(w.clock<2?null:w.edge<330?${v}:0):w.beat===2?(w.tod.st==='hand'||w.tod.st==='walk'||w.tod.st==='back'?(w.edge>70?-${v}:0):w.edge<w.tod.y+2?${v}:0):(Math.floor(T/.7)%2?${v}:-${v})`;
const WAYS={calm:go(120),fast:go(480),tap:"w.clock<1.5||w.beat===2&&w.tod.st!=='wait'?null:T%1.6<.35?420:null"};
for(const k of ['calm','fast','tap']){const q=WAYS[k];await open(12);if(k==='calm'){await run('null','w.clock>.3');await shot('start')}
 await say(k+' 1 offer',run(q,'w.clock>1.6'));await say(k+' 1 castle going',run(q,'w.castle>.45'));await say(k+' 1 cheer',run(q,'w.beat===2&&w.cheer<1.4'));
 await say(k+' 2 walking',run(q,"w.tod.st==='walk'&&w.tod.y<430"));await say(k+' 2 waits',run(q,"w.tod.st==='wait'"));
 if(k!=='calm')await say(k+' 2 hops back',run(q,"w.tod.st==='back'&&w.tod.hop<.5||w.beat===3"));await say(k+' 2 stays',run(q,"w.beat===3&&w.cheer<1.2"));
 await say(k+' 3 waving',run(q,'w.lit>=3&&w.cheer<=0'));console.log(k.toUpperCase(),'WON',await run(q,"w.state==='won'"));await shot(k+' 3 won');await run('null','!document.getElementById("end").hidden',4);await run('null','0',1.5);await say(k+' card',p.evaluate(()=>document.getElementById('msg').textContent+' / '+document.getElementById('next').textContent+' / '+document.getElementById('hint').textContent))}
// nothing done for a while, the water pulled as high as it goes, other screens, the way in from level 11
await open(12);await say('idle, beckons',run('null','w.clock>8'));await say('as high as it goes',run('w.edge<900?300:0','w.t>3.2'));
await open(12);await run(WAYS.calm,"w.tod.st==='wait'");await say('toddler, idle',run('0','w.idle>3.6'));
await open(12,320,568);await say('320 offer',run('null','w.clock>1.6'));await run(WAYS.calm,"w.tod.st==='wait'");await shot('320 waits');await open(12,1000,700);await say('wide',run(WAYS.calm,"w.tod.st==='wait'"));
await open(11);await p.evaluate(()=>{GAME.w.finger(40);GAME.w.state='won'});await p.evaluate(()=>{for(let i=0;i<150;i++)TICK(1/60)});console.log('button on 11:',await p.evaluate(()=>document.getElementById('next').textContent));await p.click('#next').catch(e=>console.log('NO NEXT '+e.message));console.log('->',await p.evaluate(()=>GAME.level+' party '+!!GAME.w.party));
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
