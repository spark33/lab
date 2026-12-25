"""Python port of engine.js (growth + win check)."""
import math
DIRS=[(0,1),(1,0),(1,-1),(0,-1),(-1,0),(-1,1)]
def rot(q,r,n):
    for _ in range(n%6): q,r=q+r,-q
    return q,r
def xy(q,r): return q*math.sqrt(3)/2, r+q/2
def und(q,r): return 2*r+q<0
def end(s): return s[0]+DIRS[s[2]][0], s[1]+DIRS[s[2]][1]
def grow(level,cards):
    stone={tuple(x) for x in level.get('stones',[])}; segs=[];blocked=[];touched={(0,0):0};seen=set()
    buds=[(0,0,0,'A')]
    for day in range(1,level['days']+1):
        nxt={}
        for (bq,br,h,c) in buds:
            card=cards.get(c)
            if not card or not card['stems']: nxt[(bq,br,h,c)]=1; continue
            alive={(0,0)}
            for s in card['stems']:
                if (s[0],s[1]) not in alive: continue
                oq,o_r=rot(s[0],s[1],h); d=(s[2]+h)%6; q,r=bq+oq,br+o_r; e=(q+DIRS[d][0],r+DIRS[d][1])
                if e in stone or und(*e): blocked.append((q,r,d,day)); continue
                l=end(s); alive.add(l); i=frozenset([(q,r),e])
                if i not in seen: seen.add(i); segs.append((q,r,d,day))
                touched.setdefault(e,day)
                b=card['buds'].get(l)
                if b: nxt[(e[0],e[1],d,b)]=1
        buds=list(nxt)
        if len(segs)>6000: break
    return dict(segs=segs,blocked=blocked,touched=touched,buds=buds)
def check(level,cards,g=None):
    g=g or grow(level,cards); ends={(b[0],b[1]) for b in g['buds']}; t=g['touched']
    md=[x for x in level['drops'] if tuple(x) not in t]; hn=[x for x in level['nests'] if tuple(x) in t]; mb=[x for x in level['blooms'] if tuple(x) not in ends]
    used=sum(len(c['stems']) for k,c in cards.items() if k not in level.get('locked',{}))
    return dict(ok=0<used<=level['budget'] and not md and not hn and not mb,missedDrops=md,hitNests=hn,missedBlooms=mb,used=used)
