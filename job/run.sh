mkdir -p out
npm i playwright >/dev/null 2>&1; npx playwright install --with-deps webkit >/dev/null 2>&1
timeout 100 node wk-test.js > out/player.txt 2>&1
