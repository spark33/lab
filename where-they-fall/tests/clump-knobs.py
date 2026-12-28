import sys
p='play/engine.js'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("  prey: 3, tough","  xDig: 1, noPull: 0, file: 0, stag: 0, door: 0,\n  prey: 3, tough")
r("s.dug[o.n] += (K.dig || 1) * v * DT / full;","s.dug[o.n] += T.xDig * (K.dig || 1) * v * DT / full;")
# file: a breach lets one through at a time
r("  o.dx += (dx / d - o.dx) * .25;","  if (T.file && !K.under && o.n >= 0 && s.brk && s.brk[o.n] !== undefined && o.pass !== o.n && cellOf(o.x, o.y) !== o.n && Math.max(Math.abs(X(o.n) - o.x), Math.abs(Y(o.n) - o.y)) < .72) { if (s.brk[o.n] > s.t) return; s.brk[o.n] = s.t + T.file; o.pass = o.n; }\n  o.dx += (dx / d - o.dx) * .25;")
r("  s.heft[c] = T.crumble; s.dug[c] = 0;","  if (s.brk) s.brk[c] = s.t; if (T.stag) s.cr.filter(o => !o.dead && !KINDS[o.kind].fly && !KINDS[o.kind].under && Math.hypot(o.x - X(c), o.y - Y(c)) < 1.8).map(o => [Math.hypot(o.x - X(c), o.y - Y(c)), o]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).forEach((q, i) => { q[1].stun = Math.max(q[1].stun, i * T.stag); });\n  s.heft[c] = T.crumble; s.dug[c] = 0;")
r("s.lostHere = 0; s.log = {","s.lostHere = 0; s.brk = {}; s.log = {")
r("function getIn(s, o) { o.dead = 1;","function getIn(s, o) { if (T.door) { if (s.dr > s.t) return; s.dr = s.t + T.door; } o.dead = 1;")
r("if (s.phase !== 'ready') return false;\n","if (s.phase !== 'ready') return false; s.dr = 0;\n")
r("h.k === 'hook') { if (o && !o.dead) { if (","h.k === 'hook') { if (o && !o.dead) { if (T.noPull || ")
open(p,'w').write(s)
