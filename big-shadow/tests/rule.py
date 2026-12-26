"""Big Shadow, idea 38. PICS, shadows(pic,cx,cz,state), look(pic,cx,cz,state). Stdlib only.
look() -> (ending_id, [(name, x, width, height)]) ; x = middle of the foot, uncut (the rig clips to 0..200 / 150).
PICS[i]['states'][state] = {'things': {name:(x,z,w,h)}, 'ends': [(id, test, caption, next)]}, first true test counts.
next: 'win', 'no', or an int = the state the room is in for the next Look."""
import math
WALL_W, WALL_H, NEAR, NIGHT = 200, 150, 4, .42
ORDER = [1, 2, 5, 3, 4, 9, 7, 8]      # playing order, ids stay; 6 (wolf) taken out 2026-12-26: four blind players of the build, 19 goes, nobody solved it

class V:
    """what is on the wall"""
    def __init__(s, sh): s.d = {n: (x, w, h) for n, x, w, h in sh}
    def has(s, n):                      # at least half of it is on the wall
        if n not in s.d: return False
        x, w, h = s.d[n]
        return s.vis(n) >= min(w/2, 80)        # a giant counts as soon as 80 units of it are on the wall
    def vis(s, n):                      # how many units of its width are on the wall
        return max(0, min(WALL_W, s.d[n][0]+s.d[n][1]/2) - max(0, s.d[n][0]-s.d[n][1]/2)) if n in s.d else 0
    def half(s, n, upto=.5):            # cut off by the edge: something of it is on the wall, but less than upto
        return n in s.d and .15 <= s.vis(n)/s.d[n][1] < upto
    def share(s):                       # how much of the wall is black (boxes, all standing on the floor), looked up in 50 strips
        if not hasattr(s, 'sh'):
            t = [0]*50
            for x, w, h in s.d.values():
                h = min(WALL_H, h)
                for i in range(max(0, math.ceil((x-w/2-2)/4)), min(49, math.floor((x+w/2-2)/4))+1):
                    if h > t[i]: t[i] = h
            s.sh = sum(t)/(WALL_H*50)
        return s.sh
    def night(s): return s.share() >= NIGHT  # one line for all pictures
    def big(s, a, b, r=1.3):            # a clearly taller than b (or b has no shadow)
        return s.has(a) and (not s.has(b) or s.d[a][2] >= r*s.d[b][2])
    def lap(s, a, b):                   # overlap / narrower one; negative = gap in units
        if not (s.has(a) and s.has(b)): return -999
        (x, w, _), (X, W, _) = s.d[a], s.d[b]
        o = min(x+w/2, X+W/2) - max(x-w/2, X-W/2)
        return o/min(w, W) if o > 0 else o
    def touch(s, a, b): return s.lap(a, b) >= .1
    def over(s, a, b, tol=.5):          # a's middle is over b's body
        return s.has(a) and s.has(b) and abs(s.d[a][0]-s.d[b][0]) <= tol*max(s.d[a][1], s.d[b][1])
    def r(s, a, b): return s.d[a][2]/s.d[b][2]
    def on(s, a, b, lo, hi, tol=.5): return s.over(a, b, tol) and lo <= s.r(a, b) <= hi
    def inside(s, a, b, half=.3, mid=-.06, top=.75):   # a's shadow lies in b's belly (the wolf's is a bit left of his middle, the snout is right)
        if not (s.has(a) and s.has(b)): return False
        (x, w, h), (X, W, H) = s.d[a], s.d[b]
        return abs(x-X-mid*W)+w/2 <= half*W and h <= top*H
    def right(s, a, b): return s.has(a) and s.has(b) and s.d[a][0] > s.d[b][0]
    def level(s, a, b, k=1.4): return s.has(a) and s.has(b) and 1/k <= s.r(a, b) <= k

yes = lambda v: True
PICS = [
 dict(id=1, title='The cat', wish='The cat should leave.', hero='mouse', states=[dict(
  things=dict(mouse=(60,62,14,12), cat=(118,15,28,22)), ends=[
  ('night', lambda v: v.night(), 'The cat thinks it is night. It gets up for work.', 'no'),
  ('bite', lambda v: v.touch('mouse','cat'), 'The cat sees that it has already caught the mouse. It would be a shame to waste it.', 'no'),
  ('win', lambda v: v.big('mouse','cat',1.4), 'The cat remembers an appointment.', 'win'),
  ('small', yes, 'The cat sees a cat and a snack.', 'no')])]),
 dict(id=2, title='The shy ones', wish='The two shy ones should kiss.', hero='ada', states=[dict(
  things=dict(leo=(60,20,16,44), ada=(95,45,12,25), goose=(135,30,20,24)), ends=[
  ('night', lambda v: v.night(), 'Leo says good night and goes home.', 'no'),
  ('goose', lambda v: v.touch('goose','leo') or v.touch('goose','ada'), 'The goose kisses first. It has teeth.', 'no'),
  ('win', lambda v: v.level('leo','ada',1.35) and v.lap('leo','ada') >= -1, 'Well, if it is already on the wall.', 'win'),
  ('giant', lambda v: v.big('ada','leo',1.4), 'Leo had not noticed how tall she is. He asks her to fetch something from the shelf.', 'no'),
  ('apart', yes, 'Even their shadows look the other way.', 'no')])]),
 dict(id=3, title='The burglar', wish='The burglar should run.', hero='coat', states=[dict(
  things=dict(coat=(84,52,16,32), burglar=(101,24,18,40), granny=(58,18,20,28)), ends=[
  ('night', lambda v: v.night(), 'Nice and dark. The burglar works faster.', 'no'),
  ('arrest', lambda v: v.touch('coat','burglar'), 'Arrested by a coat. He sits down and waits for the car.', 'no'),
  ('admirer', lambda v: v.touch('coat','granny'), 'Granny has a man in uniform at last. The burglar holds the candle for them.', 'no'),
  ('half', lambda v: v.half('coat', .8) and v.d['coat'][2] >= 1.3*v.d['burglar'][2], 'Half a policeman. The burglar offers him half the silver.', 'no'),
  ('win', lambda v: v.big('coat','burglar'), 'The burglar leaves through the window. It was shut.', 'win'),
  ('proud', yes, 'The burglar sees the biggest man in the room. He takes the piano too.', 'no')])]),
 dict(id=4, title='Hair', wish='The bald man wants hair.', hero='man', states=[dict(
  things=dict(man=(100,25,18,40), plant=(70,55,16,22), cactus=(128,52,14,25)), ends=[
  ('night', lambda v: v.night(), 'In the dark everybody has hair.', 'no'),
  ('antlers', lambda v: v.on('cactus','man',1.05,1.9), 'Those are antlers. He is offered a job in December.', 'no'),
  ('win', lambda v: v.on('plant','man',1.05,2.3), 'He buys a comb.', 'win'),
  ('chest', lambda v: v.on('plant','man',0,1.05) , 'It has grown, but on his chest. He opens a button.', 'no'),
  ('bald', yes, 'Still bald. Now everybody has looked.', 'no')])]),
 dict(id=5, title='The frog', wish='The king should bow to the frog.', hero='frog', states=[dict(
  things=dict(crown=(85,15,14,46), frog=(120,58,20,14), king=(68,30,18,30)), ends=[
  ('night', lambda v: v.night(), 'The king puts on his nightcap.', 'no'),
  ('self', lambda v: v.on('crown','king',1.0,1.7), 'The king sees a king and bows to himself. It takes all evening.', 'no'),
  ('win', lambda v: v.on('crown','frog',1.0,1.75), 'Your Majesty, says the king. The frog says nothing. It is a natural.', 'win'),
  ('kiss', lambda v: v.touch('king','frog'), 'The king has kissed a frog. He waits for the prince.', 'no'),
  ('monster', lambda v: v.big('frog','king',.85), 'A big frog is not a king. A big frog is a reason to call the army.', 'no'),
  ('step', yes, 'The king steps over something green.', 'no')])]),
 dict(id=6, title='The wolf', wish='The wolf should leave granny alone.', hero='wolf', states=[dict(
  things=dict(wolf=(75,55,34,30), granny=(115,22,20,28), goose=(45,35,20,24)), ends=[
  ('night', lambda v: v.night(), 'It is dark. All the better to eat her in.', 'no'),
  ('win', lambda v: v.inside('granny','wolf'), 'The wolf sees that he has already eaten her. He is full and has to lie down.', 'win'),
  ('bite', lambda v: v.touch('granny','wolf'), 'The wolf sees himself taking a bite of granny. One bite has never filled a wolf.', 'no'),
  ('tail', lambda v: v.touch('goose','wolf'), 'The goose has him by the tail. It makes him no less hungry.', 'no'),
  ('giantgoose', lambda v: not v.has('wolf') and v.has('goose') and v.d['goose'][2] >= 60, 'A goose as big as a house. The wolf runs and takes granny along. Nobody flees on an empty stomach.', 'no'),
  ('half', lambda v: v.half('wolf'), 'Half a wolf is still a whole appetite.', 'no'),
  ('bigdinner', lambda v: not v.has('wolf') and v.has('granny') and v.d['granny'][2] >= 42, 'A big granny does not frighten a hungry wolf. A big granny is a big dinner.', 'no'),
  ('nowolf', lambda v: not v.has('wolf'), 'There is no wolf on the wall. Granny asks him in for coffee.', 'no'),
  ('free', yes, 'The wolf sees his dinner standing there, and nobody eating it.', 'no')])]),
 dict(id=7, title='The cheese', wish='The mouse wants the cheese.', hero='mouse', states=[dict(
  things=dict(cat=(100,15,28,22), mouse=(122,62,14,12), cheese=(75,25,16,12), goose=(55,55,20,24)), ends=[
  ('night', lambda v: v.night(), 'Night. The cat gets up for work and packs the cheese for lunch.', 'no'),
  ('bite', lambda v: v.touch('mouse','cat'), 'The cat sees that it has caught the mouse, and hurries to make it true.', 'no'),
  ('goosebite', lambda v: v.touch('goose','cat'), 'The cat sees a goose biting it, feels it too, and leaves. The goose takes over the cheese.', 1),
  ('claim', lambda v: v.touch('mouse','cheese'), 'The cat sees whose cheese it is. It stays all the same. A mouse does not bite.', 'no'),
  ('flee', lambda v: v.big('mouse','cat',1.4), 'The cat runs for its life and takes the cheese. It would have to be bitten to forget that.', 'no'),
  ('guard', yes, 'The cat sees nothing new and stays with the cheese.', 'no')]),
  dict(things=dict(mouse=(122,62,14,12), cheese=(75,25,16,12), goose=(107,20,20,24)), ends=[
  ('night2', lambda v: v.night(), 'Everybody feels their way around. The goose finds the cheese.', 'no'),
  ('goosecheese', lambda v: v.touch('goose','cheese'), 'The goose sees itself eating cheese. It had not thought of that.', 'no'),
  ('win', lambda v: v.lap('mouse','cheese') >= .1, 'It says on the wall that it is the mouse\'s cheese. The goose signs as a witness.', 'win'),
  ('chick', lambda v: v.touch('goose','mouse'), 'The goose has a child. It has the wrong ears, but you take what you get.', 'no'),
  ('diet', yes, 'The mouse sees itself without cheese. It looks slim.', 'no')])]),
 dict(id=8, title='The tower', wish='Leo and Ada should kiss. Leo is locked in up there.', hero='ada', states=[dict(
  things=dict(ladder=(90,50,14,36), ada=(120,45,12,25), goose=(60,30,20,24)), window=(150,75,20,30), ends=[
  ('night', lambda v: v.night(), 'Leo closes the curtains and goes to bed.', 'no'),
  ('giant', lambda v: v.has('ada') and v.d['ada'][2] >= 75, 'A lady as tall as a tower looks in. Leo is not at home.', 'no'),
  ('down', lambda v: at_window(v,'ladder'), 'Leo climbs down the shadow. He takes the ladder with him, it was a good one. The goose comes over to look.', 1),
  ('gooseup', lambda v: v.touch('ladder','goose'), 'The goose has a ladder. Now nobody is safe up there.', 'no'),
  ('short', lambda v: v.has('ladder') and v.d['ladder'][0]+v.d['ladder'][1]/2 >= 142 and v.d['ladder'][0]-v.d['ladder'][1]/2 <= 158, 'The ladder ends below the window. So does the love story.', 'no'),
  ('wait', yes, 'Leo waves. Ada waves. This could take years.', 'no')]),
  dict(things=dict(leo=(125,20,16,44), ada=(75,20,12,25), goose=(105,50,20,24)), ends=[
  ('night2', lambda v: v.night(), 'They cannot find each other. Leo kisses the goose.', 'no'),
  ('win', lambda v: v.touch('goose','leo') and v.right('goose','leo'), 'The goose bites Leo from behind. He jumps straight into Ada\'s arms.', 'win'),
  ('between', lambda v: v.touch('goose','leo'), 'The goose bumps into Leo. He jumps, but the wrong way.', 'no'),
  ('adabite', lambda v: v.touch('goose','ada') and v.right('goose','ada'), 'The goose bites Ada. She jumps too, but away from him.', 'no'),
  ('tail', lambda v: v.touch('goose','ada'), 'The goose turns its back on Ada. She takes it personally.', 'no'),
  ('apart', yes, 'They stand equally far from the wall, and equally far from each other. Somebody has to push.', 'no')])]),
 dict(id=9, title='Bedtime', wish='The baby should go to sleep.', hero='mouse', states=[dict(
  things=dict(cat=(110,15,28,22), mouse=(90,60,14,12), dog=(45,84,30,24)), ends=[
  ('night', lambda v: v.night(), 'Night. The cat gets up for work and says goodbye to the baby, at length.', 'no'),
  ('bite', lambda v: v.touch('mouse','cat'), 'The cat sees that it has caught the mouse, so it does. The baby claps.', 'no'),
  ('chase', lambda v: v.touch('dog','cat'), 'The dog wakes up and chases the cat round the room, eleven times. The baby counts along.', 'no'),
  ('leave', lambda v: v.big('mouse','cat',1.4), 'The cat remembers an appointment. Now it is quiet, but still light.', 1),
  ('watch', yes, 'The cat looks at the baby. The baby looks at the cat. Nobody blinks.', 'no')]),
  dict(things=dict(mouse=(90,60,14,12), dog=(45,84,30,24)), ends=[
  ('win', lambda v: v.night(), 'Night. The baby believes it at once.', 'win'),
  ('monster', lambda v: v.has('mouse') and v.d['mouse'][2] >= 36, 'A giant mouse. Nobody sleeps with that in the room.', 'no'),
  ('pet', lambda v: v.has('mouse'), 'A mouse! The baby wants to have it.', 'no'),
  ('ride', lambda v: v.has('dog'), 'A dog as big as a house. The baby wants to ride it. Now!', 'no'),
  ('bright', yes, 'It is as bright as day. The baby would like its second breakfast.', 'no')])]),
]
def at_window(v, n):                    # top of the shadow reaches the window (x 140..160, y 75..105)
    return v.has(n) and v.d[n][0]+v.d[n][1]/2 >= 144 and v.d[n][0]-v.d[n][1]/2 <= 156 and v.d[n][2] >= 72

BLANK = {  # last resort when the hero has no shadow to speak of (candle in front of it, or shadow off the wall)
 (1,0): 'No mouse here, thinks the cat, and lies down on it.', (2,0): 'Leo cannot see her anywhere. She is standing next to him.',
 (4,0): 'He is not on the wall at all. He asks if he has died.',
 (7,0): 'The cat sees no mouse and plays with the cheese. The goose would like some too.', (7,1): 'The goose sees no mouse. It has seen the cheese, though.',}
def _pic(p): return p if isinstance(p, dict) else next(q for q in PICS if q['id'] == p)
def shadows(pic, cx, cz, state=0):
    out = []
    for n, (x, z, w, h) in _pic(pic)['states'][state]['things'].items():
        if cz > z + NEAR:
            s = cz/(cz-z); X = cx+(x-cx)*s
            if X+w*s/2 > 0 and X-w*s/2 < WALL_W: out.append((n, X, w*s, h*s))
    return out
def ending(pic, cx, cz, state=0):
    sh = shadows(pic, cx, cz, state); v = V(sh)
    p = _pic(pic); ends = p['states'][state]['ends']; e = next(e for e in ends if e[1](v))
    if e is ends[-1] and not v.has(p['hero']) and (p['id'],state) in BLANK: e = ('blank', yes, BLANK[p['id'],state], 'no')
    return e, sh
def look(pic, cx, cz, state=0):
    e, sh = ending(pic, cx, cz, state); return e[0], sh

if __name__ == '__main__':
    XS, ZS = range(5,196,5), range(48,101,2)
    plans = {'close to hero (+10)': lambda x,z:(x,z+10), 'hero +20': lambda x,z:(x,z+20), 'hero +30': lambda x,z:(x,z+30),
             'middle, far out': lambda x,z:(100,98), 'left corner': lambda x,z:(20,93), 'right corner': lambda x,z:(180,93)}
    PAIR = {(2,0):('leo','ada'),(4,0):('man','plant'),(5,0):('crown','frog'),(6,0):('granny','wolf'),(7,0):('cat','goose'),(7,1):('cheese','mouse'),(8,1):('leo','goose')}
    def line_up(p, st, S, d):
        if (p['id'],st) in PAIR: a,b = (S['things'][q] for q in PAIR[p['id'],st])
        elif p['id'] == 8: a,b = (150,0),(90,50)
        else: b = S['things'][p['hero']]; a = (b[0],0)
        z = min(98, b[1]+d); return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]), z
    LU = {f'line up the two, {d} behind': d for d in (15,25,35,99)}
    tally = {k: {} for k in [*plans,*LU]}
    for p in sorted(PICS, key=lambda p: ORDER.index(p['id'])):
        for st, S in enumerate(p['states']):
            g = {(x,z): ending(p,x,z,st)[0] for x in XS for z in ZS}; n = len(g); c = {}
            for e in g.values(): c[e[0]] = c.get(e[0],0)+1
            good = {k for k,e in g.items() if e[3] == 'win' or isinstance(e[3], int)}
            best = (0,None)
            for (x,z) in good:
                k = 1
                while all((x+5*i,z+2*j) in good for i in range(k+1) for j in range(5*k//2+1)): k += 1
                if k > best[0]: best = (k,(x+5*((k-1)//2), z+2*(5*(k-1)//4)))
            H = S['things'][p['hero']]
            print(f"{p['id']}.{st+1} good {100*len(good)/n:.1f}%  largest square {5*best[0]} at {best[1]}  |", ' '.join(f"{e[0]} {100*c.get(e[0],0)/n:.0f}%" for e in S['ends']), f"blank {100*c.get('blank',0)/n:.0f}%")
            line = []
            for k,f in plans.items():
                x,z = f(H[0],H[1]); z=min(z,100); e = ending(p,x,z,st)[0]; line.append(f"{k}: {e[0]}")
                tally[k][p['id']] = tally[k].get(p['id'],True) and e[3] != 'no'
            for k,d in LU.items():
                x,z = line_up(p,st,S,d); e = ending(p,min(195,max(5,x)),z,st)[0]; line.append(f"{k}: {e[0]}")
                tally[k][p['id']] = tally[k].get(p['id'],True) and e[3] != 'no'
            print('     ', '; '.join(line))
            if best[1]: print('      wall there:', [(a,round(b),round(w),round(h)) for a,b,w,h in shadows(p,*best[1],st)])
    for k,t in tally.items(): print(k, 'wins', [i for i,ok in t.items() if ok])
