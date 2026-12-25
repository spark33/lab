# sheet.py <out folder>: puts one go's pictures on sheets of eight, go-1.png, go-2.png ...
import sys
from pathlib import Path
from PIL import Image,ImageDraw
D=Path(sys.argv[1]);f=sorted(x for x in D.glob('*.png') if not x.name.startswith('go'));w=390
for k in range(0,len(f),8):
    g=f[k:k+8];I=[Image.open(x).convert('RGB') for x in g];I=[i.resize((w,i.height*w//i.width)) for i in I];h=max(i.height for i in I)+24
    n=min(4,len(I));s=Image.new('RGB',(n*(w+8),-(-len(I)//n)*h),'white');d=ImageDraw.Draw(s)
    for q,i in enumerate(I): s.paste(i,(q%n*(w+8),q//n*h+22));d.text((q%n*(w+8)+4,q//n*h+4),g[q].stem,fill='black',font_size=14)
    s.save(D/f'go-{k//8+1}.png');print('pictures:',D/f'go-{k//8+1}.png')
