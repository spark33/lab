"""Before every publish: python3 stamp.py [play dir]. Writes the file list and a fingerprint of the game into sw.js, so a phone keeps one whole build for playing without a connection.
python3 stamp.py --check [play dir] only says whether sw.js fits the files."""
import hashlib, json, pathlib, re, sys
args = [a for a in sys.argv[1:] if a != '--check']; play = pathlib.Path(args[0] if args else pathlib.Path(__file__).parent / 'play')
SKIP = {'sw.js', 'three-LICENSE.txt', 'OFL-bagel-fat-one.txt', 'OFL-fredoka.txt', 'compare.png'} # the browser fetches sw.js itself; licences aren't needed to play
files = sorted(p for p in play.iterdir() if p.is_file() and p.name not in SKIP and not p.name.startswith(('.', '_')))
h = hashlib.sha256()
for p in files: h.update(p.name.encode() + b'\0' + hashlib.sha256(p.read_bytes()).digest())
new = f"const BUILD = '{h.hexdigest()[:12]}', FILES = {json.dumps({p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in files})};"
sw = play / 'sw.js'; old = sw.read_text(); out = re.sub(r"^const BUILD = .*$", lambda m: new, old, count=1, flags=re.M); assert "const BUILD = '" in out
if '--check' in sys.argv: print('sw.js fits' if out == old else 'sw.js is OLD: run stamp.py'); sys.exit(out != old)
sw.write_text(out); print(new[:30], len(files), 'files', sum(p.stat().st_size for p in files) // 1024, 'KB')
