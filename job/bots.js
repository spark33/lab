// node bots.js : world.js checks and the lazy player (always the limb furthest behind, straight ahead, same step)
const X=require('./play/world.js'),run=(w,s)=>{for(let i=0;i<s*60;i++)X.step(w)};
function drag(w,i,x,y,secs=.45,hold=.1){if(!X.grab(w,i))return false;const a={...w.tips[i]},n=secs*60;for(let k=1;k<=n&&w.held===i;k++){X.move(w,a.x+(x-a.x)*k/n,a.y+(y-a.y)*k/n);X.step(w)}run(w,hold);X.release(w);run(w,.15);return true}
const home=[-38,-38,106,106];
function lazy(w,stepLen,max=120){while(w.moves<max&&w.t<150&&!w.events.some(e=>e.type==='reachedZip'||e.type==='dadHug')){if(w.state!=='stand'){run(w,.1);continue}
 let b=-1,by=-1e9;w.tips.forEach((t,i)=>{const v=t.y-home[i];if(!t.stuck&&v>by){by=v;b=i}});drag(w,b,w.tips[b].x,w.tips[b].y-stepLen)}
 const c=k=>w.events.filter(e=>e.type===k).length;return `${w.events.some(e=>e.type==='reachedZip')?'CROSSED':w.state==='hug'?'HUGGED ':'NO     '} moves ${w.moves} flops ${w.flops} wobbles ${c('wobble')} taut ${c('taut')} stuck ${c('limbStuck')} secs ${w.t.toFixed(0)}`}
for(const scene of ['empty','dad'])for(const H of [844,664])for(const s of [30,45,60,75,90,110])console.log('lazy',scene,H,'step',s,lazy(X.make({H,scene}),s));
for(let i=0;i<4;i++)for(const [n,dx,dy] of [['ahead',0,-1],['out',i%2?1:-1,0],['back',0,1],['across',i%2?-1:1,0]]){const w=X.make({H:844});run(w,.5);const a={...w.tips[i]};X.grab(w,i);let left=0,wt=0;for(let k=0;k<240&&w.state==='stand';k++){X.move(w,a.x+dx*k*3,a.y+dy*k*3);X.step(w);left=Math.max(left,Math.hypot(w.tips[i].x-a.x,w.tips[i].y-a.y));if(!wt&&w.wob>0)wt=k/60}
 console.log('overpull',X.NAMES[i],n,'reach',left.toFixed(0),'wobble at',wt.toFixed(2),'flop',w.flops?w.t.toFixed(2):'none')}
{const w=X.make();run(w,2);const j=JSON.stringify;const a=X.make(),b=X.make();lazy(a,60);lazy(b,60);console.log('still wob',w.wob,'chest',w.chest.x.toFixed(1),w.chest.y.toFixed(1),'deterministic',j(a)===j(b),'NaN',j(a).includes('null,"y"'))}
