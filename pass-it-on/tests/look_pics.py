"""uv run python look_pics.py [ends|gardens|both] [scene ...] : plays ../play/pics.js back with PIL and makes contact sheets in /dev/shm/pio2/."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
HERE = Path(__file__).resolve().parent; OUT = Path('/dev/shm/pio2')


def play(d, ops, ax, ay, k):
    """Draws one shape. k = pixels per unit."""
    X = lambda v: (ax + v) * k; Y = lambda v: (ay + v) * k
    for o in ops:
        c = o[1]; v = o[2:]
        if o[0] == 'd':
            x, y, r, q = v[:4]
            if len(v) > 4: s, z = math.sin(v[4]), math.cos(v[4]); d.polygon([(X(x + r * math.cos(t) * z - q * math.sin(t) * s), Y(y + r * math.cos(t) * s + q * math.sin(t) * z)) for t in (i * math.pi / 14 for i in range(28))], fill=c)
            else: d.ellipse([X(x - r), Y(y - q), X(x + r), Y(y + q)], fill=c)
        elif o[0] == 'p': d.polygon([(X(a), Y(b)) for a, b in zip(v[::2], v[1::2])], fill=c)
        elif o[0] == 'l':
            w = v[0] * k; p = [(X(a), Y(b)) for a, b in zip(v[1::2], v[2::2])]; d.line(p, fill=c, width=max(1, round(w)), joint='curve')
            if w > 2: [d.ellipse([a - w / 2, b - w / 2, a + w / 2, b + w / 2], fill=c) for a, b in (p[0], p[-1])]
        elif o[0] == 'b': d.rounded_rectangle([X(v[0]), Y(v[1]), X(v[0] + v[2]), Y(v[1] + v[3])], v[4] * k, fill=c)
        elif o[0] == 't': d.text((X(v[2]), Y(v[3])), v[1], c, ImageFont.load_default(v[0] * k), 'mm')
        else: raise ValueError(o[0])


def frame(P, items, w, h, k, im=None):
    im = im or Image.new('RGB', (int(w * k), int(h * k)), '#ff00ff'); d = ImageDraw.Draw(im)
    for s, x, y, _ in items: play(d, P['shapes'][s]['ops'], x, y, k)
    return im


def small(P, items, w, h, W): return frame(P, items, w, h, W * 2 / w).resize((W, round(W * h / w)), Image.LANCZOS)


def garden(P, l, k=8):
    im = frame(P, l['ground'], 200, 152, k); d = ImageDraw.Draw(im)
    for z in l['paths'].values():
        run = 0
        for a, b in zip(z, z[1:]):
            m = math.dist(a, b); n = max(1, int(m / .5))
            for j in range(n):
                run += m / n
                if run >= 4.2: run = 0; x, y = (a[i] + (b[i] - a[i]) * j / n for i in (0, 1)); d.ellipse([(x - 1.1) * k, (y - 1.1) * k, (x + 1.1) * k, (y + 1.1) * k], fill=l['dots'])
    for q in sorted(l['people'].values(), key=lambda q: q['y']):
        frame(P, q['frame'], 200, 152, k, im); f = ImageFont.load_default(5.6 * k); w = f.getlength(q['label']) / 2 / k + 1; d.text((min(max(q['x'], w), 200 - w) * k, (q['y'] + 5) * k), q['label'], '#35292f', f, 'mm')
    return im


def sheet(cells, cols, name):
    w = max(c.width for c in cells) + 8; rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]; hs = [max(c.height for c in r) + 8 for r in rows]; o = Image.new('RGB', (w * cols, sum(hs)), 'white'); y = 0
    for r, h in zip(rows, hs):
        for i, c in enumerate(r): o.paste(c, (i * w, y))
        y += h
    OUT.mkdir(exist_ok=True); o.save(OUT / name, compress_level=3); print(OUT / name, o.size)


def titled(im, t, c='#35292f'):
    f = ImageFont.load_default(15); lines = ['']
    for w in t.split(): lines = lines + [w] if f.getlength(lines[-1] + ' ' + w) > im.width - 8 else lines[:-1] + [(lines[-1] + ' ' + w).strip()]
    o = Image.new('RGB', (im.width, im.height + 18 * len(lines) + 4), '#fff6e4'); o.paste(im, (0, 0)); [ImageDraw.Draw(o).text((4, im.height + 1 + 18 * i), s, c, f) for i, s in enumerate(lines)]; return o


def main(a):
    P = json.loads((HERE.parent / 'play' / 'pics.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip().rstrip(';')); what = a[0] if a else 'both'; pick = [int(x) for x in a[1:]] or range(1, 10); L = [l for l in sorted(P['levels'], key=lambda l: l['scene']) if l['scene'] in pick]
    if what != 'gardens':
        for i in range(0, len(L), 2):
            cells = []
            for l in L[i:i + 2]: cells += [titled(small(P, l['problem'], 200, 128, 380), f"{l['scene']} (n {l['n']}) {l['wish']}")] + [titled(small(P, e['frame'], 200, 128, 380), f"{l['scene']} [{k}] {'WIN ' if e['win'] else ''}{e['cap']} ({', '.join(sorted({g['say'][-1] if g['say'] else l['start'] for g in l['goes'].values() if g['end'] == k}))})", '#2f7672' if e['win'] else '#96302a') for k, e in l['ends'].items()]
            sheet(cells, 4, f"ends-{'-'.join(str(l['scene']) for l in L[i:i + 2])}.png")
    if what != 'ends':
        for i in range(0, len(L), 4): sheet([titled(garden(P, l).resize((800, 608), Image.LANCZOS), f"scene {l['scene']}: {' '.join(l['paths'])}") for l in L[i:i + 4]], 2, f"gardens-{L[i]['scene']}.png")


if __name__ == '__main__': main(sys.argv[1:])
