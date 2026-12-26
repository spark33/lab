mkdir -p out
for f in *.js play/*.js; do node --check $f || echo "BAD does not parse: $f"; done > out/log.txt 2>&1
npm i playwright >/dev/null 2>&1; npx playwright install --with-deps webkit >/dev/null 2>&1
timeout 170 node wk-test.js >> out/log.txt 2>&1 || echo "BAD stopped or out of time" >> out/log.txt
python3 -c "import PIL" 2>/dev/null || pip install -q pillow
python3 sheet.py
rm -f out/*.jpg
