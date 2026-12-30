mkdir -p out; npm i --silent --no-audit --no-fund playwright 2>&1 | tail -1
for f in new/*.js; do case $f in *min.js|*levels.js|*engine.js|*daily.js) ;; *) cp $f /tmp/x.mjs; node --check /tmp/x.mjs || exit 3;; esac; done
export DPR=1 EVAL=''
timeout 400 node see.js new n- empty7@390x844 empty7@360x640 empty7@844x390 empty7@768x1024 won7@390x844
