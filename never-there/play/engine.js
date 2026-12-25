// The rule, ported line for line from work/idea-20/never.py. Grid 12 x 14, y up.
(function(root){
const W=12,H=14,MINW=8,MINH=7,BACK=['trunk','wall'],ROOT=['trunk','wall','ground'],WEIGHT={cat:1,fish:1,dog:3,stone:5,owner:5,balloon:0};
const back=k=>BACK.includes(k),rooted=k=>ROOT.includes(k);
function head(lv,d){let[,x0,y0,x1,y1]=lv.objs[d];y0=Math.max(y0+1,y1-2);return((lv.face||{})[d]||'right')==='left'?[x0,y0,x0+2,y1]:[x1-2,y0,x1,y1]}
function hand(lv,w){const[,x0,y0,x1]=lv.objs[w],d=Object.keys(lv.lead||{}).filter(a=>lv.lead[a]===w),left=d.length>0&&lv.objs[d[0]][1]<x0;return left?[x0,y0+2,x0+1,y0+3]:[x1-1,y0+2,x1,y0+3]}
function touch(p,q){const ox=Math.min(p[3],q[3])-Math.max(p[1],q[1]),oy=Math.min(p[4],q[4])-Math.max(p[2],q[2]);return(ox===0&&oy>0)||(oy===0&&ox>0)}
function play(lv,crop){
  const[l,r,b,t]=crop,o={},objs=lv.objs,burst={},dogs={},inside=q=>q[0]>=l&&q[2]<=r&&q[1]>=b&&q[3]<=t,lead=lv.lead||{},saws=lv.seesaw||{};
  for(const n in objs){const[k,x0,y0,x1,y1]=objs[n],a=[Math.max(x0,l),Math.max(y0,b),Math.min(x1,r),Math.min(y1,t)];
    if(a[0]>=a[2]||a[1]>=a[3])continue;const cut=a[0]!==x0||a[1]!==y0||a[2]!==x1||a[3]!==y1;
    if(k==='balloon'&&cut){burst[n]=[k,...a,cut,'burst'];continue}
    let s='';if(k==='dog'){const w=lead[n];if(!inside(head(lv,n)))s='half';else if(w&&inside(hand(lv,w)))s='held';else s=w?'loose':'';dogs[n]=s===''||s==='loose'}
    o[n]=[k,...a,cut,s]}
  const ids=Object.keys(o),adj={};for(const n of ids)adj[n]=new Set([n]);
  for(const[a,d]of lv.ties||[]){if(o[a]&&o[d]){adj[a].add(d);adj[d].add(a)}for(const[p,q]of[[a,d],[d,a]])if(burst[p]&&o[q]&&o[q][0]==='stone')o[q][6]='slack'}
  const comp=(n,stop)=>{const g=new Set([n]),st=[n];while(st.length)for(const m of adj[st.pop()])if(!g.has(m)&&!(stop&&o[m][0]==='stone')){g.add(m);st.push(m)}return g};
  const groups=[],seen=new Set(),some=(g,f)=>[...g].some(f);
  for(const n of ids){if(seen.has(n))continue;let g=comp(n,false);if(some(g,m=>o[m][0]==='stone')&&!some(g,m=>o[m][0]==='balloon'))g=o[n][0]==='stone'?new Set([n]):comp(n,true);g.forEach(m=>seen.add(m));groups.push(g)}
  const ride={};for(const s in saws){const d=saws[s];if(o[s]&&l<=d.pivot-1&&d.pivot+1<=r&&b<=objs[s][2])for(const side of['left','right'])for(const m of d[side])if(o[m])ride[m]=[s,side]}
  const riding=Object.keys(ride).length>0,see={};
  for(const m in ride){const s=ride[m][0];if(s in see)continue;const w={};for(const x of['left','right'])w[x]=saws[s][x].reduce((z,m)=>z+(o[m]?(WEIGHT[o[m][0]]??1):0),0);see[s]=o[s][6]=w.left===w.right?'level':w.left>w.right?'left':'right'}
  const base={};for(const m in ride){const k=ride[m].join('|');base[k]=Math.min(k in base?base[k]:99,objs[m][2])}
  const fits=(ns,d)=>{for(const n of ns){let[k,x0,y0,x1,y1]=o[n];y0+=d;y1+=d;if(y0<b||y1>t)return false;if(back(k))continue;
    for(const m of ids){if(ns.has(m)||back(o[m][0])||(o[m][0]==='seesaw'&&riding))continue;const q=o[m];if(x0<q[3]&&q[1]<x1&&y0<q[4]&&q[2]<y1)return false}}return true};
  const snap=()=>{const c={};for(const n of ids)c[n]=o[n].slice();return c},frames=[Object.assign(snap(),burst)],low=g=>Math.min(...[...g].map(n=>o[n][2]));
  for(let turn=0;turn<40;turn++){let moved=false;const done=new Set(),order=groups.map(g=>[low(g),g]).sort((x,y)=>x[0]-y[0]);
    for(let[,ns]of order){const ks=new Set([...ns].map(n=>o[n][0]));if(some(ks,rooted)||some(ns,n=>n in ride))continue;if((ks.has('seesaw')&&riding)||some(ns,n=>done.has(n)))continue;
      const d=ks.has('balloon')&&!ks.has('stone')?1:-1;
      if(d===1){let grow=true;while(grow){grow=false;for(const g2 of groups){if([...g2].every(m=>ns.has(m))||some(g2,m=>rooted(o[m][0])||o[m][0]==='stone'))continue;
        if(some(ns,p=>some(g2,q=>!back(o[p][0])&&!back(o[q][0])&&o[p][4]===o[q][2]&&o[p][1]<o[q][3]&&o[q][1]<o[p][3]))){ns=new Set([...ns,...g2]);grow=true}}}}
      if(fits(ns,d)){moved=true;for(const n of ns){done.add(n);o[n][2]+=d;o[n][4]+=d}}}
    for(const key in base){const[s,side]=key.split('|'),y0=objs[s][2],ms=new Set(Object.keys(ride).filter(m=>ride[m][0]===s&&ride[m][1]===side)),goal=see[s]==='level'?y0+2:see[s]===side?y0+1:y0+3,now=Math.min(...[...ms].map(m=>o[m][2]-objs[m][2]))+base[key],d=Math.sign(goal-now);
      if(d&&fits(ms,d)){moved=true;for(const m of ms){o[m][2]+=d;o[m][4]+=d}}}
    if(!moved)break;frames.push(snap())}
  const c=o.cat,f=o.fish;let out='missed',why;
  if(!c)why='The cat was never there.';else if(c[5])why='Only part of the cat was ever there.';else if(!f)why='The fish was never there.';
  else{const bit=Object.keys(dogs).filter(n=>dogs[n]&&(touch(o[n],c)||touch(o[n],f)));
    if(bit.length){out='bitten';o[bit[0]][6]='biting';why=touch(o[bit[0]],c)?'The dog has the cat.':'The dog has the fish.'}
    else if(touch(c,f)){out='won';why='The cat has the fish.'}
    else{const up=[['cat',c],['fish',f]].filter(([n,v])=>v[2]>objs[n][2]).map(x=>x[0]);why=up.length===1&&up[0]==='cat'?'The cat went up without the fish.':up.length===1?'The fish went up without the cat.':c[2]>=f[4]?'The cat is too high.':c[4]<=f[2]?'The cat is too low.':'The cat is beside it, too far off.'}}
  if(Object.keys(burst).length||frames.length===1||out==='bitten')frames.push(snap());
  return{frames,outcome:out,why}}
function crops(){const a=[];for(let l=0;l<=W-MINW;l++)for(let r=l+MINW;r<=W;r++)for(let b=0;b<=H-MINH;b++)for(let t=b+MINH;t<=H;t++)a.push([l,r,b,t]);return a}
const api={W,H,MINW,MINH,play,head,hand,touch,crops};if(typeof module!=='undefined')module.exports=api;else root.Never=api;
})(this);
