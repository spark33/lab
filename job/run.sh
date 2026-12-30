mkdir -p out
FORM=carry timeout 300 node land.js full slow 300800 100 200 > out/0.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300900 100 200 > out/1.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 301000 100 200 > out/2.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 301100 100 200 > out/3.txt 2>&1 &
wait
