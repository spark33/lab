"""Search small random rooms for harder levels. python3 find.py SECONDS SEED OUT.json
For each room: play everything once, then look for natural goals that few plays reach and that no shorter play reaches."""
import itertools, json, random, sys, time
import baby


class C:                                                   # quicker than deepcopy
    @staticmethod
    def deepcopy(S):
        return {"who": {k: {**w, "got": w["got"][:], "had": w["had"][:]} for k, w in S["who"].items()}, "loose": [x[:] for x in S["loose"]],
                "cloths": S["cloths"][:], "pocket": S["pocket"][:], "used": S["used"]}


baby.copy = C
R = random.Random(int(sys.argv[2])); T = time.time() + float(sys.argv[1])


def room():
    n = R.choice([6, 7, 7]); P = list(range(1, n + 1)); who = []; at = R.sample(P, n)
    toys = ["bear", "phone", "lid", "duck"]; R.shuffle(toys)
    nb = R.choice([1, 1, 1, 2, 2])
    for i in range(nb):
        who.append({"id": ["Baby"] if False else (["Ben", "Mia"][i] if nb == 2 else "Baby"), "kind": "baby", "at": at.pop(), "has": toys.pop() if R.random() < .6 else None})
    ex = R.choice([[], ["dog"], ["dog"], ["adult"], ["adult"], ["sleeper"], ["dog", "adult"], ["dog", "sleeper"]])
    if nb == 2 and len(ex) > 1: ex = ex[:1]
    for k in ex:
        w = {"id": {"dog": "Dog", "adult": "Mum", "sleeper": "Grandpa"}[k], "kind": k, "at": at.pop()}
        if k == "dog" and R.random() < .4 and toys: w["has"] = toys.pop()
        who.append(w)
    th = []
    for _ in range(R.choice([0, 0, 1, 1, 2])):
        pool = toys + ["mud"] * (not any(t[0] == "mud" for t in th))
        t = R.choice(pool); th.append([t, at.pop()])
        if t in toys: toys.remove(t)
    held = [w.get("has") for w in who] + [t[0] for t in th]
    if any(k == "sleeper" for k in ex) and "lid" not in held: return None
    pk = R.choice([["rattle", "biscuit"], ["rattle", "cloth"], ["biscuit", "cloth"], ["biscuit", "biscuit"], ["rattle", "block"], ["rattle", "biscuit", "cloth"], ["rattle", "biscuit", "biscuit"], ["rattle", "block", "biscuit"]])
    L = {"name": "?", "n": n, "who": who, "things": th, "pocket": pk, "moves": 2 if len(pk) == 2 or R.random() < .93 else 3}
    if R.random() < .5: L["gates"] = [R.randint(2, n - 2)]
    if R.random() < .2 and at: L["cloths"] = [at.pop()]
    return L


def leaves(L):
    out = []

    def go(S, play):
        if play: out.append((play, S))
        if S["used"] == L["moves"] or not S["pocket"]: return
        for t in dict.fromkeys(S["pocket"]):
            for p in range(1, L["n"] + 1):
                try: go(baby.move(L, S, t, p)[0], play + [(t, p)])
                except ValueError: pass
    go(baby.start(L), []); return out


def ok(S, c):
    w = S["who"][c[1]]; k = c[0]
    if k == "at": return w["at"] == c[2]
    if k == "has": return w["has"] == c[2] or c[2] in w["got"]
    if k == "ate": return w["ate"] > 0
    if k == "asleep": return w["kind"] == "sleeper"
    return c[2] not in w["had"]


def atoms(L):
    held = [w["has"] for w in L["who"] if w.get("has")] + [t[0] for t in L["things"]]; B = [w["id"] for w in L["who"] if w["kind"] == "baby"]
    base = [["asleep", w["id"]] for w in L["who"] if w["kind"] == "sleeper"]
    if "mud" in held: base += [["never", b, "mud"] for b in B]
    a = [["at", b, p] for b in B for p in range(1, L["n"] + 1)] + [["has", b, "bear"] for b in B if "bear" in held] + [["ate", b] for b in B if "biscuit" in L["pocket"]]
    if any(w["kind"] == "adult" for w in L["who"]): a += [["has", "Mum", t] for t in held if t in ("phone", "lid", "bear")]
    return base, a


out = []; seen = {}; rooms = 0
while time.time() < T:
    L = room()
    if not L: continue
    rooms += 1
    try: lv = leaves(L)
    except Exception: continue
    full = [x for x in lv if len(x[0]) == L["moves"]]
    if len(full) < 40: continue
    base, at = atoms(L); start = baby.start(L)
    sat = {json.dumps(c): {i for i, (p, S) in enumerate(lv) if ok(S, c)} for c in base + at}
    B0 = set(range(len(lv)))
    for c in base: B0 &= sat[json.dumps(c)]
    for k in (1, 2):
        for g in itertools.combinations(at, k):
            if k == 2 and g[0][0] == g[1][0] == "at" and g[0][1] == g[1][1]: continue
            if len({c[2] for c in g if c[0] == "at"}) > 1: continue
            w = set(B0)
            for c in g: w &= sat[json.dumps(c)]
            if not w or len(w) > 3 or any(len(lv[i][0]) < L["moves"] for i in w) or len(w) / len(full) > .05: continue
            if any(baby.won({"goal": [c]}, start) for c in g if c[0] == "at"): continue
            orders = {tuple(t for t, _ in lv[i][0]) for i in w}
            if len(orders) > 1: continue
            wins = [lv[i][0] for i in w]
            # near misses: plays that reach all but one of the goals
            allc = base + list(g); near = 0
            if len(allc) > 1:
                near = sum(1 for i in range(len(lv)) if len(lv[i][0]) == L["moves"] and sum(i in sat[json.dumps(c)] for c in allc) == len(allc) - 1)
            G = {**L, "goal": base + list(g)}
            cot = [c[2] for c in g if c[0] == "at"]
            if cot: G["cot"] = cot[0]
            ev = []; S = start
            for t, p in wins[0]: S, e = baby.move(L, S, t, p); ev.append(e)
            kinds = tuple(tuple(x[0] for x in e if x[0] != "go") for e in ev)
            sig = json.dumps([sorted(x["kind"] for x in L["who"]), sorted(orders), [c[0] for c in base + list(g)], kinds, bool(L.get("gates"))])
            size = len(L["who"]) * 2 + len(L["things"]) + len(L["pocket"]) + bool(L.get("gates")) + bool(L.get("cloths")) * 1.5 + k
            if sig not in seen or size < seen[sig]["size"]: seen[sig] = {"size": size, "near": near, "L": G, "wins": wins, "ev": ev, "plays": len(full), "sig": sig}
json.dump(sorted(seen.values(), key=lambda x: x["size"]), open(sys.argv[3], "w")); print(rooms, "rooms", len(seen), "kinds")
