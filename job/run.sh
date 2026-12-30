mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
for f in new/*.js; do case $f in *min.js|*levels.js|*engine.js|*daily.js) ;; *) cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3;; esac; done
export DPR=1 EVAL='JSON.stringify([Pot.num, Pot.fit.pot, Pot.fit.one, Pot.fit.rows])'
timeout 400 node see.js new n- empty2@360x640 empty4@360x640 empty5@360x640 empty6@360x640 empty7@360x640 empty8@360x640 empty10@360x640 empty11@360x640 empty12@360x640 empty14@360x640 empty8 empty14
