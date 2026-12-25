// node ending-look.js out : the last bus (?level=9) driven three ways with pointer events on the lever, stills of each part, and the ways in and out of it.
const P=require('puppeteer-core');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text())});const part=process.argv[4]||'';let n=part*100||0;
const shot=async t=>{await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:85})};
const open=async(l,W=390,H=664)=>{await p.setViewport({width:W,height:H,deviceScaleFactor:1});await p.goto('file://'+__dirname+`/play/index.html?test=1&level=${l}`);
 await p.evaluate(()=>{window.run=(plan,until,max)=>{const cv=document.getElementById('c'),[ox,oy,S]=GAME.box(),ev=(t,q)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,cancelable:true,clientX:ox+(195+q*80)*S,clientY:oy+560*S}));
  if(!window.down){ev('pointerdown',0);window.down=1;window.T=0;window.sway=0}for(let i=0;i<max*60;i++){const w=GAME.w;ev('pointermove',plan(w));TICK(1/60);T+=1/60;if(w.party)sway=Math.max(sway,...w.folk.map(f=>Math.abs(f.ang)));if(until(w))return `t ${T.toFixed(1)} k ${w.k} ${w.phase} ${w.state} v ${w.v.toFixed(0)} left ${w.left.toFixed(0)} orange ${w.bodies[0].x.toFixed(0)} sway ${sway.toFixed(2)}`}return 'TIMEOUT '+GAME.w.state+' '+GAME.w.phase+' v '+GAME.w.v}})};
const run=(plan,until,max=40)=>p.evaluate((a,b,m)=>run(new Function('w','return '+a),new Function('w','return '+b),m),plan,until,max);
const say=async(t,r)=>{console.log(t,await r);await shot(t)};
const WAYS={normal:"w.left>1000?(w.v<330?.7:0):w.v*w.v/2>120*(w.left-60)?-.62:0",never:"1",jabs:"Math.floor(w.t/1.1)%3===2?-1:1"};
const ride=async(name,few)=>{const q=WAYS[name];
 for(let k=0;k<3;k++){await say(`${name} ${k+1} off`,run(q,"w.v>120&&w.a>20"));if(!few)await say(`${name} ${k+1} road`,run(q,"w.left<1500"));await say(`${name} ${k+1} brake`,run(q,"w.a<-90&&(window.B=(window.B||0)+1)>25"));await p.evaluate(()=>{window.B=0});
  if(k<2){console.log('stands',await run(q,"w.phase==='stop'"));if(!few){await say(`${name} ${k+1} walking`,run(q,"w.sc>"+(k?1.2:2.7)));await say(`${name} ${k+1} says`,run(q,"w.sc>4.3"))}await say(`${name} ${k+1} wave`,run(q,"w.phase==='stop'&&w.folk.filter(f=>f.st==='there').length==="+(k?7:3)+"&&w.sc>w.last+.8"));await run('0',"w.phase==='drive'")}}
 const e=await run(q,"w.state==='won'");console.log('rest',e);const m=await run('0','!document.getElementById("end").hidden',5);await say(name+' end',m);console.log(name,'END',await p.evaluate(()=>GAME.w.state+' | '+document.getElementById('msg').textContent+' | '+T.toFixed(1)+' s'))};
if(part!=='2'&&part!=='3'){await open(9);await run('0','w.t>.5');await shot('start');
await ride('normal');await p.click('#next');console.log('button at the end -> level index',await p.evaluate(()=>GAME.level+' '+GAME.w.level.name+' / '+document.getElementById('next').textContent));await run('0','1');await shot('after the button')}
if(process.argv[3]!=='short'&&(!part||part==='2')){await open(9);await ride('never',1)}
if(!part||part==='3'){await open(9);await ride('jabs',1);
await open(9,320,568);await say('320 stop',run(WAYS.normal,"w.phase==='stop'&&w.sc>5.6"));
await open(8);await run('-.5','w.v<100');await p.evaluate(()=>{GAME.w.state='won'});await run('0','!document.getElementById("end").hidden',5);await p.click('#next').catch(e=>console.log('NO NEXT '+e.message));await run('0','w.t>.4');console.log('Next on 8 ->',await p.evaluate(()=>GAME.level+' party '+!!GAME.w.party));await shot('from 8');
await open(1);await run('.5','w.t>1');await shot('level 1 as before')}
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
