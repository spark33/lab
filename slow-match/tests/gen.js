const SM=require('./engine.js'),T=require('./tunes.js'),fs=require('fs');
let s=+process.env.SEED||7;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},ri=n=>R()*n|0;
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function make(tune,o){const w=o.w,h=o.h,n=w*h,lead=o.lead||2;
 const L={w,h,src:[[ri(n),0]],rocks:[],wet:[],cats:[],rk:[]};
 if(o.candle){let c;do c=ri(n);while(Math.abs(c%w-L.src[0][0]%w)+Math.abs((c/w|0)-(L.src[0][0]/w|0))<4);L.src.push([c,o.candle])}
 const free=()=>shuf([...Array(n).keys()].filter(i=>!L.src.some(q=>q[0]===i)));
 L.wet=free().slice(0,o.wet||0);
 let P=SM.prep(L),pow=new Array(n).fill(0),order=L.src.map(q=>q[0]);const cap=n*(.35+R()*.25);let fail=0;
 while(order.length<cap&&fail<60){const p=R()<.72?order[order.length-1-ri(Math.min(3,order.length))]:order[ri(order.length)],c=shuf(P.nb[p].filter(j=>!pow[j]&&P.kind[j]===0))[0];if(c===undefined){fail++;continue}
  const b0=SM.burn(P,pow).at;pow[c]=1;const b1=SM.burn(P,pow).at;if(P.nb[c].filter(j=>pow[j]||P.kind[j]===2).length>1&&R()<.85||order.some(j=>b1[j]<b0[j])){pow[c]=0;fail++}else order.push(c)}
 const at=SM.burn(P,pow).at,used={};
 const cand={};for(let i=0;i<n;i++)if(!pow[i]&&P.kind[i]===0){let m=1e9;for(const j of P.nb[i])if(pow[j]||P.kind[j]===2)m=Math.min(m,at[j]+1);if(m<1e9)(cand[m]=cand[m]||[]).push(i)}
 for(const [on,m] of tune[4]){const t=on+lead,c=(cand[t]||[]).filter(i=>!used[i]);if(!c.length)return null;const i=c[ri(c.length)];used[i]=1;L.rk.push([i,t,m])}
 L.wet=L.wet.filter(i=>!used[i]);P=SM.prep(L);if(!SM.solved(P,SM.burn(P,pow)))return null;
 for(let go=true;go;){go=false;for(const i of shuf([...Array(n).keys()].filter(i=>pow[i]))){pow[i]=0;if(SM.solved(P,SM.burn(P,pow)))go=true;else pow[i]=1}}
 if(o.wet&&!L.wet.some(i=>pow[i]))return null;
 if(o.candle){const b=SM.burn(P,pow).at;if(!P.nb[L.src[1][0]].some(j=>pow[j]&&b[j]===o.candle+1))return null;const solo=SM.prep({...L,src:L.src.slice(0,1)}),r1=SM.burn(solo,pow).rk.filter((t,k)=>t===L.rk[k][1]).length;if(r1<2||r1>L.rk.length-2)return null}
 const spare=shuf([...Array(n).keys()].filter(i=>!pow[i]&&P.kind[i]===0&&!L.wet.includes(i)));
 if(o.cats){const c=spare.filter(i=>!P.nb[i].some(j=>pow[j]||P.kind[j]===2)&&P.nb[i].filter(j=>P.kind[j]===0&&P.nb[j].some(m=>pow[m]||P.kind[m]===2)).length>=2).slice(0,o.cats);if(c.length<o.cats)return null;L.cats=c}
 L.rocks=spare.filter(i=>!L.cats.includes(i)&&!P.nb[i].some(j=>L.cats.includes(j))).slice(0,o.rocks||0);
 L.sol=[...Array(n).keys()].filter(i=>pow[i]);return L}
// a careful player who never looks ahead: earliest rocket first, shortest trail that arrives on the right beat
function naive(P,tries){const L=P.L,ord=L.rk.map((r,k)=>k).sort((a,b)=>L.rk[a][1]-L.rk[b][1]),pow=new Array(P.n).fill(0);
 const bad=b=>b.rk.some((t,k)=>t<L.rk[k][1])||b.cats.some(t=>t<1e9);
 for(const k of ord){const [ri_,t]=L.rk[k];let b=SM.burn(P,pow);if(b.rk[k]===t)continue;let best=null;
  for(let q=0;q<tries;q++){const st=[...L.src.map(x=>x[0]),...Array(P.n).keys()].filter((i,ix)=>ix<L.src.length||pow[i]).filter(i=>b.at[i]<t-1);if(!st.length)return false;
   let p=st[ri(st.length)],u=b.at[p];const add=[];
   while(u<t-1){const c=shuf(P.nb[p].filter(j=>P.kind[j]===0&&!pow[j]&&!add.includes(j)&&P.nb[j].every(m=>m===p||!(pow[m]||add.includes(m)||P.kind[m]===2))));if(!c.length)break;
    const dist=j=>Math.abs(j%L.w-ri_%L.w)+Math.abs((j/L.w|0)-(ri_/L.w|0));const j=R()<.5?c.sort((a,b)=>dist(a)-dist(b))[0]:c[0];add.push(j);u+=P.cost[j];p=j;if(best&&add.length>=best.length)break}
   if(u!==t-1||!P.nb[p].includes(ri_)||best&&add.length>=best.length)continue;
   add.forEach(j=>pow[j]=1);const nb=SM.burn(P,pow);if(!bad(nb)&&nb.rk[k]===t)best=add.slice();add.forEach(j=>pow[j]=0)}
  if(!best)return false;best.forEach(j=>pow[j]=1)}
 return SM.solved(P,SM.burn(P,pow))}
const plan=[ // id, options, wanted share of no-lookahead wins [lo,hi]
['fifth',{w:5,h:6},[.6,1]],['row',{w:5,h:6,rocks:3},[.3,.9]],['twinkle',{w:6,h:7,rocks:5},[.25,.6]],['birthday',{w:6,h:7,rocks:7},[.12,.4]],
['london',{w:6,h:7,rocks:5,wet:5},[.1,.35]],['ode',{w:7,h:8,rocks:10},[.06,.25]],['frere',{w:7,h:8,rocks:6,cats:2},[.05,.2]],
['deck',{w:7,h:8,rocks:7,candle:4},[.03,.15]],['elise',{w:6,h:7,rocks:5,wet:3,cats:1},[.02,.12]],['king',{w:7,h:8,rocks:6,cats:1,candle:3},[.01,.1]],
['silent',{w:6,h:7,rocks:6,wet:3},[.05,.35]],['wish',{w:6,h:7,rocks:5,cats:1},[.03,.2]],['jingle',{w:7,h:8,rocks:8},[.01,.15]],['nacht',{w:6,h:7,rocks:4,wet:4},[.02,.15]],
['saints',{w:6,h:7,rocks:4,candle:7},[.02,.15]],['syne',{w:7,h:8,rocks:5,wet:3,candle:5},[.01,.15]]];
if(process.env.JOIN){const a=plan.map(q=>JSON.parse(fs.readFileSync('out/one-'+q[0]+'.json')));fs.writeFileSync('out/levels.js','window.SHOWS=[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n];\n');process.exit()}
if(process.env.IDS){console.log(plan.map(q=>q[0]).join('\n'));process.exit()}
const only=process.env.ONLY?process.env.ONLY.split(','):null;const out=[];
for(const [id,o,[lo,hi]] of plan){if(only&&!only.includes(id))continue;const tu=T.find(t=>t[0]===id),t0=Date.now();let best=null,made=0;
 while(Date.now()-t0<(+process.env.MS||12000)){const L=make(tu,o);if(!L)continue;made++;const P=SM.prep(L);const N=60;let win=0;for(let q=0;q<N;q++)if(naive(P,40))win++;const r=win/N,b=SM.burn(P,L.sol.reduce((a,i)=>(a[i]=1,a),new Array(P.n).fill(0)));
  // detours: rockets whose straight distance is shorter than their beat
  const full=SM.burn(P,new Array(P.n).fill(1)).rk,det=L.rk.filter((k,i)=>full[i]<k[1]).length/L.rk.length;
  const miss=r<lo?lo-r:r>hi?r-hi:0;const sc=-miss*5+det+(new Set(L.rk.map(k=>k[0]/o.w|0))).size/o.h*.3;if(!best||sc>best.sc)best={sc,r,det,L}}
 if(!best){console.log(id,'NONE made',made);continue}
 out.push({id,title:tu[1],who:tu[2],sec:tu[3],...best.L});console.log(id,'made',made,'no-lookahead wins',best.r.toFixed(2),'detours',best.det.toFixed(2),'powder',best.L.sol.length)}
if(only)fs.writeFileSync('out/one-'+only[0]+'.json',JSON.stringify(out[0]||null));
