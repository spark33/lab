mkdir -p out
FORM=carry timeout 300 node land.js full slow 300000 100 200 > out/0.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300100 100 200 > out/1.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300200 100 200 > out/2.txt 2>&1 &
FORM=carry timeout 300 node land.js full slow 300300 100 200 > out/3.txt 2>&1 &
wait
