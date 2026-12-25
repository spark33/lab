// node ending-look.js out : the ending (level 10) drawn and measured in Chrome. See ending-look.sh
const P=require('puppeteer-core');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text())});let n=0;
const shot=async t=>{const c=t.startsWith('1200')&&{clip:{x:328,y:0,width:544,height:800}};await p.screenshot({...c,path:`${O}${String(n++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:85})};
const open=async(l,W=390,H=664)=>{await p.setViewport({width:W,height:H,deviceScaleFactor:1});await p.goto('file://'+__dirname+`/play/index.html?test=1&level=${l}`);
 await p.evaluate(()=>{const cv=document.getElementById('c'),r=cv.getBoundingClientRect(),S=Math.min(r.width/390,r.height/664),ox=(r.width-390*S)/2,oy=(r.height-664*S)*.6;window.fa=0;window.down=false;
  window.ev=(t)=>{const a=fa*Math.PI/180;cv.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,cancelable:true,clientX:r.left+ox+(195-Math.sin(a)*78)*S,clientY:r.top+oy+(548+Math.cos(a)*78)*S}))};
  window.M={pass:0,low:9,who:'',gap:99,gapWho:'',bad:0,join:0};
  // v: number or function of time (deg/s). Measures at every pass and while the rope is within 12 units of the feet
  window.go=(v,until,max)=>{if(!down){down=true;ev('pointerdown')}const w=GAME.w,f=new Function('w','return '+until),V=typeof v==='number'?()=>v:new Function('t','return '+v);
   if(!w.seen){w.seen=true;const rope=w.rope;w.rope=function(h,raw){const c=this.clean;rope.call(this,h,raw);if(this.clean!==c){M.pass++;for(const s of this.bodies)if(s.state!=='wait'&&s.state!=='walk'){if(s.h<M.low){M.low=s.h;M.who=s.kind}if(!(s.h>0)||s.state!=='air')M.bad++}else if(s.state==='walk'&&s.walk>0)M.join++}
     const a=this.pos*Math.PI/180;for(const s of this.bodies)if(s.walk===1){const k=1-Math.pow(Math.abs(2*s.o.u-1),14),x=Math.abs(Math.sin(a)*75*k),y=75-Math.cos(a)*75*k,g=s.h*34-y;if(x<12&&y<40&&g<M.gap){M.gap=g;M.gapWho=s.kind+' at '+this.pos.toFixed(0)}}}}
   for(let i=0;i<max*60;i++){fa+=V(i/60)/60;ev('pointermove');TICK(1/60);if(f(w))return'ok'}return'end'};
  window.up=()=>{ev('pointerup');down=false}})};
const go=(v,u='false',m=20)=>p.evaluate((v,u,m)=>go(v,u,m),v,u,m),wait=s=>p.evaluate(s=>{for(let i=0;i<s*60;i++)TICK(1/60)},s),UP='w.phi<8';
await open(9,320,568);await wait(.3);await shot('level 9 320');
await open(10);await wait(.5);await shot('start');await go(330,'w.clean===1&&w.phi<300');await shot('one runs in');await go(330,'w.clean===3&&'+UP);await shot('half full air');await go(330,'w.all&&'+UP);await shot('full air');
await go(330,'w.phi<348&&w.phi>330');await shot('just past');await go(330,'w.phi<100&&w.phi>80');await shot('rope coming');await go(330,'w.phi<185&&w.phi>170');await go(0,'false',1);await shot('held on top');await go(330,'w.phi<300&&w.phi>280');await p.evaluate(()=>up());await wait(2);await shot('let go rest');
await open(10,320,568);await wait(.3);await shot('320 start');await go(330,'w.all&&'+UP);await shot('320 full air');await go(330,'w.phi<140');await go(330,'w.phi>300&&w.phi<320');await shot('320 full');
await open(10,1200,800);await go(330,'w.clean===4&&w.phi<250');await shot('1200 half');await go(330,'w.all&&'+UP);await shot('1200 full air');
for(const v of [40,200,450,800,1000,"t%2<1?700:60","t%.9<.45?850:-300","300+290*Math.sin(t*7)","t%1.3<.8?600:0"]){await open(10);await go(v,'false',22);console.log('speed '+v,JSON.stringify(await p.evaluate(()=>({...M,low:+M.low.toFixed(2),gap:+M.gap.toFixed(1),all:GAME.w.all,trips:GAME.w.trips}))))}
// Mute, Start over, From the first
await open(10);await go(500,'w.all',12);await p.click('#mute');console.log('mute',await p.evaluate(()=>document.getElementById('mute').textContent));await p.click('#over');console.log('Start over ->',await p.evaluate(()=>GAME.level+' '+GAME.w.clean+' '+document.getElementById('name').textContent+' first hidden '+document.getElementById('first').hidden));
await p.evaluate(()=>{up()});await go(500,'w.all',12);await p.click('#first');console.log('From the first ->',await p.evaluate(()=>GAME.level+' '+document.getElementById('name').textContent+' '+GAME.w.state));
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
