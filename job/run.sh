export LIST=old PARTS=dsize390
[ -n "$LIFE" ] && { mkdir -p out; npm i playwright 2>&1 | tail -1; timeout 280 node life-test.js; echo "exit $?"; exit 0; }
[ -n "$WKDAY" ] && { mkdir -p out; npm i playwright 2>&1 | tail -1; npx playwright install --with-deps webkit > /dev/null 2>&1; timeout 280 node wk-day.js; echo "exit $?"; exit 0; }
[ "$LIST" = old ] && cp first14.js play/daily.js # parts that need certain puzzles run on the first fourteen, kept as a fixture
mkdir -p out; npm i playwright 2>&1 | tail -1
for f in play/offer.js play/species.js play/scene.js play/game.js play/shelf.js play/today.js daily-test.js; do [ -f $f ] && { cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3; }; done
T=test.js; case $PARTS in new|three|end|full|calm|best|week|speed|wsize*|wend|wnight|wkeep|wlook*|wpot*|wtap*|wname|probe*) T=shelf-test.js;; ddays*|dstem*|dpale*|dstill*|dgate|dday1|dgiven|dearn|dhints*|dplay*|dfar|dlight|dlast|dlast2|dsmall*|dmove|dnight|dkeys|dempty*|dnest*|dskip*|dundo|dblue*|dtick|dlook*|dsize*) T=daily-test.js;; esac
[ "$PARTS" = speed ] && [ -d play-old ] && { sed "s/'play')/'play-old')/" $T > old-$T; for n in 1 2; do echo old; SHORT=1 PART=speed timeout 100 node old-$T; echo new; SHORT=1 PART=speed timeout 100 node $T; done; }
[ "$PARTS" = speed ] && [ -d play-old ] && exit 0
[ "$PARTS" = hcheck ] && { timeout 280 node hint-check.js 400; echo "exit $?"; exit 0; }
PART=$PARTS timeout 280 node $T; echo "exit $?"
