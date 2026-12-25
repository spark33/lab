"""python3 make-levels.py [expected.json]: play/levels.js from final-levels.json (or levels.json), and every play with its end state and events."""
import json, sys
from pathlib import Path
sys.dont_write_bytecode = True
H = Path(__file__).resolve().parent; sys.path.insert(0, str(H)); import baby as R
f = next(p for p in (H / 'final-levels.json', H / 'levels.json') if p.exists()); Ls = json.loads(f.read_text())
keep = ('name', 'n', 'who', 'things', 'gates', 'garden', 'sofas', 'cloths', 'cot', 'pocket', 'moves', 'goal', 'say', 'note')
out = [{k: L[k] for k in keep if k in L} for L in Ls]
(H.parent / 'play/levels.js').write_text('// written by work/make-levels.py\n(function(g){g.LEVELS=[\n' + ',\n'.join(json.dumps(L, ensure_ascii=False) for L in out) + "\n];if(typeof module!=='undefined')module.exports=g.LEVELS;})(typeof window!=='undefined'?window:globalThis);\n")
if len(sys.argv) > 1:
    X = []
    for L in Ls:
        o = []
        def go(S, play, evs):
            k = bool(play) and R.won(L, S)
            if k or S['used'] == L['moves'] or not S['pocket']: o.append([play, k, S, evs]); return
            for t in dict.fromkeys(S['pocket']):
                for p in range(1, L['n'] + 1):
                    if p in L.get('sofas', []): continue
                    try: a, ev = R.move(L, S, t, p)
                    except ValueError: continue
                    go(a, play + [[t, p]], evs + [ev])
        go(R.start(L), [], []); X.append(o)
    Path(sys.argv[1]).write_text(json.dumps(X))
print(f.name, len(Ls), 'levels')
