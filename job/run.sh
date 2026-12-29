export PARTS=full
mkdir -p out; npm i playwright 2>&1 | tail -1
for f in play/scene.js play/game.js play/shelf.js play/today.js daily-test.js; do [ -f $f ] && { cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3; }; done
T=test.js; case $PARTS in new|three|end|full|calm|best) T=shelf-test.js;; dgate|dday1|dgiven|dhints1|dhints2|dlight|dmove|dnight|dkeys|dsize*) T=daily-test.js;; esac
PART=$PARTS timeout 280 node $T; echo "exit $?"
