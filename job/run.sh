mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 400 node piles.js touch 4,5 new > out/r.txt 2>&1; echo exit $? >> out/r.txt
