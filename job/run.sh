mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 440 node shots.js road > out/r.txt 2>&1; echo "part road exit $?" >> out/r.txt
