import sys,json
from PIL import Image,ImageDraw,ImageFont
DQ=[0,1,1,0,-1,-1];DR=[1,0,-1,-1,0,1]
def F(s):
    try:return ImageFont.truetype('DejaVuSans.ttf',s)
    except:return ImageFont.load_default(s)
def cell(L,W,H,label,S=2,ymax=11.6):
    im=Image.new('RGB',(W*S,H*S),'#f3d98a');d=ImageDraw.Draw(im);u=min(W/13.6,(H-34)/(ymax+.8))*S;ox=W*S/2;oy=H*S-24*S
    P=lambda q,r:(ox+q*.8660254*u,oy-(r+q/2)*u)
    d.line((0,oy,W*S,oy),fill='#8a5a3a',width=S)
    for q,r,k,day,c in L['segs']:
        a=P(q,r);b=P(q+DQ[k],r+DR[k]);d.line((*a,*b),fill='#1f6b45' if c==1 else '#6fae5a',width=int((5.5-day*.7)*S*u/S/26+1))
    def dot(p,R,f,o,w=2):x,y=P(*p);R*=u;d.ellipse((x-R,y-R,x+R,y+R),fill=f,outline=o,width=w*S)
    for g in L['blooms']:dot(g,.38,None,'#c2185b',3)
    for g in L['drops']:dot(g,.24,'#2f7de0','#fff',1)
    for g in L['nests']:dot(g,.33,'#7a4a21','#2d1606',2)
    # twigs
    for i,n in enumerate('AB'):
        t=L.get(n)
        if not t:continue
        bx=(26 if i==0 else W-26)*S;by=(62)*S;v=13*S
        T=lambda q,r:(bx+q*.866*v,by-(r+q/2)*v)
        d.rectangle((bx-24*S,by-44*S,bx+24*S,by+6*S),fill='#fff6dc')
        for q,r,k,c in t:d.line((*T(q,r),*T(q+DQ[k],r+DR[k])),fill='#1f6b45' if i==0 else '#6fae5a',width=3*S)
        for q,r,k,c in t:
            if c:
                x,y=T(q+DQ[k],r+DR[k]);d.ellipse((x-4*S,y-4*S,x+4*S,y+4*S),fill='#f06292' if c==1 else '#fff',outline='#333',width=S)
    d.text((4*S,H*S-19*S),label,fill='#222',font=F(10*S))
    return im.resize((W,H),Image.LANCZOS)
if __name__=='__main__':
    out,cols,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);Ls=[]
    for f in sys.argv[5:]:
        f,_,rng=f.partition(':');a,b=(map(int,rng.split('-')) if rng else (0,99))
        for i,l in enumerate(open(f)):
            if a<=i<b:Ls.append((f.split('/')[-1][:-6]+'#%d'%i,json.loads(l)))
    R=(len(Ls)+cols-1)//cols;im=Image.new('RGB',(cols*W,R*H))
    for i,(n,L) in enumerate(Ls):im.paste(cell(L,W-3,H-3,f"{n} d{L['days']} par{L['par']} ans{L['answers']}/{L['plants']} st{L['stems']}"),(i%cols*W,i//cols*H))
    im.save(out)
