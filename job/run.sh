mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
timeout 500 node icon.js
