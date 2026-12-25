// The rule, square for square the same as ../../work/idea-22/toys_b2.py. Runs in the page and in node.
(function(root){
const D={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]},same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
class Level{
  constructor(v){this.name=v.name;this.help=v.help||'';this.w=v.rows[0].length;this.h=v.rows.length;this.walls=new Set();this.goal={};this.shelf=null;const pos={};
    v.rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==='#')this.walls.add(x+','+y);else if(c==='S'){this.shelf=[x,y];this.walls.add(x+','+y)}else if(/[A-Z]/.test(c))pos[c]=[x,y];else if(/[a-z]/.test(c))this.goal[c.toUpperCase()]=[x,y]}));
    this.who=Object.keys(pos).sort();this.g=this.who.indexOf('G');this.start={p:this.who.map(w=>pos[w]),h:[...this.who,'S'].map(w=>v.hold[w]||null)}}
  wall(x,y){return x<0||y<0||x>=this.w||y>=this.h||this.walls.has(x+','+y)}
  // one swipe: the room after it, and what happened, in order: go (i, from, to), hit (i, at, by), swap (with)
  step(st,d){const p=st.p.map(q=>q.slice()),h=st.h.slice(),[dx,dy]=D[d],g=this.g,ev=[];let i=g;
    for(;;){const t=[p[i][0]+dx,p[i][1]+dy],j=p.findIndex(q=>same(q,t)),shelf=!!this.shelf&&same(t,this.shelf);
      if(i===g&&(j>=0||shelf)){const o=j>=0?j:p.length;[h[g],h[o]]=[h[o],h[g]];ev.push({k:'swap',i:g,o});break}
      if(j>=0||this.wall(...t)){ev.push({k:'hit',i,at:p[i],by:j>=0?this.who[j]:shelf?'shelf':'wall'});break}
      ev.push({k:'go',i,a:p[i],b:t});p[i]=t;if(!h[i])break;i=this.who.indexOf(h[i])}
    return{st:{p,h},ev}}
  won(st){return Object.keys(this.goal).every(w=>same(st.p[this.who.indexOf(w)],this.goal[w]))}
  key(st){return st.p.map(q=>q.join(',')).join(';')+'|'+st.h.map(x=>x||'-').join('')}
  // every room that can be reached, with the swipes that lead there; a solved room is not played on
  reach(){const m=new Map([[this.key(this.start),{st:this.start,path:''}]]);for(const[,v]of m){if(this.won(v.st))continue;for(const d of'UDLR'){const n=this.step(v.st,d).st,k=this.key(n);if(!m.has(k))m.set(k,{st:n,path:v.path+d})}}return m}
}
const E={Level,D};if(typeof module!=='undefined')module.exports=E;root.Dolls=E;
})(typeof window!=='undefined'?window:globalThis);
