"""sheet.py <pictures dir> <dest dir> [columns=7] [width=270] [rows=3]: labelled contact sheets, then the logs."""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1], sys.argv[2]; COLS, W, ROWS = (list(map(int, sys.argv[3:6])) + [7, 270, 3][len(sys.argv[3:6]):]); HEAD, GAP = 20, 6; font = ImageFont.load_default(14); files = sorted(glob.glob(src + '/*.jpg')); sheets = []
def cell(f):
    im = Image.open(f).convert('RGB'); return os.path.basename(f)[4:-4], im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
rows = [[cell(f) for f in files[i:i + COLS]] for i in range(0, len(files), COLS)]
for n, i in enumerate(range(0, len(rows), ROWS), 1):
    rs = [(r, max(m.height for _, m in r) + HEAD) for r in rows[i:i + ROWS]]; s = Image.new('RGB', (COLS * (W + GAP) - GAP, sum(h for _, h in rs)), 'white'); d = ImageDraw.Draw(s); y = 0
    for r, h in rs:
        for c, (name, im) in enumerate(r):
            while d.textlength(name, font=font) > W - 4: name = name[:-1]
            d.text((c * (W + GAP) + 3, y + 1), name, fill='black', font=font); s.paste(im, (c * (W + GAP), y + HEAD))
        y += h
    s.save(f'{dst}/sheet{n:02}.png'); sheets.append(n)
for t in ('check.txt', 'player.txt', 'all.txt'):
    if os.path.exists(f'{src}/{t}'): print(open(f'{src}/{t}').read().strip())
print(len(files), 'pictures in', len(sheets), 'sheets')
