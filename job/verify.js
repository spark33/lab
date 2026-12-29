// Re-check with the game's own engine.js: every twig pair on the pot's dots within the budget.
// node verify.js one file.json | node verify.js pair file.json shard shards
// Pair search prunes one thing only: without stones the pink part of a plant doesn't depend on the white twig, so a pink part that hits a nest is dropped.
const E=require('./engine.js'),fs=require('fs');const [,,mode,file,sh,sn]=process.argv;const lv=JSON.parse(fs.readFileSync(file));
const dots=new Set();for(let q=-2;q<=2;q++)for(let r=-4;r<=6;r++){const y=r+q/2;if(y>=0&&y<=3)dots.add(E.key(q,r));}
function twigs(max){const seen=new Set(),out=[];(function rec(st,nd){const id=st.map(String).sort().join(';');if(seen.has(id))return;seen.add(id);if(st.length)out.push(st);if(st.length===max)return;for(const k of nd){const[q,r]=E.unkey(k);for(let d=0;d<6;d++){const e=E.key(...E.stemEnd([q,r,d]));if(!dots.has(e)||nd.has(e))continue;rec([...st,[q,r,d]],new Set([...nd,e]));}}})([],new Set(['0,0']));return out;}
function cards(max,cols){const out=[];for(const stems of twigs(max)){const ends=stems.map(s=>E.key(...E.stemEnd(s))),tips=ends.filter(k=>!stems.some(s=>E.key(s[0],s[1])===k));for(let m=0;m<cols.length**ends.length;m++){const buds={};let x=m;for(const k of ends){const c=cols[x%cols.length];x=Math.floor(x/cols.length);if(c)buds[k]=c;}out.push({stems,buds,bare:tips.some(k=>!buds[k]),joint:ends.some(k=>buds[k]&&!tips.includes(k)),white:Object.values(buds).includes('B')});}}return out;}
const show=c=>c?c.stems.map(s=>{const e=E.stemEnd(s);return `${s[0]},${s[1]}>${e}${({A:'*',B:'o'})[c.buds[E.key(...e)]]||''}`;}).join(' '):'-';
const t0=Date.now();
if(mode==='one'){const cs=cards(lv.budget,['','A']),f=cs.filter(c=>E.check(lv,{A:c}).ok);console.log(`${lv.name}: ${cs.length} twigs tried, ${f.length} answers, joint bud ${f.filter(c=>c.joint).length}, bare tip ${f.filter(c=>c.bare).length}, fewest ${Math.min(...f.map(c=>c.stems.length))}`);if(f.length<13)for(const c of f)console.log('  '+c.stems.length+': '+show(c));}
else{const cs=cards(lv.budget-1,['','A','B']),by=[];for(const c of cs)(by[c.stems.length]=by[c.stems.length]||[]).push(c);let tried=0,cut=0,n=0;const f=[];
 const big=[];for(const s of twigs(lv.budget))if(s.length===lv.budget)big.push(s);
 // full-budget pink twigs and all twigs with an empty white twig
 let i=0;const solo=c=>{const g=E.grow(lv,{A:c});n++;if(E.check(lv,{A:c},g).ok)f.push([c,null]);return (lv.nests||[]).some(([q,r])=>E.key(q,r) in g.touched);};
 for(const c of cs){if(i++%sn!=sh)continue;const hit=solo(c);if(!c.white)continue;const mx=lv.budget-c.stems.length;let tot=0;for(let k=1;k<=mx;k++)tot+=by[k].length;if(hit){cut+=tot;continue;}for(let k=1;k<=mx;k++)for(const b of by[k]){tried++;if(E.check(lv,{A:c,B:b}).ok)f.push([c,b]);}}
 console.log(JSON.stringify({shard:+sh,solo:n,tried,cut,sec:(Date.now()-t0)/1000,note:'pink twigs using the whole budget alone not included',answers:f.map(([a,b])=>({n:a.stems.length+(b?b.stems.length:0),white:a.white&&!!b,bare:a.bare||!!(b&&b.bare),A:show(a),B:show(b)}))}));}
