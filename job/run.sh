mkdir -p out; g++ -O3 -march=native -std=c++17 -pthread find.cpp -o find 2>&1 | grep -i error
for f in l_h1 l_h1b l_h2 l_seed; do node verify.js one $f.json; done | tee out/one.txt
for d in 4 5; do timeout 100 ./find pair $d 6 28 1 > out/pair$d.jsonl; done
wc out/*.jsonl
