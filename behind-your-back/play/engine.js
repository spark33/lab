// The rule, ported line by line from behind.py. play(level, [[visitor, place from 0], ...]) -> outcome, why, frames, events, used, end
(function(g){
const KIDS=['boy','sister','bday'],guilty=(t,w)=>(t==='biscuit'&&(w==='mum'||w==='dad'))||(t==='present'&&w==='bday');
const parse=s=>{if(!s)return null;const[w,t]=s.split('+');return[w,t||null,null,false]};
const snap=R=>R.map(c=>c&&{who:c[0],thing:c[1],faces:c[2],hidden:c[3]});
function land(R,v,p,mirror,fr){const n=R.length,ev=[],caught=[],f=(kind,d)=>fr.push(Object.assign({kind,room:snap(R)},d));
  R[p]=v;f('arrive',{who:v[0],place:p});
  R.forEach((c,i)=>{if(c&&i!==p){c[2]=p>i?1:-1;c[3]=false}});f('turn',{towards:p});
  if(v[1])R.forEach((c,i)=>{if(c&&i!==p&&guilty(v[1],c[0]))caught.push([v[0],c[0],'open'])});
  R.forEach((c,i)=>{if(c&&i!==p&&c[1]&&guilty(c[1],v[0]))c[3]=true});if(R.some(c=>c&&c[3]))f('hide');
  for(const d of[-1,1]){let moved=true;
    while(moved){moved=false;let i=p+d;while(i+d>=0&&i+d<n&&i>=0&&i<n){const a=R[i],b=R[i+d];
      if(a&&a[3]&&a[1]==='biscuit'&&b){
        if(b[0]==='dog'){a[1]=null;a[3]=false;moved=true;ev.push(['eat',a[0]]);f('eat',{frm:i,to:i+d});break}
        if(KIDS.includes(b[0])&&b[1]===null){a[1]=null;a[3]=false;b[1]='biscuit';b[3]=true;moved=true;ev.push(['take',a[0],b[0]]);f('take',{frm:i,to:i+d});break}}
      i+=d}}
    for(let i=p+d;i>=0&&i<n;i+=d){const a=R[i];if(!a||!a[3])continue;let j=i+d;while(j>=0&&j<n&&!R[j])j+=d;
      if(j>=0&&j<n){const w=R[j][0];if(guilty(a[1],w)){caught.push([a[0],w,'behind']);f('caught',{holder:i,by:j})}else{ev.push([w==='granny'?'wink':'blank',a[0],w]);f('seen_harmless',{holder:i,by:j})}}
      else if(mirror===(d<0?'L':'R')){caught.push([a[0],v[0],'mirror']);f('caught',{holder:i,by:p,mirror})}else ev.push(['nobody',a[0]])}}
  return[caught,ev]}
const met=(R,g,eaten)=>'has'in g?(g.has==='dog'?eaten:R.some(c=>c&&c[0]===g.has&&c[1]==='biscuit')):'safe'in g;
function play(L,seq){const R=L.room.map(parse),fr=[{kind:'start',room:snap(R)}],events=[],g=L.goal;let eaten=false;
  for(let k=0;k<seq.length;k++){const[vi,p]=seq[k];if(R[p]!==null)throw Error('place taken');
    const[c,e]=land(R,parse(L.visitors[vi]),p,L.mirror||null,fr);events.push([...e,...c.map(x=>['caught',...x])]);eaten=eaten||e.some(x=>x[0]==='eat');
    if(c.length)return{outcome:'catch'in g&&c.every(x=>x[0]===g.catch)?'win':'miss',why:'caught: '+c.map(x=>`${x[0]} by ${x[1]} (${x[2]})`).join(', '),frames:fr,events,used:k+1,end:R}}
  const ok=seq.length===L.visitors.length&&met(R,g,eaten);return{outcome:ok?'win':'miss',why:'all in, goal '+(ok?'met':'not met'),frames:fr,events,used:seq.length,end:R}}
g.Behind={play,parse,guilty,KIDS};if(typeof module!=='undefined')module.exports=g.Behind;
})(typeof window!=='undefined'?window:globalThis);
