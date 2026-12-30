mkdir -p out
FORM=rain timeout 250 node land.js full new 200000 100 150 > out/0.txt 2>&1 &
FORM=rain timeout 250 node land.js full new 200100 100 150 > out/1.txt 2>&1 &
FORM=rain timeout 250 node land.js full new 200200 100 150 > out/2.txt 2>&1 &
FORM=rain timeout 250 node land.js full new 200300 100 150 > out/3.txt 2>&1 &
wait
