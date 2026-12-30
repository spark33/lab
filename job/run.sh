mkdir -p out
FORM=carry timeout 300 node land.js full mid 300400 100 200 > out/0.txt 2>&1 &
FORM=carry timeout 300 node land.js full mid 300500 100 200 > out/1.txt 2>&1 &
FORM=carry timeout 300 node land.js full mid 300600 100 200 > out/2.txt 2>&1 &
FORM=carry timeout 300 node land.js full mid 300700 100 200 > out/3.txt 2>&1 &
wait
