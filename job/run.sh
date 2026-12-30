mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
for f in new/*.js; do case $f in *min.js|*levels.js|*engine.js|*daily.js) ;; *) cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3;; esac; done
export DPR=2 EVAL=''
timeout 400 node see.js new n- spent8@360x640 spent14 spent11 spent2
