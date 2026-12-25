# small.py <dir>: sheets down to 32 flat colours, so a player's pictures don't fill the disk
import sys,glob,os
from PIL import Image
for f in glob.glob(sys.argv[1]+'/sheet*.png'):
    a=os.path.getsize(f); Image.open(f).convert('RGB').quantize(32,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(f); print(f,a//1024,'->',os.path.getsize(f)//1024,'KB')
