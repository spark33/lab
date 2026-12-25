// node laid.js out : each level from 7 on as it is laid, 390x664 (on ./play)
const P=require('puppeteer-core');(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']}),p=(await b.pages())[0];p.on('pageerror',e=>console.log('PAGE ERROR '+e.message));
await p.setViewport({width:390,height:664});await p.goto('file://'+__dirname+'/play/index.html?e=0');await p.waitForFunction(()=>window.__game);
for(let l=6;l<await p.evaluate(()=>World.LEVELS.length);l++){await p.evaluate(l=>{__game.pause(true);__game.start(l);for(let i=0;i<90;i++)__game.advance(1/60)},l);await p.screenshot({path:`${process.argv[2]}/${String(l).padStart(3,'0')}_level ${l+1}.jpg`,type:'jpeg',quality:85})}await b.close()})();
