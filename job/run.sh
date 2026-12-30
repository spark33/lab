mkdir -p out; npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1; timeout 440 node shots.js fix27 > out/r.txt 2>&1; echo "part fix27 exit $?" >> out/r.txt
