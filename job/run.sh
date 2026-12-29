export PARTS=pics
mkdir -p out; npm i playwright 2>&1 | tail -1
timeout 285 node drive.js; echo "exit $?"
