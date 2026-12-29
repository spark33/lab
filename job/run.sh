export PARTS=wpotold390
mkdir -p out; npm i playwright 2>&1 | tail -1
for f in play/scene.js play/game.js play/shelf.js play/today.js daily-test.js; do [ -f $f ] && { cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3; }; done
T=test.js; case $PARTS in new|three|end|full|calm|best|week|speed|wsize*|wnight|wkeep|wlook*|wpot*|wtag*|probe*) T=shelf-test.js;; dgate|dday1|dgiven|dearn|dhints*|dfar|dlight|dlast|dlast2|dsmall*|dmove|dnight|dkeys|dsize*) T=daily-test.js;; esac
[ "$PARTS" = speed ] && [ -d play-old ] && { sed "s/'play')/'play-old')/" $T > old-$T; for n in 1 2; do echo old; SHORT=1 PART=speed timeout 100 node old-$T; echo new; SHORT=1 PART=speed timeout 100 node $T; done; }
[ "$PARTS" = speed ] && [ -d play-old ] && exit 0
case $PARTS in wpotold*) export PLAY=play-old; PARTS=wpot${PARTS#wpotold};; esac
PART=$PARTS timeout 280 node $T; echo "exit $?"
