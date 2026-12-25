# sheet.py out.png width a.png b.png ... : put screenshots side by side
import sys
from PIL import Image
w=int(sys.argv[2]); im=[Image.open(p).convert('RGB') for p in sys.argv[3:]]; im=[i.resize((w,i.height*w//i.width),Image.LANCZOS) for i in im]
s=Image.new('RGB',(w*len(im)+8*(len(im)-1),max(i.height for i in im)),(90,90,90))
for k,i in enumerate(im): s.paste(i,(k*(w+8),0))
s.save(sys.argv[1])
