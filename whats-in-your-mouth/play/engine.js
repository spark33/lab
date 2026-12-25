// The rule, ported from work/baby.py: same states, same events. move() returns {S, ev, beats}; beats says which events belong together in time.
(function(g){
const FOOD=['biscuit','sausage'],copy=x=>JSON.parse(JSON.stringify(x)),die=m=>{throw new Error(m)};
const start=L=>{const who={};for(const w of L.who)who[w.id]={kind:w.kind,at:w.at,has:w.has||null,got:[],ate:0,had:[w.has||null]};
  return{who,loose:(L.things||[]).map(x=>[...x]),cloths:[...(L.cloths||[])],pocket:[...L.pocket],used:0}};
function reach(L,a,b,kind){if(kind==='dog')return b;
  for(const q of [...(L.gates||[])].sort((x,y)=>Math.abs(x+.5-a)-Math.abs(y+.5-a))){if(a<=q&&q<b)return q;if(b<=q&&q<a)return q+1}return b}
function fall(S,t,p,ev,by){ev.push(['drop',by,t,p]);
  if(t==='lid')for(const i in S.who){const w=S.who[i];if(w.kind==='sleeper'&&Math.abs(w.at-p)<=2){w.kind='awake';ev.push(['wake',i])}}
  for(const i in S.who){const w=S.who[i];if(w.kind==='adult'&&Math.abs(w.at-p)<=1){w.got.push(t);ev.push(['tidy',i,t]);return}}
  S.loose.push([t,p])}
const take=(S,t,p)=>{const k=S.loose.findIndex(x=>x[0]===t&&x[1]===p);S.loose.splice(k,1)};
const cmp=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;return 0};
function move(L,S0,t,p){
  if((L.sofas||[]).includes(p))die('under the sofa');if(S0.cloths.includes(p))die('on the blanket');
  const S=copy(S0),ev=[['put',t,p]],beats=[];S.pocket.splice(S.pocket.indexOf(t),1);S.used++;let from=1;
  const beat=(q,win)=>{beats.push({at:q,win:win||null,ev:ev.slice(from)});from=ev.length};
  if(t==='cloth')S.cloths.push(p);
  else{S.loose.push([t,p]);const food=FOOD.includes(t),run=[];
    for(const i in S.who){const w=S.who[i];if((w.kind==='baby'&&!S.cloths.includes(w.at))||(w.kind==='dog'&&food))
      run.push([Math.abs(w.at-p)/(w.kind==='dog'?2:1),w.kind!=='dog',i,reach(L,w.at,p,w.kind)])}
    run.sort(cmp);const there=run.filter(r=>r[3]===p);
    if(there.length>1&&there[0][0]===there[1][0]&&there[0][1]===there[1][1])die('tie');
    for(const[,,i,to]of run){const w=S.who[i],a=w.at;w.at=to;if(a!==to)ev.push(['go',i,a,to]);
      if(there.length&&there[0][2]===i){take(S,t,p);if(w.has){fall(S,w.has,p,ev,i);w.has=null}
        if(food){w.ate++;ev.push(['eat',i,t])}else{w.has=t;w.had.push(t);ev.push(['take',i,t])}}
      else if(to!==p)ev.push(['stare',i,t])}
    beat(p,there.length?there[0][2]:null)}
  for(let k=0;k<20;k++){const seen=S.loose.filter(x=>!S.cloths.includes(x[1])),free=Object.keys(S.who).filter(i=>{const w=S.who[i];return w.kind==='baby'&&!w.has&&!S.cloths.includes(w.at)});
    if(!seen.length||!free.length)break;
    const want={};for(const i of free){let b=null,bd=1e9;for(const x of seen){const d=Math.abs(S.who[i].at-x[1]);if(d<=bd){bd=d;b=x}}want[i]=b}
    let T=null,td=1e9;for(const i of free){const d=Math.min(...free.filter(j=>want[j]===want[i]).map(j=>Math.abs(S.who[j].at-want[i][1])));if(d<td){td=d;T=want[i]}}
    const[x,q]=T,go=free.filter(i=>want[i][0]===x&&want[i][1]===q).map(i=>[Math.abs(S.who[i].at-q),i,reach(L,S.who[i].at,q,'baby')]).sort(cmp),can=go.filter(r=>r[2]===q);
    if(can.length>1&&can[0][0]===can[1][0])die('tie');
    for(const[,i,to]of go){const w=S.who[i];if(w.at!==to){ev.push(['go',i,w.at,to]);w.at=to}}
    if(!can.length){if(ev.length>from)beat(q,null);break}
    const w=S.who[can[0][1]];take(S,x,q);w.has=x;w.had.push(x);ev.push(['take',can[0][1],x]);beat(q,can[0][1])}
  return{S,ev,beats}}
const holds=(S,c)=>{const w=S.who[c[1]];return{has:()=>w.has===c[2]||w.got.includes(c[2]),at:()=>w.at===c[2],ate:()=>w.ate>0,asleep:()=>w.kind==='sleeper',never:()=>!w.had.includes(c[2]),empty:()=>!w.has}[c[0]]()};
const won=(L,S)=>L.goal.every(c=>holds(S,c));
function every(L){const out=[];const go=(S,play,evs)=>{const k=play.length>0&&won(L,S);if(k||S.used===L.moves||!S.pocket.length){out.push([play,k,S,evs]);return}
  for(const t of new Set(S.pocket))for(let p=1;p<=L.n;p++){if((L.sofas||[]).includes(p))continue;let r;try{r=move(L,S,t,p)}catch(e){continue}go(r.S,[...play,[t,p]],[...evs,r.ev])}};go(start(L),[],[]);return out}
g.Baby={start,move,won,holds,every,reach,FOOD};if(typeof module!=='undefined')module.exports=g.Baby;
})(typeof window!=='undefined'?window:globalThis);
