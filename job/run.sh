mkdir -p out; npm i playwright 2>&1 | tail -1; npx playwright install --with-deps webkit 2>&1 | tail -1; timeout 300 node wk.js > out/r.txt 2>&1; echo "webkit exit $?" >> out/r.txt
