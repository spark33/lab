mkdir -p out; npm i playwright 2>&1 | tail -1; export PICS=d001,d013,d022,d026,d036,d043,d045,d048
node paint.js 0 3 > out/0.txt 2>&1 & a=$!; node paint.js 1 3 > out/1.txt 2>&1 & b=$!; node paint.js 2 3 > out/2.txt 2>&1 & c=$!
rc=0; for p in $a $b $c; do wait $p || rc=1; done; cat out/?.txt; exit $rc
