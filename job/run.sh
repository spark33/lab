mkdir -p out
TUNE='{"easy": 1, "T": {"easy": 0.75}}' timeout 400 node waves79.js careful 60000 75 > out/0.txt 2>&1 &
TUNE='{"easy": 1, "T": {"easy": 0.75}}' timeout 400 node waves79.js careful 60075 75 > out/1.txt 2>&1 &
TUNE='{"easy": 1, "T": {"easy": 0.75}}' timeout 400 node waves79.js careful 60150 75 > out/2.txt 2>&1 &
TUNE='{"easy": 1, "T": {"easy": 0.75}}' timeout 400 node waves79.js careful 60225 75 > out/3.txt 2>&1 &
wait
