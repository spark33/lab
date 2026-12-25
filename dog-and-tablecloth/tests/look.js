// node look.js out : stills of the states a normal win never shows (on ./play)
const P=require('puppeteer-core');(async()=>{const O=process.argv[2]+'/',b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];
p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));await p.setViewport({width:390,height:664,deviceScaleFactor:1});await p.goto('file://'+__dirname+'/play/index.html?e=0');await p.waitForFunction(()=>window.__game);
let n=0;const adv=k=>p.evaluate(k=>{for(let i=0;i<k;i++)__game.advance(1/60);const w=__game.world;return w.state+' '+w.why+' '+w.items.map(i=>`${i.kind} y${i.y.toFixed(0)} on=${i.on} hold=${(i.hold||0).toFixed(2)} strain=${(i.strain||0).toFixed(2)}`).join(' | ')},k);
const shot=async t=>{await p.screenshot({path:`${O}${String(n++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:82})};
const go=async l=>{await p.evaluate(l=>{__game.pause(true);__game.start(l)},l);await adv(50)};
const drag=async(x,y,x2,y2,t,stop=1)=>{await p.mouse.move(x,y);await p.mouse.down();const N=Math.round(t*60);let r;for(let i=1;i<=N*stop;i++){await p.mouse.move(x+(x2-x)*i/N,y+(y2-y)*i/N);r=await adv(1)}return r};
await go(1);console.log('start',await adv(1));for(let k=0;k<2;k++){const r=await drag(150,480,150,650,.2);await p.mouse.up();console.log('yank'+k,await adv(20));await shot('yank '+k)}
await adv(20);await shot('after yanks');
if(await p.evaluate(()=>!document.getElementById('again').hidden)){await p.mouse.click(320,24);await adv(50);await shot('laid again');console.log('again',await adv(1))}
await go(0);for(let k=0;k<7;k++){await drag(195,480,195,650,.12);await p.mouse.up();const r=await adv(8);if(k>2)await shot('roast yank '+k);console.log('roast'+k,r);if(r.startsWith('lost'))break}await adv(40);await shot('why');
await go(4);console.log('candle',await drag(280,480,280,650,.75,.5));await shot('candle strain');await p.mouse.up();await adv(5);await drag(280,480,280,650,.2);await p.mouse.up();console.log('candle2',await adv(15));await shot('candle over');
await go(1);let r;for(let k=0;k<30;k++){await drag(150,480,150,486,.1);await p.mouse.up();r=await adv(1);if(/glass y4[56]/.test(r))break}console.log('edge',r);await shot('glass on the edge');await adv(6);await shot('glass on the edge 2');
await b.close()})().catch(e=>{console.log('SCRIPT ERROR '+e.message);process.exit(1)});
