// node look.js out : stills of ./play in test mode, finger by pointer events
const P=require('puppeteer-core');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text())});let n=0;
const shot=async t=>{await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:85})};
const open=async(s,W=390,H=664)=>{await p.setViewport({width:W,height:H,deviceScaleFactor:1,hasTouch:true,isMobile:true});await p.goto('file://'+__dirname+`/play/index.html?test=1&finger=1&scene=${s}`);
 await p.evaluate(()=>{const cv=document.getElementById('c'),ev=(t,x,y)=>{const [ox,oy,S]=GAME.box();cv.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,cancelable:true,clientX:ox+x*S,clientY:oy+y*S}))};
  window.wait=s=>{for(let i=0;i<Math.round(s*60);i++)TICK(1/60)};let f;
  window.down=i=>{const t=GAME.w.tips[i];f=[t.x,t.y];ev('pointerdown',...f)};window.to=(x,y,s=.45)=>{const a=f.slice(),n=Math.round(s*60);for(let k=1;k<=n;k++){f=[a[0]+(x-a[0])*k/n,a[1]+(y+30-a[1])*k/n];ev('pointermove',...f);TICK(1/60)}};
  window.up=()=>{ev('pointerup',...f);wait(.2)};window.by=(i,dx,dy,s)=>{const t=GAME.w.tips[i];down(i);to(t.x+dx,t.y+dy,s)};window.mv=(i,dx,dy,s)=>{by(i,dx,dy,s);wait(.08);up()};
  window.info=()=>{const w=GAME.w;return w.state+' wob '+w.wob.toFixed(2)+' out '+w.out.toFixed(0)+' strain '+w.strain.toFixed(0)+' flops '+w.flops+' dad '+(w.dad?w.dad.state+' stuck '+w.tips.map(t=>+t.stuck).join(''):'')};
  window.lazy=s=>{const w=GAME.w,h=[-38,-38,106,106];let b=-1,m=-1e9;w.tips.forEach((t,i)=>{if(!t.stuck&&t.y-h[i]>m){m=t.y-h[i];b=i}});by(b,0,-s)}})};
const $=(f,a)=>p.evaluate(f,a),say=async t=>{console.log(t,'|',await $(()=>info()));await shot(t)};
await open('empty',390,844);await $(()=>wait(.6));await say('still 844');
await $(()=>{by(1,14,-160,.6);wait(.12)});await say('long reach at its limit');await $(()=>up());
await open('empty',390,844);await $(()=>{wait(.3);mv(0,85,-10);mv(3,-60,10)});await say('crossed hands and feet');
await open('empty',390,844);await $(()=>{wait(.3);by(1,150,-60,.5);for(let i=0;i<90&&GAME.w.wob<.45;i++)wait(1/60)});await say('wobble .45');await $(()=>wait(.17));await say('wobble later');
await $(()=>{for(let i=0;i<120&&GAME.w.state==='stand';i++)wait(1/60);wait(1/60)});await say('flop 1');for(const [i,s] of [[2,.08],[3,.08],[4,.08],[5,.1],[6,.5],[7,.6],[8,.25]]){await $(s=>wait(s),s);await say('flop '+i)}
await open('empty',390,844);await $(()=>wait(.3));for(let k=0;k<44;k++){if(await $(()=>GAME.w.zipOn))break;await $(()=>{if(GAME.w.state!=='stand')wait(2);lazy(75)});if(k%3===0)await say('crossing move '+(k+1));await $(()=>{wait(.05);up()})}await $(()=>wait(.8));await say('at the zip');
await open('dad');await $(()=>wait(.3));await say('dad 664');
await $(()=>{let k=0;while(GAME.w.chest.y>GAME.w.dad.y+100&&k++<20){lazy(50);up()}});await $(()=>{const w=GAME.w;by(1,0,w.dad.y+20-w.tips[1].y,.5)});await say('reaching for dad');await $(()=>up());await $(()=>wait(.3));await say('dad mumbles');await $(()=>wait(.9));await say('dad rolling');await $(()=>wait(1));await say('hand stuck');await $(()=>{by(0,-10,-60,.4)});await say('pulling while stuck');await $(()=>{up();wait(4)});await say('dad back');
await $(()=>{const w=GAME.w;w.tips.forEach(t=>t.y-=70);wait(.5);by(1,170,-50,.4);for(let i=0;i<200&&w.state==='stand';i++)wait(1/60);wait(.1)});await say('flop on dad');await $(()=>wait(.4));await say('hug starts');await $(()=>wait(1.2));await say('hug');await $(()=>wait(4));await say('morning');
// a real touch through the browser, live clock
await p.goto('file://'+__dirname+'/play/index.html?scene=empty');const c=await p.createCDPSession(),T=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]}),t=await $(()=>{const [ox,oy,S]=GAME.box(),t=GAME.w.tips[1];return[ox+t.x*S,oy+t.y*S]});
await T('touchStart',...t);for(let k=1;k<12;k++){await T('touchMove',t[0],t[1]-k*5);await new Promise(r=>setTimeout(r,20))}console.log('touch: held',await $(()=>GAME.w.held));await T('touchEnd');console.log('touch: after',await $(()=>GAME.w.held+' events '+GAME.w.events.map(e=>e.type)));
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
