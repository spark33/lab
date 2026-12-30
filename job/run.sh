mkdir -p out; for k in 0 1 2 3; do timeout 300 node button.js none:near $((600000+k*60)) 60 > out/$k.txt 2>&1 & done; wait
