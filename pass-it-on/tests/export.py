"""uv run python export.py : runs the drawings of ../../work/idea-39 with a recording pen and writes ../play/pics.js (format: interface.md).
Nothing is drawn by hand here. Recorder taken over from ../../under-the-table/work/export.py."""
import functools, inspect, json, math, sys
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; I39 = HERE.parent.parent / 'work' / 'idea-39'; OUT = HERE.parent / 'play' / 'pics.js'
sys.path[:0] = [str(I39), str(HERE)]
import cast39, garden, people, things, kit, rule, ends_a as EA, ends_b as EB
from PIL import Image, ImageChops, ImageFilter
import look_pics


# ------------------------------------------------------------ recorder
class Rec:
    """Stands in for the PIL image: items [name, ax, ay, ops]; name None = loose strokes (background). pu = pixels to a unit."""
    def __init__(s, size=(1000, 640)): s.size = size; s.pu = size[0] / 200; s.items = []; s.open = None; s.cut = True
    def add(s, op):
        if s.open: s.open[3].append(op); return
        if s.cut or not s.items or s.items[-1][0] is not None: s.items.append([None, 0, 0, []]); s.cut = False
        s.items[-1][3].append(op)
    def resize(s, *a): return s
    def convert(s, *a): return s


class FakeImage:
    LANCZOS = 0
    @staticmethod
    def new(mode, size, c=None):
        im = Rec(size if size[0] >= 1000 else (1000, 640))
        if c and size[0] >= 1000: im.add(['b', c, 0, 0, 200, size[1] / im.pu, 0])
        return im


class Draw:
    """What the scenes call on PIL directly, in pixels."""
    def __init__(s, im): s.im = im
    def rectangle(s, b, fill): k = s.im.pu; s.im.add(['b', fill, b[0] / k, b[1] / k, (b[2] - b[0]) / k, (b[3] - b[1]) / k, 0])
    def arc(s, b, a0, a1, fill=None, width=1):
        k = s.im.pu; x, y, r, q = (b[0] + b[2]) / 2 / k, (b[1] + b[3]) / 2 / k, (b[2] - b[0] - width) / 2 / k, (b[3] - b[1] - width) / 2 / k; n = 20
        s.im.add(['l', fill, width / k, *[v for i in range(n + 1) for t in [math.radians(a0 + (a1 - a0) * i / n)] for v in (x + r * math.cos(t), y + q * math.sin(t))]])
    k = 1                                            # people.py forgets to make glasses smaller with the person; set in the garden
    def ellipse(s, b, outline=None, width=1, fill=None): x, y, r = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2 * s.k; s.arc([x - r, y - r, x + r, y + r], 0, 360, outline, width * max(s.k, .6))
class FakeDraw: Draw = Draw


P = kit.Pen; K = lambda s: 4 / s.im.pu
def init(s, im): s.im = im; s.d = Draw(im); s.m = (0, 0, kit.S / 4, 1, 1, 0)
def W(s, x, y): a, b = s.go(x, y); k = K(s); return a * k, b * k
def turn(s): return s.m[3] * math.atan2(s.m[5], s.m[4])
def poly(s, pts, fill): s.im.add(['p', fill, *[v for p in pts for v in W(s, *p)]])
def dot(s, x, y, r, fill, ry=None):
    ry = ry or r; k = s.m[2] * K(s); t = turn(s); op = ['d', fill, *W(s, x, y), r * k, ry * k]
    if abs(r - ry) > .01 and abs(math.sin(t)) > .01: op.append(t)
    s.im.add(op)
def box(s, x, y, w, h, fill, r=3):
    k = s.m[2] * K(s); r = max(0, min(r, w / 2, h / 2))
    if abs(turn(s)) < .002: a, b = W(s, x, y); s.im.add(['b', fill, a if s.m[3] > 0 else a - w * k, b, w * k, h * k, r * k]); return
    if r < .15: poly(s, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], fill); return
    poly(s, [(cx + r * math.cos(a + t * math.pi / 6), cy + r * math.sin(a + t * math.pi / 6)) for cx, cy, a in ((x + w - r, y + h - r, 0), (x + r, y + h - r, math.pi / 2), (x + r, y + r, math.pi), (x + w - r, y + r, math.pi * 1.5)) for t in range(4)], fill)
def line(s, pts, w, fill):
    q = [W(s, *p) for p in pts]; k = s.m[2] * K(s)
    if all(math.dist(q[0], z) < .02 for z in q): s.im.add(['d', fill, *q[0], w * k / 2, w * k / 2]); return
    s.im.add(['l', fill, w * k, *[v for p in q for v in p]])
def curve(s, a, b, c, w, fill):
    n = max(4, min(14, round(3 + (math.dist(a, b) + math.dist(b, c)) * s.m[2] * K(s) / 5)))
    line(s, [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in (0, 1)) for t in (j / n for j in range(n + 1))], w, fill)
P.__init__, P.poly, P.dot, P.box, P.line, P.curve = init, poly, dot, box, line, curve
MODS = (kit.A, people, things, cast39, garden, EA, EB)
for m in MODS:
    if hasattr(m, 'Image'): m.Image = FakeImage
    if hasattr(m, 'ImageDraw'): m.ImageDraw = FakeDraw


def swap(old, new):
    for m in MODS:
        for k, v in list(vars(m).items()):
            if v is old: setattr(m, k, new)


def spot(f, p, a, k):
    try: b = inspect.signature(f).bind(p, *a, **k); b.apply_defaults(); v = b.arguments
    except TypeError: return None, None
    return W(p, v['x'], v['y']) if isinstance(v.get('x'), (int, float)) and isinstance(v.get('y'), (int, float)) else (None, None)


def fig(mod, fns, name=None):
    """The outermost call becomes an item of its own, standing at its x, y."""
    for fn in fns.split():
        f = getattr(mod, fn)
        def wrap(f, fn):
            @functools.wraps(f)
            def g(p, *a, **k):
                im = p.im
                if im.open: return f(p, *a, **k)
                n = name(*a, **k) if callable(name) else name or fn; im.open = [n, *spot(f, p, a, k), []]; im.items.append(im.open)
                try: return f(p, *a, **k)
                finally: im.open = None
            return g
        swap(f, wrap(f, fn))


def back(mod, fns):
    """Backgrounds: what is drawn after them starts a new item, so that the same background is stored once."""
    for fn in fns.split():
        f = getattr(mod, fn)
        def wrap(f):
            @functools.wraps(f)
            def g(*a, **k): r = f(*a, **k); (r[0] if isinstance(r, tuple) else r.im).cut = True; return r
            return g
        swap(f, wrap(f))


first = lambda n, *a, **k: n
third = lambda x, y, n, *a, **k: n
fig(people, 'person', lambda x, w, *a, **k: w); fig(cast39, 'mia'); fig(things, 'thing', first)
fig(cast39, 'van')
fig(EA, 'who', third); fig(EA, 'bust', first); fig(EA, 'rain umbrella pot food lunch house window icecart tophat sack telly candlestick spots cloth4 bear sandwich basket')
back(EA, 'bg1 bg2 bg3 bg4')
fig(EB, 'man', third); fig(EB, 'guest', lambda i, *a, **k: EB.GUESTS[i]); fig(EB, 'sailor', lambda i, *a, **k: EB.CREW[i]); fig(EB, 'fern', 'fern')
fig(EB, 'cake snake balloon table5 fork dish think mouse house doghead dogbody shark fin boat goat chat therock waves giant teatable turf parcel tag fist van')
back(EB, 'room5 street sea hill')


# ------------------------------------------------------------ shapes and frames
def bbox(ops):
    X, Y = [], []
    for o in ops:
        v = o[2:]
        if o[0] == 'd': r, q = (max(v[2:4]),) * 2 if len(v) > 4 else v[2:4]; X += [v[0] - r, v[0] + r]; Y += [v[1] - q, v[1] + q]
        elif o[0] == 'b': X += [v[0], v[0] + v[2]]; Y += [v[1], v[1] + v[3]]
        elif o[0] == 'p': X += v[::2]; Y += v[1::2]
        else: w = v[0] / 2; X += [a + s * w for a in v[1::2] for s in (-1, 1)]; Y += [a + s * w for a in v[2::2] for s in (-1, 1)]
    return min(X), min(Y), max(X), max(Y)


def thin(z, e):
    """Leaves out points that lie on the line between their neighbours."""
    q = list(zip(z[::2], z[1::2])); out = q[:1]
    for i in range(1, len(q) - 1):
        (a, b), (c, d) = out[-1], q[i + 1]; l = math.hypot(c - a, d - b); (x, y) = q[i]
        if l < .1 or abs((c - a) * (y - b) - (d - b) * (x - a)) / l > e or (x - a) * (c - x) + (y - b) * (d - y) < 0: out.append(q[i])
    return [v for u in out + q[1:][-1:] for v in u]


def rel(ops, ax, ay, e=.05):
    def r(v): z = round(v, 2); return int(z) if z == int(z) else z
    out = []
    for o in ops:
        v = o[2:]
        if o[0] in 'db': v = [r(v[0] - ax), r(v[1] - ay), *[r(q) for q in v[2:]]]
        else:
            h, q = ([r(v[0])], v[1:]) if o[0] == 'l' else ([], v); z = thin([r(a - (ay if i % 2 else ax)) for i, a in enumerate(q)], e); v = h + [r(a) for a in z]
        out.append([o[0], o[1], *v])
    return out


SHAPES, INDEX = [], {}
def shape(name, ops):
    key = json.dumps(ops)
    if key not in INDEX: INDEX[key] = len(SHAPES); SHAPES.append(dict(n=name, ops=ops))
    return INDEX[key]


def frame(im, e=.05):
    out = []; seen = {}
    for name, ax, ay, ops in im.items:
        if not ops: continue
        x0, y0, x1, y1 = bbox(ops)
        if name is None: name = 'bg' if x1 - x0 > 90 or not out else 'fx'; ax, ay = (0, 0) if name == 'bg' else ((x0 + x1) / 2, y1)
        if ax is None: ax, ay = ((x0 + x1) / 2, y1) if name != 'rain' else (0, 0)
        ax, ay = round(ax, 2), round(ay, 2); seen[name] = n = seen.get(name, 0) + 1; out.append([shape(name, rel(ops, ax, ay, e)), ax, ay, name if n == 1 else f'{name}{n}'])
    return out


# ------------------------------------------------------------ the garden
def ground(n, ppl):
    grass, hedge, dots = garden.GROUND[n]; im = Rec((1000, 760)); im.add(['b', grass, 0, 0, 200, 152, 0]); p = P(im)
    for i in range(21): p.dot(i * 10, 3, 7, hedge, 6 + (i * 7 % 4))
    for i in range(26):
        x, y = (i * 61 + 17 * n) % 196 + 2, 22 + (i * 37 + 11 * n) % 126
        if any(abs(x - q['x']) < 17 and q['y'] - 2 < y < q['y'] + 13 for q in ppl.values()): continue      # not behind a name
        for s in (-1, 0, 1): p.line([(x, y), (x + s * 1.6, y - 2.6)], .7, hedge)
    return frame(im), dots


def persons(n):
    o = {}
    for c, q in garden.layout(n).items():
        im = Rec((1000, 760)); p = P(im); Draw.k = q['k']; left = n in (2, 7) and q['name'] in ('grandpa', 'grandma'); i = garden.stand(p, q['name'], q['x'], q['y'], q['k'], -1 if left else 1); Draw.k = 1
        ops = [z for it in im.items for z in it[3]]; it = [q['name'], q['x'], q['y'], ops]
        if n == 6 and c == 'S': m = Rec((1000, 760)); EB.mouse(P(m), q['x'] + 13, q['y'] + 1, .22, 1, 'sad', (.7, -.8)); ops += m.items[0][3]   # the lodger, small
        im.items = [it]; b = bbox(ops); r2 = lambda v: round(v, 1)
        o[c] = dict(name=q['name'], label=q['label'], x=q['x'], y=q['y'], frame=frame(im, .03), head=[r2(v) for v in i['head']], r=r2(i['r']), top=r2(b[1]), w=r2(max(q['x'] - b[0], b[2] - q['x']) if q['name'] != 'van' else i['w']), wide=r2(b[2] - b[0]))
    return o


def masks(ppl):
    """letter -> (body, name): bytes, 2 px a unit, with a little air around."""
    o = {}
    for c, q in ppl.items():
        im = look_pics.frame(dict(shapes=SHAPES), q['frame'], 200, 152, 2, Image.new('RGB', (400, 304), '#ff00ff')); m = ImageChops.difference(im, Image.new('RGB', im.size, '#ff00ff')).convert('L').point(lambda v: 1 if v else 0)
        w = max(8, len(q['label']) * 1.6 + 2); x = min(max(q['x'], w), 200 - w); nm = Image.new('L', im.size, 0); nm.paste(1, tuple(int(2 * v) for v in (x - w, q['y'] + 1.6, x + w, q['y'] + 8.6)))
        o[c] = m.filter(ImageFilter.MaxFilter(9)).load(), m.load(), nm.filter(ImageFilter.MaxFilter(3)).load()
    return o


N = 20
OFFS = (0, 8, -8, 16, -16, 26, -26, 38, -38, 52, -52, 68, -68, 86, -86)
def cross(a, b, c, d):
    f = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return f(a, b, c) * f(a, b, d) < 0 and f(c, d, a) * f(c, d, b) < 0


def footpaths(n, ppl):
    M = masks(ppl); E = rule.LEVELS[n - 1]['edges'].split(); C = {}
    def bad(pt, e, i):
        x, y = pt
        if not (2.5 < x < 197.5 and 14 < y < 149): return 6
        X, Y = min(399, int(2 * x)), min(303, int(2 * y)); s = 0
        for c, (b, own, m) in M.items():
            if m[X, Y]: s += 5
            if (b if c not in e else own)[X, Y]: s += 5 if c not in e else 0 if math.dist(pt, (ppl[c]['x'], ppl[c]['y'] - 4)) < 7 else 1.6
        return s
    for e in E:
        (x0, y0), (x1, y1) = ((ppl[c]['x'], ppl[c]['y'] - 3) for c in e); m = math.dist((x0, y0), (x1, y1)); u, v = (x1 - x0) / m, (y1 - y0) / m; L = []
        for o1 in OFFS:
            for o2 in OFFS:
                if abs(o1 - o2) > 70: continue
                a, b = (x0 + u * m * .3 - v * o1, y0 + v * m * .3 + u * o1), (x0 + u * m * .7 - v * o2, y0 + v * m * .7 + u * o2)
                z = [tuple((1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * q + 3 * t * t * (1 - t) * r + t ** 3 * s for p, q, r, s in ((x0, a[0], b[0], x1), (y0, a[1], b[1], y1))) for t in (i / (N - 1) for i in range(N))]
                fine = [tuple(p + (q - p) * j / 3 for p, q in zip(a_, b_)) for a_, b_ in zip(z, z[1:]) for j in range(3)]; long = sum(map(math.dist, z, z[1:])) / m
                L.append((sum(bad(q, e, 0) for q in fine) * .5 + (long - 1) * 5 + (abs(o1) + abs(o2)) * .025 + abs(o1 - o2) * .02, z))
        C[e] = sorted(L, key=lambda t: t[0])[:26]
    memo = {}
    def clash(z, e, y, f):
        k = (id(z), id(y)) if e < f else (id(y), id(z))
        if k not in memo: memo[k] = clash_(z[::2] + z[-1:], e, y[::2] + y[-1:], f)
        return memo[k]
    def clash_(z, e, y, f):
        s = 0; sh = [(ppl[c]['x'], ppl[c]['y'] - 3) for c in e if c in f]
        for i in range(len(z) - 1):
            if any(math.dist(z[i], q) < 9 for q in sh): continue
            near = False
            for j in range(len(y) - 1):
                if abs(z[i][0] - y[j][0]) > 22 or abs(z[i][1] - y[j][1]) > 22: continue
                if cross(z[i], z[i + 1], y[j], y[j + 1]): s += 6
                near = near or math.dist(z[i], y[j]) < 5
            s += near * 1.4
        return s
    best = None
    for order in (E, E[::-1], sorted(E, key=lambda e: -C[e][0][0])):
        at = {e: C[e][0] for e in E}
        for _ in range(3):
            old = dict(at)
            for e in order: at[e] = min(C[e], key=lambda t: t[0] + sum(clash(t[1], e, at[f][1], f) for f in E if f != e))
            if old == at: break
        t = sum(at[e][0] for e in E) + sum(clash(at[e][1], e, at[f][1], f) for i, e in enumerate(E) for f in E[:i])
        if best is None or t < best[0]: best = t, at
    at = best[1]; rep = []
    for e in E:
        b = sum(bad(tuple(p + (q - p) * j / 3 for p, q in zip(a_, b_)), e, 0) >= 5 for a_, b_ in zip(at[e][1], at[e][1][1:]) for j in range(3)); x = [f for f in E if f > e and sum(cross(a, b_, c, d) and not any(math.dist(a, (ppl[g]['x'], ppl[g]['y'] - 3)) < 9 for g in e if g in f) for a, b_ in zip(at[e][1], at[e][1][1:]) for c, d in zip(at[f][1], at[f][1][1:]))]
        if b: rep.append(f'{e} behind something at {b} points')
        if x: rep.append(f"{e} crosses {' '.join(x)}")
    return {e: [[round(v, 1) for v in q] for q in at[e][1]] for e in E}, rep


# ------------------------------------------------------------ endings: the picture must match the words
def which(scene, name, m):
    """Key of the picture for ending name when message m arrives."""
    if scene == 7 and name in ('big biting boat', 'roomy boat', 'goat') and m.count == 2: return name + ' 2'
    if scene == 8 and name == 'big cake' and m.count == 2: return name + ' 2'
    if scene == 8 and name == 'bites' and m.word == 'cake': return 'bites cake' + ' 2' * (m.count == 2)
    if scene == 9 and name == 'bites': return 'bites dog' if m.word == 'dog' else 'bites small log' if m.size == 0 else 'bites'
    return name


def level(scene):
    l = rule.LEVELS[scene - 1]; F = EA if scene <= 4 else EB; ppl = persons(scene); g, dots = ground(scene, ppl); paths, rep = footpaths(scene, ppl); goes, ends = {}, {}
    for r in rule.routes(l):
        ms = rule.run(l, r); e = rule.ending(l, ms[-1]); k = which(scene, e[0], ms[-1]); hid = ms[-1] == rule.FERN; say = [rule.say(m) for m in ms[1:]]; assert len(say) == len(r), r
        if hid: say[-1] = 'Big?! I am hiding!'
        goes[r] = dict(say=say, end=k, **(dict(hid=True) if hid else {}))
        if k not in ends: ends[k] = dict(frame=frame(F.ENDS[scene][k]()), win=bool(e[2]), cap=e[4])
    assert set(goes) == set(rule.routes(l)) and all(v['end'] in ends for v in goes.values()); order = list(F.ENDS[scene]); assert set(ends) == set(order), (scene, set(order) ^ set(ends))
    print(scene, l['title'], len(goes), 'goes', len(ends), 'endings;', '; '.join(rep) or 'paths clear', flush=True)
    return dict(n=rule.ORDER.index(scene) + 1, scene=scene, title=l['title'], wish=l['wish'], speaker=l['speaker'], start=rule.say(l['start']), problem=frame(F.PROBLEM[scene]()), ground=g, people=ppl, dots=dots, paths=paths, goes=goes, ends=ends)


def main():
    if len(sys.argv) > 1: [level(int(s)) for s in sys.argv[1:]]; return            # only a try: writes nothing
    L = [level(s) for s in rule.ORDER]; assert [l['n'] for l in L] == list(range(1, 10))
    s = 'window.PICS = ' + json.dumps(dict(shapes=SHAPES, levels=L), separators=(',', ':'), ensure_ascii=False) + ';\n'
    OUT.write_text(s, encoding='utf-8'); print(len(SHAPES), 'shapes,', len(s.encode()) // 1000, 'KB')


if __name__ == '__main__': main()
