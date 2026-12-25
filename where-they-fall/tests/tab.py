# turns bot JSON lines on stdin into a narrow table
import sys,json
for l in sys.stdin:
    if l.startswith('{"name"'):
        r=json.loads(l)
        if 'win' in r: print(f"{r['name'][:30]:30} win {r['win']:5} wave {r['wave']:5} lit {r['litWin']:4} road {r['road']:5} ridg {r['ridges']:5} tw {r['towers']:5} dug {r['dugUp']:4} min {r['min']:5} stuck {r['stuck']} {r['by']} {r['leak']} road {r['rd'][0]}>{r['rd'][5]}>{r['rd'][12]} died {r['died']}")
        else: print(l.strip())
    elif not l.startswith('exit 0'): print(l.strip())
