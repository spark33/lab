import glob
from PIL import Image, ImageDraw
H=664; t=[]
for n in sorted(glob.glob('out/*.jpg')):
    i=Image.open(n).convert('RGB'); i=i.resize((round(i.width*H/i.height),H)); c=Image.new('RGB',(i.width+6,H+18),'white'); c.paste(i,(0,16)); ImageDraw.Draw(c).text((2,2),n[4:-4],fill='black'); t.append(c)
rows=[[]]; w=0
for c in t:
    if w+c.width>2000: rows.append([]); w=0
    rows[-1].append(c); w+=c.width
for p in range(0,len(rows),2):
    s=Image.new('RGB',(2000,(H+18)*len(rows[p:p+2])),'white')
    for y,r in enumerate(rows[p:p+2]):
        x=0
        for c in r: s.paste(c,(x,y*(H+18))); x+=c.width
    s.save(f'out/sheet{p//2:02}.png')
