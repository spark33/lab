mkdir -p out
npm i --silent --no-audit --no-fund puppeteer-core >/dev/null 2>&1
timeout 200 node ends.js $PWD/out 5 > out/player.txt 2>&1 || echo 'BAD stopped or out of time' >> out/player.txt
python3 -c 'import PIL' 2>/dev/null || pip install -q pillow
python3 sheet.py out out 8 240 3
rm -f out/*.jpg
