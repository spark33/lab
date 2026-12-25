# Everyone's Standing: critic sim. metres/seconds; 50 px = 1 m (bus inside 7 m = 350 px). x=0 rear, 7 front.
import random,math,json,sys,time
DT=.025; W=7.0; GAS=3.0; BRK=5.0; LAG=10
ROLL={'orange':(1.0,.35,5/7),'crate':(1.8,1.2,1.0),'pram':(.2,.12,1.0)} # stick, rolling/sliding drag, share of push
PER={'man':(1.6,.15,1.0,.35),'balloon':(2.4,.06,1.0,9)}  # period, damping, length, tip angle
SL_TAU=.35; SL_TIP=1.5; SL_FLIP=2.3; WAKE=1.5
def sim(L,pol,rng,noise=True,trace=None):
    road=L['road'];vm=L.get('vmax',8.);T=L.get('time',40)
    B=[[b['k'],b.get('x',0.),0.,b] for b in L['bodies']]
    v=L.get('v0',0.);pos=t=0.;lp=0.;hist=[];mem={'rng':rng};cur=0.;want=0.;due=0.;gain=1.;pend=0.
    R={k:(2*math.pi/p[0],p[1],p[2],p[3]) for k,p in PER.items()}
    hit=[0]*len(B)
    while t<T:
        o=(v,pos,[(b[1],b[2]) for b in B],t,hit[:]);hist.append(o)
        ob=hist[max(0,len(hist)-1-(LAG if noise else 0))]
        u=pol(ob,mem,L)
        u=max(-BRK,min(GAS,u))
        if abs(u-pend)>.25 or (u==0)!=(pend==0):
            if noise and (abs(u-pend)>.6 or (u==0)!=(pend==0)): gain=max(.5,rng.gauss(1,.12)); due=t+abs(rng.gauss(0,.06))
            pend=u
        elif u!=pend: pend=u
        if t>=due: want=pend*gain
        cur+=max(-25*DT,min(25*DT,want-cur))   # lever slews 25 m/s3
        a=max(-BRK,min(GAS,cur))
        nv=v+a*DT
        if nv>vm: nv=vm
        if nv<0: nv=0.
        a=(nv-v)/DT; v=nv; pos+=v*DT; t+=DT
        lp+=(a-lp)*DT/SL_TAU
        for i,b in enumerate(B):
            k=b[0]
            if k in ROLL:
                s,d,sh=ROLL[k];x,w=b[1],b[2]
                if w==0 and abs(a)<=s: continue
                f=-a*sh
                if w==0: w+=(f-math.copysign(d,f))*DT
                else:
                    nw=w+(f-math.copysign(d,w))*DT
                    w=0. if (nw*w<0 and abs(a)<=s) else nw
                x+=w*DT
                if x<0 or x>W:
                    if k=='pram' and abs(w)>WAKE: return 'pram woke',o,t
                    x=0. if x<0 else W
                    w=-.25*w if abs(w)>.4 else 0.
                b[1]=x;b[2]=w
            elif k=='sleeper':
                if b[1]==0:
                    if lp>SL_TIP:b[1]=-1.
                    elif lp<-SL_TIP:b[1]=1.
                elif b[1]<0 and lp<-SL_FLIP:b[1]=1.
                elif b[1]>0 and lp>SL_FLIP:b[1]=-1.
            else:
                w0,z,l,tip=R[k];s=1 if k=='balloon' else -1
                b[2]+=(-w0*w0*b[1]-2*z*w0*b[2]+s*a/l)*DT;b[1]+=b[2]*DT
                if k=='man' and abs(b[1])>tip:return 'man fell',o,t
                if k=='balloon' and b[1]>=b[3].get('reach',9):hit[i]=1
        if trace is not None:trace.append((t,v,pos,a,[round(b[1],2) for b in B]))
        if pos>road:return 'ran past',o,t
        if v==0 and pos>road-8 and all(b[2]==0 for b in B if b[0] in ROLL):
            for i,b in enumerate(B):
                g=b[3].get('goal')
                if b[0]=='balloon':
                    if not hit[i]:return 'balloon missed',o,t
                elif b[0]=='sleeper':
                    if g and b[1]!=g:return 'sleeper wrong',o,t
                elif g and not g[0]<=b[1]<=g[1]:return b[0]+' wrong',o,t
            return 'WIN',o,t
    return 'late',o,t
def stop(o,L,s):   # coast, then brake about s so as to halt ~3 m before the end
    d=max(.3,L['road']-3-o[1]-o[0]*.25);n=o[0]**2/(2*d)
    if o[0]<.4 and d>3:return .6
    return -max(n,.3) if (n>=s*.93 or d<1) else 0.
def two(a1,a2,vt=99):
    def p(o,m,L):
        vt2=min(vt,L.get('vmax',8.)-.1)
        if not m.get('b'):
            d=L['road']-3-o[1]-o[0]*.35
            if o[0]**2/(2*a2)>=d:m['b']=1
            elif o[0]>=vt2:m['c']=1
            if not m.get('b'):return 0. if m.get('c') else a1
        if o[0]<.3 and L['road']-o[1]>7:return .6
        return -max(a2,min(5,o[0]**2/(2*max(.3,L['road']-1-o[1])))) if a2<2 else -a2
    return p
def cyc(g,t1,b,t2,s):
    def p(o,m,L):
        if m.get('s') or o[0]**2/(2*max(.3,L['road']-3-o[1]-o[0]*.25))>=s*.93:m['s']=1;return stop(o,L,s)
        return g if (o[3]%(t1+t2))<t1 else -b
    return p
def rnd(o,m,L):
    r=m['rng']
    if m.get('s') or o[0]**2/(2*max(.3,L['road']-3-o[1]))>=1.8:m['s']=1;return stop(o,L,1.8)
    if o[3]>=m.get('n',0):m['n']=o[3]+r.uniform(.3,1.8);m['u']=r.choice([r.uniform(0,3),r.uniform(0,3),-r.uniform(0,5),0.])
    return m['u']
HAB={'creep-slam':[two(.75,5),two(.75,2.6)],'slam-soft':[two(3,.75),two(1.8,.75)],'gentle':[two(.75,.75)],
 'jiggle':[cyc(2,.4,2,.3,.8),cyc(3,.8,2,.7,1.5)],'one cycle':[cyc(1.6,2,1.6,1.4,1.5)],'random':[rnd]}
# ---- intended plans: phases that look at (late) bodies
def ph(m,n=None):
    if n is not None:m['p']=n
    return m.get('p',0)
def P_front(o,m,L,brake=2.6):
    return two(.75,brake)(o,m,L)
def P_back(o,m,L):           # firm gas till orange is at the back, then soft
    x=o[2][0][0]
    if ph(m)==0:
        if x<.6 or o[0]>7.8:ph(m,1)
        else:return 1.7
    if o[0]<2 and L['road']-o[1]>20:return .7
    return stop(o,L,.7)
def P_split(o,m,L):          # jolt sleeper back, then medium brake that carries the orange but not the head
    if ph(m)==0:
        if o[2][1][0]==-1:ph(m,1)
        else:return 2.4
    if ph(m)==1:
        if o[0]>7.7:ph(m,2)
        else:return .7
    return stop(o,L,1.6)
def P_mid(o,m,L):            # creep, dab brake, watch it roll, catch with gas, then soft
    x,w=o[2][0]
    if ph(m)==0:
        if o[0]>6:ph(m,1)
        else:return .75
    if ph(m)==1:
        if w>.9 or x>2.2:ph(m,2)
        else:return -1.7
    if ph(m)==2:
        if w==0 and x>2.6:ph(m,3)
        g=(L['bodies'][0]['goal'][0]+L['bodies'][0]['goal'][1])/2
        if w>0 and x+.3*w+w*w/.7>g+.3:return 1.4 if o[0]<7.6 else .0
        if w==0 and x<2.6 :ph(m,1)
        return 0.
    return stop(o,L,.7)
def P_pram(o,m,L):           # soft till the pram touches the rear wall, then push; same at the front
    x,w=o[2][0]
    if ph(m)==0:
        if x<.05 and w==0:ph(m,1)
        else:return .45
    if ph(m)==1:
        if o[0]>7.7:ph(m,2)
        else:return 1.7
    if ph(m)==2:
        d=L['road']-3-o[1]
        if d<o[0]**2/3.2+60:ph(m,3)
        else:return 0.
    if ph(m)==3:
        if x>6.9 and abs(w)<.3:ph(m,4)
        else:return -.4 if w<.9 else 0.
    return stop(o,L,1.6)
def P_ball(o,m,L):           # push while the balloon swings forward, ease/brake while it swings back
    a,w=o[2][0]
    if o[4][0]:m['s']=1
    if m.get('s') or o[0]**2/(2*max(.3,L['road']-3-o[1]))>.9:
        if o[0]<6 and L['road']-3-o[1]>o[0]**2/2+15 and not m.get('e'):return .75
        m['s']=1;m['e']=1;return stop(o,L,1.)
    lead=w+(-6.85*a)*.3    # where it'll be moving once the hand acts
    return 1.5 if lead>=-.02 else (-1.2 if o[0]>1 else 0.)
def P_pair(o,m,L):           # both to the front wall, then dab gas so they roll back together, soft stop
    (x,w),(y,q)=o[2][0],o[2][1]
    if ph(m)==0:
        if o[0]>7.7:ph(m,1)
        else:return .75
    if ph(m)==1:
        if x>6.6 and y>6.6 and abs(w)<.4 and abs(q)<.4:ph(m,2)
        elif o[0]<1.0:ph(m,0)
        else:return -2.4
    if ph(m)==2:
        if min(w,q)<-.9 or max(x,y)<4.5:ph(m,3)
        else:return 1.7
    if ph(m)==3:
        if w==0 and q==0:ph(m,4)
        return -1.3 if w<0 and x+.3*w-w*w/.7<3.2 and o[0]>.6 else 0.
    if max(x,y)>4.8 and o[0]<6.5 and L['road']-o[1]>25:ph(m,2);return 1.7
    if o[0]<5 and L['road']-o[1]>28:return .75
    return stop(o,L,.7)
def P_sort(o,m,L):           # hard brake moves both forward, medium gas brings only the orange back, soft stop
    x=o[2][0][0];c=o[2][1][0]
    if ph(m)==0:
        if o[0]>7.7:ph(m,1)
        else:return .75
    if ph(m)==1:
        if c>L['bodies'][1]['goal'][0]+.1:ph(m,2)
        elif o[0]<.6:ph(m,0)
        else:return -3.2
    if ph(m)==2:
        if x<.6:ph(m,3)
        elif o[0]>7.8:ph(m,4)
        else:return 1.2
    if ph(m)==4:            # out of speed: let it settle, bleed speed softly, go again
        if o[2][0][1]!=0:return 0.
        if x<.95:ph(m,3)
        elif o[0]<3:ph(m,2)
        return -.7
    if o[2][0][1]!=0 and L['road']-3-o[1]>o[0]**2/1.5:return 0.
    if o[0]<2 and L['road']-o[1]>20:return .7
    return stop(o,L,.7)
PLAN={k[2:]:f for k,f in list(globals().items()) if k.startswith('P_')}
def rate(L,p,n,seed=1):
    w=0;why={}
    for i in range(n):
        r=sim(L,p,random.Random(seed*1000+i))[0];w+=r=='WIN';why[r]=why.get(r,0)+1
    return w/n,why
def bestof(L,ps,n):return max((rate(L,p,n) for p in ps),key=lambda r:r[0])
QUICK=[{'name':'Q1 orange front','road':90,'plan':'front','bodies':[{'k':'orange','x':3.5,'goal':[6,7]},{'k':'man'}]},
{'name':'Q2 orange back','road':90,'plan':'back','bodies':[{'k':'orange','x':3.5,'goal':[0,1]},{'k':'man'}]},
{'name':'Q3 orange front, head back','road':100,'plan':'split','bodies':[{'k':'orange','x':3.5,'goal':[6,7]},{'k':'sleeper','goal':-1},{'k':'man'}]}]
def table(LS,n,nasty=True):
    t0=time.time();cols=list(HAB);tot={}
    for L in LS:
        row={c:rate(L,HAB[c][0],n) if len(HAB[c])==1 else bestof(L,HAB[c],n) for c in cols}
        row['PLAN']=rate(L,PLAN[L['plan']],n)
        if nasty:
            c=[(rate(L,two(a,b,vt),2,7)[0],('two',a,b,vt)) for a in(.75,1.6,2.4) for b in(.75,1.6,2.6) for vt in(4,8)]
            r=random.Random(5);cc=[]
            for _ in range(14):
                q=(r.uniform(.8,3),r.uniform(.4,2.5),r.uniform(.5,4),r.uniform(.3,2),r.choice([.75,1.6]));cc.append((rate(L,cyc(*q),2,7)[0],q))
            b1=max(c,key=lambda z:z[0]);b2=max(cc,key=lambda z:z[0])
            row['tuned2']=rate(L,two(*b1[1][1:]),n);row['tunedcyc']=rate(L,cyc(*b2[1]),n)
            print('   tuned',b1[1],[round(z,1) for z in b2[1]])
        print(L['name'],{k:round(x[0]*100) for k,x in row.items()},'plan fails',{k:x for k,x in row['PLAN'][1].items() if k!='WIN'},round(time.time()-t0,1),'s',flush=True)
if __name__=='__main__':
    if sys.argv[1]=='plans':
        for L in json.load(open('bus-levels.json')):
            r=rate(L,PLAN[L['plan']],20);tr=[];x=sim(L,PLAN[L['plan']],random.Random(3),True,tr)
            print(L['name'],r,x[0],round(x[2],1))
            if r[0]<.7:print([(round(q[0],1),round(q[1],1),round(q[2]),round(q[3],1),q[4]) for q in tr[::50]])
    elif sys.argv[1:]==['quick']:table(QUICK,20,False)
    else:
        LS=json.load(open('bus-levels.json'))
        if len(sys.argv)>2:LS=[LS[int(i)] for i in sys.argv[2].split(',')]
        table(LS,int(sys.argv[1]) if len(sys.argv)>1 else 40,len(sys.argv)<4)
