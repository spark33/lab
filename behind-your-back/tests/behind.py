"""Behind Your Back: the exact rule. play(level, seq) -> dict(outcome, why, frames).

level = dict(room=[...], visitors=[...], goal={...}, mirror=None|'L'|'R')
  room: one string per place, left to right: '' empty, 'mum', 'boy+biscuit', 'dad+present'.
  who: mum dad granny boy sister bday(birthday girl) dog.   A visitor may also carry: 'granny+biscuit'.
  goal: {'has':'sister'}  she ends with the biscuit, nobody caught ('dog' = the dog ate it)
        {'catch':'boy'}   he is caught (anyone else caught = miss)
        {'safe':1}        nobody caught
seq = [(visitor index, place 0..n-1), ...]
Choices where the text was open:
 a. If two people are caught at the same moment, a catch goal wins only if all the caught are the wanted one.
 b. The mirror is looked at only by the visitor, never by others who happen to face it.
 c. A thief who takes the biscuit is "caught" exactly like the first holder.
 d. Grown-ups may hold a biscuit and are as guilty as children.
 e. A held-in-front thing is never seen by people already in the room, even a parent (rule 6 as written).
 f. A visitor holding a thing holds it openly; people it is guilty in front of have their eyes on him but
    that would be odd, so levels must not bring a carrier in while such a person is present (we call it a catch).
"""
from itertools import permutations
KIDS={'boy','sister','bday'}
def guilty(thing,who): return (thing=='biscuit' and who in('mum','dad')) or (thing=='present' and who=='bday')
def parse(s):
    if not s: return None
    w,_,t=s.partition('+'); return [w,t or None,None,False]   # who, thing, facing -1/1/None, hidden
def snap(R): return [None if c is None else dict(who=c[0],thing=c[1],faces=c[2],hidden=c[3]) for c in R]
def land(R,v,p,mirror,fr=None):
    """Puts v on place p. Returns (caught list, events)."""
    n=len(R); ev=[]
    def f(k,**d):
        if fr is not None: fr.append(dict(kind=k,room=snap(R),**d))
    R[p]=v; f('arrive',who=v[0],place=p)
    for i,c in enumerate(R):
        if c and i!=p: c[2]=1 if p>i else -1; c[3]=False
    f('turn',towards=p)
    caught=[]
    if v[1]:
        for i,c in enumerate(R):
            if c and i!=p and guilty(v[1],c[0]): caught.append((v[0],c[0],'open'))
    for i,c in enumerate(R):
        if c and i!=p and c[1] and guilty(c[1],v[0]): c[3]=True
    if any(c and c[3] for c in R): f('hide')
    for d in(-1,1):
        moved=True
        while moved:
            moved=False; i=p+d
            while 0<=i+d<n:
                a,b=R[i],R[i+d]
                if a and a[3] and a[1]=='biscuit' and b:
                    if b[0]=='dog':
                        a[1]=None;a[3]=False;moved=True;ev.append(('eat',a[0]));f('eat',frm=i,to=i+d);break
                    if b[0] in KIDS and b[1] is None:
                        a[1]=None;a[3]=False;b[1]='biscuit';b[3]=True;moved=True
                        ev.append(('take',a[0],b[0]));f('take',frm=i,to=i+d);break
                i+=d
        i=p+d
        while 0<=i<n:
            a=R[i]
            if a and a[3]:
                j=i+d
                while 0<=j<n and R[j] is None: j+=d
                if 0<=j<n:
                    w=R[j][0]
                    if guilty(a[1],w): caught.append((a[0],w,'behind'));f('caught',holder=i,by=j)
                    else:
                        ev.append(('wink' if w=='granny' else 'blank',a[0],w)); f('seen_harmless',holder=i,by=j)
                elif mirror==('L' if d<0 else 'R'):
                    caught.append((a[0],v[0],'mirror'));f('caught',holder=i,by=p,mirror=mirror)
                else: ev.append(('nobody',a[0]))
            i+=d
    return caught,ev
def goal_met(R,goal,eaten):
    if 'has' in goal:
        if goal['has']=='dog': return eaten
        return any(c and c[0]==goal['has'] and c[1]=='biscuit' for c in R)
    return 'safe' in goal
def start(level): return [parse(s) for s in level['room']]
def play(level,seq,frames=True):
    R=start(level); fr=[dict(kind='start',room=snap(R))] if frames else None; evs=[]; eaten=False; g=level['goal']
    for k,(vi,p) in enumerate(seq):
        if R[p] is not None: raise ValueError('place taken')
        c,e=land(R,parse(level['visitors'][vi]),p,level.get('mirror'),fr); evs.append(e+[('caught',)+x for x in c])
        eaten|=any(x[0]=='eat' for x in e)
        if c:
            ok='catch' in g and all(x[0]==g['catch'] for x in c)
            return dict(outcome='win' if ok else 'miss',why='caught: '+', '.join(f'{a} by {b} ({h})' for a,b,h in c),frames=fr,events=evs,used=k+1,end=R)
    ok=len(seq)==len(level['visitors']) and goal_met(R,g,eaten)
    return dict(outcome='win' if ok else 'miss',why='all in, goal '+('met' if ok else 'not met'),frames=fr,events=evs,used=len(seq),end=R)
def sequences(level):
    """All full orderings; look-alike visitors (mum/dad) are counted once each only if identical strings."""
    free=[i for i,s in enumerate(level['room']) if not s]; V=level['visitors']; seen=set()
    for o in permutations(range(len(V))):
        for ps in permutations(free,len(V)):
            key=tuple((V[i] if V[i] not in('mum','dad') else 'parent',p) for i,p in zip(o,ps))
            if key in seen: continue
            seen.add(key); yield list(zip(o,ps))
def solve(level):
    al=list(sequences(level)); w=[s for s in al if play(level,s,False)['outcome']=='win']; return w,len(al)
def say(level,s): return ', '.join(f"{level['visitors'][i]} P{p+1}" for i,p in s)
