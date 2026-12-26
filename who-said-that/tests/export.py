"""uv run python export.py : runs the drawings of ../work/idea-35 with a recording pen and writes ../play/pics.js (format: interface.md).
Nothing is drawn by hand here. The three settled fixes (GOOD NIGHT., YOU DID IT!, BOO!) are at the places marked FIX."""
import functools, json, math, sys
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent; SRC = HERE.parent.parent / 'work' / 'idea-35'; OUT = HERE.parent / 'play' / 'pics.js'
sys.path.insert(0, str(SRC))
import kit
INK, SKIN, GOLD, BROWN, REDD = kit.INK, kit.SKIN, kit.GOLD, kit.BROWN, kit.REDD
MUD, MOONSHADE = '#8a5f3c', '#141a35'
PIC = 0                                             # old number of the picture being recorded


# ------------------------------------------------------------ recorder
class Rec:
    """Stands in for the PIL image: a list of items [kind, id, ax, ay, ops] or ['B', ...]."""
    def __init__(s): s.items = []; s.open = None; s.seen = {}
    def name(s, i): s.seen[i] = n = s.seen.get(i, 0) + 1; return i if n == 1 else f'{i}{n}'
    def add(s, op):
        if s.open: s.open[4].append(op); return
        last = s.items[-1] if s.items else None; r = loose(op, last)
        if r:
            if last and last[0] == 'rule' and last[1] == r: last[4].append(op); return
            s.seen[r] = s.seen.get(r, 0) + 1
            s.items.append(['rule', r if s.seen[r] == 1 else f'{r}{s.seen[r]}', None, None, [op]]); return
        if not last or last[0] != 'bg': s.items.append(['bg', None, 0, 0, []])
        s.items[-1][4].append(op)


def loose(op, last):
    """Loose strokes that belong to somebody get his name."""
    t, c = op[0], op[1]; on = last[1] if last and last[0] == 'rule' else None
    if PIC == 2 and c == '#ffffff' and t == 'd': return 'thought'
    if PIC == 3 and c == MUD and t == 'p': return 'splash'
    if PIC == 10 and c == SKIN and t == 'l': return 'princess-hand'
    if PIC == 11:
        if c == '#f0a52f': return 'sun'
        if c == GOLD and t == 'l': return 'hoots'
    if PIC == 12:
        if c == '#d2921f' and t == 'l': return 'postman-arm'
        if c == '#d9d0bd' and t == 'l': return 'thief-arm'
        if on in ('postman-arm', 'thief-arm') and c == SKIN and t == 'd' and len(last[4]) == 1: return on
        if c == BROWN and t == 'l': return 'glass' if op[3] > 176 else 'stick'
        if on == 'glass': return on
    if PIC == 8:
        if c in ('#f8e3a6',) or (c == INK and t == 'l'): return 'lamp'
        if c == REDD and t == 'l': return 'cord'
        if on == 'lamp' or (on == 'cord' and (c == '#ffffff' or c == INK) and t != 'l' and op[2] > 190): return on
    return None


K = 4 / kit.S
class Draw:
    """What the scenes call on PIL directly, in pixels."""
    def __init__(s, im): s.im = im
    def ellipse(s, b, outline=None, width=1, fill=None):
        x, y, r, q = (b[0] + b[2]) / 10, (b[1] + b[3]) / 10, (b[2] - b[0] - width) / 10, (b[3] - b[1] - width) / 10
        s.im.add(['l', outline, width / 5, *[v for i in range(25) for v in (x + r * math.cos(i * math.pi / 12), y + q * math.sin(i * math.pi / 12))]])
    def line(s, pts, fill=None, width=1, joint=None): s.im.add(['l', fill, width / 5, *[v / 5 for p in pts for v in p]])
    def pieslice(s, b, a0, a1, fill=None):
        x, y, r, q = (b[0] + b[2]) / 10, (b[1] + b[3]) / 10, (b[2] - b[0]) / 10, (b[3] - b[1]) / 10
        s.im.add(['p', fill, x, y, *[v for i in range(25) for v in (x + r * math.cos(math.radians(a0 + (a1 - a0) * i / 24)), y + q * math.sin(math.radians(a0 + (a1 - a0) * i / 24)))]])
    def text(s, *a, **k): pass


P = kit.Pen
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
    n = max(5, min(14, round(4 + (math.dist(a, b) + math.dist(b, c)) * s.m[2] * K / 5)))
    line(s, [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in (0, 1)) for t in (j / n for j in range(n + 1))], w, fill)
P.__init__, P.poly, P.dot, P.box, P.line, P.curve = init, poly, dot, box, line, curve


def paper(wall, floor, y=kit.GROUND - 8):
    im = Rec(); im.add(['b', wall, 0, 0, 200, 180, 0]); im.add(['b', floor, 0, y, 200, 180 - y, 0]); return im
def bubble(im, words, cx, cy, mouth, w=46, h=24):
    cx = min(max(cx, w / 2 + 1), 200 - w / 2 - 1); im.items.append(['B', cx, cy, w, h, *mouth]); return cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2
kit.paper, kit.bubble = paper, bubble
import scenes_a as SA, scenes_b as SB, scenes_c as SC, scenes_d as SD
A = kit.A; MODS = (A, SA, SB, SC, SD)
class FakeID: Draw = Draw
for m in (SA, SB, SC, SD): m.ImageDraw = FakeID


def everywhere(old, new):
    for m in MODS:
        for k, v in list(vars(m).items()):
            if v is old: setattr(m, k, new)


def fig(mod, fn, name, at=None, breaks=False):
    """Wrap: the outermost call opens an item called name (or name(args)) at its x, y."""
    f = getattr(mod, fn)
    @functools.wraps(f)
    def g(p, *a, **k):
        im = p if isinstance(p, Rec) else p.im
        if im.open and not breaks: return f(p, *a, **k)
        host = im.open; i = name(*a, **k) if callable(name) else name
        xy = at(*a, **k) if at else (a[0], a[1]) if len(a) > 1 else (k['x'], k['y'])
        ax, ay = W(p, *xy) if not isinstance(p, Rec) else xy
        im.open = ['fig', im.name(i), ax, ay, []]; im.items.append(im.open)
        try: return f(p, *a, **k)
        finally:
            im.open = None
            if host: im.open = ['fig', host[1] + '-hands', host[2], host[3], []]; im.items.append(im.open)
    everywhere(f, g)


# ------------------------------------------------------------ replaced pieces
def hic(im, x, y, t='hic', c=INK, n=46): im.open = ['fig', im.name('hic'), x, y, []]; im.items.append(im.open); im.add(['t', c, n / 5, t, x, y]); im.open = None


BEAM = [(160, 58), (194, 82), (148, 162), (98, 162), (110, 104)]      # FIX BOO!: the beam leaves the window low and passes under a bubble that hangs over Gran
def shade(im, a, keep=(), c=MOONSHADE):
    im.items.append(['shade', 'bgshade', 0, 0, []]); o = im.items[-1][4]
    if not keep: o.append(['s', c, a, []]); return im
    hx = lambda v: c + f'{round(255 * v):02x}'      # night outside window and beam, in one outline round both; then the beam, a little dark
    o.append(['p', hx(a), 0, 0, 200, 0, 200, 180, 0, 180, 0, 0, 160, 43, *[v for q in BEAM[:1] + BEAM[:0:-1] for v in q], 195, 82, 195, 43, 160, 43, 0, 0]); o.append(['p', hx(.12), *[v for q in [(160, 58), (160, 82), (194, 82)] + BEAM[2:] for v in q]]); return im


def clip(ops, x0, y0, x1, y1):
    """Ops cut off at a frame; what sticks out becomes polygons."""
    out = []
    def cut(c, pts):
        for ax, lim, s in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
            new = []
            for p, q in zip(pts, pts[1:] + pts[:1]):
                a, b = (p[ax] - lim) * s, (q[ax] - lim) * s
                if a >= 0: new.append(p)
                if a * b < 0: t = a / (a - b); new.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
            pts = new
            if len(pts) < 3: return
        out.append(['p', c, *[v for p in pts for v in p]])
    for op in ops:
        b = bbox([op])
        if b[0] >= x0 and b[1] >= y0 and b[2] <= x1 and b[3] <= y1: out.append(op); continue
        t, c, v = op[0], op[1], op[2:]
        if t == 'd': r = v[4] if len(v) > 4 else 0; cut(c, [(v[0] + v[2] * math.cos(i * math.pi / 14) * math.cos(r) - v[3] * math.sin(i * math.pi / 14) * math.sin(r), v[1] + v[2] * math.cos(i * math.pi / 14) * math.sin(r) + v[3] * math.sin(i * math.pi / 14) * math.cos(r)) for i in range(28)])
        if t == 'b': cut(c, [(v[0], v[1]), (v[0] + v[2], v[1]), (v[0] + v[2], v[1] + v[3]), (v[0], v[1] + v[3])])
        if t == 'p': cut(c, list(zip(v[::2], v[1::2])))
        if t == 'l':
            q = list(zip(v[1::2], v[2::2])); w = v[0] / 2
            for (a, b_), (e, f) in zip(q, q[1:]):
                g = math.atan2(f - b_, e - a); cut(c, [(e + w * math.cos(g + i * math.pi / 6), f + w * math.sin(g + i * math.pi / 6)) for i in range(-3, 4)] + [(a + w * math.cos(g + i * math.pi / 6), b_ + w * math.sin(g + i * math.pi / 6)) for i in range(3, 10)])
    return out


def painting(im, x, y, cuffed=False):
    p = P(im); p.box(x - 12.5, y - 19.5, 25, 39, '#a8701c', 1); p.box(x - 11.6, y - 18.6, 23.2, 37.2, GOLD, 1); p.box(x - 10, y - 17, 20, 34, '#a9c9c4', 0)
    t = Rec(); t.open = ['fig', '', 0, 0, []]; q = P(t); k = .62; q.m = ((x - 10 - 86 * k) * 1.25, (y - 17 - 93 * k) * 1.25, 1.25 * k, 1, 1, 0)
    SA.person(q, 100, 158, 1, 58, 'gran', 'happy', 'hug'); SB.vase(q, 107, 133, 0, .95)
    for o in clip(t.open[4], x - 10, y - 17, x + 10, y + 17): im.add(o)
    if cuffed: SD.cuffs(p, x, y + 18, 13, 4)


def bbox(ops):
    X, Y = [], []
    for o in ops:
        v = o[2:]
        if o[0] == 'd': r = max(v[2], v[3]) if len(v) > 4 else 0; X += [v[0] - (r or v[2]), v[0] + (r or v[2])]; Y += [v[1] - (r or v[3]), v[1] + (r or v[3])]
        elif o[0] == 'b': X += [v[0], v[0] + v[2]]; Y += [v[1], v[1] + v[3]]
        elif o[0] == 'p': X += v[::2]; Y += v[1::2]
        elif o[0] == 'l': w = v[0] / 2; X += [a + s * w for a in v[1::2] for s in (-1, 1)]; Y += [a + s * w for a in v[2::2] for s in (-1, 1)]
        elif o[0] == 't': X += [v[2]]; Y += [v[3]]
    return min(X), min(Y), max(X), max(Y)


everywhere(SB.hic, hic); everywhere(SB.shade, shade); everywhere(SD.painting, painting)
SC.PAL['morning'] = ('#d3eef4',) + SC.PAL['morning'][1:]           # FIX GOOD NIGHT.: no beam (dropped in finish), the whole sky is bright

xy2 = lambda st='kick', *a, **k: {'cheer': (75, 150), 'sad': (75, 157)}.get(st, (73, 157))
kxy = lambda st='ready', *a, **k: dict(leap=(173, 154), hold=(174, 158), smug=(174, 158), aside=(170, 171), hug=(169, 158)).get(st, (174, 165))
fig(SA, 'person', lambda x, y, face_=1, h=58, who='girl', *a, **k: {'lady': 'woman', 'thief': 'burglar', 'fire': 'firefighter'}.get(who, who))
fig(SA, 'kitty', 'cat'); fig(SA, 'pup', 'dog', lambda x, y, *a, **k: (x, y)); fig(SA, 'bigbird', 'bird', lambda x=128, y=87, *a, **k: (x, y)); fig(SA, 'bowl', 'bowl'); fig(SA, 'hamster', 'hamster')
fig(SA, 'sack', 'sack'); fig(SA, 'heart', 'heart'); fig(SA, 'ball', 'ball'); fig(SA, 'monster', 'monster'); fig(SA, 'taxi', 'taxi'); fig(SA, 'spray', 'splash')
fig(SA, 'wave', 'splash', lambda x0, x1, top, y=164: ((x0 + x1) / 2, y)); fig(SA, 'splat', 'splat', lambda x0, y0, x1, y1, *a, **k: ((x0 + x1) / 2, y1))
fig(SA, 'drip', 'drip', lambda dx=0: (74 + dx, 165)); fig(SA, 'person_eyes', 'eyes', lambda: (74, 163)); fig(SA, 'rider', lambda x, y, who: {'lady': 'woman'}.get(who, who), lambda x, y, who: (x, y + 10))
fig(A, 'cat', 'cat'); fig(A, 'canary', 'bird'); fig(A, 'feather', 'feather'); fig(A, 'grandma', 'gran'); fig(A, 'star', 'star')
fig(SB, 'man', lambda *a, **k: {'police': 'policeman'}.get(k.get('kind'), k.get('kind') or 'man')); fig(SB, 'vase', 'vase'); fig(SB, 'shards', 'vase'); fig(SB, 'piano', 'piano'); fig(SB, 'wreck', 'piano'); fig(SB, 'boy', 'boy')
fig(SC, 'striker', 'striker', xy2); fig(SC, 'defender', 'defender', lambda *a, **k: (130, 174)); fig(SC, 'keeper', 'keeper', kxy); fig(SC, 'football', 'ball', None, True); fig(SC, 'bump', 'bump')
fig(SC, 'lamp', lambda x, y, who, *a, **k: who); fig(SC, 'puffs', 'puffs'); fig(SC, 'cup', 'cup'); fig(SC, 'owl', 'owl', lambda *a, **k: SC.OWL); fig(SC, 'girl', 'girl', lambda *a, **k: (23, 158))
fig(SD, 'heart', 'heart'); fig(SD, 'drops', 'drops', lambda pts: (sum(q[0] for q in pts) / len(pts), max(q[1] for q in pts))); fig(SD, 'cuffs', 'cuffs'); fig(SD, 'frog', 'frog'); fig(SD, 'dog', 'dog'); fig(SD, 'gnome', 'bggnome')
fig(SD, 'prof', lambda x, y, who, *a, **k: {'prince': 'frog', 'post': 'postman', 'cop': 'policeman'}.get(who, who)); fig(SD, 'painting', 'painting', lambda x, y, *a: (x, y + 19.5))
fig(SD, 'parcel', lambda x, y, w, h, c, *a: 'parcel-' + dict(zip([q[2] for q in SD.PILE], ('low', 'mid', 'top')))[c]); fig(SD, 'coatstand', 'coatstand', lambda *a: (191, 158))


# ------------------------------------------------------------ the pictures
w = lambda x, y, label, **k: dict(x=x, y=y, label=label, **k)
SC_ = {**SA.SCENES, **SB.SCENES, **SC.SCENES, **SD.SCENES}
PICS = [
    (1, {}, dict(girl=w(24, 112, 'the girl'), cat=w(77, 60, 'the cat'), bird=w(125, 71, 'the bird'), dog=w(166, 115, 'the dog'))),
    (2, {}, dict(hamster=w(25, 138, 'the hamster'), burglar=w(115, 102, 'the burglar'), dog=w(175, 139, 'the little dog'))),
    (3, {}, dict(dog=w(29.5, 137, 'the dog'), woman=w(76.5, 113, 'the woman'))),
    (9, {}, dict(striker=w(75.5, 112, 'the striker'), defender=w(127.5, 127, 'the one with the shoe'), keeper=w(171, 117, 'the keeper'))),
    (10, dict(princess=w(32, 110, 'the princess'), prince=w(73, 110, 'the prince', id='frog'), dog=w(110, 121, 'the dog')), dict(princess=w(22, 110, 'the princess'), frog=w(71, 130, 'the frog'), dog=w(110, 121, 'the dog'))),
    (7, {}, dict(policeman=w(26, 101, 'the policeman'), robber=w(59, 101, 'the robber'), mover=w(124, 101, 'the man with the rope'))),
    (11, dict(girl=w(25, 113, 'the girl'), owl=w(121, 78, 'the owl'), sun=w(173, 56, 'the sun')), dict(girl=w(25, 113, 'the girl'), owl=w(121, 78, 'the owl'), moon=w(173, 56, 'the moon'))),
    (12, dict(gran=w(41, 111, 'Gran'), postman=w(79, 110, 'the postman'), thief=w(126, 110, 'the thief'), policeman=w(168, 110, 'the policeman')), dict(gran=w(37, 111, 'Gran'), postman=w(79, 110, 'the postman'), thief=w(126, 110, 'the thief'), policeman=w(168, 110, 'the policeman'))),
    (8, dict(boy=w(22, 110, 'the boy'), gran=w(124, 112, 'Gran')), dict(boy=w(22, 110, 'the boy'), cat=w(83, 153, 'the cat'), gran=w(124, 112, 'Gran'))),
]
BOO2 = dict(gran=dict(boy=w(22, 110, 'the boy'), cat=w(27, 128, 'the cat'), gran=w(124, 112, 'Gran')), cat=dict(boy=w(22, 110, 'the boy'), cat=w(83, 153, 'the cat'), gran=w(124, 112, 'Gran')))
WISH = {12: ('Get the thief arrested.', 'You mean the first one you see in front of you.')}        # FIX YOU DID IT!


def finish(n, im, go):
    """Fixes to a recorded frame, before the loose ops are sorted."""
    it = im.items
    if n == 11:
        for i in it:
            if i[0] != 'B': i[4][:] = [o for o in i[4] if o[1] != '#fbf0b8']                      # FIX: no sunbeam
        ids = [i[1] for i in it]; at = next(k for k, i in enumerate(it) if i[1] in ('moon', 'sun') and i[0] == 'fig')
        if 'sun' not in ids: it.insert(at, WAIT['sun'])                                         # the sun waits behind the hill; so does the moon by day: they rise instead of popping in
        if 'moon' not in ids: it.insert(at, WAIT['moon'])
        for i in it:
            if i[0] == 'rule' and i[1] == 'sun': i[2:4] = [175, 137]
    if n == 8:
        for i in it:
            if i[0] == 'B' and i[1:3] == [125, 78]: i[2] = 52                                    # FIX BOO!: Gran's bubble over her hangs higher, clear of the beam
    return it


def rel(ops, ax, ay):
    r = lambda v: (lambda z: int(z) if z == int(z) else z)(round(v, 2)); out = []
    for o in ops:
        v = o[2:]
        if o[0] == 's': out.append(o); continue
        if o[0] in 'db': v = [v[0] - ax, v[1] - ay, *v[2:]]
        if o[0] == 'p': v = [q - (ay if i % 2 else ax) for i, q in enumerate(v)]
        if o[0] == 'l': v = [v[0]] + [q - (ay if i % 2 else ax) for i, q in enumerate(v[1:])]
        if o[0] == 't': out.append([o[0], o[1], r(v[0]), v[1], r(v[2] - ax), r(v[3] - ay)]); continue
        v = [r(q) for q in v]
        if o[0] in 'pl':                             # points that do not move any more after rounding
            h, q = ([v[0]], v[1:]) if o[0] == 'l' else ([], v); z = q[:2]
            for i in range(2, len(q), 2):
                if abs(q[i] - z[-2]) + abs(q[i + 1] - z[-1]) > .03: z += q[i:i + 2]
            v = h + (z if len(z) > 2 else z + [z[0] + .01, z[1]])
        out.append([o[0], o[1], *v])
    return out


SHAPES, INDEX = [], {}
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
        out = []; used = set(); first = True
        for i in f:
            if i[0] == 'B': out.append(['B'] + [round(v, 2) for v in i[1:]]); continue
            if i[0] != 'bg':
                _, name, ax, ay, ops = i
                if not ops: continue
                if ax is None:
                    own = next((o for o in f if o[0] == 'fig' and o[1] == name.split('-')[0]), None) if '-' in name else None
                    if own: ax, ay = own[2:4]
                    else: b = bbox(ops); ax, ay = (b[0] + b[2]) / 2, b[3]
                ax, ay = round(ax, 2), round(ay, 2); out.append([shape(name, rel(ops, ax, ay)), ax, ay, name]); used.add(name); continue
            runs = []
            for o in i[4]:
                s = count[key(o)] >= .6 * len(frames) or o[1] == '#dfe9d6'
                if runs and runs[-1][0] == s: runs[-1][1].append(o)
                else: runs.append((s, [o]))
            for s, ops in runs:
                b = bbox(ops); big = s or b[2] - b[0] > 100 or first; ax, ay = (0, 0) if big else (round((b[0] + b[2]) / 2, 2), round(b[3], 2)); r = rel(ops, ax, ay); k = (json.dumps(r), ax, ay)
                if first: name = 'bg0'; first = False
                else:
                    p = 'bg' if big else 'fx'
                    if k not in ids: ids[k] = f'{p}{sum(v.startswith(p) for v in ids.values()) + (p == "bg")}'
                    name = ids[k]
                while name in used: name += 'b'
                used.add(name); out.append([shape(name, r), ax, ay, name])
        res.append(out)
    return res


HINTS = {(11, 2, 'girl', ('over', 'right')): ('The sun shines round the bubble.', 'Only the sun can end the day.'), (11, 2, 'sun', ('over',)): ('The owl sees it get dark.', 'Up he gets.'),
         (10, 2, 'princess', ('over',)): ('The dog gets there first.', 'The dog runs like a dog.'), (10, 2, 'princess', ('right',)): ('The dog goes round the bubble.', 'The prince runs like a frog.')}


def main():
    global PIC, WAIT
    pics = []; report = []
    for n, who2, who in PICS:
        PIC = n; sc = SC_[n]; two = sc.get('presses', 1) == 2; raw = [sc['draw']()]; goes = {}
        if n == 11: WAIT = {i[1]: list(i) for i in raw[0].items if i[1] in ('moon', 'sun')}; WAIT['moon'][3] = 142; WAIT['moon'][4] = [shift(o, 88) for o in WAIT['moon'][4]]; WAIT['sun'][2:4] = [175, 137]
        def go(pr):
            try: fr, won, over = sc['play'](pr)
            except ValueError: return None
            ims = [f[0] for f in fr]; g = dict(f=list(range(len(raw), len(raw) + 3)), cap=[f[1] for f in fr], won=bool(won), over=bool(over))
            if n == 8 and len(pr) == 1 and pr[0][0] != 'boy': g['over'] = True      # FIX BOO!: a dead end is over at once
            if n == 11 and won: ims[2].items = [i for i in ims[2].items if i[0] != 'B' and i[1] != 'puffs']; own = SC.p11(sky='night', up='moon', g='asleep', o='sleep', mug='down', waves=False); ims[2] = own      # FIX: the bubble is picked up, the owl plainly asleep
            for key, text in HINTS.items():      # after the build's blind players: a lost go says why
                if key[:3] == (n, len(pr), pr[-1][0]) and pr[-1][1] in key[3]: g['cap'] = ['', *text]
            raw.extend(ims); goes[';'.join(' '.join(p) for p in pr)] = g; return g
        for a in sc['speakers']:
            for b in ('over', 'left', 'right'):
                g = go([(a, b)])
                if g and two and not g['over']:
                    if n == 8 and a in BOO2: g['who2'] = BOO2[a]
                    for c in sc.get('speakers2', sc['speakers']):
                        for d in ('over', 'left', 'right'): go([(a, b), (c, d)])
        fr = settle([finish(n, im, None) for im in raw])
        for g in goes.values(): g['f'] = [fr[i] for i in g['f']]
        wish = WISH.get(n, (sc['wish'],)); p = dict(words=sc['words'], lines=['GOOD', 'NIGHT.'] if n == 11 else [sc['words']], wish=wish[0], presses=2 if two else 1, start=fr[0], who=who, goes=goes)
        if len(wish) > 1: p['note'] = wish[1]
        if two: p['who2'] = who2
        pics.append(p); move = {}
        for g in goes.values():
            for a, b in zip(g['f'], g['f'][1:]):
                A_, B_ = ({i[3]: i for i in q if i[0] != 'B'} for q in (a, b))
                for i in A_.keys() & B_.keys():
                    if A_[i][:3] != B_[i][:3] and not i.startswith(('bg', 'fx')): move[i] = move.get(i, 0) + 1
        report.append(f"{len(pics)} {sc['words']}: {len(goes)} goes, wins: {', '.join(k for k, g in goes.items() if g['won'])}\n   move or change: {', '.join(sorted(move))}\n   all ids: {', '.join(sorted({i[3] for f in fr for i in f if i[0] != 'B'}))}")
    s = 'window.PICS = ' + json.dumps(dict(shapes=SHAPES, pics=pics), separators=(',', ':'), ensure_ascii=False) + ';\n'
    OUT.write_text(s, encoding='utf-8'); print('\n'.join(report)); print(len(SHAPES), 'shapes,', len(s.encode()) // 1000, 'KB', '; shapes', len(json.dumps(SHAPES, separators=(',', ':'))) // 1000, 'KB')


def shift(o, dy):
    v = list(o)
    if v[0] in 'db': v[3] += dy
    if v[0] == 'p': v[3::2] = [q + dy for q in v[3::2]]
    if v[0] == 'l': v[4::2] = [q + dy for q in v[4::2]]
    return v


if __name__ == '__main__': main()
