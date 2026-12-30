mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 330 node tap2.js 1440 9 new > out/r.txt 2>&1; echo exit $? >> out/r.txt
