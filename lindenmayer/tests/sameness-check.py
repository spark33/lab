# Which levels fall to lazy drawings, to another level's answer, or reuse a red card. Usage: python3 sameness-check.py levels-full.json
import sys,json
from eng import *
L=json.load(open(sys.argv[1]))
f=lambda x:{'stems':x['stems'],'buds':{tuple(map(int,b.split(','))):v for b,v in x['buds'].items()}}
S=[{k:f(x) for k,x in l['solution'].items()} for l in L]
T={'line':[[0,0,0]],'V':[[0,0,5],[0,0,1]],'Y':[[0,0,0],[0,1,5],[0,1,1]],'fir':[[0,0,0],[0,1,0],[0,1,5],[0,1,1]]}
def tips(st):
    fr={(s[0],s[1]) for s in st}; return {'stems':st,'buds':{end(s):'A' for s in st if end(s) not in fr}}
for i,l in enumerate(L):
    r=check(l,S[i]); assert r['ok'] and r['used']==l['par'],l['id']
    lk={k:f(x) for k,x in l.get('locked',{}).items()}
    lazy=[n for n,t in T.items() if check(l,{**lk,'A':tips(t)})['ok']]
    oth=[L[j]['id'] for j in range(len(L)) if j!=i and check(l,{**S[j],**lk})['ok']]
    same=[L[j]['id'] for j in range(i) if sorted(map(tuple,S[j]['A']['stems']))==sorted(map(tuple,S[i]['A']['stems']))]
    print(i+1,l['id'],l['budget'],l['par'],'lazy',lazy,'solved by',oth,'same red stems',same)
