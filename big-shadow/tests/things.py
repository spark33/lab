"""Big Shadow, idea 38: the things. sprite(name, pose, face, k) -> (RGBA image, ax, ay), see interface.md. PIL only.
Drawn in world units, x from the middle of the foot, y UP. The bounding box of the calm drawing is fitted to SIZE exactly."""
import sys, math, functools
sys.dont_write_bytecode = True
from PIL import Image, ImageDraw
SIZE = dict(mouse=(14,12), cat=(28,22), leo=(16,44), ada=(12,25), goose=(20,24), coat=(16,32), burglar=(18,40), granny=(20,28), man=(18,40), plant=(16,22),
            cactus=(14,25), crown=(14,46), frog=(20,14), king=(18,30), dog=(30,24), bone=(14,8), cheese=(16,12), ladder=(14,36), candle=(9,24), baby=(24,24), wolf=(34,30))
LIVING = 'mouse cat leo ada goose burglar granny man frog king dog baby wolf'.split()
POSES = 'calm scared happy love proud asleep sad'.split()
FREE = {'hair', 'bow', 'run', 'bite', 'full'}
LYING = {('wolf', 'asleep'), ('baby', 'asleep')}        # same: calm scale, own outline
free = lambda name, pose: pose in FREE or (name, pose) in LYING                  # these keep the calm scale and may be bigger than w x h
INK, WHITE, SKIN, NOSE, RED, GOLD, TEAL, NAVY, BROWN, GREY, LEAF, CREAM = '#2b2230', '#ffffff', '#f2bd94', '#e9a47c', '#d2473a', '#eab13f', '#2f8a86', '#2c3f63', '#8a5a3a', '#8b8794', '#6fa04c', '#f3ead6'
SS = 3


def smooth(pts, closed=True, n=7):
    out = []; N = len(pts); g = (lambda i: pts[i % N]) if closed else (lambda i: pts[max(0, min(N - 1, i))])
    for i in range(N if closed else N - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for j in range(n):
            t = j / n; out.append(tuple(.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3) for m in (0, 1)))
    return out if closed else out + [pts[-1]]


class Pen:
    def __init__(s, d, u, ox, oy, k=1, turn=0): s.d, s.u, s.ox, s.oy, s.k, s.t = d, u, ox, oy, k, turn
    def at(s, x, y, k=1, turn=0):
        X, Y = s.go(x, y); return Pen(s.d, s.u, X, Y, s.k * k, s.t + turn)
    def go(s, x, y):
        c, i = math.cos(s.t), math.sin(s.t); f = s.u * s.k; return s.ox + (x * c - y * i) * f, s.oy - (x * i + y * c) * f
    def g(s, pts, c): s.d.polygon([s.go(*q) for q in pts], fill=c)
    def b(s, pts, c): s.g(smooth(pts), c)
    def r(s, x, y, w, h, c): s.g([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c)
    def e(s, x, y, rx, c, ry=None, turn=0):
        ry = ry or rx; a, b = math.cos(turn), math.sin(turn)
        s.g([(x + rx * math.cos(q) * a - ry * math.sin(q) * b, y + rx * math.cos(q) * b + ry * math.sin(q) * a) for q in (i * math.pi / 14 for i in range(28))], c)
    def l(s, pts, w, c, curve=True):
        P = [s.go(*q) for q in (smooth(pts, False) if curve and len(pts) > 2 else pts)]; W = max(1, w * s.u * s.k); s.d.line(P, fill=c, width=round(W), joint='curve')
        for x, y in (P[0], P[-1]): s.d.ellipse([x - W / 2, y - W / 2, x + W / 2, y + W / 2], fill=c)


def eye(p, x, y, r, mood='calm', c=INK, white=True):
    if mood in ('happy', 'love'): p.l([(x - r, y - r * .3), (x, y + r * .7), (x + r, y - r * .3)], r * .5, c)
    elif mood in ('asleep', 'proud'): p.l([(x - r, y + r * .2), (x, y - r * .6), (x + r, y + r * .2)], r * .5, c)
    elif mood == 'scared': p.e(x, y, r * 1.35, WHITE); p.e(x + r * .3, y, r * .5, INK)
    else:
        if white: p.e(x, y, r * 1.1, WHITE); p.e(x + r * .35, y - (r * .3 if mood == 'sad' else 0), r * .62, INK)
        else: p.e(x, y, r * .7, c)
    if mood == 'sad': p.l([(x - r * 1.3, y + r * 1.1), (x + r, y + r * 1.9)], r * .4, c)
    if mood == 'proud': p.l([(x - r, y + r * 1.5), (x, y + r * 2.1), (x + r, y + r * 1.7)], r * .4, c)


def face(p, mood='calm', nose=1.22, lips=0, chin=1, skin=SKIN):
    """Human head in profile, looks right, radius 1. Mouth at y -.48, nose tip at x = nose."""
    lp = 1.07 if not lips else 1.14
    p.b([(-.72, -.95), (-1, -.3), (-.95, .4), (-.45, .92), (.2, .98), (.68, .68), (.82, .3), (.84, .12), (nose, -.06), (nose - .03, -.2), (.88, -.27), (lp, -.36), (lp - .02, -.44), (.93, -.49), (lp - .03, -.56), (lp - .06, -.65), (.82, -.72), (.86 * chin, -.92), (.55, -1.08), (0, -1)], skin)
    eye(p, .5, .2, .17, mood)
    if mood == 'love' or lips == 1: p.e(.99, -.48, .16, RED, .19); p.l([(.9, -.48), (1.1, -.48)], .05, '#8d2b24')
    elif mood == 'scared': p.e(.8, -.52, .13, INK, .2)
    elif mood == 'happy': p.l([(.4, -.36), (.6, -.56), (.96, -.48)], .08, INK)
    elif mood == 'sad': p.l([(.5, -.66), (.7, -.5), (.95, -.52)], .08, INK)
    else: p.l([(.6, -.49), (.96, -.49)], .08, INK)
    if mood in ('love', 'happy'): p.e(.38, -.2, .17, '#e98f7c', .13)
    p.e(-.2, -.02, .17, NOSE, .24)


def shoe(p, x, y=0, l=4, c=INK, h=1.9): p.b([(x - l * .4, y), (x + l * .6, y), (x + l * .62, y + h * .45), (x + l * .2, y + h), (x - l * .35, y + h)], c)


def leo(p, m):
    for x in (-2.6, 1.4): p.r(x - 1.5, 1.2, 3, 13, '#46587f'); shoe(p, x + .3, 0, 5)
    p.b([(-4.8, 13), (4.2, 13), (4.4, 20), (3.2, 27.5), (0, 29.5), (-3.6, 28), (-5, 21)], '#5f8c3f'); p.r(-2.8, 27, 4.2, 5, NOSE)
    if m == 'scared': p.l([(-1, 26), (3.4, 22), (4.6, 28)], 2.4, '#4c7032'); p.e(4.7, 28.6, 1.5, SKIN)
    elif m == 'proud': p.l([(-1, 26), (-5.6, 21), (-1, 17)], 2.4, '#4c7032'); p.e(-.6, 17, 1.4, SKIN)
    else: p.l([(-1, 26), (-2, 20), (0, 15)], 2.4, '#4c7032'); p.e(.2, 14.2, 1.5, SKIN)
    h = p.at(-1, 36.3, 7); face(h, m, nose=1.18, lips=.5)
    h.b([(-.9, -.6), (-1.12, .1), (-1.0, .75), (-.4, 1.08), (.35, 1.1), (.98, .98), (.86, .62), (.3, .55), (-.1, .45), (-.3, .1), (-.5, -.1), (-.55, -.55)], INK)


def ada(p, m):
    for x in (-1.2, 1.3): p.r(x - .65, .8, 1.3, 5, SKIN); shoe(p, x + .2, 0, 2.8, RED, 1.2)
    p.b([(-4.8, 5), (0, 4.4), (4.6, 5), (3, 9.5), (1.9, 12.5), (2.2, 15), (.8, 16.6), (-1.2, 16.4), (-1.9, 14), (-1.8, 12), (-3, 9)], GOLD); p.r(-1, 15.6, 2, 2, NOSE)
    if m == 'scared': a = [(-.2, 15), (2, 12.4), (3.2, 15.6)]
    elif m == 'proud': a = [(-.2, 15), (-3, 12.8), (-1, 10.8)]
    else: a = [(-.2, 15), (-1, 12), (.3, 9.4)]
    p.l(a, 1.3, '#c8942f'); p.e(*a[-1], .85, SKIN)
    h = p.at(.6, 20.75, 4.15); h.b([(-.7, .6), (-1.25, .75), (-1.6, .2), (-1.5, -.6), (-1.75, -1.15), (-1.15, -1), (-.95, -.3), (-.6, .1)], '#7b4a2d'); face(h, m, nose=1.18, lips=1)
    h.b([(-.85, -.5), (-1.08, .1), (-.9, .75), (-.3, 1.07), (.4, 1.0), (.8, .62), (.45, .6), (0, .5), (-.35, .05), (-.55, -.4)], '#7b4a2d'); h.e(-1.0, .55, .2, RED, .24)


def man(p, m, hair=False):
    for x in (-2.8, 1.8): p.r(x - 1.5, 1, 3, 11, '#4d434f'); shoe(p, x + .4, 0, 5.4)
    p.b([(-6, 11), (0, 9.8), (6.4, 11.5), (7, 17), (4.6, 23.5), (1.2, 26.5), (-3, 26.3), (-5.8, 21)], '#b98a4a'); p.r(-2.4, 24, 4, 4, NOSE)
    if m == 'scared': a = [(-1, 23), (4, 18.5), (6, 24)]
    elif m == 'proud': a = [(-1, 23), (-6.4, 18.5), (-2, 14)]
    else: a = [(-1, 23), (-2.4, 17.5), (.4, 13)]
    p.l(a, 2.6, '#9a713a'); p.e(*a[-1], 1.6, SKIN)
    h = p.at(-1.4, 32.6, 7.2)
    if hair: h.g([(math.cos(q) * (2.1 if i % 2 else 1.55) - .35, math.sin(q) * (2.0 if i % 2 else 1.45) + .3) for i in range(20) for q in [.5 + i * .2]], '#c96f3b')
    face(h, m, nose=1.5)
    h.e(1.24, -.1, .27, NOSE, .23); h.b([(-.95, -.55), (-1.12, -.1), (-.98, .22), (-.6, .15), (-.55, -.35), (-.7, -.7)], '#8d6a48'); h.e(-.2, -.02, .17, NOSE, .24)
    h.b([(.5, -.34), (.85, -.24), (1.12, -.4), (.8, -.42)], '#8d6a48')


def burglar(p, m):
    p.b([(-9, 19), (-6, 14.5), (-1, 17), (.4, 24), (-2.5, 28.5), (-7, 28), (-9.2, 24)], '#b39468'); p.b([(-3, 26), (-1.5, 29.5), (.5, 31), (1, 27)], '#a08257')
    p.l([(-1.5, 14), (-3.5, 8), (-6, 3)], 3.2, '#4d434f'); p.g([(-7.6, 0), (-3, .2), (-4, 2.6), (-7.4, 4.5)], INK)
    p.l([(1.2, 14), (4.8, 9), (3.8, 2.5)], 3.2, '#5b505d'); shoe(p, 4.4, 0, 5.4)
    body = [(-3.6, 13), (3.6, 13), (4.8, 20), (4, 26.5), (1, 28.5), (-2.4, 27), (-4, 20)]; p.b(body, CREAM)
    for y in (15.2, 19, 22.8): p.l([(-3.2, y), (0, y - .6), (4.1, y)], 1.7, INK)
    a = [(1.6, 25), (6.2, 21), (6.8, 26)] if m == 'scared' else [(1.6, 25), (3.4, 20.5), (-.6, 23.5)]
    p.l(a, 2.4, '#cfc6b4'); p.e(*a[-1], 1.5, SKIN)
    h = p.at(1.6, 32.4, 5.6); face(h, 'calm' if m == 'x' else m, nose=1.32, chin=1.15)
    h.b([(-.9, .42), (.8, .42), (.9, .05), (.3, -.08), (-.9, .02)], INK); eye(h, .5, .2, .17, m, WHITE)
    h.b([(-1.12, .3), (-1.1, .9), (-.4, 1.3), (.4, 1.2), (.95, .8), (1.5, .5), (1.3, .38), (.6, .45), (-.3, .4)], '#3d3440'); h.e(.1, -.72, .07, INK); h.e(.4, -.78, .07, INK)


def granny(p, m):
    p.l([(9.2, .4), (9, 11), (8, 13.2), (6.2, 12.2)], 1.1, BROWN)
    for x in (-3, .8): p.r(x - .9, .8, 1.8, 4, '#cbb8a0'); shoe(p, x + .3, 0, 4, INK, 1.7)
    p.b([(-6, 3.6), (-1, 3), (4, 3.6), (3.6, 9), (5, 14), (4, 18.5), (0, 20.2), (-5, 18.8), (-7.4, 14.5), (-6.6, 9)], '#7d5a86'); p.b([(-7.4, 14), (-5, 19), (0, 20.6), (4, 18.8), (1, 15), (-2, 11.5)], '#c9566b')
    a = [(0, 16.5), (3, 13.5), (4, 18.5)] if m == 'scared' else [(0, 16.5), (3.2, 12), (6.8, 12.4)]
    p.l(a, 2, '#6b4b74'); p.e(*a[-1], 1.2, SKIN)
    h = p.at(3.2, 21.6, 4.7); h.e(-1.0, 1.0, .52, '#d9d6d0'); face(h, m, nose=1.4, chin=1.25)
    h.b([(-.75, -.75), (-1.1, -.1), (-1.0, .65), (-.35, 1.1), (.4, 1.05), (.82, .6), (.3, .6), (-.2, .35), (-.4, -.2)], '#d9d6d0'); h.l([(-.2, .1), (.3, .2)], .06, INK)
    h.d.arc([*[a - b for a, b in zip(h.go(.52, .2), (.3 * h.u * h.k,) * 2)], *[a + b for a, b in zip(h.go(.52, .2), (.3 * h.u * h.k,) * 2)]], 0, 360, fill=INK, width=max(1, round(.07 * h.u * h.k)))


def king(p, m, bow=False):
    for x in (-2.6, 2.2): p.r(x - 1.1, .8, 2.2, 4, WHITE); shoe(p, x + .5, 0, 4.4, INK, 1.8)
    q = p.at(0, 5, 1, -.75) if bow else p.at(0, 5)
    q.b([(-3, 14.5), (-6.5, 9), (-8.8, -2), (-8.2, -4.2), (-3, -3.6), (2, 3), (2, 13)], RED if not bow else '#b93a30')
    q.b([(-5.5, 0), (0, -2), (6, 0), (7, 5.5), (4.6, 11.5), (1, 14.2), (-3, 13.5), (-6, 8)], TEAL); q.l([(-6, 3.4), (0, 1.8), (6.8, 3.6)], 1.3, GOLD); q.e(1.2, 2, 1.1, GOLD)
    q.b([(-5.6, 11.4), (-4, 14.6), (1, 15.4), (4.8, 12.6), (4.4, 10.4), (0, 11.8), (-4, 9.8)], CREAM); [q.e(x, y, .4, INK) for x, y in ((-3.6, 12.2), (-1, 13.3), (2, 13), (3.8, 11.6))]
    if bow: a = [(1, 10), (5, 7), (7, 10)]
    elif m == 'scared': a = [(0, 9.5), (4.6, 6), (6.4, 11)]
    else: a = [(0, 9.5), (3.6, 6), (7.6, 7)]
    if not bow: q.l([(8, -4.6), (7.7, 13)], .9, GOLD); q.e(7.6, 14.6, 1.6, GOLD); q.r(7.2, 15.6, .9, 2.4, GOLD); q.r(6.5, 16.5, 2.3, .8, GOLD)
    q.l(a, 2.2, '#266f6c'); q.e(*a[-1], 1.4, SKIN)
    h = q.at(-.6, 19.3, 5.2, -.25 if bow else 0); face(h, m, nose=1.3)
    h.b([(-.8, -.7), (-1.2, -.6), (-1.12, .3), (-.75, .85), (0, 1.1), (.55, .92), (.2, .62), (-.3, .4), (-.45, -.2)], '#e4dfd6'); h.b([(.5, -.3), (.95, -.24), (1.3, -.5), (.9, -.42)], '#e4dfd6'); h.b([(-.1, -.72), (.5, -.62), (.88, -.62), (1.0, -1.1), (.7, -1.6), (.2, -1.2)], '#e4dfd6')


def coat(p, m=None):
    p.r(-.6, 0, 1.2, 28, BROWN); [p.l([(0, 2), (s * 4, 1.6), (s * 6.4, .5)], 1, BROWN) for s in (-1, 1)]
    for x in (-2.6, 2): p.r(x - 1.3, .8, 2.7, 5.6, '#3a4634'); p.b([(x - 1.4, 0), (x + 3.2, 0), (x + 3.2, 1.2), (x + 1.4, 2.4), (x - 1.4, 2.4)], '#3a4634')
    p.b([(-4.6, 5), (0, 4.4), (4.8, 5), (4, 11), (4.2, 15), (5.2, 18.6), (3, 20.8), (0, 21.6), (-3, 20.8), (-5.2, 18.6), (-4, 15), (-3.8, 11)], NAVY)
    p.l([(-4.2, 18.8), (-7, 14.2), (-3.6, 10.6)], 2.4, '#243453'); p.l([(4.2, 18.8), (6.2, 13.5), (5.6, 9)], 2.4, '#243453'); p.l([(5.6, 9), (6.6, 4.4)], .9, BROWN)
    p.l([(0, 21), (0, 5)], .3, INK); [p.e(1.2, y, .5, GOLD) for y in (17.5, 14.5, 11.5, 8.5)]; p.l([(-4, 11.6), (4, 11.6)], .9, INK)
    p.b([(-2.6, 20), (-3, 23), (-2.4, 25.4), (2.4, 25.4), (3, 23.4), (2.4, 20)], '#a8433b'); p.l([(-2.6, 22.6), (2.7, 22)], .5, '#8d332c')
    p.b([(-4.6, 24.6), (-3.4, 25.8), (-3.2, 28.6), (-1.8, 30.6), (0, 31.1), (1.8, 30.6), (3.2, 28.6), (3.4, 25.8), (5.2, 24.4), (3, 24.5), (0, 24.9), (-3, 24.5)], '#1f2c49'); p.e(0, 31.3, .7, GREY); p.e(.6, 27.6, 1.1, GREY)


def goose(p, m, bite=False):
    for x in (-1.6, 1.6): p.l([(x, 6), (x, .6)], .9, '#e58a2c'); p.g([(x - .8, 0), (x + 2.8, 0), (x, 1.5)], '#e58a2c')
    p.b([(-10, 11.8), (-6.6, 11), (-2, 12), (2, 11.8), (4.4, 9), (3.4, 5.6), (-.5, 3.8), (-5, 5), (-8, 8)], WHITE); p.b([(-6.6, 9.4), (-2, 11), (1.6, 9), (-1, 6), (-4, 6.6)], '#d9dbe0')
    if bite: p.l([(2.6, 8.6), (5, 12), (9, 13.6), (12.6, 13)], 2.6, WHITE); h = p.at(13.4, 13, 1, -.1)
    else: p.l([(2.2, 7.6), (3.9, 11.6), (2.8, 16.4), (4, 20.6)], 2.2, WHITE); h = p.at(4.4, 21.2)
    h.e(0, 0, 2.7, WHITE, 2.3)
    if bite or m in ('scared', 'happy'): h.g([(1.8, 1.4), (6.2, 1.9), (2, -.2)], '#e58a2c'); h.g([(1.8, .1), (5.4, -1.9), (1.4, -1.7)], '#e58a2c')
    else: h.b([(1.6, 1.3), (3, 1), (5.6, -.5), (5.4, -1.2), (1.5, -1.4)], '#e58a2c'); h.l([(2, -.4), (5, -.8)], .25, '#a85c14')
    eye(h, .7, .6, .6, 'scared' if bite else m, INK, m == 'scared' or bite)
    if bite: h.l([(-.4, 1.9), (1.6, 1.2)], .4, INK)


def mouse(p, m):
    p.l([(-3, 1.4), (-5.8, 1.2), (-6.6, 4), (-5.4, 6.6), (-6.6, 8.8)], .6, '#d98b8f')
    p.b([(-4.4, .2), (3.2, .2), (3.4, 3), (2.6, 6), (-.6, 7.2), (-3.8, 5.4), (-5, 2.4)], GREY); p.e(-1.2, 9.4, 2.4, '#75717e', 2.6); p.e(-1.2, 9.4, 1.5, '#d98b8f', 1.7)
    p.b([(-1, 4.4), (-1, 7.8), (1.6, 9), (4, 7.4), (6.6, 5.4), (6.4, 4.6), (3.4, 3.8)], GREY); p.e(1.8, 9.8, 2.1, GREY, 2.3); p.e(1.8, 9.7, 1.3, '#e8a5a8', 1.5); p.e(6.5, 5, .7, '#d9606a'); eye(p, 3.4, 6.6, .65, m, INK, m == 'scared')
    p.l([(5, 4.8), (4.4, 3.4)], .16, INK); p.l([(1.6, 3.4), (3.8, 2.6)], .9, '#75717e'); p.b([(1.6, 0), (4.6, 0), (4.4, .9), (1.8, 1)], '#d98b8f')


def cathead(h, m, c, d):
    h.b([(-4.6, -1), (-4, 2.2), (0, 3.2), (4, 2.2), (4.6, -1), (2.6, -3.2), (-2.6, -3.2)], c)
    for s in (-1, 1): h.g([(s * 4.4, .6), (s * 4.3, 6.2), (s * 1, 2.9)], c); h.g([(s * 3.7, 2), (s * 3.7, 4.7), (s * 2, 3)], '#e8a5a8'); eye(h, s * 1.9 + .3, .3, .85, m, INK, m not in ('happy', 'love', 'asleep', 'proud'))
    h.g([(-.3, -.7), (1, -.7), (.35, -1.5)], '#d9606a'); h.l([(-1, -2), (.35, -1.6), (1.7, -2)] if m == 'sad' else [(-1, -1.8), (.35, -2.2), (1.7, -1.8)], .3, INK)
    for s in (-1, 1): [h.l([(s * 2.6, -1.1 - i * .5), (s * 5.6, -.6 - i * 1.1)], .22, d) for i in (0, 1)]


def cat(p, m, run=False):
    c, d = '#d98a3d', '#a8621f'
    if run:
        for a, b in ((-7, -13), (-6, -10), (7, 13), (6, 10)): p.l([(a, 8), ((a + b) / 2, 4), (b, 1)], 2, d if abs(b) < 12 else c)
        p.l([(-8, 9.5), (-13, 12), (-16, 17)], 2, c); p.b([(-10, 9), (-5, 12), (3, 12), (9, 11), (9, 6.5), (0, 7), (-8, 5.5)], c); cathead(p.at(11, 13, 1), 'scared', c, d); return
    p.l([(-6, 2), (-11, 1.6), (-12.8, 6), (-10.6, 10.5), (-12.6, 15)], 2.2, c)
    p.b([(-8.6, 1), (-9, 6), (-5.5, 11), (0, 14), (6, 14), (8.4, 9), (8.2, 0), (0, 0), (-6, 0)], c); [p.l([(x, y), (x + 1.6, y - 3)], .9, d) for x, y in ((-6, 9.6), (-3.4, 11.4), (-.8, 12.8))]
    p.l([(5, 9), (5.6, 1.3)], 2.6, d); p.l([(7.4, 9), (8.2, 1.2)], 2.4, c); p.b([(-6.5, 0), (1.6, 0), (1.4, 2), (-3, 3)], d); cathead(p.at(7.4, 15.6, 1.05), m, c, d)


def dog(p, m):
    c, d = '#b98458', '#8a5a3a'
    p.l([(12, 3), (14.2, 5), (13.4, 10)], 1.5, c)                                                   # body lies to the right, head up in the middle, asleep
    p.b([(-4, .2), (12, .2), (13.8, 4), (12, 8.6), (7, 9.4), (1.6, 10.6), (.4, 13), (0, 17), (-4.2, 16), (-5.4, 9), (-6.6, 3)], c)
    p.b([(4, .1), (13, .1), (13.2, 4.6), (9.6, 7.4), (5.6, 5)], d); p.l([(-4, 4), (-8, 1.4), (-12.4, 1.3)], 2.5, c); p.l([(-1, 3), (-5, 1.1), (-9.4, 1.1)], 2.1, d)
    h = p.at(-1.8, 18.6); h.b([(-3.8, 3.6), (-1, 4.9), (2, 4.4), (3.4, 1.4), (2.4, -2.4), (-1, -3.4), (-6, -3.4), (-10.6, -2.8), (-11.8, -1), (-10.6, .5), (-6, 1)], c)
    h.b([(.6, 4), (3.2, 4), (5.4, 1), (7.2, -3.6), (6.4, -6.2), (4.2, -5.6), (2.6, -2.6), (1, .6)], d); h.b([(-12, .2), (-10.8, 1.5), (-9.4, .7), (-10.4, -.7)], INK); h.l([(-10.4, -2.1), (-7, -2.1), (-5, -1.2)], .3, INK); eye(h, -3, 1.7, .9, {'calm': 'asleep'}.get(m, m), INK, True)


def frog(p, m):
    c, d = '#5f9e45', '#417a30'
    for s in (-1, 1):                                   # knees stick up beside the head, long toes, light between the legs
        p.g(smooth([(s * 3.4, 2), (s * 5.6, 5), (s * 8.4, 7.4), (s * 9.2, 6.2), (s * 7.6, 2.6), (s * 6.6, 1)]), d); p.g([(s * 6.2, 2), (s * 6, .9), (s * 7.2, 0), (s * 7.8, .8), (s * 9, 0), (s * 9.1, .9), (s * 10.6, .5), (s * 7.8, 2.6)], d)
    p.b([(-3.4, 1.8), (3.4, 1.8), (4.4, 4), (3.8, 7), (-3.8, 7), (-4.4, 4)], c); p.b([(-2.4, 1.9), (2.4, 1.9), (2.6, 4), (0, 5.4), (-2.6, 4)], '#cfe0a0')
    p.b([(-6.9, 8), (-5.4, 10.2), (0, 10.4), (5.4, 10.2), (6.9, 8), (4.4, 5.9), (0, 5.2), (-4.4, 5.9)], c)
    for s in (-1, 1): p.e(s * 4.3, 11.5, 2.1, c, 2.3); p.l([(s * 3, 4), (s * 3.2, .9)], 1.4, d); p.g([(s * 1.4, 0), (s * 5, 0), (s * 3.7, 1.4), (s * 2.6, 1.4)], d); eye(p, s * 4.3, 11.7, 1.3, m, INK, True)
    p.l([(-5, 7), (0, 8), (5, 7)] if m in ('sad', 'scared') else [(-5.6, 8.4), (0, 6.6), (5.6, 8.4)], .45, '#2c5420')
    if m == 'love': p.e(0, 6.9, 1.6, RED, .9)


def plant(p, m=None):
    p.g([(-2, 4.6), (2, 4.6), (1.5, 0), (-1.5, 0)], '#c4683f'); p.r(-2.3, 4, 4.6, 1.4, '#a9532f'); p.l([(0, 5), (0, 14)], .9, BROWN)
    L = [(36, 9.8), (141, 9.4), (50, 7), (127, 7.6), (62, 9.4), (113, 9.2), (76, 7), (101, 7.2), (88, 8.8)]    # a fan: narrow below, so that a nose in front of it stays visible
    for i, (a, l) in enumerate(L):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a)); w = 1.35; e = smooth([(-y * .4, 13.2 + x * .4), (x * l * .55 - y * w, 13.2 + y * l * .55 + x * w), (x * l, 13.2 + y * l)], False)
        o = smooth([(x * l, 13.2 + y * l), (x * l * .55 + y * w, 13.2 + y * l * .55 - x * w), (y * .4, 13.2 - x * .4)], False); p.g(e + o, (LEAF, '#4f8238')[i // 2 % 2]); p.l([(x * 2, 13.2 + y * 2), (x * l * .75, 13.2 + y * l * .75)], .25, '#a9cc80')


def cactus(p, m=None):
    """The arms are higher than the trunk: behind a head only the arms show, as antlers."""
    c, d = '#4d8a57', '#376b42'
    p.g([(-3, 4.4), (3, 4.4), (2.2, 0), (-2.2, 0)], '#c4683f'); p.r(-3.5, 4, 7, 1.5, '#a9532f'); p.l([(0, 6), (0, 13.6)], 3.4, c)
    for s, t in ((-1, 0), (1, .9)):
        p.l([(0, 11), (s * 2.8, 11.6), (s * 4, 14), (s * 4.2, 18), (s * 3.8, 23 + t)], 1.9, c); p.l([(s * 4.1, 16.4 + t), (s * 6, 17.2 + t), (s * 6.3, 20.4 + t)], 1.5, c); p.l([(s * 4, 14), (s * 4.2, 18), (s * 3.8, 23)], .22, d)
    for x in (-.7, .7): p.l([(x, 6.5), (x, 13.8)], .22, d)
    for x, y in ((-1.4, 8), (1.4, 9.4), (0, 10.4), (-.2, 12.8)): p.l([(x - .3, y), (x + .3, y + .4)], .22, CREAM)
    p.e(0, 15.2, .9, '#e58aa0', .6)


def crown(p, m=None):
    p.b([(-4.4, 0), (4.4, 0), (3.6, 1.5), (.9, 2.4), (-.9, 2.4), (-3.6, 1.5)], BROWN); p.r(-.55, 1.5, 1.1, 24, BROWN); p.b([(-4.4, 24.6), (0, 23.6), (4.4, 24.6), (4.4, 27), (-4.4, 27)], '#a8433b')
    p.g([(-5.2, 26.4), (5.2, 26.4), (6.6, 41), (3.2, 34.4), (0, 44.6), (-3.2, 34.4), (-6.6, 41)], GOLD); p.r(-5.2, 26.4, 10.4, 2.8, '#c98f27')
    for x, y in ((-6.2, 41.6), (0, 45), (6.2, 41.6)): p.e(x, y, 1, RED)
    for x in (-3.2, 0, 3.2): p.e(x, 27.8, .8, TEAL if x else RED)


def bone(p, m=None):
    p.r(-4.6, 2.7, 9.2, 2.6, CREAM); [p.e(s * 5, y, 2.1, CREAM) for s in (-1, 1) for y in (2.1, 5.9)]; p.l([(-3.6, 3.1), (3.6, 3.1)], .3, '#cdbf9f')


def cheese(p, m=None):
    p.g([(-8, 0), (8, 0), (8, 11.8), (5.6, 12), (-8, 4.4)], '#f2c13d'); p.g([(-8, 4.4), (5.6, 12), (8, 11.8), (8, 9.2)], '#f8da78'); [p.e(x, y, r, '#cc9421') for x, y, r in ((-3.4, 2.2, 1.2), (3.2, 5.2, 1.4), (.2, 3, .7))]
    for x, y, r in ((8.3, 4.4, 2), (-.6, 8.8, 1.7), (-5.2, -.4, 1.5), (3.6, -.3, 1.6)): p.e(x, y, r, (0, 0, 0, 0))   # real bites out of the edge, so it reads in black


def ladder(p, m=None):
    for s in (-1, 1): p.l([(s * 6.4, .6), (s * 5, 35.4)], 1.3, '#a9744a')
    for i in range(7): y = 4 + i * 4.7; w = 6.3 - y * .04; p.l([(-w, y), (w, y)], 1.1, '#c08a58')


def candle(p, m=None):
    p.b([(-4.4, .8), (-3, 0), (3, 0), (4.4, .8), (4.2, 1.8), (-4.2, 1.8)], GOLD); p.r(-1.7, 1.2, 3.4, 14, CREAM); p.b([(-1.7, 15.4), (1.7, 15.4), (2, 12.5), (1.3, 11.5), (.9, 13.4), (-1.7, 13.6)], WHITE); p.l([(0, 15), (0, 17)], .4, INK)
    p.b([(0, 24), (1.4, 20.6), (2, 18.2), (0, 16), (-2, 18.2), (-1.1, 20.6)], '#f59a2d'); p.b([(0, 21.4), (1, 18.4), (0, 16.8), (-1, 18.4)], '#ffe58a')


def baby(p, m):
    """From behind, at the front edge."""
    if m == 'asleep':                                       # on its tummy, bottom up, thumb somewhere
        p.b([(-15, 0), (14, 0), (15.4, .8), (14, 2), (-14, 2), (-16, 1)], CREAM)
        p.b([(-4, 1), (-4.6, 6), (-1, 9.4), (4, 13.4), (9.4, 12.6), (12.4, 8), (12, 1)], '#7db7d6'); p.l([(5.6, 12), (6.6, 8), (5.6, 4)], .4, '#5b93b1')
        p.l([(11, 2.4), (15, 2.2)], 2.6, '#69a3c2'); p.e(16, 2.6, 1.5, SKIN, 1.9)
        p.e(-7.4, 7.6, 7, SKIN, 6.6); p.e(-6.6, 6.6, 1.5, NOSE, 1.9); p.l([(-9.6, 13.6), (-9.4, 15.8), (-11.6, 15)], .8, BROWN); p.l([(-10.4, 13.4), (-12.2, 14.2)], .7, BROWN)
        p.l([(-3, 3), (-8, 1.8), (-12.4, 2.4)], 2.2, '#69a3c2'); p.e(-13, 2.8, 1.5, SKIN); return
    p.b([(-10, 0), (10, 0), (10.6, 4), (7, 9), (0, 10.4), (-7, 9), (-10.6, 4)], '#7db7d6'); up = 6 if m in ('happy', 'scared') else 0
    for s in (-1, 1): p.l([(s * 7.4, 6), (s * 10, 7 + up * .4), (s * 10.6, 8 + up)], 2.6, '#69a3c2'); p.e(s * 10.6, 8.4 + up, 1.6, SKIN); p.e(s * 7.8, 15, 1.6, NOSE, 2)
    p.e(0, 15, 7.8, SKIN, 7.4); p.l([(0, 21.4), (1.8, 23.6), (-.6, 23.4)], .8, BROWN); p.l([(-1, 21.4), (-2, 22.8)], .7, BROWN); p.l([(-2, 9.4), (0, 8.8), (2, 9.4)], .4, NOSE)


def wolfhead(h, m, bite=False):
    """long snout to the right, ears up"""
    c, d, l = '#6d6a7c', '#4b4859', '#c9c5cf'
    h.g([(-3.6, 2), (-3.4, 9.4), (.2, 4)], d); h.g([(-1, 3), (.4, 9.8), (3.2, 3)], c); h.g([(-.1, 3.6), (.6, 7.6), (2.2, 3.4)], '#a98a94')
    if bite or m in ('scared', 'happy'):
        k = 1 if bite else .55
        h.b([(-1, -1), (4, -1.6), (10.4, -1 - 3.4 * k), (10, -2.6 - 3.4 * k), (4, -4.2 - 1.4 * k), (-1, -4)], d); h.b([(3, -1.4), (6, -1), (9.2, -1.2 - 2.4 * k), (5, -2.4 - 1.8 * k)], '#c2484a')
        for x in (5.6, 7.4, 9.2): h.g([(x - .6, -1.5 - k * (x - 4) * .5), (x + .6, -1.7 - k * (x - 4) * .5), (x, .1 - k * (x - 4) * .5)], WHITE)
    else: h.b([(-1, -1), (4, -1), (9.6, -1.8), (9, -3.2), (3, -4.2), (-2, -4)], l)
    h.b([(-5, -4), (-5, 1), (-3, 4), (.6, 4.6), (3.6, 3), (6, 1.4), (11, .8), (11.6, -.6), (10.6, -1.6), (4, -1.7), (1, -4), (-2, -6)], c)
    if m not in ('scared', 'happy') and not bite: h.l([(10.4, -1.7), (5, -1.9), (3, -1.2 if m != 'sad' else -3)], .35, INK); h.g([(5.6, -1.8), (6.8, -1.8), (6.2, -3.2)], WHITE)
    else: [h.g([(x - .55, -1.4), (x + .55, -1.4), (x, -2.9)], WHITE) for x in (5.4, 7.2, 9)]
    h.e(11.2, .5, 1.1, INK, .9); eye(h, 2.4, 1.5, 1, 'calm' if bite else m, '#f0c84a' if m == 'calm' and not bite else INK, True)
    if bite or m == 'calm': h.l([(1, 3.2), (3.8, 2.3)], .5, INK)


def wolf(p, m, bite=False):
    """A belly a granny fits into; looks right."""
    c, d, l = '#6d6a7c', '#4b4859', '#c9c5cf'
    if m == 'full':                                         # on its back, round as a ball
        p.b([(-11, 4), (-17, 5.4), (-22, 2.4), (-25, 2.6), (-21, 0), (-14, .2)], d); p.b([(-13, 0), (-14.6, 7), (-11.6, 15), (-4, 19.6), (4, 18), (9, 12), (11, 5), (10, 0)], c); p.b([(-10.6, 9), (-8.6, 14.6), (-3.6, 18.2), (2.6, 17), (6.4, 12), (3, 8.6), (-4, 7.4)], l)
        for x, y, a in ((-9.4, 14.6, -2.4), (-6, 17, -.6), (4.6, 16, 1.6), (7.6, 13, 3)): p.l([(x, y), (x + a * .5, y + 4), (x + a + 1.4, y + 5.4)], 2.2, d if x in (-6, 4.6) else c)
        p.l([(-3.4, 10.2), (-2.6, 9.6), (-1.8, 10.2)], .4, d)
        h = p.at(13.4, 5, 1); h.g([(-5, -3), (-7.6, -4.9), (-1, -4.9)], d); h.b([(-5, -4.6), (-5, 1.4), (-2, 4), (2, 3.6), (6, 1.4), (11, .8), (11.4, -1.4), (6, -3.4), (2, -4.8)], c)
        h.g([(-4, 1.6), (-6.4, 7.4), (-.6, 3.8)], d); h.l([(10.6, -1.2), (6, -1), (3.4, .4)], .4, INK); h.b([(7, -1.2), (9.4, -1.4), (9.6, -4.4), (8, -4.9), (7, -3.6)], '#d9606a'); h.e(11.2, .5, 1.1, INK, .9); eye(h, 1.6, 1.6, 1, 'asleep'); return
    if m == 'asleep':                                       # curled up, nose on the paws, ears still up
        p.b([(-15, 0), (-16, 5), (-12, 12), (-4, 14.6), (4, 12), (8, 6), (8, 0)], c); p.l([(4, 1.4), (12, 1.3), (17, 1.3)], 2.4, d); wolfhead(p.at(7, 6.4), m)
        p.b([(-13, 4), (-17.4, 3), (-16, .2), (-8, 0), (0, .2), (3.6, 1.6), (-1, 3.6), (-8, 4)], d); p.b([(1, .6), (3.6, 1.6), (0, 3.2), (-2, 2)], l); return
    if m == 'scared': p.b([(-10, 9), (-14, 5), (-12, .6), (-6, 0), (-4, 2), (-8, 5), (-8, 9)], d)
    else: p.b([(-10, 16), (-14, 15.4), (-17.4, 11), (-18, 5), (-15.4, 1.6), (-14.2, 5), (-12.2, 7.6), (-9, 9)], d); p.g([(-17.8, 6), (-15.4, 1.4), (-14.2, 5.4), (-15.4, 4.8), (-16, 6.6)], l)
    for x, q in ((-6.6, d), (6.4, d), (-9.4, c), (3.4, c)): p.l([(x, 7), (x + .3, 1.6)], 3, q); p.b([(x - 1.4, 0), (x + 3, 0), (x + 3, 1.2), (x + 1, 2.4), (x - 1.4, 2.2)], q)
    p.b([(-11.6, 6), (-12.4, 13), (-10, 19), (-4.4, 21.8), (1, 23), (6, 25), (9.4, 21), (9, 15), (9, 8), (5, 3.4), (-1, 2.2), (-7.4, 3)], c)
    p.b([(-8, 4.6), (-5, 10), (2, 11.4), (6.4, 16), (8.8, 18), (9, 9), (5, 3.8), (-1, 2.6)], l)
    for i in range(5): x = -8.6 + i * 2.7; y = (20.2, 21.6, 22.5, 23.4, 24.6)[i]; p.g([(x - 1.2, y - 1.6), (x - 1.5, y + 1.3), (x + 1.8, y - 1)], d)
    wolfhead(p.at(8.6, 21.4, 1, .06 if bite else -.12 if m == 'sad' else 0), m, bite)


def _raw(name, pose, u):
    w, h = SIZE[name]; mx, my = (w * .7 + 8, h * .5 + 4) if free(name, pose) else (4, 4); ox, oy = int((w / 2 + mx) * u), int((h + my) * u); W, H = 2 * ox, oy + int(3 * u)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p = Pen(ImageDraw.Draw(im), u, ox, oy); f = globals()[name]
    if pose == 'hair': f(p, 'happy', True)
    elif pose in ('bow', 'run', 'bite'): f(p, 'calm', True)
    else: f(p, pose)
    return im, im.getbbox()


@functools.lru_cache(maxsize=400)
def _sprite(name, pose, face, k):
    w, h = SIZE[name]; u = 4 * k * (SS if k <= 1.5 else 2); im, bb = _raw(name, pose, u); tw, th = round(w * 4 * k), round(h * 4 * k)
    if free(name, pose):
        cb = _raw(name, 'calm', u)[1]; dx = int((w / 2 + w * .7 + 8) * u) - int((w / 2 + 4) * u); dy = int((h + h * .5 + 4) * u) - int((h + 4) * u); cb = (cb[0] + dx, cb[1] + dy, cb[2] + dx, cb[3] + dy); sx, sy = tw / (cb[2] - cb[0]), th / (cb[3] - cb[1]); mid, foot = (cb[0] + cb[2]) / 2, cb[3]
        half = max(mid - bb[0], bb[2] - mid); bb = (mid - half, min(bb[1], cb[1]), mid + half, foot); tw, th = round(2 * half * sx), round((foot - bb[1]) * sy)
    out = im.resize((max(1, tw), max(1, th)), Image.BOX, box=bb)
    return out if face == 1 else out.transpose(Image.FLIP_LEFT_RIGHT)


LEFT = {'ada', 'dog'}                                    # face=1 is the normal look: Ada and the dog look left, all others right
def sprite(name, pose='calm', face=1, k=1.0):
    if pose not in FREE and name not in LIVING: pose = 'calm'
    im = _sprite(name, pose, -face if name == 'ada' else face, round(k, 3)).copy()
    return im, im.width / 2, im.height


def black(im, c=(24, 18, 32)):
    o = Image.new('RGBA', im.size, c + (0,)); o.putalpha(im.getchannel('A')); return o


def pair(back, front, dx=0, gap=None):
    """Two shadows, each (name, height px[, face]). gap = px between the edges instead of dx."""
    im = Image.new('RGB', (300, 270), '#c9b08c'); S = [black(sprite(n, 'calm', 1, 2)[0].resize((round(H * SIZE[n][0] / SIZE[n][1]), H))) for n, H in (back, front)]
    x = [150, 150 + dx] if gap is None else [150 - S[0].width / 2 - gap / 2, 150 + S[1].width / 2 + gap / 2]
    for s, X in zip(S, x): im.paste(s, (round(X - s.width / 2), 262 - s.height), s)
    return im


if __name__ == '__main__':
    import time
    L = [(n, 'calm') for n in SIZE] + [('man', 'hair'), ('king', 'bow'), ('cat', 'run'), ('goose', 'bite'), ('wolf', 'bite'), ('wolf', 'full'), ('wolf', 'asleep'), ('baby', 'asleep')]; t = time.time(); im = Image.new('RGB', (1500, 1330), '#e9dfcc'); d = ImageDraw.Draw(im)
    for i, (n, m) in enumerate(L):
        s, _, _ = sprite(n, m, 1, 1.0); K = min(118 / s.width, 180 / s.height, 1.6); s = s if K == 1 else sprite(n, m, 1, K)[0]; x, y = i % 6 * 250, i // 6 * 205 + 198
        im.paste(s, (x + 62 - s.width // 2, y - s.height), s); b = black(s); im.paste(b, (x + 187 - s.width // 2, y - s.height), b); d.text((x + 4, y - 194), n + ' ' + m, fill='#a03020')
    dt = (time.time() - t) / len(L)
    for i, q in enumerate([pair(('leo', 230), ('ada', 230), gap=0), pair(('crown', 170), ('frog', 120)), pair(('cactus', 230), ('dog', 150)), pair(('plant', 250), ('man', 165)), pair(('plant', 200), ('man', 160))]): im.paste(q, (i * 300, 832))
    x = 4
    for n in LIVING:                                      # poses, small
        for j, m in enumerate(POSES[1:]): s = sprite(n, m, 1, .5)[0]; im.paste(s, (x + (j % 3) * 41 + 20 - s.width // 2, 1212 + j // 3 * 104 - s.height), s)
        x += 124
    im.save('/dev/shm/bs/things.png'); print('/dev/shm/bs/things.png', '%.2f s per sprite' % dt)
