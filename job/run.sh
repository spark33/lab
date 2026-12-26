mkdir -p out
npm i playwright >/dev/null 2>&1; npx playwright install --with-deps webkit >/dev/null 2>&1
timeout 150 node wk-test.js > out/player.txt 2>&1 || echo "BAD stopped or out of time" >> out/player.txt
python3 -c "import PIL" 2>/dev/null || pip install -q pillow
python3 sheet.py out out 6 250 3
rm -f out/*.jpg
