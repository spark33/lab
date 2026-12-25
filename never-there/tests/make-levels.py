"""make-levels.py [expected.json]: work/levels.json -> play/levels.js (without tempt/right) and expected.json, every allowed crop judged by never.py.
Until levels.json exists it uses the nine in never.py and the four in levels-hard.py."""
import sys, json, copy, hashlib, importlib.util
from pathlib import Path
H = Path(__file__).resolve().parent; I = H.parent.parent/'work/idea-20'; sys.path.insert(0, str(I))
import never
if (H/'levels.json').exists(): LV = json.loads((H/'levels.json').read_text()); src = 'levels.json'
else:
    LV = copy.deepcopy(never.LEVELS); s = importlib.util.spec_from_file_location('hard', I/'levels-hard.py'); s.loader.exec_module(importlib.util.module_from_spec(s))
    LV += copy.deepcopy(never.LEVELS); src = 'the draft levels'
dump = lambda x: json.dumps(x, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
ship = [{k: v for k, v in l.items() if k in ('name', 'words', 'objs', 'ties', 'face', 'lead', 'seesaw') and v} for l in LV]
js = '// Made by work/make-levels.py\nconst LEVELS=[\n'+',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in ship)+'\n];\nif(typeof module!=="undefined")module.exports=LEVELS;else window.LEVELS=LEVELS;\n'
(H.parent/'play/levels.js').write_text(js)
crops = [(l, r, b, t) for l in range(12) for r in range(l+never.MINW, 13) for b in range(14) for t in range(b+never.MINH, 15)]
X = []
for l in LV:
    a = []
    for c in crops:
        f, out, why = never.play(l, c); a.append([list(c), out, why, f[-1], len(f), hashlib.md5(dump(f).encode()).hexdigest()])
    r = list(l['right']) if l.get('right') else next((x[0] for x in a if x[1] == 'won'), None)
    X.append(dict(name=l['name'], right=r, tempt=l.get('tempt'), all=a))
    print(l['name'], '|', sum(x[1] == 'won' for x in a), 'of', len(a), 'win | right', r, never.play(l, r)[1] if r else 'NO WIN')
Path(sys.argv[1] if len(sys.argv) > 1 else H/'expected.json').write_text(dump(X)); print(len(LV), 'levels from', src)
