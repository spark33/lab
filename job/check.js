// node check.js : every answer and every trap, the room for the edge, level 9's shares, hopeless against a scan
const W=require(__dirname+(require('fs').existsSync(__dirname+'/play')?'/play':'/../play')+'/world.js'),up=(x,k='left')=>W.edge(x,10,x,130,k),E=(a,b,c,d,k)=>W.edge(a,b,c,d,k);let bad=0,num=0;
const play=(n,Ls)=>{let cs=W.start(n),r;for(const L of Ls){r=W.press(n,cs,L);cs=r.settled}return{...W.verdict(n,cs,Ls),cs}};
const C=W.LEVELS[7].things[0].x;
const WIN={1:[E(64,27,52,65,'left')],2:[up(44.5)],3:[up(51)],4:[E(55,40,45,100,'left')],5:[up(53)],6:[up(57)],7:[up(C,'right')],8:[up(64)],9:[{x:50,y:75,a:152,s:-1}],10:[up(58),up(17,'right')]};
const TRAP={1:[[[up(58)],'odd']],2:[[[up(57)],'far']],3:[[[up(55)],'6']],4:[[[E(40,40,85,65,'bottom')],'mouse']],5:[[[up(67)],'extra']],6:[[[up(34)],'twohead'],[[up(34,'right')],'twohead'],[[up(66)],'cats'],[[up(48)],'cut']],
 7:[[[up(101)],"side"],[[up(C+3.5,'right')],'dark'],[[up(C-8,'right')],'bright'],[[up(66,'right')],'cut']],8:[[[up(26)],'nosausage'],[[up(83)],'hold'],[[up(48)],'cut'],[[up(74)],'hold']],9:[],10:[[[up(17,'right'),up(58)],'eaten'],[[up(46),up(17,'right')],'perch'],[[up(70),up(17,'right')],'eaten'],[[up(58),up(57)],'holding']]};
const say=(n,what,r,want)=>{const f=want===true?r.ok:!r.ok&&r.why===want;num++;if(!f)bad++;console.log(n,f?'ok  ':'BAD ',what,r.ok,r.why,JSON.stringify(r.say.map(s=>[Math.round(s.x),Math.round(s.y),s.text])),f?'':'wanted '+want)};
for(let n=1;n<=10;n++){if(n!==9)say(n,'answer',play(n,WIN[n]),true);for(const[L,w]of TRAP[n])say(n,'trap',play(n,L),w);if(n===9)continue;
 const L=WIN[n][0],m=W.normal(L.a),ok=[];for(let d=-20;d<=20;d+=.25)if(play(n,[{...L,x:L.x+m[0]*d,y:L.y+m[1]*d},...WIN[n].slice(1)]).ok)ok.push(d);console.log('   room',ok.length*.25,'units, from',ok[0],'to',ok[ok.length-1])}
// level 9 by shelf height
const T=W.LEVELS[9].things[2],keep=T.y;for(const y of[48,50,52,54,56,58,60,62]){T.y=y;let all=0,drank=0,win=0,fish=0,self=0,ang={},ex=[];for(let a=0;a<180;a+=3)for(let d=-86;d<=86;d+=1.5)for(const s of[1,-1]){const m=W.normal(a),L={x:50+d*m[0],y:70+d*m[1],a,s},r=play(9,[L]);all++;const f=r.cs.some(c=>c.kind==='sunflower'&&c.state==='happy');if(f)drank++;if(r.ok){win++;ang[a]=(ang[a]||0)+1;ex.push(L)}if(f&&r.why==='fish')fish++;if(r.why==='self')self++}
 console.log(`shelf ${y}${y===keep?' <- in the game':''}: of ${all} edges ${drank} water the flower, ${win} win (${(100*win/(drank||1)).toFixed(0)}%), ${fish} drop the fish, ${self} self;`,JSON.stringify(ang));if(y===keep){const by=ex.filter(L=>L.a===150);console.log('  winners at 150:',JSON.stringify(by));global.nine=ex}}T.y=keep;
for(const x of[150]){let line='';for(let d=-60;d<=60;d+=2){const m=W.normal(x),r=play(9,[{x:50+d*m[0],y:70+d*m[1],a:x,s:-1}]);line+=d+':'+r.why+' '}console.log(line)}
{const m=nine[nine.length>>1];say(9,'answer '+JSON.stringify(m),play(9,[m]),true)}
// hopeless must never be wrong
let first=0,hop=0,wrong=0;for(let x=2;x<=100;x+=2)for(const a of[80,90,100])for(const s of[1,-1]){const cs=W.press(10,W.start(10),{x,y:70,a,s}).settled;first++;if(!W.hopeless(10,cs,1))continue;hop++;let w=0;for(let b=60;b<=120&&!w;b+=5)for(let d=-60;d<=60&&!w;d+=2.5)for(const z of[1,-1]){const m=W.normal(b),M={x:50+d*m[0],y:70+d*m[1],a:b,s:z};if(W.verdict(10,W.press(10,cs,M).settled,[M]).ok)w=1}wrong+=w}
console.log('hopeless',hop,'of',first,'first presses, wrong',wrong);if(wrong)bad++;if(W.hopeless(10,W.press(10,W.start(10),up(58)).settled,1)){bad++;console.log('BAD hopeless after the intended first press')}
console.log(bad?bad+' BAD':`all good, ${num} answers and traps`);
