"""sheet.py <pictures dir> <dest dir>: contact sheets, 7 to a row at 270 px, then the log."""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1], sys.argv[2]; W, COLS, HEAD, GAP = 270, 7, 18, 6; font = ImageFont.load_default(13); files = sorted(glob.glob(src + '/*.jpg')); rows, used, sheets = [], 0, []
for i in range(0, len(files), COLS):
    row = [(os.path.basename(f)[4:-4], (lambda im: im.resize((W, round(im.height * W / im.width)), Image.LANCZOS))(Image.open(f).convert('RGB'))) for f in files[i:i + COLS]]; h = max(m.height for _, m in row) + HEAD
    if used + h > 1500 and rows: sheets.append(rows); rows, used = [], 0
    rows.append((row, h)); used += h
if rows: sheets.append(rows)
for n, rs in enumerate(sheets, 1):
    s = Image.new('RGB', (COLS * (W + GAP) - GAP, sum(h for _, h in rs)), 'white'); d = ImageDraw.Draw(s); y = 0
    for row, h in rs:
        for c, (name, im) in enumerate(row): d.text((c * (W + GAP) + 3, y + 1), name, fill='black', font=font); s.paste(im, (c * (W + GAP), y + HEAD))
        y += h
    s.save(f'{dst}/sheet{n}.png')
for t in ('player.txt', 'check.txt'):
    if os.path.exists(f'{src}/{t}'): x = open(f'{src}/{t}').read(); print(x if t == 'player.txt' else '\n'.join(l for l in x.splitlines() if 'BAD' in l or 'good' in l))
print(len(files), 'pictures in', len(sheets), 'sheets')
