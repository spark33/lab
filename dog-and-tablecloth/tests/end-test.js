// The ending stepped by script (Chrome at 4 sizes, WebKit at one), prods during it, reloads, and stills of before/ and play/ at the same moments. Run by end.sh.
const{webkit,chromium,devices}=require('playwright'),fs=require('fs');let errs=0;
const open=async(b,o,dir,q='?e=0',still=true)=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});if(still)await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('file://'+__dirname+'/'+dir+'/index.html'+q);await p.waitForFunction(()=>window.__game);return p};
const adv=(p,s)=>p.evaluate(s=>{for(let i=0;i<Math.round(s*60);i++)__game.advance(1/60)},s);
(async()=>{const ch=await chromium.launch({channel:'chrome'}),wk=await webkit.launch();
for(const[n,b,w,h]of[['c390',ch,390,664],['c1440',ch,1440,900],['c320',ch,320,568],['w390',wk,390,664]]){const p=await open(b,{viewport:{width:w,height:h},deviceScaleFactor:n==='c1440'?1:2,hasTouch:w<500},'play');await p.evaluate(()=>__game.ending());let t=0;const next=()=>p.isVisible('#next'),ag=()=>p.isVisible('#again');
 for(const T of(n==='c390'?[.5,2,3.2,3.9,4.3,4.9,5.25,5.9,6.1,6.25,6.5,6.7,7.2,8.2]:[2,4.3,6.1,8.2])){await adv(p,T-t);t=T;const S=w/390;
  if(T<8){await p.mouse.move(w/2,h*.72);await p.mouse.down();await p.mouse.move(w/2,h*.9,{steps:4});await adv(p,1/60);await p.mouse.up();t+=1/60;if(await next()||await ag())console.log(n,T,'BUTTON TOO SOON')}
  await p.screenshot({path:`out/end-${n}-${T.toFixed(2)}.png`})}
 console.log(n,'button:',await p.textContent('#next'),await next(),'again:',await ag(),'saved',await p.evaluate(()=>localStorage.tcLevel));
 await p.click('#next');console.log(n,'after Play again:',await p.evaluate(()=>__game.level+' '+__game.world.level.name+' '+document.getElementById('next').textContent+' hidden '+document.getElementById('next').hidden));await p.context().close()}
// reload during and after; one big step; ending from the last Next; resize during
{const p=await open(ch,{viewport:{width:390,height:664}},'play','');await p.evaluate(()=>__game.ending());await adv(p,3);await p.reload();await p.waitForFunction(()=>window.__game);console.log('reload during:',await p.evaluate(()=>__game.world.level.name));
 await p.evaluate(()=>__game.ending());await adv(p,5);await p.setViewportSize({width:768,height:1024});await adv(p,3.5);await p.screenshot({path:'out/end-resized.png'});await p.reload();await p.waitForFunction(()=>window.__game);console.log('reload after:',await p.evaluate(()=>__game.world.level.name));
 await p.evaluate(()=>{__game.ending();for(let i=0;i<20;i++)__game.advance(.5)});console.log('half second steps:',await p.isVisible('#next'));await p.evaluate(()=>{__game.ending();__game.advance(30);__game.advance(1)});console.log('one 30 s step:',await p.isVisible('#next'));await p.context().close()}
// before and after, same moment
for(const[n,b]of[['c',ch],['w',wk]])for(const d of['before','play'])for(const r of[2,3]){const p=await open(b,{viewport:{width:390,height:664},deviceScaleFactor:r},d);
 for(const[m,l,x,pulls,sp]of[['rest',4,195,0,0],['pull',10,150,110,3],['bunch',0,195,300,3],['yank',2,90,30,22]]){await p.evaluate(([l,x,k,sp])=>{__game.start(l);const a=n=>{for(let i=0;i<n;i++)__game.advance(1/60)};a(60);if(k){__game.world.grab(x,480);for(let i=1;i<=k;i++){__game.world.move(x+i*.3,480+Math.min(170,(i%70)*sp));if(i%70===69){__game.world.release();a(3);__game.world.grab(x,480)}a(1)}}},[l,x,pulls,sp]);await p.screenshot({path:`out/still-${n}-${m}-${r}-${d}.png`})}await p.context().close()}
console.log('errors',errs);await ch.close();await wk.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
