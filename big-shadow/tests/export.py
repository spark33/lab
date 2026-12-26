"""python3 export.py : runs the drawings of things.py with a recording pen and writes ../play/pics.js (format: interface.md).
python3 export.py grid DIR : DIR/grid.json, rule.py on the whole floor, for rule-test.js. python3 export.py sheet FILE : pics.js beside things.sprite().
Nothing is drawn by hand here. Faces: in pics.js every figure looks right and face -1 is left, for all (after.py counts Ada and the dog the other way round)."""
import json, math, random, sys
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; OUT = HERE.parent / 'play' / 'pics.js'; sys.path.insert(0, str(HERE))
import after as A, rule, things as T
U = 1000                                                # things.py rounds widths to whole pixels: so many pixels that it doesn't matter
XS, ZS = range(5, 196, 5), range(48, 101, 2); BABY = 9


# ------------------------------------------------------------ recorder: ops in raw units, y down
class Draw:
    def __init__(s): s.ops = []
    def polygon(s, pts, fill): s.ops.append(['p', fill, [(x / U, y / U) for x, y in pts]])
    def arc(s, b, a, e, fill, width):                   # granny's glasses: PIL draws the ring inwards
        x, y, r = (b[0] + b[2]) / 2 / U, (b[1] + b[3]) / 2 / U, ((b[2] - b[0]) - width) / 2 / U
        s.ops.append(['l', fill, width / U, [(x + r * math.cos(i * math.pi / 10), y + r * math.sin(i * math.pi / 10)) for i in range(21)]])
class Pen(T.Pen):
    def e(s, x, y, rx, c, ry=None, turn=0):
        X, Y = s.go(x, y); s.d.ops.append(['d', c, X / U, Y / U, rx * s.k, (ry or rx) * s.k, -(s.t + turn)])
    def l(s, pts, w, c, curve=True):
        P = [s.go(*q) for q in (T.smooth(pts, False) if curve and len(pts) > 2 else pts)]; s.d.ops.append(['l', c, w * s.k, [(x / U, y / U) for x, y in P]])
PIL_PEN, T.Pen = T.Pen, Pen


def bite(pts, x, y, r):
    """polygon minus a disc that crosses its edge once"""
    n = len(pts); far = max(range(n), key=lambda i: math.dist(pts[i], (x, y))); q = pts[far:] + pts[:far + 1]; out = []; hits = []
    for a, b in zip(q, q[1:]):
        dx, dy, fx, fy = b[0] - a[0], b[1] - a[1], a[0] - x, a[1] - y; A_, B_, C_ = dx * dx + dy * dy, 2 * (fx * dx + fy * dy), fx * fx + fy * fy - r * r; D = B_ * B_ - 4 * A_ * C_
        if C_ > 0: out.append(a)
        if D <= 0 or not A_: continue
        for t in ((-B_ - D ** .5) / (2 * A_), (-B_ + D ** .5) / (2 * A_)):
            if 0 <= t < 1: hits.append((len(out), (a[0] + t * dx, a[1] + t * dy))); out.append(hits[-1][1])
    if not hits: return pts
    assert len(hits) == 2 and hits[1][0] == hits[0][0] + 1, hits
    (i, p), (_, s) = hits; a, b = math.atan2(p[1] - y, p[0] - x), math.atan2(s[1] - y, s[0] - x); cand = []
    for d in ((b - a) % (2 * math.pi), (b - a) % (2 * math.pi) - 2 * math.pi):
        m = (x + r * math.cos(a + d / 2), y + r * math.sin(a + d / 2)); cand.append((inside(m, pts), d))
    d = max(cand)[1]; return out[:i + 1] + [(x + r * math.cos(a + d * j / 16), y + r * math.sin(a + d * j / 16)) for j in range(1, 16)] + out[i + 1:]
def inside(m, pts):
    c = False
    for (a, b), (e, f) in zip(pts, pts[1:] + pts[:1]):
        if (b > m[1]) != (f > m[1]) and m[0] < (e - a) * (m[1] - b) / (f - b) + a: c = not c
    return c


def raw(name, pose):
    d = Draw(); p = Pen(d, U, 0, 0); f = getattr(T, name)
    if pose == 'hair': f(p, 'happy', True)
    elif pose in ('bow', 'run', 'bite'): f(p, 'calm', True)
    else: f(p, pose)
    out = []
    for o in d.ops:
        if isinstance(o[1], tuple):                     # transparent: a hole in what was drawn so far (the cheese)
            for q in out:
                if q[0] == 'p': q[2] = bite(q[2], o[2], o[3], o[4])
        else: out.append(o)
    return out


def bbox(ops):
    X, Y = [], []
    for o in ops:
        if o[0] == 'd': c, i = math.cos(o[6]), math.sin(o[6]); a, b = math.hypot(o[4] * c, o[5] * i), math.hypot(o[4] * i, o[5] * c); X += [o[2] - a, o[2] + a]; Y += [o[3] - b, o[3] + b]
        else: w = o[2] / 2 if o[0] == 'l' else 0; X += [x + s * w for x, _ in o[-1] for s in (-1, 1)]; Y += [y + s * w for _, y in o[-1] for s in (-1, 1)]
    return min(X), min(Y), max(X), max(Y)


def thin(q, e):
    """Douglas-Peucker"""
    if len(q) < 3: return q
    (a, b), (c, d) = q[0], q[-1]; l = math.hypot(c - a, d - b); best = (0, 0)
    for i in range(1, len(q) - 1):
        x, y = q[i]; t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l / l)) if l else 0; best = max(best, (math.hypot(x - a - t * (c - a), y - b - t * (d - b)), i))
    return thin(q[:best[1] + 1], e)[:-1] + thin(q[best[1]:], e) if best[0] > e else [q[0], q[-1]]


num = lambda v: (lambda z: int(z) if z == int(z) else z)(round(v, 2))
def figure(name, pose, e=.02):
    """as things.sprite(): the drawing fitted to its box; free poses keep the calm scale and have a box of their own"""
    w, h = T.SIZE[name]; ops = raw(name, pose); b = bbox(ops); c = bbox(raw(name, 'calm')) if T.free(name, pose) else b
    fw, fh = (w * 1.2 + 8, h * 1.5 + 4) if T.free(name, pose) else (w / 2 + 4, h + 4)
    if b[0] < -fw or b[2] > fw or b[1] < -fh or b[3] > 3: print('cut off by the frame of things.py:', name, pose, [round(v, 1) for v in b], (fw, fh))
    sx, sy, mid, foot = w / (c[2] - c[0]), h / (c[3] - c[1]), (c[0] + c[2]) / 2, c[3]
    if T.free(name, pose):
        w, h = 2 * max(mid - b[0], b[2] - mid) * sx, (foot - min(b[1], c[1])) * sy
        if (b[3] - foot) * sy > .1: print('below the foot:', name, pose, round((b[3] - foot) * sy, 2))
    if not .9 < sx / sy < 1.1: print(f'not evenly scaled: {name} {pose} {sx:.2f} {sy:.2f}')
    m = -1 if name == 'dog' else 1; go = lambda x, y: ((x - mid) * sx * m, (y - foot) * sy); out = []     # the dog is drawn looking left
    for o in ops:
        if o[0] == 'd':
            x, y = go(o[2], o[3]); c, i = math.cos(o[6]), math.sin(o[6]); M = [[m * sx * c * o[4], -m * sx * i * o[5]], [sy * i * o[4], sy * c * o[5]]]
            P, Q, R = M[0][0] ** 2 + M[0][1] ** 2, M[0][0] * M[1][0] + M[0][1] * M[1][1], M[1][0] ** 2 + M[1][1] ** 2; g = math.hypot((P - R) / 2, Q); a, z = ((P + R) / 2 + g) ** .5, max(0, (P + R) / 2 - g) ** .5
            t = math.atan2(2 * Q, P - R) / 2 if a - z > .005 else 0
            if abs(abs(t) - math.pi / 2) < .01: a, z, t = z, a, 0
            out.append(['d', o[1], num(x), num(y), num(a), num(z), num(t)])
        else:
            q = [go(*p) for p in o[-1]]
            if o[0] == 'p': k = max(range(len(q)), key=lambda i: math.dist(q[i], q[0])); q = thin(q[:k + 1], e)[:-1] + thin(q[k:] + q[:1], e)[:-1]
            else: q = thin(q, e) if math.dist(q[0], q[-1]) > .01 else thin(q[:11], e)[:-1] + thin(q[10:], e)
            out.append([o[0], o[1], *([num(o[2] * (sx * sy) ** .5)] if o[0] == 'l' else []), *[num(v) for p in q for v in p]])
    return dict(w=num(w), h=num(h), dx=0, ops=out)


# ------------------------------------------------------------ pictures
def grid(p, st): return [rule.look(p, x, z, st)[0] for x in XS for z in ZS]
side = lambda n, f: f * (-1 if n in T.LEFT else 1)
def pictures():
    pics = []; need = {('candle', 'calm'), ('baby', 'calm')} | {('leo', 'calm')}; used = set()
    def fig(n, pose):
        if pose not in T.FREE and n not in T.LIVING: pose = 'calm'
        need.add((n, pose)); return pose
    for n, i in enumerate(rule.ORDER, 1):
        p = rule._pic(i); states = []
        for st, S in enumerate(p['states']):
            g = grid(p, st); names = list(S['things']) + ['baby'] * (i == BABY); [fig(q, 'calm') for q in names]
            face = {q: side(q, A.FACE.get((i, st), {}).get(q, 1)) for q in names}; pose = {q: fig(q, m) for q, m in A.POSE.get((i, st), {}).items()}; ends = {}
            for eid, cap, nxt in [(e[0], e[2], e[3]) for e in S['ends']] + ([('blank', rule.BLANK[i, st], 'no')] if (i, st) in rule.BLANK else []):
                k = (i, st, eid); E = dict(cap=cap, next=nxt, after={})
                if k not in A.AFTER: print('not in after.py:', k)
                used.add(k)
                for q, o in A.AFTER.get(k, {}).items():
                    if q == 'window':
                        E['window'] = o
                        if o not in ('shut', 'empty'): fig('leo', o)
                        continue
                    o = dict(o)
                    if 'pose' in o: o['pose'] = fig(q, o['pose'])
                    if 'face' in o: o['face'] = side(q, o['face'])
                    elif q not in names: o['face'] = side(q, 1)
                    E['after'][q] = o
                if k in A.MOVED: E['moved'] = True
                if g.count(eid) < .005 * len(g): E['rare'] = True; print('rare:', k, g.count(eid), 'of', len(g))
                ends[eid] = E
            states.append(dict(things=S['things'], face={q: f for q, f in face.items() if f != 1}, pose=pose, ends=ends))
        w = p['states'][0].get('window'); pics.append(dict(n=n, id=i, title=p['title'], wish=p['wish'], hero=p['hero'], baby=i == BABY, window=w, states=states))
    print('in after.py for nothing:', sorted(set(A.AFTER) - used)); return pics, sorted(need)


def main():
    pics, need = pictures(); figs = {f'{n}/{m}': figure(n, m) for n, m in need}
    one = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False); obj = lambda d: '{\n' + ',\n'.join(f'{one(k)}:{one(v)}' for k, v in d.items()) + '\n}'
    # tuples as keys: slide {"2.0": [left, right]} = pic id and state; pairs {pic id: {thing: [onto whom, sideways as a share of that one's width]}}
    s = '// written by work/export.py. Every figure looks right; face 1 = right, -1 = left, no exceptions (Ada and the dog too).\nwindow.PICS = {\nfigs:' + obj(figs) + ',\neyes:' + one(A.EYES) + ',\nslide:' + one({f'{a}.{b}': v for (a, b), v in A.SLIDE.items()}) + ',\npairs:' + one(A.PAIRS) + ',\npics:[\n' + ',\n'.join(map(one, pics)) + '\n]};\n'
    OUT.write_text(s, encoding='utf-8'); print(len(figs), 'figures,', sum(len(f['ops']) for f in figs.values()), 'ops,', len(s.encode()) // 1000, 'KB; pictures', len(one(pics).encode()) // 1000, 'KB')


def write_grid(folder):
    rnd = random.Random(38); out = []
    for i in rule.ORDER:
        for st in range(len(rule._pic(i)['states'])):
            for x, z in [(x, z) for x in XS for z in ZS] + [(rnd.uniform(5, 195), rnd.uniform(48, 100)) for _ in range(300)]:
                e, sh = rule.look(i, x, z, st); v = rule.V(sh); out.append([i, st, x, z, e, v.share(), [[*q, v.has(q[0])] for q in sh]])
    Path(folder, 'grid.json').write_text(json.dumps(out)); print(len(out), 'points')


def sheet(file):
    """left: things.sprite(), middle: pics.js, right: where they differ"""
    from PIL import Image, ImageChops, ImageDraw; T.Pen = PIL_PEN
    t = OUT.read_text(encoding='utf-8'); a = t.index('figs:') + 5; F = json.loads(t[a:t.index(',\neyes:')]); K, S = 4, 3; cells = []; bad = []
    for key, f in F.items():
        n, m = key.split('/'); W, H = round(f['w'] * K), round(f['h'] * K); im = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(im); k = K * S; g = lambda q: [((x + f['w'] / 2) * k, (y + f['h']) * k) for x, y in zip(q[::2], q[1::2])]
        for o in f['ops']:
            if o[0] == 'p': d.polygon(g(o[2:]), fill=o[1])
            elif o[0] == 'd': x, y, a, b, t = o[2:]; c, i = math.cos(t), math.sin(t); d.polygon(g([v for j in range(40) for q in [j * math.pi / 20] for v in (x + a * math.cos(q) * c - b * math.sin(q) * i, y + a * math.cos(q) * i + b * math.sin(q) * c)]), fill=o[1])
            else:
                q = g(o[3:]); w = o[2] * k; d.line(q, fill=o[1], width=round(w), joint='curve'); [d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=o[1]) for x, y in (q[0], q[-1])]
        im = im.resize((W, H), Image.BOX); s = T.sprite(n, m, -1 if n in T.LEFT else 1)[0]; same = s.size == im.size; s2 = s if same else s.resize(im.size)
        flat = lambda i: Image.alpha_composite(Image.new('RGBA', i.size, '#7fb0e0'), i).convert('RGB'); D = ImageChops.difference(flat(s2), flat(im)).convert('L').point(lambda v: 255 if v > 70 else 0)
        share = sum(D.histogram()[255:]) / sum(im.getchannel('A').histogram()[128:]); bad.append((round(100 * share, 1), key, '' if same else (s.size, im.size))); cells.append((key, flat(s2), flat(im), D.convert('RGB')))
    x = y = hh = 0; A_ = Image.new('RGB', (1900, 2600), '#e9dfcc'); d = ImageDraw.Draw(A_)
    for key, *three in cells:
        w = sum(i.width + 3 for i in three) + 8
        if x + w > 1900: x = 0; y += hh + 14; hh = 0
        d.text((x, y), key, fill='#a03020')
        for i in three: A_.paste(i, (x, y + 11)); x += i.width + 3
        x += 8; hh = max(hh, three[0].height)
    A_.crop((0, 0, 1900, y + hh + 14)).save(file); print(sorted(bad, reverse=True)[:14]); print('other size:', [b for b in bad if b[2]])


if __name__ == '__main__':
    if len(sys.argv) < 2: main()
    elif sys.argv[1] == 'grid': write_grid(sys.argv[2])
    elif sys.argv[1] == 'sheet': sheet(sys.argv[2])
