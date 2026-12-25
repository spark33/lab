# turns next-bots output (stdin) into a table: bot + evening, one column per variant: all home % / hug % of lifts / throws / cheers / seconds left
import re,sys,collections
T=collections.defaultdict(dict);V=[]
for l in sys.stdin:
    m=re.match(r'(.{5})(\S+?)\s+(\d)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\d+)',l)
    if not m or l[:3]=='var': print(l.strip()[:230]);continue
    v,b,e,ho,a,c,le,t,k,r,h=m.groups()
    T[(b,e)][v]=f'{a}/{h}/{t}/{c}/{le}'
    if v not in V:V.append(v)
print('all/hug/throws/cheers/left'.ljust(15),*[v.rjust(20) for v in V])
for (b,e),d in T.items(): print((b+' '+e).ljust(15),*[d.get(v,'').rjust(20) for v in V])
