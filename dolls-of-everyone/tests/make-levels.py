"""make-levels.py OUT.json: writes play/levels.js from work/levels.json (or the nine first levels), and OUT.json: every reachable room times four swipes, by toys_b2.py."""
import sys; sys.dont_write_bytecode = True
import json
from pathlib import Path
H = Path(__file__).resolve().parent; I = H.parent.parent / 'work' / 'idea-22'; sys.path.insert(0, str(I)); import toys_b2 as T
f = H / 'levels.json'; V = json.loads((f if f.exists() else I / 'levels2.json').read_text())
if isinstance(V, dict): V = V['levels']
SAY = {'holding yourself': "Now you're holding yourself: one step and you can't stop.", 'hold each other': "You're holding each other: you step, he steps, and so on until one of you bumps."}
for v in V:
    for k, t in SAY.items():
        if k in v.get('help', ''): v['help'] = t
V = [{k: v.get(k, '') for k in ('name', 'help', 'rows', 'hold')} for v in V]
js = 'const LEVELS=[\n' + ',\n'.join(json.dumps(v, ensure_ascii=False) for v in V) + "\n];\nif(typeof module!=='undefined')module.exports=LEVELS;\n"
(H.parent / 'play' / 'levels.js').write_text(js, encoding='utf-8')
key = lambda s: ';'.join(f'{x},{y}' for x, y in s[0]) + '|' + ''.join(h or '-' for h in s[1])
out = []
for v in V:
    L = T.Level(v['name'], v['rows'], v['hold']); seen = {L.start}; q = [L.start]; all_ = []
    for a in q:
        for d in 'UDLR':
            b = L.step(a, d); all_.append([key(a), d, key(b), L.won(b)])
            if b not in seen and not L.won(a): seen.add(b); q.append(b)
    out.append({'path': L.solve()[0], 'all': all_}); print(v['name'], '|', out[-1]['path'], '| rooms', len(q), '|', v['help'])
if len(sys.argv) > 1: Path(sys.argv[1]).write_text(json.dumps(out))
