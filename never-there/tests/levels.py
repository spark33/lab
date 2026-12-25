"""Never There: the final fourteen. Same L(...) shape as never.py. python3 levels.py [i ...] checks them and writes levels.json."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'work', 'idea-20'))
sys.dont_write_bytecode = True
import never
from never import L, LEVELS, play, W, H, MINW, MINH
LEVELS.clear()
def mirror():
    """Turn the last level round, left for right."""
    lv = LEVELS[-1]; m = lambda c: c and (W-c[1], W-c[0], c[2], c[3])
    for v in lv['objs'].values(): v[1], v[3] = W-v[3], W-v[1]
    lv['tempt'], lv['right'] = m(lv['tempt']), m(lv['right'])
    for d in [n for n, v in lv['objs'].items() if v[0] == 'dog']:
        lv.setdefault('face', {})[d] = 'right' if lv.get('face', {}).get(d, 'right') == 'left' else 'left'
    for s in lv.get('seesaw', {}).values(): s['pivot'] = W-s['pivot']; s['left'], s['right'] = s['right'], s['left']
# 1 crop the support, things fall
L('Off the branch', dict(trunk=('trunk',1,1,2,11), branch=('branch',2,10,8,11), cat=('cat',6,7,8,9), fish=('fish',6,1,8,2)),
  [('trunk','branch'),('branch','cat')], (0,12,7,14), (0,12,0,10))
# 2 a dog facing away still bites; half a dog does not
L('Looking the other way', dict(trunk=('trunk',1,1,2,11), branch=('branch',2,10,7,11), cat=('cat',5,7,7,9), fish=('fish',5,1,7,2), dog=('dog',7,1,11,3)),
  [('trunk','branch'),('branch','cat')], (0,12,0,10), (0,9,0,10), face={'dog':'right'})
# 3 the top edge is a ceiling
L('Too high', dict(wall=('wall',0,1,1,14), shelf=('shelf',1,6,5,7), cat=('cat',3,7,5,9), fish=('fish',5,5,7,6), balloon=('balloon',5,7,7,9), stone=('stone',5,1,7,2)),
  [('wall','shelf'),('balloon','fish'),('fish','stone')], (0,12,2,14), (0,12,3,12))
mirror()
# 4 the bottom edge is a floor
L('Dinner on a post', dict(post=('post',3,1,5,5), fish=('fish',3,5,5,6), branch=('branch',5,12,11,13), trunk=('trunk',10,1,11,12), cat=('cat',5,9,7,11)),
  [('trunk','branch'),('branch','cat')], (0,12,0,12), (0,12,5,12))
# 5 two dogs: one loses its face, the other needs its owner
L('One each', dict(crate=('post',0,1,3,4), loose=('dog',0,4,3,6), rock=('stone',3,1,5,5), fish=('fish',3,5,5,6), trunk=('trunk',7,1,8,11), branch=('branch',4,10,9,11), cat=('cat',5,7,7,9), dog=('dog',5,1,9,5), owner=('owner',10,1,12,7)),
  [('trunk','branch'),('branch','cat')], (2,10,0,10), (2,12,0,10), face={'loose':'left','dog':'left'}, lead={'dog':'owner'})
# 6 without its wall the shelf is a lift
L('Going up', dict(wall=('wall',0,1,1,14), shelf=('shelf',1,3,6,4), cat=('cat',4,4,6,6), balloon=('balloon',2,5,4,7), post=('post',6,1,8,8), fish=('fish',6,8,8,9)),
  [('wall','shelf'),('balloon','shelf')], (1,12,0,14), (2,12,0,11))
mirror()
# 7 the dog stays whole and is sent away on its own ledge; it needs the headroom, so the branch has to go from the side
L('Upstairs, please', dict(wall=('wall',0,1,1,14), ledge=('shelf',1,5,7,6), dog=('dog',2,6,7,9), balloon=('balloon',2,3,4,5), prop=('post',5,1,7,5), post=('post',7,1,9,7), fish=('fish',7,7,9,8), cat=('cat',7,9,9,11), branch=('branch',7,12,11,13), trunk=('trunk',11,1,12,13)),
  [('trunk','branch'),('branch','cat'),('wall','ledge'),('balloon','ledge')], (1,12,0,12), (1,11,0,14), face={'dog':'right'})
# 8 cropping the dog's face takes the balloon too: leave the face on, her hand is enough
L('Special delivery', dict(post=('post',1,1,3,7), cat=('cat',1,7,3,9), dog=('dog',3,4,10,6), fish=('fish',3,6,5,7), owner=('owner',5,6,7,11), balloon=('balloon',8,9,10,11), stone=('stone',8,1,10,2)),
  [('balloon','dog'),('dog','stone')], (0,8,3,14), (0,12,3,12), face={'dog':'right'}, lead={'dog':'owner'})
# 9 she is the weight that keeps the cat down
L('The far end', dict(trunk=('trunk',6,1,7,12), branch=('branch',4,11,8,12), ledge=('shelf',5,5,7,6), seesaw=('seesaw',0,1,12,4), owner=('owner',0,2,2,7), cat=('cat',3,2,5,4), dog=('dog',8,4,12,6), fish=('fish',4,9,6,10)),
  [('trunk','branch'),('trunk','ledge'),('branch','fish')], (0,8,0,11), (3,12,0,11), face={'dog':'left'}, lead={'dog':'owner'}, seesaw={'seesaw':dict(pivot=6,left=['owner','cat'],right=['dog'])})
# 10 the teeth can't be cropped: the fish has two ties, and once both are gone it floats out of the dog's reach, up to the branch
L('Next to the dog', dict(wall=('wall',0,1,1,14), trunk=('trunk',11,1,12,13), branch=('branch',1,11,11,12), cat=('cat',2,7,4,9), fish=('fish',4,5,6,6), balloon=('balloon',4,7,6,9), stone=('stone',4,1,6,2), box=('post',6,1,9,4), dog=('dog',6,4,9,6)),
  [('trunk','branch'),('branch','cat'),('balloon','fish'),('fish','stone'),('wall','fish')], (2,12,3,11), (2,12,3,14), face={'dog':'left'})
mirror()
# 11 for once leave the stone: the tied balloon is the leg the cat's shelf comes down on. Both shelves have to drop, by different amounts
L('Table for two', dict(left=('wall',0,1,1,14), shelf=('shelf',1,7,5,8), box=('post',3,8,5,10), fish=('fish',3,10,5,11), post=('post',2,1,4,4), wall=('wall',11,1,12,14), ledge=('shelf',5,10,11,11), cat=('cat',5,11,7,13), balloon=('balloon',6,4,8,6), stone=('stone',6,1,8,2)),
  [('left','shelf'),('wall','ledge'),('balloon','stone')], (1,11,2,14), (1,11,0,14))
# 12 the dog is the spacer under the ceiling
L('Mind your head', dict(trunk=('trunk',0,1,1,14), branch=('branch',1,13,3,14), fish=('fish',1,11,3,12), post=('post',1,1,3,8), wall=('wall',11,1,12,14), shelf=('shelf',3,3,11,4), balloon=('balloon',5,1,7,3), cat=('cat',3,4,5,6), box=('post',8,4,11,5), dog=('dog',8,5,11,9)),
  [('trunk','branch'),('branch','fish'),('wall','shelf'),('balloon','shelf')], (0,8,0,12), (0,11,0,12), face={'dog':'right'})
# 13 its nose has to stay, the ledge stops it
L('Nose first', dict(tree=('trunk',3,1,4,13), branch=('branch',1,13,4,14), fish=('fish',2,11,4,12), post=('post',2,1,4,8), stone=('stone',4,1,6,2), trunk=('trunk',11,1,12,14), ledge=('shelf',9,7,11,8), dog=('dog',4,3,10,5), basket=('post',4,5,6,6), cat=('cat',4,6,6,8), balloon=('balloon',6,5,8,7)),
  [('tree','branch'),('branch','fish'),('trunk','ledge'),('balloon','dog'),('dog','stone')], (0,9,2,13), (0,12,2,13), face={'dog':'right'})
mirror()
# 14 the whole party goes up: her head is what meets the top, and her hand keeps the dog calm
L('Everybody up', dict(wall=('wall',0,1,1,14), shelf=('shelf',1,5,9,6), balloon=('balloon',4,3,6,5), stone=('stone',4,1,6,2), owner=('owner',1,6,3,11), dog=('dog',3,6,7,8), cat=('cat',7,6,9,8), post=('post',9,1,11,9), fish=('fish',9,9,11,10)),
  [('wall','shelf'),('balloon','shelf'),('balloon','stone')], (3,12,3,14), (1,12,3,14), face={'dog':'right'}, lead={'dog':'owner'})

def edges(c): return (c[0]>0)+(c[1]<W)+(c[2]>0)+(c[3]<H)
CROPS = [(l,r,b,t) for l in range(0,W-MINW+1) for r in range(l+MINW,W+1) for b in range(0,H-MINH+1) for t in range(b+MINH,H+1)]
def check(i):
    lv = LEVELS[i]; o = lv['objs']; C, F = o['cat'], o['fish']; full = (0,W,0,H); bad = []
    res = {c: play(lv, c) for c in CROPS}; wins = {c for c in CROPS if res[c][1] == 'won'}
    if full in wins: bad.append('wins uncropped')
    f0 = res[full][0]
    mv = [n for n in o if f0[0][n][1:5] != f0[-1][n][1:5]]
    if mv: bad.append('not at rest: '+' '.join(mv))
    if res[tuple(lv['right'])][1] != 'won': bad.append('right crop fails: '+res[tuple(lv['right'])][2])
    if lv['tempt'] in wins: bad.append('tempting crop wins')
    one = [c for c in wins if edges(c) == 1]
    if one and i: bad.append(f'one edge wins {one[:3]}')
    ns = [n for n in o if o[n][0] not in ('trunk','wall')]
    for a in ns:
        for b in ns:
            p, q = o[a], o[b]
            if a < b and min(p[3],q[3]) > max(p[1],q[1]) and min(p[4],q[4]) > max(p[2],q[2]) and 'seesaw' not in (p[0],q[0]): bad.append(f'{a} overlaps {b}')
    held = {n for t in lv['ties'] for n in t}
    for n in o:
        if n not in held and o[n][0] in ('cat','fish','dog','owner','post','stone'):
            p = o[n]
            if not any(m != n and o[m][0] not in ('trunk','wall') and (o[m][4] == p[2] or o[m][0] == 'seesaw') and o[m][1] < p[3] and p[1] < o[m][3] for m in o): bad.append(f'{n} floats')
    whole = lambda q, c: q[1] >= c[0] and q[3] <= c[1] and q[2] >= c[2] and q[4] <= c[3]
    keep = [c for c in CROPS if whole(C, c) and whole(F, c)]
    a, h = min(c[1]-c[0] for c in keep), min(c[3]-c[2] for c in keep)
    tight = [c for c in keep if c[1]-c[0] == a and c[3]-c[2] == h]; tw = [c for c in tight if c in wins]
    if i >= 4 and len(tw) > .21*len(tight): bad.append('tight crop wins too often')
    vis = [c for c in CROPS if all(min(q[3],c[1]) > max(q[1],c[0]) and min(q[4],c[3]) > max(q[2],c[2]) for q in (C, F))]
    ideas = {}
    for c in wins:
        need = [e for e in range(4) if c[e] != full[e]]
        if not any(tuple(full[e] if k == e else c[k] for k in range(4)) in wins for e in need): ideas.setdefault(''.join('LRBT'[e] for e in need), []).append(c)
    print(f"{i+1} {lv['name']}: win {100*len(wins)/len(vis):.0f}%; tight {len(tw)}/{len(tight)}; tempt {lv['tempt']} {res[tuple(lv['tempt'])][1:]}; right {lv['right']}", ' !! '+'; '.join(bad) if bad else ' ok')
    for k, cs in sorted(ideas.items(), key=lambda z: -len(z[1])):
        print(f"    needs {k:4} x{len(cs):2} ", ' '.join(f"{'LRBT'[e]}{min(c[e] for c in cs)}-{max(c[e] for c in cs)}" for e in range(4) if 'LRBT'[e] in k), ' e.g.', cs[0])
    sl = []
    for e in range(4):
        ok = [v for v in range(15) if (d := tuple(v if k == e else lv['right'][k] for k in range(4))) in wins]
        sl.append('LRBT'[e]+str(ok))
    print('    slack', *sl)
    return bad
if __name__ == '__main__':
    for i in ([int(x)-1 for x in sys.argv[1:]] or range(len(LEVELS))): check(i)
    json.dump(LEVELS, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'levels.json'), 'w'), indent=1)
