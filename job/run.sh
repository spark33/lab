mkdir -p out; for f in play/game.js play/hint.js; do node --check $f 2>&1 | head -5; done; timeout 280 node hint-check.js 400 > out/hc.txt 2>&1; echo "exit $?" >> out/hc.txt; tail -20 out/hc.txt
