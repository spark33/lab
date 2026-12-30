mkdir -p out
FORM=carry timeout 300 node land.js full slow 300400 100 200 > out/0.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300500 100 200 > out/1.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300600 100 200 > out/2.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300700 100 200 > out/3.txt 2>&1 &
wait
