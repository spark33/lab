"""uv run python check_pics.py : draws frames back from ../play/pics.js and lays them beside the pictures of ../work/idea-35. Sheets go to /dev/shm/wst-art/."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent.parent / 'work' / 'idea-35')); OUT = Path('/dev/shm/wst-art'); OUT.mkdir(exist_ok=True)
import scenes_a, scenes_b, scenes_c, scenes_d
OLD = {**scenes_a.SCENES, **scenes_b.SCENES, **scenes_c.SCENES, **scenes_d.SCENES}; ORDER = (1, 2, 3, 9, 10, 7, 11, 12, 8); INK = '#35292f'
D = json.loads((HERE.parent / 'play' / 'pics.js').read_text().split('=', 1)[1].rstrip().rstrip(';')); Z = 4


def rgba(c): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in range(0, len(c), 2))


def draw(frame, lines, who=()):
    im = Image.new('RGB', (200 * Z, 180 * Z), '#ff00ff'); d = ImageDraw.Draw(im, 'RGBA'); font = ImageFont.load_default
    def ops(L, X, Y):
        for o in L:
            t, c, v = o[0], rgba(o[1]), o[2:]
            if t == 'd':
                a = v[4] if len(v) > 4 else 0; d.polygon([((X + v[0] + v[2] * math.cos(q) * math.cos(a) - v[3] * math.sin(q) * math.sin(a)) * Z, (Y + v[1] + v[2] * math.cos(q) * math.sin(a) + v[3] * math.sin(q) * math.cos(a)) * Z) for q in (i * math.pi / 24 for i in range(48))], fill=c)
            if t == 'p': d.polygon([((X + a) * Z, (Y + b) * Z) for a, b in zip(v[::2], v[1::2])], fill=c)
            if t == 'b': d.rounded_rectangle([(X + v[0]) * Z, (Y + v[1]) * Z, (X + v[0] + v[2]) * Z, (Y + v[1] + v[3]) * Z], v[4] * Z, fill=c)
            if t == 'l':
                q = [((X + a) * Z, (Y + b) * Z) for a, b in zip(v[1::2], v[2::2])]; w = v[0] * Z; d.line(q, fill=c, width=max(1, round(w)))
                for a, b in q: d.ellipse([a - w / 2, b - w / 2, a + w / 2, b + w / 2], fill=c)
            if t == 't': d.text(((X + v[2]) * Z, (Y + v[3]) * Z), v[1], c, font(v[0] * Z), 'mm', stroke_width=1, stroke_fill=c)
            if t == 's':
                m = Image.new('L', im.size, int(255 * v[0])); e = ImageDraw.Draw(m); [e.ellipse([(x - r) * Z, (y - s) * Z, (x + r) * Z, (y + s) * Z], fill=0) for x, y, r, s in v[1]]; im.paste(Image.composite(Image.new('RGB', im.size, c), im, m))
    for i in frame:
        if i[0] != 'B': ops(D['shapes'][i[0]]['ops'], i[1], i[2]); continue
        _, cx, cy, w, h, mx, my = i; x0, y0, x1, y1 = cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2; bx, by = min(max(mx, x0 + 8), x1 - 8), min(max(my, y0 + 6), y1 - 6)
        a, b = (0, 5) if abs(mx - cx) / w > abs(my - cy) / h else (5, 0); tip = (bx + (mx - bx) * .86, by + (my - by) * .86); p = [(q * Z, r * Z) for q, r in ((bx - a, by - b), (bx + a, by + b), tip)]
        d.polygon(p, fill='#ffffff'); d.line(p + p[:1], fill=INK, width=5); d.rounded_rectangle([x0 * Z, y0 * Z, x1 * Z, y1 * Z], 9 * Z, fill='#ffffff', outline=INK, width=5); d.polygon([(bx * Z + (x - bx * Z) * .8, by * Z + (y - by * Z) * .8) for x, y in p], fill='#ffffff')
        n = 14 * Z
        while max(d.textlength(t, font(n)) for t in lines) > (w - 7) * Z: n -= 2
        for k, t in enumerate(lines): d.text((cx * Z, cy * Z + (k - (len(lines) - 1) / 2) * n), t, INK, font(n), 'mm', stroke_width=1, stroke_fill=INK)
    for q in who: x, y = q['x'] * Z, q['y'] * Z; d.ellipse([x - 10, y - 10, x + 10, y + 10], outline='#ff00ff', width=4)
    return im


def main():
    T = (400, 360); starts = []; every = []
    for n, (old, p) in enumerate(zip(ORDER, D['pics']), 1):
        starts.append((f'{n}', OLD[old]['draw'](), draw(p['start'], p['lines'], p['who'].values())))
        for k, g in p['goes'].items():
            pr = [tuple(x.split()) for x in k.split(';')]; fr = OLD[old]['play'](pr)[0]
            for j in (0, 1, 2): every.append((n, k, j, fr[j][0].resize(T, Image.LANCZOS), g['f'][j], p, g))
    def sheet(rows, name, cols=2):
        s = Image.new('RGB', (cols * (2 * T[0] + 20), -(-len(rows) // cols) * (T[1] + 24)), 'white'); d = ImageDraw.Draw(s)
        for i, (t, a, b) in enumerate(rows):
            x, y = i % cols * (2 * T[0] + 20), i // cols * (T[1] + 24); d.text((x + 4, y + 2), t, 'black', ImageFont.load_default(18)); s.paste(a.resize(T, Image.LANCZOS), (x, y + 24)); s.paste(b.resize(T, Image.LANCZOS), (x + T[0], y + 24))
        s.save(OUT / name)
    sheet(starts, 'starts.png')
    from PIL import ImageChops, ImageStat
    bad = []; small = (200, 180); seen = {}
    for n, k, j, a, f, p, g in every:
        key = json.dumps(f)
        if key in seen: continue
        b = draw(f, p['lines']); m = ImageStat.Stat(ImageChops.difference(a.resize(small, Image.BOX).convert('L'), b.resize(small, Image.BOX).convert('L')).point(lambda v: 255 if v > 60 else 0)).mean[0] / 2.55
        seen[key] = 1; bad.append((m, f'{n} {k} f{j} diff {m:.1f}%', a.resize(T, Image.LANCZOS), b.resize(T, Image.LANCZOS)))
    bad.sort(key=lambda r: -r[0]); print(len(bad), 'different frames; worst:', *[r[1] for r in bad[:24]], sep='\n  '); sheet([r[1:] for r in bad[:12]], 'worst.png', 3)
    pick = [r for r in bad if any(r[1].startswith(q) for q in sys.argv[1:])] or [r for r in bad[12:] if ' f2' in r[1]][::4][:18]; sheet([r[1:] for r in pick[:18]], 'sample.png', 3)


if __name__ == '__main__': main()
