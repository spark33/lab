mkdir -p out
timeout 20 node bots.js > out/player.txt 2>&1
npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1
timeout 80 node look.js $PWD/out >> out/player.txt 2>&1
