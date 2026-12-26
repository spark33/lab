"""touch.py : how often the boxes say two shadows touch while the drawn shapes don't, per picture and ending (rows of the drawing, all standing on one line)"""
import sys; sys.dont_write_bytecode = True
import rule, things, functools
ROWS = 24
@functools.lru_cache(None)
def prof(n, face=1):
    im = things.sprite(n, 'calm', face, 2)[0].convert('RGBA').getchannel('A'); w, h = im.size; px = im.load(); out = []
    for r in range(ROWS):
        ys = range(int(h-(r+1)*h/ROWS), max(int(h-(r+1)*h/ROWS)+1, int(h-r*h/ROWS))); xs = [x for y in ys if 0 <= y < h for x in range(w) if px[x, y] > 128]
        out.append((min(xs)/w-.5, (max(xs)+1)/w-.5) if xs else None)
    return out
def meet(a, A, b, B):
    (x, w, h), (X, W, H) = A, B; best = -999
    for i in range(1, 60):
        y = min(h, H)*(i-.5)/59; p, q = prof(a)[min(ROWS-1, int(y/h*ROWS))], prof(b)[min(ROWS-1, int(y/H*ROWS))]
        if p and q: best = max(best, min(x+p[1]*w, X+q[1]*W)-max(x+p[0]*w, X+q[0]*W))
    return best
if __name__ == '__main__':
    old = rule.V.touch; log = {}
    for place, pic in enumerate(rule.ORDER, 1):
        for st, S in enumerate(rule._pic(pic)['states']):
            n = wrong = 0; to = {}
            for x in range(5, 196, 5):
                for z in range(48, 101, 2):
                    n += 1; rule.V.touch = old; e = rule.ending(pic, x, z, st)[0]
                    rule.V.touch = lambda s, a, b: old(s, a, b) and meet(a, s.d[a], b, s.d[b]) >= 1
                    f = rule.ending(pic, x, z, st)[0]
                    if e[0] != f[0]: wrong += 1; to[e[0]+'>'+f[0]] = to.get(e[0]+'>'+f[0], 0)+1
            rule.V.touch = old; print(f'{place}.{st+1} {100*wrong/n:.1f}%', {k: f'{100*v/n:.1f}%' for k, v in to.items()})
