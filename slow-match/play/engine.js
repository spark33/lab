// Slow Match rules. Fire takes one beat per square (3 on wet ground) and spreads to every touching square of powder.
(function(g){
const D=[[0,-1],[1,0],[0,1],[-1,0]];
// level: {w,h,src:[[i,t0]..],rocks:[i],wet:[i],cats:[i],rk:[[i,beat,midi]..]}
function prep(L){const n=L.w*L.h,kind=new Array(n).fill(0),nb=[];
 L.rocks.forEach(i=>kind[i]=1);L.src.forEach(s=>kind[s[0]]=2);L.rk.forEach(r=>kind[r[0]]=3);L.cats.forEach(i=>kind[i]=4);
 const cost=new Array(n).fill(1);L.wet.forEach(i=>cost[i]=3);
 for(let i=0;i<n;i++){const x=i%L.w,y=(i/L.w)|0;nb.push(D.map(([a,b])=>[x+a,y+b]).filter(([a,b])=>a>=0&&b>=0&&a<L.w&&b<L.h).map(([a,b])=>b*L.w+a))}
 return{L,n,kind,cost,nb}}
function burn(P,pow){const at=new Array(P.n).fill(Infinity),open=[];
 for(const [i,t] of P.L.src){at[i]=t;open.push(i)}
 while(open.length){let k=0;for(let j=1;j<open.length;j++)if(at[open[j]]<at[open[k]])k=j;const i=open.splice(k,1)[0];
  for(const j of P.nb[i]){if(!pow[j]||P.kind[j]!==0)continue;const t=at[i]+P.cost[j];if(t<at[j]){at[j]=t;if(!open.includes(j))open.push(j)}}}
 const reach=i=>{let m=Infinity;for(const j of P.nb[i])if(P.kind[j]===2||pow[j])m=Math.min(m,at[j]+1);return m};
 return{at,rk:P.L.rk.map(r=>reach(r[0])),cats:P.L.cats.map(reach)}}
function solved(P,b){return b.rk.every((t,k)=>t===P.L.rk[k][1])&&b.cats.every(t=>t===Infinity)}
g.SM={prep,burn,solved};if(typeof module!=='undefined')module.exports=g.SM;
})(typeof window!=='undefined'?window:globalThis);
