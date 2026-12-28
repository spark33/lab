mkdir -p out
TUNE='{"T":{"file":0.3,"hp":1.18}}' timeout 240 node clump.js games 50 3000 > out/f30_h18_3000.txt 2>&1 &
TUNE='{"T":{"file":0.3,"hp":1.18}}' timeout 240 node clump.js games 50 3050 > out/f30_h18_3050.txt 2>&1 &
wait
