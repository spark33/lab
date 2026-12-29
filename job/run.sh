mkdir -p out; npm i playwright 2>&1 | tail -1; npx playwright install --with-deps webkit > /dev/null 2>&1
timeout 280 node wk-test.js; exit $?
