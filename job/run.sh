mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
export RAW= DPR=1.5
timeout 240 node store.js iphone one oneB goals daily &
timeout 240 node store.js play one oneB goals daily &
timeout 240 node store.js iphone plants &
timeout 240 node store.js play plants &
node dayscan.js > out/days.txt 2>&1
wait
