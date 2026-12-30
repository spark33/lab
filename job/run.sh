mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 200 node tap.js x new > out/r.txt 2>&1; echo exit $? >> out/r.txt
