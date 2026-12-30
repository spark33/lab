export SIZE=390
mkdir -p out; npm i playwright 2>&1 | tail -1
for f in play/*.js offer-test.js; do case $f in *min.js|play/levels.js|play/engine.js) ;; *) cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3;; esac; done 2>&1 | head -20
PART=way timeout 200 node offer-test.js > out/way.txt 2>&1 & A=$!
PART=look SIZE=${SIZE:-360,390,844,1440} timeout 200 node offer-test.js; rc=$?; wait $A || rc=1; cat out/way.txt; exit $rc
