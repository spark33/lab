export PARTS=bl
mkdir -p out; timeout 100 node bl.js | sed "s/^/ok /"
