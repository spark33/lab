mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 440 node shots.js mark > out/r.txt 2>&1; echo "part mark exit $?" >> out/r.txt
