// a short check in Safari's engine (WebKit): draw, drag the top edge, shutter, next, ending. Run by wk-ship.sh.
const{webkit,devices}=require('playwright'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await webkit.launch(),c=await b.newContext({...devices['iPhone 13']}),p=await c.newPage();let errs=0;p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
await p.goto('file://'+__dirname+'/play/index.html');await wait(1200);await p.screenshot({path:'out/wk-open.png'});
for(const[i,q]of[[0,[0,12,0,10]],[7,[0,12,3,12]],[13,[1,12,2,13]]]){await p.evaluate(i=>__never.open(i),i);await wait(200);await p.evaluate(q=>__never.crop(q),q);await wait(300);await p.screenshot({path:'out/wk-'+i+'a.png'});const s=await p.evaluate(()=>__never.state());console.log(i+1,JSON.stringify(s).slice(0,160));await p.evaluate(([i,q])=>__never.film(i,q,'end'),[i,q]);await wait(200);await p.screenshot({path:'out/wk-'+i+'.png'});console.log('  end',JSON.stringify(await p.evaluate(()=>__never.state())).slice(0,160))}
console.log('errors',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
