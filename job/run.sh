mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 300 node rig11.js moves.txt > out/r.txt 2>&1
