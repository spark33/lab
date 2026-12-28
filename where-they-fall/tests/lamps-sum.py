# lamps-sum.py <dir> : one line per setting and bot. File names: <setting>_<from>.txt
import json,glob,sys,collections
R=collections.defaultdict(lambda: collections.defaultdict(list))
for p in sorted(glob.glob(sys.argv[1]+'/*_*.txt')):
    tag=p.split('/')[-1].rsplit('_',1)[0]
    for l in open(p):
        if l[0]!='[': print(p,l[:150]); continue
        d=json.loads(l); R[tag][d[0]].append(d); R[tag]['ALL'].append(d)
for tag in sorted(R):
    for b in ('newcomer','careful','good','goodslow','ALL'):
        g=R[tag][b]; n=len(g); late=[(d,i,w) for d in g for i,w in enumerate(d[5]) if w[0]>=7]
        h=[0]*4
        for d,i,w in late: h[0 if w[2]==0 else 1 if w[2]<=3 else 2 if w[2]<=7 else 3]+=1
        fatal=[(d,i,w) for d,i,w in late if w[3]]; full=sum(w[1]>=10 for _,_,w in fatal)
        two=sum(w[1]>=10 or (i>0 and d[5][i-1][1]>=10) for d,i,w in fatal)       # ten lamps to none within two waves
        hit=[d for d in g if any(w[0]>=7 and w[2]>=4 and not w[3] for w in d[5])]   # runs that took a heavy late wave (4+) and lived
        e=[w for d in g for w in d[5] if w[0]<7]; el=sum(w[2] for w in e)/n; ed=sum(w[3] for w in e)
        print(f"{tag:14}{b:9} n{n} win {100*sum(d[2] for d in g)/n:.0f}% wave {sum(d[5][-1][0] for d in g)/n:.1f} late 0/1-3/4-7/8+ {h} deaths {len(fatal)} fromFull {full} in2waves {two} heavyLived {len(hit)} thenWon {sum(d[2] for d in hit)} early lamps/run {el:.1f} deaths {ed} stuck {sum(d[3] for d in g)}")
