mkdir -p out
cat > known.js <<'K'
const E=require('./engine.js'),fs=require('fs');const c=t=>({stems:t.map(s=>s.slice(0,3)),buds:Object.fromEntries(t.filter(s=>s[3]).map(s=>[E.key(...E.stemEnd(s)),s[3]==1?'A':'B']))});
for(const f of ['l_f1','l_f2']){const l=JSON.parse(fs.readFileSync(f+'.json'));for(const [a,b] of l.all){const k={A:c(a),B:c(b)},g=E.grow(l,k);console.log(f,JSON.stringify(E.check(l,k,g)),g.segs.length,JSON.stringify(k));}}
K
node known.js > out/known.txt
for f in l_h1 l_h1b l_h2 l_seed; do timeout 25 node verify.js one $f.json; done > out/one.txt &
for s in 0 1 2 3; do node verify.js pair l_f1.json $s 4 > out/f1_$s.txt & done; wait
cat out/*.txt
