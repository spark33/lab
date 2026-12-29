mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 440 node shots.js leftD > out/r.txt 2>&1; echo "part leftD exit $?" >> out/r.txt
