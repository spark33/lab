// node blind.js out : plays sitting.json (a player's tries) on ./play with a real pointer. Also the shared hands for look.js and wk-test.js
const hands=(p,O,log=console.log)=>{let k0=0;const H={bad:0,done:[]};
H.must=(ok,t)=>{if(!ok){H.bad++;log('BAD '+t)}return ok};
H.shot=async t=>p.screenshot({path:`${O}${String(k0++).padStart(3,'0')}_${t}.jpg`,type:'jpeg',quality:88});
H.ev=(f,a)=>p.evaluate(f,a);H.tick=s=>p.evaluate(s=>TICK(s),s);
H.st=()=>p.evaluate(()=>({n:GAME.n,phase:GAME.phase,who:GAME.who||null,place:GAME.place||null}));
H.box=()=>p.evaluate(()=>{const r=GAME.box(),x=r.left??r.x,y=r.top??r.y,w=r.width??r.w,h=r.height??r.h;return{x,y,w,h,k:w/200}});
H.px=async(x,y)=>{const b=await H.box();return[b.x+x*b.k,b.y+y*b.k]};
H.pic=n=>p.evaluate(n=>{const q=PICS.pics[n-1],g={};for(const k in q.goes)g[k]={B:q.goes[k].f[0].find(i=>i[0]==='B')||null,cap:q.goes[k].cap,won:!!q.goes[k].won,over:!!q.goes[k].over};return{words:q.words,wish:q.wish,note:q.note||'',presses:q.presses,who:q.who,who2:q.who2||null,goes:g}},n);
H.button=async re=>p.evaluate(re=>{const r=new RegExp(re,'i'),b=[...document.querySelectorAll('button')].find(b=>{const q=b.getBoundingClientRect(),s=getComputedStyle(b);return q.width>0&&q.height>0&&s.visibility!=='hidden'&&r.test((b.textContent.trim()||b.getAttribute('aria-label')||''))});if(!b)return null;const q=b.getBoundingClientRect();return{x:q.left+q.width/2,y:q.top+q.height/2,off:b.disabled,text:b.textContent.trim()}},re);
H.press=async re=>{const b=await H.button(re);if(!b||b.off)return false;await p.mouse.move(b.x,b.y);await p.mouse.down();await p.mouse.up();return true};
H.tap=async(x,y)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.up()};
// where the hanging bubble is now, on the screen
H.bubble=async()=>{const s=await H.st();if(!s.who)return null;const q=await H.pic(s.n),g=q.goes[[...H.done,s.who+' '+s.place].join(';')];return g&&g.B?H.px(g.B[1],g.B[2]):null};
H.drag=async(from,to,mid)=>{await p.mouse.move(...from);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(from[0]+(to[0]-from[0])*i/6,from[1]+(to[1]-from[1])*i/6);await H.wait(.03)}if(mid)await mid();await p.mouse.up();await H.wait(.6)};
H.wait=async s=>H.real?new Promise(r=>setTimeout(r,s*1000)):H.tick(s);
// give the bubble like a person does: tap the face, drag it to the place
H.give=async(who,place,mid)=>{const s=await H.st(),q=await H.pic(s.n),f=(H.done.length&&q.who2||q.who)[who];if(!f){H.must(false,`${s.n}: no face for ${who}`);return}
 await H.tap(...await H.px(f.x,f.y));await H.wait(.7);let t=await H.st();H.must(t.who===who,`${s.n}: tapped ${who}, bubble is with ${t.who} (${t.phase})`);
 const g=q.goes[[...H.done,who+' '+place].join(';')];if(g&&g.B&&t.place!==place){const a=await H.bubble();if(a)await H.drag(a,await H.px(g.B[1],g.B[2]),mid)}t=await H.st();H.must(t.who===who&&t.place===place,`${s.n}: wanted ${who} ${place}, got ${t.who} ${t.place}`)};
// say it; pictures of frame 2 and of the end when named
H.say=async name=>{const s=await H.st(),q=await H.pic(s.n),key=[...H.done,s.who+' '+s.place].join(';'),g=q.goes[key];if(!await H.press('^say it'))return null;await H.wait(.05);
 if(H.real){const t=Date.now();while((await H.st()).phase==='play'&&Date.now()-t<15000)await H.wait(.05);H.took=(Date.now()-t)/1000}
 else{const cap=g?g.cap:['','',''],byText=cap[1]&&cap[1]!==cap[0]&&cap[1]!==cap[2];if(name&&byText){const seen=await p.evaluate(c=>{let i=0;while(GAME.phase==='play'&&i++<400){if(document.body.innerText.replace(/\s+/g,' ').includes(c))return true;TICK(.05)}return false},cap[1].replace(/\s+/g,' '));if(seen){await H.tick(.7);await H.shot(name+' then')}else H.must(false,name+' the middle caption never shows')}
  else if(name){const all=[];for(let i=0;i<40&&(await H.st()).phase==='play';i++){all.push(await p.screenshot({type:'jpeg',quality:88}));await H.tick(.2)}if(all.length)require('fs').writeFileSync(`${O}${String(k0++).padStart(3,'0')}_${name} then.jpg`,all[Math.floor(all.length*.6)])}
  await p.evaluate(()=>{let i=0;while(GAME.phase==='play'&&i++<400)TICK(.05)})}
 await H.wait(.9);if(name)await H.shot(name+' end');if(g&&!g.over&&!g.won){H.done.push(s.who+' '+s.place);await H.wait(.8)}return{key,g,after:await H.st()}};
H.open=async(l,q='&test=1')=>{H.done=[];H.real=!q.includes('test');await p.goto('file://'+__dirname+`/play/index.html?level=${l}${q}`);await H.wait(.3)};
p.on('pageerror',e=>{H.bad++;log('PAGE ERROR '+e.message+' '+((e.stack||'').split('\n')[1]||'').replace(/file:\S*\//,''))});p.on('console',m=>{if(m.type()==='error'){H.bad++;log('CONSOLE '+m.text())}});return H};
module.exports=hands;
if(require.main===module)(async()=>{const P=require('puppeteer-core'),b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});let p=(await b.pages())[0];await p.setViewport({width:390,height:664,deviceScaleFactor:1});const H=hands(p,process.argv[2]+'/',t=>{if(!/^BAD/.test(t))console.log(t)});
const S=JSON.parse(require('fs').readFileSync(__dirname+'/sitting.json','utf8'));let t=0;for(const T of S.tries){t++;const nm=`${t}. picture ${T.level}`;try{await H.open(T.level);const steps=T.steps||[];if(!steps.length){await H.shot(nm+' untouched');continue}let shown=true;
 for(const q of steps){const s=await H.st();if(s.phase==='done'){console.log(nm+': over already, the other steps were left out');break}
  if(q==='say'){if(!await H.say(nm))console.log(nm+': nobody has the bubble, so "Say it" does nothing')}
  else{if(q.who){await H.tap(...q.who);await H.wait(.7)}if(q.to){const a=await H.bubble();if(a)await H.drag(a,q.to);else console.log(nm+': nobody has the bubble yet, so there was nothing to drag')}await H.shot(nm+' bubble')}}}catch(x){console.log(nm+' STOPPED '+x.message)}}
await b.close()})();
