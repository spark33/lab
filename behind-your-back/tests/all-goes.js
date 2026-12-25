// Draws every possible go once on the real page. LV="1,2" PART=k/n node all-goes.js -> out/<level>/<mum1-dad4>/NN.jpg + say.txt
const P=require('puppeteer-core'),fs=require('fs'),B=require('./play/engine.js'),V=require('./play/levels.js');
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),jobs=[];let errs=0;
for(const lv of process.env.LV.split(',').map(Number)){const L=V[lv-1],free=L.room.map((x,i)=>x?-1:i).filter(i=>i>=0);
 const go=m=>{jobs.push([lv,m]);if(m.length&&B.play(L,m).why.startsWith('caught'))return;for(let v=0;v<L.visitors.length;v++)if(!m.some(q=>q[0]===v))for(const p of free)if(!m.some(q=>q[1]===p))go([...m,[v,p]])};go([])}
const[k,n]=(process.env.PART||'0/1').split('/').map(Number),mine=jobs.filter((_,i)=>i%n===k),all=mine.length;
await Promise.all([1,2,3,4].map(async()=>{const p=await(await b.createBrowserContext()).newPage();p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message)});
 await p.setViewport({width:390,height:700,deviceScaleFactor:1,hasTouch:true,isMobile:true});await p.goto('file://'+__dirname+'/play/index.html');await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
 while(mine.length){const[lv,m]=mine.shift(),L=V[lv-1],dir='out/'+lv+'/'+(m.map(([v,q])=>L.visitors[v]+(q+1)).join('-')||'start');fs.mkdirSync(dir,{recursive:true});let i=0;const kinds=[],shot=()=>p.screenshot({path:dir+'/'+String(i++).padStart(2,'0')+'.jpg',type:'jpeg',quality:60});
  if(m.length)for(let j=0;j<12;j++){if(!await p.evaluate((lv,m,j)=>__behind.film(lv-1,m,j),lv,m,j))break;kinds.push(await p.evaluate(()=>__behind.state().beat));await shot()}
  await p.evaluate((lv,m)=>{m.length?__behind.film(lv-1,m,'end'):__behind.open(lv-1)},lv,m);await shot();
  fs.writeFileSync(dir+'/say.txt',JSON.stringify(await p.evaluate(()=>{const s=__behind.state();return{line:s.line,over:s.over,at:__behind.levels[s.no].room.map((_,i)=>__behind.place(i))}}).then(s=>({...s,kinds}))))}}));
console.log('goes drawn:',all,'errors',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
