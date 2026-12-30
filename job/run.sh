mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
for f in new/*.js; do case $f in *min.js|*levels.js|*engine.js|*daily.js) ;; *) cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3;; esac; done
export DPR=2 EVAL='JSON.stringify([...__pics].map(([id,t])=>{const c=t.image,w=c.width,h=c.height,d=c.getContext("2d"),n=(x,y,a,b)=>{const p=d.getImageData(x,y,a,b).data;let k=0;for(let i=3;i<p.length;i+=4)if(p[i]>60)k++;return k};return [id.split("|")[1],n(0,0,w,1),n(0,0,1,h),n(w-1,0,1,h)]}).filter(x=>x[1]+x[2]+x[3]))'
timeout 400 node see.js new n- shelf15@844x390 shelf15@768x1024
