mkdir -p out
FORM=carry timeout 300 node land.js full quick 301200 100 200 > out/0.txt 2>&1 &
FORM=carry timeout 300 node land.js full quick 301300 100 200 > out/1.txt 2>&1 &
FORM=carry timeout 300 node land.js full quick 301400 100 200 > out/2.txt 2>&1 &
FORM=carry timeout 300 node land.js full quick 301500 100 200 > out/3.txt 2>&1 &
wait
