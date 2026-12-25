"""Writes ../play/levels.js in the PROGRESS.md order, and (with an argument) every legal play's outcome as JSON for the test.
Names, looks and places are shuffled per level; the marked lady and the right first tap never sit where they sat a level before."""
import json, random, sys
from itertools import product
from pathlib import Path
sys.dont_write_bytecode = True
H = Path(__file__).resolve().parent; sys.path.insert(0, str(H.parent.parent / 'work' / 'idea-17'))
import play as P
ORDER = [9, 10, 11, 4, 1, 2, 5, 8, 6, 7, 3]
raw = P.levels(); out = []; prev = None
for i, n in enumerate(ORDER):
    for seed in range(1000):
        r = random.Random(7000 + 100 * i + seed); f = dict(zip('abcd', r.sample(P.FN, 4))); l = dict(zip('ABCD', r.sample(P.LN, 4))); L = raw[n]
        s = [(l[k], f[k.lower()]) for k in 'ABCD']; r.shuffle(s); seat = [a for a, _ in s]
        B = {'frogs': {f[k]: [l[x] for x in v] for k, v in L['frogs'].items()}, 'ladies': {l[k]: [f[x] for x in v] for k, v in L['ladies'].items()},
             'start': s, 'want': [(l[a], f[b]) for a, b in L['want']], 'taps': L['taps'], 'win': [l[w] for w in L['win']]}
        key = (seat.index(B['want'][0][0]), seat.index(B['win'][0]), B['want'][0][0], B['want'][0][1])
        if not prev or all(a != b for a, b in zip(key, prev)): break
    prev = key; out.append(B)
(H.parent / 'play' / 'levels.js').write_text('// Made by work/make-levels.py. Lists run from most liked to least; start is [lady, frog] per place.\nvar LEVELS = [\n' + ',\n'.join(json.dumps(B) for B in out) + '\n];\nif (typeof module !== "undefined") module.exports = LEVELS;\n')
exp = []
for B in out:
    rows = []
    for t in product(P.LN, repeat=B['taps']):
        now = dict(B['start']); ok = True; done = []
        for x in t:
            if not now[x]: ok = False; break
            now, _, _ = P.tap(B, now, x); done.append(x)
            if P.won(B, now): break
        if ok and [done, now, P.won(B, now)] not in rows: rows.append([done, now, P.won(B, now)])
    wins = [r[0] for r in rows if r[2]]; assert wins == [B['win']], (wins, B['win']); exp.append(rows)
if len(sys.argv) > 1: Path(sys.argv[1]).write_text(json.dumps(exp))
print(len(out), 'levels, each with one winning play:', [B['win'] for B in out])
