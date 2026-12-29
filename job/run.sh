mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 440 node shots.js leftS > out/r.txt 2>&1; echo "part leftS exit $?" >> out/r.txt
