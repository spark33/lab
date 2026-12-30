export PART=oinstall ENGINE=chrome
# go=PART=ooff ENGINE=chrome
mkdir -p out; npm i playwright 2>&1 | tail -1; [ "$ENGINE" = webkit ] && npx playwright install --with-deps webkit > /dev/null 2>&1
python3 stamp.py --check || exit 4
timeout 200 node off-test.js; exit $?
