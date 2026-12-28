mkdir -p out; npm i playwright 2>&1 | tail -1
for k in wall; do echo "== $k"; PART=$k timeout 280 node test.js 2>&1; done | tee out/all.txt
grep -c "^ok " out/all.txt; grep "^FAIL\|^ERROR" out/all.txt; grep MEAS out/all.txt; exit 0
