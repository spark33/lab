mkdir -p out
for k in 0 1 2 3; do timeout 330 node button.js never:near:new:easy $((920000+k*75)) 75 > out/$k.txt 2>&1 & done
wait
