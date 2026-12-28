PARTS='speed shots'
# Job for the offload runner: play/ and test.js beside this file.
mkdir -p out; npm i playwright 2>&1 | tail -1
for f in scene game; do cp play/$f.js /tmp/$f.mjs; node --check /tmp/$f.mjs || exit 3; done
pids=""
for k in ${PARTS:-speed play shots replay sizes desk levels}; do PART=$k timeout 245 node test.js > part-$k.txt 2>&1 & pids="$pids $!"; [ "$k" = speed ] && wait; done
rc=0; for p in $pids; do wait $p || rc=1; done
cat part-*.txt; cp part-*.txt out/; echo "TOTAL passed $(cat part-*.txt | grep -c '^ok ') failed $(cat part-*.txt | grep -c '^FAIL ')"; exit $rc
