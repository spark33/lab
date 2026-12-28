import json,glob,sys,re,collections
R=collections.OrderedDict()
for p in sorted(glob.glob(sys.argv[1])):
    tag=re.sub(r'_\d+\.txt$','',p.split('/')[-1])
    for l in open(p):
        if l[0]!='{': print(p,l[:200]); continue
        d=json.loads(l); q=R.setdefault((d['name'],tag),dict(n=0,w=0,h=[0]*4,e=[0]*4,L=0,h8=0,full=0,st=0,wv=0,warn=[]))
        q['n']+=d['n']; q['w']+=d['win']*d['n']/100; q['wv']+=d['wave']*d['n']; q['L']+=d['lateLosses']; q['h8']+=d['last half sec 8+']; q['full']+=d['fromFull']; q['st']+=d['stuck']; q['warn'].append(d['firstLampToLossSec'][1])
        for i in range(4): q['h'][i]+=d['late waves losing 0/1-3/4-7/8+'][i]; q['e'][i]+=d['waves 1-6'][i]
for k,q in sorted(R.items()):
    leak=sum(q['h'][1:]); print(f"{k[0]:17}{k[1]:10} n{q['n']} win {100*q['w']/q['n']:.0f}% wave {q['wv']/q['n']:.2f} late0/1-3/4-7/8+ {q['h']} 8+share {100*q['h'][3]/max(1,leak):.0f}% lossLate {q['L']} fromFull {q['full']} burst8 {q['h8']} warn {q['warn']} early {q['e']} stuck {q['st']}")
