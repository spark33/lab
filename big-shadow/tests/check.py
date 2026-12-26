"""python3 check.py ID : shares of the floor per ending, biggest winning square, blackness; one picture, a few seconds. Run the nine side by side."""
import sys, rule
p=rule._pic(int(sys.argv[1])); XS,ZS=range(5,196,5),range(48,101,2)
for st,S in enumerate(p['states']):
    g={(x,z):rule.ending(p,x,z,st) for x in XS for z in ZS}; n=len(g); c={}
    for e,_ in g.values(): c[e[0]]=c.get(e[0],0)+1
    good={k for k,(e,_) in g.items() if e[3]=='win' or isinstance(e[3],int)}; best=(0,None)
    for x,z in good:
        k=1
        while all((x+5*i,z+2*j) in good for i in range(k+1) for j in range(5*k//2+1)): k+=1
        if k>best[0]: best=(k,(x+5*((k-1)//2),z+2*(5*(k-1)//4)))
    dim=sum(.25<=rule.V(sh).share()<rule.NIGHT for _,sh in g.values())
    print(f"{p['id']}.{st+1} good {100*len(good)/n:.1f}% square {5*best[0]} at {best[1]} dim {100*dim/n:.0f}% |",' '.join(f"{e[0]} {100*c.get(e[0],0)/n:.0f}%" for e in S['ends']),f"blank {100*c.get('blank',0)/n:.0f}%")
