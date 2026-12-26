"""uv run python export.py : runs the drawings of ../work/idea-36 with a recording pen and writes ../play/pics.js (format: interface.md).
Nothing is drawn by hand here. Recorder taken over from ../../who-said-that/work/export.py."""
import functools, inspect, itertools, json, math, sys
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; WORK = HERE.parent.parent / 'work'; OUT = HERE.parent / 'play' / 'pics.js'
sys.path.insert(0, str(WORK / 'idea-35'))
import kit


# ------------------------------------------------------------ recorder
class Rec:
    """Stands in for the PIL image: a list of items [kind, id, ax, ay, ops]. open: the figure being drawn; group: name for loose strokes."""
    size = (1000, 900)
    def __init__(s): s.items = []; s.open = None; s.group = None; s.seen = {}; s.bows = []
    def name(s, i): s.seen[i] = n = s.seen.get(i, 0) + 1; return i if n == 1 else f'{i}{n}'
    def add(s, op):
        if s.open: s.open[4].append(op); return
        last = s.items[-1] if s.items else None
        if s.group:
            if not last or last[0] != 'loose' or last[5] != s.group: s.items.append(['loose', s.name(s.group), None, None, [], s.group])
        elif not last or last[0] != 'bg': s.items.append(['bg', None, 0, 0, []])
        s.items[-1][4].append(op)
    def crop(s, b): return Token((b[2] - b[0], b[3] - b[1]))
    def paste(s, t, at): s.add(['b', t.c + f'{round(255 * t.a):02x}', at[0] / 5, at[1] / 5, t.size[0] / 5, t.size[1] / 5, 0])


class Token:
    def __init__(s, size, c=None, a=1): s.size, s.c, s.a = size, c, a
class FakeImage:
    """Image.new and Image.blend as the scenes use them."""
    @staticmethod
    def new(mode, size, c=None):
        if size != Rec.size: return Token(size, c)
        im = Rec(); im.add(['b', c, 0, 0, 200, 180, 0]); return im
    @staticmethod
    def blend(a, b, f): return Token(a.size, b.c, f)


class Draw:
    """What the scenes call on PIL directly, in pixels."""
    def __init__(s, im): s.im = im
    def ellipse(s, b, outline=None, width=1, fill=None):
        x, y, r, q = (b[0] + b[2]) / 10, (b[1] + b[3]) / 10, (b[2] - b[0] - width) / 10, (b[3] - b[1] - width) / 10
        s.im.add(['l', outline, width / 5, *[v for i in range(17) for v in (x + r * math.cos(i * math.pi / 8), y + q * math.sin(i * math.pi / 8))]])


K = 4 / kit.S; P = kit.Pen
def init(s, im): s.im = im; s.d = Draw(im); s.m = (0, 0, kit.S / 4, 1, 1, 0)
def W(s, x, y): a, b = s.go(x, y); return a * K, b * K
def turn(s): return s.m[3] * math.atan2(s.m[5], s.m[4])
def poly(s, pts, fill): s.im.add(['p', fill, *[v for p in pts for v in W(s, *p)]])
def dot(s, x, y, r, fill, ry=None):
    ry = ry or r; k = s.m[2] * K; t = turn(s); op = ['d', fill, *W(s, x, y), r * k, ry * k]
    if abs(r - ry) > .01 and abs(t) > .01: op.append(t)
    s.im.add(op)
def box(s, x, y, w, h, fill, r=3):
    k = s.m[2] * K; r = max(0, min(r, w / 2, h / 2))
    if abs(turn(s)) < .002: a, b = W(s, x, y); s.im.add(['b', fill, a if s.m[3] > 0 else a - w * k, b, w * k, h * k, r * k]); return
    if r < .15: poly(s, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], fill); return
    poly(s, [(cx + r * math.cos(a + t * math.pi / 6), cy + r * math.sin(a + t * math.pi / 6)) for cx, cy, a in ((x + w - r, y + h - r, 0), (x + r, y + h - r, math.pi / 2), (x + r, y + r, math.pi), (x + w - r, y + r, math.pi * 1.5)) for t in range(4)], fill)
def line(s, pts, w, fill):
    q = [W(s, *p) for p in pts]; k = s.m[2] * K
    if all(math.dist(q[0], z) < .02 for z in q): s.im.add(['d', fill, *q[0], w * k / 2, w * k / 2]); return
    s.im.add(['l', fill, w * k, *[v for p in q for v in p]])
def curve(s, a, b, c, w, fill):
    n = max(4, min(14, round(3 + (math.dist(a, b) + math.dist(b, c)) * s.m[2] * K / 5)))
    line(s, [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in (0, 1)) for t in (j / n for j in range(n + 1))], w, fill)
P.__init__, P.poly, P.dot, P.box, P.line, P.curve = init, poly, dot, box, line, curve


def paper(wall, floor, y=kit.GROUND - 8):
    im = Rec(); im.add(['b', wall, 0, 0, 200, 180, 0]); im.add(['b', floor, 0, y, 200, 180 - y, 0]); return im
kit.paper = paper
def first(): sys.path.insert(0, str(WORK / 'idea-36'))                 # idea-35 has scenes_a, scenes_b too
first(); import people as PP
first(); import scenes_a as SA
first(); import scenes_b as SB
first(); import scenes_c as SC
first(); import scenes_d as SD
MODS = (kit.A, PP, SA, SB, SC, SD)
for m in MODS[1:]: m.Image = FakeImage


def everywhere(old, new):
    for m in MODS:
        for k, v in list(vars(m).items()):
            if v is old: setattr(m, k, new)


def spot(f, p, a, k):
    """Where the thing stands: its x, y, or None (then the middle of its lower edge)."""
    try: b = inspect.signature(f).bind(p, *a, **k); b.apply_defaults(); v = b.arguments
    except TypeError: return None, None
    if not isinstance(v.get('x'), (int, float)): return None, None
    return W(p, v['x'], v['y'] if 'y' in v else k.get('y', 160))


def fig(mod, fns, name=None):
    """The outermost call opens an item called name (default: the function's own name) at its x, y."""
    for fn in fns.split():
        def one(f, i):
            @functools.wraps(f)
            def g(p, *a, **k):
                im = p.im
                if im.open: return f(p, *a, **k)
                n = i(*a, **k) if callable(i) else i
                im.open = ['fig', im.name(n), *spot(f, p, a, k), []]; im.items.append(im.open); me = im.open[1]
                try: r = f(p, *a, **k)
                finally: im.open = None
                if isinstance(r, dict): r['_id'] = me
                return r
            return g
        f = getattr(mod, fn); everywhere(f, one(f, name or fn))


def group(mod, fns, name=None):
    """Figures inside stay items of their own; the loose strokes get this name."""
    for fn in fns.split():
        def one(f, i):
            @functools.wraps(f)
            def g(p, *a, **k):
                im = p.im; old = im.group; im.group = i
                try: return f(p, *a, **k)
                finally: im.group = old
            return g
        f = getattr(mod, fn); everywhere(f, one(f, name or fn))


SAME = dict(pim2='pim', leo11='leo', nina11='nina', olga11='olga', gramps='grandpa', gran='grandma')
who = lambda x, w, *a, **k: SAME.get(w, w)
_bow = PP.bow
def bow(p, x, y, k=1):
    im = p.im
    if im.open: im.bows.append((im.open[1], *W(p, x, y))); return _bow(p, x, y, k)
    im.open = ['fig', im.name('bow'), *W(p, x, y), []]; im.items.append(im.open); im.bows.append((im.open[1], *W(p, x, y)))
    _bow(p, x, y, k); im.open = None
everywhere(_bow, bow)
hue = lambda table: lambda pts, c, *a, **k: 'look-' + next((n for n, v in table.items() if v == c), 'x')
seen = lambda r, *a, **k: 'look-' + r.get('_id', 'x')

for m in (PP, SA, SB): fig(m, 'person', who)
for m in (SB, SC): fig(m, 'P', who)
fig(SD, 'one floor', who); fig(PP, 'duck'); fig(PP, 'trolley'); fig(PP, 'table'); fig(PP, 'plate'); fig(PP, 'knot', 'lace'); fig(SA, 'tight', 'lace')
fig(SA, 'see', seen); fig(SB, 'look_at', seen); fig(SC, 'path', hue(SC.LINE)); fig(SD, 'path', hue(SD.C))
group(PP, 'hug', 'hugarms'); group(SA, 'hug', 'hugarms'); group(SB, 'hug2', 'hugarms')
fig(SA, 'ptim', 'tim'); fig(SA, 'tv dog bone bed beddoor doorway gdoor hook felt lips note dash heart zzz pudding gramophone garden football spoon dancefloor'); fig(SA, 'ball', 'discoball'); group(SA, 'kiss', 'kissarms')
fig(SB, 'D', 'duck'); fig(SB, 'bo7', 'bo'); fig(SB, 'olga6', 'olga'); group(SB, 'armchair'); fig(SB, 'chair_back chair_front splat cake door book biscuits pillow fork kite zzz heart nail tree'); fig(SB, 'tas', 'tassel'); group(SB, 'curtain')
fig(SC, 'D', 'duck'); fig(SC, 'G', 'dog'); fig(SC, 'bo9 bo10', 'bo'); fig(SC, 'gp9', 'grandpa'); fig(SC, 'tim10', 'tim'); fig(SC, 'mum10', 'mum'); fig(SC, 'woolly sunhat', 'hat'); fig(SC, 'bball', 'football')
fig(SC, 'flower bag towel yball steam sofa lap sofarms stool dmud tiles tv'); fig(SC, 'wrap', 'dogtowel'); group(SC, 'door9', 'door'); group(SC, 'tub'); group(SC, 'bathroom')
fig(SD, 'ducky duck_fan', 'duck'); fig(SD, 'leo nina olga pim mum tim'); fig(SD, 'gramps', 'grandpa'); fig(SD, 'grandma'); fig(SD, 'ftim', 'tim'); fig(SD, 'mumsleep', 'mum'); fig(SD, 'trol', 'trolley')
fig(SD, 'tv radio bedroom snowman carrot flakes news side mug'); fig(SD, 'gscarf scarf', 'scarf'); fig(SD, 'bedbig', lambda x, w, wh, *a, **k: 'bed-' + SAME.get(wh, wh)); group(SD, 'team', 'teamhats'); group(SD, 'sdoor')


# ------------------------------------------------------------ shapes and frames
def bbox(ops):
    X, Y = [], []
    for o in ops:
        v = o[2:]
        if o[0] == 'd': r = max(v[2], v[3]) if len(v) > 4 else 0; X += [v[0] - (r or v[2]), v[0] + (r or v[2])]; Y += [v[1] - (r or v[3]), v[1] + (r or v[3])]
        elif o[0] == 'b': X += [v[0], v[0] + v[2]]; Y += [v[1], v[1] + v[3]]
        elif o[0] == 'p': X += v[::2]; Y += v[1::2]
        elif o[0] == 'l': w = v[0] / 2; X += [a + s * w for a in v[1::2] for s in (-1, 1)]; Y += [a + s * w for a in v[2::2] for s in (-1, 1)]
    return min(X), min(Y), max(X), max(Y)


def thin(z, e=.09):
    """Leaves out points that lie on the line between their neighbours."""
    q = list(zip(z[::2], z[1::2])); out = q[:1]
    for i in range(1, len(q) - 1):
        (a, b), (c, d) = out[-1], q[i + 1]; l = math.hypot(c - a, d - b); (x, y) = q[i]
        if l < .3 or abs((c - a) * (y - b) - (d - b) * (x - a)) / l > e or (x - a) * (c - x) + (y - b) * (d - y) < 0: out.append(q[i])
    return [v for u in out + q[1:][-1:] for v in u]


def rel(ops, ax, ay, n=2):
    def r(v, n=n): z = round(v, n); return int(z) if z == int(z) else z
    out = []
    for o in ops:
        v = o[2:]
        if o[0] in 'db': v = [r(v[0] - ax), r(v[1] - ay), *[r(q, 2) for q in v[2:]]]
        if o[0] == 'p': v = [q - (ay if i % 2 else ax) for i, q in enumerate(v)]
        if o[0] == 'l': v = [v[0]] + [q - (ay if i % 2 else ax) for i, q in enumerate(v[1:])]
        if o[0] in 'pl':                             # points that do not move any more after rounding
            v = [r(q) for q in v]; h, q = ([r(o[2], 2)], v[1:]) if o[0] == 'l' else ([], v); z = q[:2]
            for i in range(2, len(q), 2):
                if abs(q[i] - z[-2]) + abs(q[i + 1] - z[-1]) > .03: z += q[i:i + 2]
            z = thin(z)
            v = h + (z if len(z) > 2 else z + [r(z[0] + .01, 2), z[1]])
        out.append([o[0], o[1], *v])
    return out


SHAPES, INDEX, FINE = [], {}, 1                      # FINE: decimals of outline points
def shape(name, ops):
    key = json.dumps(ops)
    if key not in INDEX: INDEX[key] = len(SHAPES); SHAPES.append(dict(n=name, ops=ops))
    return INDEX[key]


def settle(frames):
    """Loose ops: what stands in most frames is background, the rest are marks (fx) that come and go."""
    key = lambda o: json.dumps(rel([o], 0, 0)); count = {}; ids = {}; res = []
    for f in frames:
        for k in {key(o) for i in f if i[0] == 'bg' for o in i[4]}: count[k] = count.get(k, 0) + 1
    for f in frames:
        out = []; used = set(); start = True
        for i in f:
            if i[0] != 'bg':
                name, ax, ay, ops = i[1:5]
                if not ops: continue
                if ax is None: b = bbox(ops); ax, ay = (b[0] + b[2]) / 2, b[3]
                ax, ay = round(ax, 2), round(ay, 2); out.append([shape(name, rel(ops, ax, ay, FINE)), ax, ay, name]); used.add(name); continue
            runs = []
            for o in i[4]:
                s = count[key(o)] >= .6 * len(frames)
                if runs and runs[-1][0] == s: runs[-1][1].append(o)
                else: runs.append((s, [o]))
            for s, ops in runs:
                b = bbox(ops); big = s or b[2] - b[0] > 100 or start; ax, ay = (0, 0) if big else (round((b[0] + b[2]) / 2, 2), round(b[3], 2)); r = rel(ops, ax, ay, FINE); k = (json.dumps(r), ax, ay)
                if start: name = 'bg0'; start = False
                else:
                    p = 'bg' if big else 'fx'
                    if k not in ids: ids[k] = f'{p}{sum(v.startswith(p) for v in ids.values()) + (p == "bg")}'
                    name = ids[k]
                while name in used: name += 'b'
                used.add(name); out.append([shape(name, r), ax, ay, name])
        res.append(out)
    return res


# ------------------------------------------------------------ the tables
TABLES = [
    (1, 'Bedtime', [('Tim should go to bed.', ['grandpa+tim'])]),
    (4, 'The kiss', [("Save Tim from Aunt Olga's kiss.", ['olga+pim'])]),
    (6, 'The surprise', [('Everybody should see the cake.', ['tassel+tim'])]),
    (3, 'Pudding', [('Grandpa should dance.', ['grandma+trolley'])]),
    (9, 'Fresh air', [('The dog should get the woolly hat.', ['dog+tim']), ('Now Grandpa should go out into the garden.', ['dog+duck'])]),
    (10, 'Bath night', [('Nobody should have a bath tonight.', ['dog+mum']), ('Now Tim should have one.', ['mum+tim'])]),
    (7, 'The armchair', [('Nobody should sit on the cake.', None)]),
    (11, 'First snow', [('Mr Pim should come out into the snow.', None)]),
    (12, 'The football match', [('Grandpa should go to bed.', None)])]
LABEL = dict(tim='Tim', mum='Mum', grandpa='Grandpa', grandma='Grandma', duck='The duck', dog='The dog', trolley='The trolley', tassel='The curtain', bo='Uncle Bo', olga='Aunt Olga', pim='Mr Pim', leo='Leo', ada='Ada', nina='Nina')
ALIAS = {'couple': ('leo', 'ada'), 'team': ('nina', 'olga')}               # one name for two who hug: goes only, no bow of its own


def marks(im, names):
    """Bows and dotted lines of a start picture."""
    bows, look = {}, {}; at = {i: (x, y) for i, x, y in im.bows if not i.startswith('lace')}
    if 'dog' in names and 'dog' not in at: at['dog'] = at['bow']
    for n in names:
        if n in ALIAS: continue
        bows[n] = dict(x=round(at[n][0], 1), y=round(at[n][1], 1), label=LABEL[n])
    for i in im.items:
        o = [q for q in i[4] if q[0] == 'd' and q[1] == '#d9a888'] if i[0] == 'bg' else i[4] if str(i[1]).startswith('look-') else []
        if not o: continue
        n = 'bo' if i[0] == 'bg' else i[1][5:]; z = []
        for q in o:
            q = [round(q[2], 1), round(q[3], 1)]
            if not z or z[-1] != q: z.append(q)
        look[n] = z
    if 'nina' in look and 'team' in names: look['olga'] = look['nina']
    return bows, look


def main():
    tables = []; report = []; scenes = {**SA.SCENES, **SB.SCENES, **SC.SCENES, **SD.SCENES}
    for n, (old, name, wishes) in enumerate(TABLES, 1):
        sc = scenes[old]; im = sc['draw'](None); raw = [im]; goes = {}; caps = {}; won = []; names = sc['bows'](None)
        t = dict(n=n, name=name); t['bows'], t['look'] = marks(im, names)
        def go(st, pair, before=''):
            r = sc['play'](st, frozenset(pair))
            if r is None: return None
            fr, w, nx = r; assert len(fr) == 3; key = before + '+'.join(sorted(pair)); g = dict(f=[len(raw), len(raw) + 1, len(raw) + 2], cap=[f[1] for f in fr], over=not nx or n < 7)
            raw.extend(f[0] for f in fr); goes[key] = g
            if g['over']: g['end'] = caps.setdefault(fr[2][1], f'e{len(caps) + 1}')
            if w: won.append(key)
            return g, nx
        for a, b in itertools.combinations(names, 2):
            r = go(None, (a, b))
            if not r or r[0]['over']: continue
            g, nx = r; im2 = sc['draw'](nx); g['start2'] = len(raw); raw.append(im2); two = sc['bows'](nx); g['bows2'], g['look2'] = marks(im2, two); pre = '+'.join(sorted((a, b))) + ';'
            for c, d in itertools.combinations(two, 2):
                if c in ALIAS or d in ALIAS: continue                 # no bow of its own
                go(nx, (c, d), pre)
        fr = settle([i.items for i in raw])
        for g in goes.values():
            g['f'] = [fr[i] for i in g['f']]
            if 'start2' in g: g['start2'] = fr[g['start2']]
        t['wishes'] = [dict(text=x, wins=w or won) for x, w in wishes]; t['start'] = fr[0]; t['goes'] = goes; t['ends'] = len(caps); tables.append(t)
        for w in t['wishes']: assert all(goes[x]['over'] for x in w['wins']), (n, w)
        report.append(f"{n} {name}: {len(goes)} goes, {len(caps)} endings; scene calls won: {', '.join(won)}; bows {' '.join(t['bows'])}; look {' '.join(t['look'])}\n   ids: {', '.join(sorted({i[3] for f in fr for i in f}))}")
    s = 'window.PICS = ' + json.dumps(dict(shapes=SHAPES, tables=tables), separators=(',', ':'), ensure_ascii=False) + ';\n'
    OUT.write_text(s, encoding='utf-8'); print('\n'.join(report)); print(len(SHAPES), 'shapes,', len(s.encode()) // 1000, 'KB; shapes', len(json.dumps(SHAPES, separators=(',', ':'))) // 1000, 'KB')


if __name__ == '__main__': main()
