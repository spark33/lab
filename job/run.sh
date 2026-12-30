mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 420 node tap2.js 390 live new > out/r.txt 2>&1; echo exit $? >> out/r.txt
