"""python3 make-levels.py [expected.json]: play/levels.js from final-levels.json (or the ten drafts), and every play with outcome and events from behind.py."""
import json, sys
from pathlib import Path
sys.dont_write_bytecode = True
H = Path(__file__).resolve().parent; D = H.parent.parent / 'work/idea-19'; sys.path.insert(0, str(D)); import behind as B
f = next(p for p in (H / 'final-levels.json', D / 'levels-behind.json') if p.exists()); Ls = json.loads(f.read_text()); Ls = Ls['levels'] if isinstance(Ls, dict) else Ls
keep = ('name', 'goal_words', 'goal', 'mirror', 'room', 'visitors', 'won_words')
(H.parent / 'play/levels.js').write_text('// written by work/make-levels.py\n(function(g){g.LEVELS=[\n' + ',\n'.join(json.dumps({k: L[k] for k in keep if k in L}, ensure_ascii=False) for L in Ls) + "\n];if(typeof module!=='undefined')module.exports=g.LEVELS;})(typeof window!=='undefined'?window:globalThis);\n", encoding='utf-8')
if len(sys.argv) > 1:
    X = []
    for L in Ls:
        o = []
        for s in B.sequences(L):
            r = B.play(L, s); o.append(dict(seq=s, frames=r['frames'] if len(o) % 7 == 0 else None, **{k: r[k] for k in ('outcome', 'why', 'events', 'used', 'end')}))
        X.append(o)
    Path(sys.argv[1]).write_text(json.dumps(X))
print(f.name, len(Ls), 'levels')
