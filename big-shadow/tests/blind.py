"""blind.py NAME JOBDIR : turns the words in /dev/shm/bsh-p-NAME/sitting.json into candle places for blind.js and keeps the rooms between runs.
Words are understood by ../../work/idea-38/rig3.py; the rule is the build's own (rule.py here). Nobody gets a number."""
import sys, os, json, random, re
sys.dont_write_bytecode = True
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '../../work/idea-38')]
import rule
from rig3 import understand, move
who, job = sys.argv[1:]; D = f'/dev/shm/bsh-p-{who}'; F = D+'/rooms.json'
mem = json.load(open(F)) if os.path.exists(F) else dict(calls=0, rooms={}, lets={}); mem['calls'] += 1
tries = json.load(open(D+'/sitting.json'))['tries']; plan = []; told = []
if len(tries) > 4: told.append('Only the first four entries were played.'); tries = tries[:4]
for T in tries:
    pl = int(T['picture']); pic = rule.ORDER[pl-1]; p = rule._pic(pic); me = mem['rooms'].setdefault(str(pl), dict(state=0, x=100, z=96)); R = random.Random(f'{who} {pl} {mem["calls"]}')
    def S():
        s = dict(p['states'][me['state']]['things'])
        if pic == 9: s['baby'] = (160, 100, 24, 24)
        if 'window' in p['states'][me['state']]: s['window'] = p['states'][me['state']]['window'][:1]+(0, 20, 30)
        return s
    every = list(dict.fromkeys(n for s in p['states'] for n in s['things']))+['baby']*(pic == 9)+['window']*(pic == 8)
    out = dict(pic=pl, state=me['state'], at=[me['x'], me['z']], steps=[]); items = [t.strip() for t in re.split(r'[;\n.]+', T.get('do', '')) if t.strip()]
    if len(items) > 6: told.append(f'Picture {pl}: only the first six things were done.'); items = items[:6]
    for t in items:
        try: ss = understand(t, every)
        except ValueError as e: told.append(f'Picture {pl}: {e} The rest of that entry was left out.'); break
        moved = False
        for s in ss:
            if s in ('go', 'again'):
                if moved: out['steps'].append(dict(say=t, to=[me['x'], me['z']])); moved = False
                if s == 'again': me.update(state=0, x=100, z=96); out['steps'].append(dict(say='from the start', reset=1)); continue
                nx = rule.ending(pic, me['x'], me['z'], me['state'])[0][3]; out['steps'].append(dict(say='let go', go=1)); mem['lets'][str(pl)] = mem['lets'].get(str(pl), 0)+1
                if isinstance(nx, int): me['state'] = nx
                continue
            here = S(); gone = [n for n in s[1:] if isinstance(n, str) and n in every and n not in here]
            if gone: told.append(f'Picture {pl}: the {gone[0]} is not here any more.'); continue
            x, z = move(s, me['x'], me['z'], here, R); me.update(x=round(min(195, max(5, x)), 1), z=round(min(100, max(48, z)), 1)); moved = True
        if moved: out['steps'].append(dict(say=t, to=[me['x'], me['z']]))
    plan.append(out)
json.dump(mem, open(D+'/rooms.new', 'w')); seen = json.load(open(D+'/seen.json')) if os.path.exists(D+'/seen.json') else None
json.dump(dict(plan=plan, seen=seen), open(job+'/plan.json', 'w'))
print('\n'.join(told+['Times let go so far: '+(', '.join(f'picture {k}: {v}' for k, v in sorted(mem['lets'].items())) or 'none')]))
