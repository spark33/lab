# adds the lamp test switches to a copy of engine.js: cap = most lamps one wave can put out, share = lamps per creature from wave 7, late = extra health per wave after wave 6
import sys
p=sys.argv[1] if len(sys.argv)>1 else 'play/engine.js'; s=open(p).read()
if 'T.most' in s: sys.exit()   # the rule is in the game now: tune T.most and T.late (share was dropped)
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("  prey: 3, tough","  cap: 99, share: 1, late: 0,\n  prey: 3, tough")
r("s.lostHere = 0; s.log = {","s.lostHere = 0; s.part = 0; s.log = {")
r("const n = Math.min(s.lit, KINDS[o.kind].in);","s.part += KINDS[o.kind].in * (s.wave >= 7 ? T.share : 1); const w = Math.floor(s.part + 1e-9); s.part -= w; const n = Math.min(s.lit, w, T.cap - s.lostHere);")
r("* (n > 15 ?","* (n > 6 ? Math.pow(1 + T.late, Math.min(n, 15) - 6) : 1) * (n > 15 ?")
open(p,'w').write(s)
