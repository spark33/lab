const P=__dirname+'/play/';const E=require(P+'engine.js'),H=require(P+'hint.js'),DL=require(P+'daily-level.js'),D=require(P+'daily.js');
const st={},ex={};let sd=7;const R=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648,t0=Date.now();
for(let r=0;Date.now()-t0<12000;r++)for(let i=0;i<D.list.length;i++){const lv=DL.forDate(new Date(D.START.getTime()+i*864e5+432e5)),c=JSON.parse(JSON.stringify(lv.start.A)),ans=lv.all[r%lv.all.length];
 for(let n=0;n<30&&c.stems.length<lv.budget;n++){if(c.stems.length>lv.given.length&&R()<.12)break;const pick=R()<.6?ans.stems:null,ks=Object.keys(E.nodes(c));const s=pick?pick[R()*pick.length|0]:[...ks[R()*ks.length|0].split(',').map(Number),R()*6|0];const f=s[0]+','+s[1];if(!(f in E.nodes(c))||!E.canAdd(c,...s))continue;c.stems.push(s);const e=E.stemEnd(s).join();c.buds[e]=c.buds[f]||'A';delete c.buds[f];}
 for(const k in c.buds)if(R()<.05)delete c.buds[k];
 let h;try{h=H.next(lv,{A:c},0)}catch(e){continue}if(!h||h.goal!=='drop'||!h.way.length)continue;const k=h.far==='stem'&&c.stems.length>=lv.budget?'swap':h.far,a=new Set(lv.all[h.answer].stems.map(String));st[k]=st[k]||[0,0,0];st[k][0]++;if(h.way.some(w=>!a.has(String(c.stems[w.i])))){st[k][1]++;ex[k]=ex[k]||[lv.puzzle,JSON.stringify(c.stems),JSON.stringify(h.way)]}
 const w=H.next(lv,{A:c},1);if(w.stem&&h.way.some(y=>String(c.stems[y.i])===String(w.stem)))st[k][2]++;}
console.log('case [all, a blue stem not in the answer, blue stem is the one to tap away]',st,ex);
