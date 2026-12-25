#!/usr/bin/env python3
"""Stdlib copy of world-midway.js rules (levels 5, 7, 8) plus the noisy players of bots.js. There is no node on this box.
usage: midway.py check|main|between|grid <level> [tries]   (check = old rules, to compare with bots.sh)"""
import math,random,sys,time,copy
VMAX,ACC,SUB,D=900.,5000.,.004,1/60
SP,TM,RT,RS=.15,.06,.25,.05
L={5:dict(mid=4,sk=[dict(k='puffer',C=200,d=.12,A=.5,tiredA=.07,rest=.55,then=dict(C=300,d=.25,A=.5,bounce=.12))]),
 7:dict(mid=3,sk=[dict(k='nervous',C=200,d=.1,A=.65,then=dict(C=200,d=.95,A=.5)),dict(k='dreamer',C=60,d=.18,A=.5)]),
 8:dict(mid=3,sk=[dict(k='stiff',C=230,d=.88,A=.5,then=dict(C=80,d=.6,A=.65)),dict(k='hopper',C=80,d=.04,A=.26,then=dict(C=80,d=.6,A=.65))])}
def old(i): l=copy.deepcopy(L[i]); l['mid']=99; return l
cl=lambda x,a,b:a if x<a else b if x>b else x
def wrap(a): a%=360; return a-360 if a>180 else a
class S: pass
class W:
    def __init__(w,l):
        w.l=l; w.state='ready'; w.clean=w.trips=0; w.time=0.; w.ev=[]; w.f=None; w.mid=None; w.sk=[]
        for o in l['sk']:
            s=S(); s.o=o; s.n=0; s.landed=-9; w.sk.append(s)
        w.reset()
    def reset(w):
        w.pos=.1; w.speed=w.held=w.slow=w.vf=0.; w.tgt=w.frm=0.
        if w.f is not None: w.tgt=w.frm=w.pos+wrap(w.f-w.pos)
        w.rest=True
        for s in w.sk: s.st='stand'; s.t=s.T=0; s.jumped=s.go=False; s.run=0
    def finger(w,a):
        if a is None: w.f=None; return
        if w.f is None: w.tgt=w.frm=w.pos+wrap(a-w.pos); w.vf=w.held=0.
        else: d=wrap(a-w.f); w.tgt+=d; w.held+=d
        w.f=a
    def step(w,dt):
        n=math.ceil(dt/SUB-1e-9); h=dt/n; m=(w.tgt-w.frm)/n; raw=m/h; w.frm=w.tgt-m*n
        for i in range(n):
            w.frm=w.tgt if i==n-1 else w.frm+m; w.sub(h,raw)
        w.frm=w.tgt
    def cue(w,s,d,A): s.jumped=True; s.air=A; s.st='windup'; s.t=0; s.T=d
    def sub(w,h,raw):
        w.time+=h
        if w.state in('won','lost'): return
        if w.state=='tripped':
            w.wait-=h; w.speed=0
            if w.wait<=0: w.state='play'; w.reset()
            return
        if w.state=='ready':
            if w.f is None or abs(w.held)<8: return
            w.state='play'
        p0=w.pos
        if w.rest and abs(w.held)<8: want=0.
        else:
            w.vf+=(raw-w.vf)*min(1,h/.03); e=w.frm-w.pos
            if e>360: e-=360; w.tgt-=360; w.frm-=360
            elif e<-360: e+=360; w.tgt+=360; w.frm+=360
            want=w.vf+(1 if e>0 else -1 if e<0 else 0)*min(abs(e)*14,math.sqrt(1.4*ACC*abs(e)))
        want=cl(want,-VMAX,VMAX); w.speed+=cl(want-w.speed,-ACC*h,ACC*h); w.pos+=w.speed*h
        if w.pos<.05: w.pos=.05; w.speed=max(0,w.speed)
        if w.pos>12: w.rest=False
        a=360-p0; b=360-w.pos; on=w.mid=='on'
        for s in w.sk:
            m=s.o.get('then') if on else None
            if m and 'bounce' in m and s.run: continue
            q=m or s.o
            if s.st in('stand','land') and a>q['C']>=b:
                puf='rest' in s.o and not m and s.n>0 and w.time-s.landed<s.o['rest']
                w.cue(s,q['d'],s.o['tiredA'] if puf else q['A'])
        for s in w.sk:
            s.t+=h
            if s.st=='windup' and s.t>=s.T: s.st='air'; s.t=0; s.T=s.air
            elif s.st=='air' and s.t>=s.T: s.st='land'; s.t=0; s.T=.14; s.n+=1; s.landed=w.time
            elif s.st=='land' and s.t>=s.T:
                m=s.o.get('then') if on else None
                if m and 'bounce' in m and s.go: s.go=False; w.cue(s,m['bounce'],m['A'])
                else: s.st='stand'; s.t=0
        if w.f is not None and 140<b<220 and abs(w.speed)<100:
            w.slow+=h
            if w.slow>=.08: w.ev.append('flop'); w.state='tripped'; w.wait=1.3; w.speed=0; return
        else: w.slow=0
        if w.pos<359: return
        bad=next((s for s in w.sk if s.st!='air'),None)
        if bad:
            w.trips+=1; w.pos=360; w.speed=0
            w.ev.append('%s@%d %s'%(bad.o['k'],w.clean,'late' if bad.jumped and bad.st!='windup' else 'soon'))
            if w.trips>=3: w.state='lost'
            else: w.state='tripped'; w.wait=1.3
            return
        w.clean+=1; w.pos-=360; w.tgt-=360; w.frm-=360
        for s in w.sk: s.jumped=False; s.run+=1; s.go=True
        w.ev.append('clean')
        if w.clean>=6: w.state='won'; return
        if w.clean==w.l['mid']-1: w.mid='sign'
        elif w.clean==w.l['mid']: w.mid='on'
def run(lv,f,seed,why=None):
    """f(w) -> [(phi, speed),...] asked at the start of every turn; same hand noise as bots.js"""
    w=W(lv); r=random.Random(seed); t=0; w.finger(0)
    def start():
        p=360; out=[]
        for e,v in f(w):
            g=1 if e<p else -1; vv=max(20,v*(1+SP*r.gauss(0,1))); p=e
            out.append((-1e9 if e<=0 else e-g*vv*TM*r.gauss(0,1),vv,g))
        return out
    P=start(); i=0; phi=360.; v=0.
    while t<60:
        t+=D
        if w.state=='tripped':
            w.finger(None); w.step(D)
            if w.state!='tripped': phi=360.; v=0.; w.finger(0); P=start(); i=0
            continue
        while i<len(P)-1 and (phi<=P[i][0] if P[i][2]>0 else phi>=P[i][0]): i+=1
        tv=cl(P[i][1]*P[i][2],-900,900); v+=cl(tv-v,-ACC*D,ACC*D); phi=min(360,phi-v*D)
        w.finger((360-phi)%360); w.step(D)
        for e in w.ev:
            if e=='clean': phi+=360; P=start(); i=0
            elif why is not None: why[e]=why.get(e,0)+1
        w.ev.clear()
        if w.state in('won','lost'): return w.state=='won',t,w.trips
    return False,t,w.trips
def rate(lv,f,n,s0=1,why=None): return round(100*sum(run(lv,f,s0*1000+i,why)[0] for i in range(n))/n)
fl=lambda *q:(lambda w:q)
def sw(a,b,at='on'): return lambda w: b if w.mid=='on' or (at=='sign' and w.mid) else a
A={5:((240,105),(0,600)),7:((85,420),(0,240)),8:((85,150),(0,700))}
B={5:((0,474),),7:((0,165),),8:((95,350),(0,85))}
BET={5:[((240,125),(0,850)),((240,110),(0,850)),((270,105),(0,800)),((240,200),(0,800)),((270,130),(0,800)),((220,180),(0,850))],
 7:[((0,v),) for v in(200,235,270)]+[((85,300),(0,180)),((100,350),(0,130))],
 8:[((85,170),(0,250)),((85,150),(0,200)),((85,160),(0,300)),((95,150),(0,160)),((0,130),)]}
R=[((k,a),(0,b)) for a in(130,200,300,350,450,600) for b in(130,170,230,300,600) for k in(235,150,100,65) if a!=b]+[((0,v),) for v in(110,130,160,190,240,300,400,520,700)]
if __name__=='__main__':
    m,i=sys.argv[1],int(sys.argv[2]); n=int(sys.argv[3]) if len(sys.argv)>3 else 60; t0=time.time(); lv=L[i]
    if m=='check':
        print(i,'old rules: plan',rate(old(i),fl(*A[i]),n,7))
    if m=='main':
        for nm,f in(('old blind',fl(*A[i])),('new blind',fl(*B[i])),('switch when it holds',sw(A[i],B[i])),('switch at the sign',sw(A[i],B[i],'sign')),
            ('switch at the sign, trip, go back, switch again',lambda w:B[i] if w.mid=='on' or (w.mid and w.trips==0) else A[i]),
            ('switch one trip late',lambda w:B[i] if w.mid=='on' and w.trips else A[i])):
            y={}; print(i,nm,rate(lv,f,n,7,y),dict(sorted(y.items())),flush=True)
    if m=='grid':
        X=sorted(((rate(lv,fl(*q),3),q) for q in R),reverse=True)[:4]
        print(i,'grid top',[(rate(lv,fl(*q),n,7),q) for _,q in X])
    if m=='between':   # hand-picked rhythms that aim between the two halves' windows
        print(i,'between',[(rate(lv,fl(*q),n,7),q) for q in BET[i]])
    print('took',round(time.time()-t0,1))
