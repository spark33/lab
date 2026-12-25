"""What's in Your Mouth? The rule, exactly, and a script that tries every move.
python3 baby.py [levels.json] [level name]      -> one line per level: moves, wins, which ones win

Level: {"name","n": places, "who": [{"id","kind": baby|dog|adult|sleeper, "at", "has": thing or null}],
 "things": [[thing, place], ...] oldest first, "gates": [g = between g and g+1], "sofas": [places], "cloths": [places],
 "pocket": [things], "moves": how many you may use, "goal": [conditions, all must hold when everyone is still]}
Conditions: ["has",who,thing] ["at",who,place] ["ate",who] ["asleep",who] ["never",who,thing] ["empty",who]
A grown-up picks up what is dropped on her own place or the one beside it. Nothing can be put on a blanket.
Things: biscuit is food; cloth hides; lid clangs; all else is soft."""
import copy, json, sys
from pathlib import Path

FOOD = {"biscuit", "sausage"}


def start(L):
    S = {"who": {w["id"]: {"kind": w["kind"], "at": w["at"], "has": w.get("has"), "got": [], "ate": 0, "had": [w.get("has")]} for w in L["who"]},
         "loose": [[t, p] for t, p in L.get("things", [])], "cloths": list(L.get("cloths", [])), "pocket": list(L["pocket"]), "used": 0}
    return S


def reach(L, a, b, kind):
    """where somebody at a ends up when heading for b"""
    if kind == "dog": return b
    for g in sorted(L.get("gates", []), key=lambda g: abs(g + .5 - a)):
        if a <= g < b: return g
        if b <= g < a: return g + 1
    return b


def fall(L, S, thing, p, ev, by=None):
    ev.append(["drop", by, thing, p])
    if thing == "lid":
        for i, w in S["who"].items():
            if w["kind"] == "sleeper" and abs(w["at"] - p) <= 2: w["kind"] = "awake"; ev.append(["wake", i])
    for i, w in S["who"].items():
        if w["kind"] == "adult" and abs(w["at"] - p) <= 1: w["got"].append(thing); ev.append(["tidy", i, thing]); return
    S["loose"].append([thing, p])


def move(L, S, thing, p):
    """Put thing on p. -> (new state, events). Raises ValueError on a tie or a place the hand can't reach."""
    if p in L.get("sofas", []): raise ValueError("under the sofa")
    if p in S["cloths"]: raise ValueError("on the blanket")
    S = copy.deepcopy(S); ev = [["put", thing, p]]; S["pocket"].remove(thing); S["used"] += 1
    if thing == "cloth": S["cloths"].append(p)
    else:
        S["loose"].append([thing, p]); food = thing in FOOD; run = []
        for i, w in S["who"].items():
            if w["kind"] == "baby" and w["at"] not in S["cloths"] or w["kind"] == "dog" and food:
                to = reach(L, w["at"], p, w["kind"]); run.append((abs(w["at"] - p) / (2 if w["kind"] == "dog" else 1), w["kind"] != "dog", i, to))
        run.sort(); there = [r for r in run if r[3] == p]
        if len(there) > 1 and there[0][:2] == there[1][:2]: raise ValueError("tie")
        for t, _, i, to in run:
            w = S["who"][i]; a = w["at"]; w["at"] = to
            if a != to: ev.append(["go", i, a, to])
            if there and there[0][2] == i:
                S["loose"].remove([thing, p])
                if w["has"]: fall(L, S, w["has"], p, ev, i); w["has"] = None
                if food: w["ate"] += 1; ev.append(["eat", i, thing])
                else: w["has"] = thing; w["had"].append(thing); ev.append(["take", i, thing])
            elif to != p: ev.append(["stare", i, thing])
    for _ in range(20):                                  # empty hands go looking
        seen = [x for x in S["loose"] if x[1] not in S["cloths"]]
        free = [i for i, w in S["who"].items() if w["kind"] == "baby" and not w["has"] and w["at"] not in S["cloths"]]
        if not seen or not free: break
        # each empty-handed baby wants the thing nearest to him (the newer one if two are equally near); the closest pair moves first
        want = {i: min(enumerate(seen), key=lambda e: (abs(S["who"][i]["at"] - e[1][1]), -e[0]))[1] for i in free}
        t, q = min(want.values(), key=lambda x: min(abs(S["who"][i]["at"] - x[1]) for i in free if want[i] is x))
        go = sorted((abs(S["who"][i]["at"] - q), i, reach(L, S["who"][i]["at"], q, "baby")) for i in free if want[i] == [t, q])
        can = [g for g in go if g[2] == q]
        if len(can) > 1 and can[0][0] == can[1][0]: raise ValueError("tie")
        for d, i, to in go:
            w = S["who"][i]
            if w["at"] != to: ev.append(["go", i, w["at"], to]); w["at"] = to
        if not can: break
        w = S["who"][can[0][1]]; S["loose"].remove([t, q]); w["has"] = t; w["had"].append(t); ev.append(["take", can[0][1], t])
    return S, ev


def won(L, S):
    for c in L["goal"]:
        w = S["who"][c[1]]
        ok = {"has": lambda: w["has"] == c[2] or c[2] in w["got"], "at": lambda: w["at"] == c[2], "ate": lambda: w["ate"] > 0,
              "asleep": lambda: w["kind"] == "sleeper", "never": lambda: c[2] not in w["had"], "empty": lambda: not w["has"]}[c[0]]()
        if not ok: return False
    return True


def every(L):
    """all plays: list of (play, won?). A play stops as soon as it has won."""
    out = []; ties = 0

    def go(S, play):
        nonlocal ties
        if play and won(L, S): out.append((play, True)); return
        if S["used"] == L["moves"] or not S["pocket"]: out.append((play, False)); return
        for t in dict.fromkeys(S["pocket"]):
            for p in range(1, L["n"] + 1):
                if p in L.get("sofas", []): continue
                try: go(move(L, S, t, p)[0], play + [(t, p)])
                except ValueError: ties += 1
    go(start(L), []); return out, ties


if __name__ == "__main__":
    f = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("levels.json")
    for L in json.loads(f.read_text()):
        if len(sys.argv) > 2 and L["name"] != sys.argv[2]: continue
        o, ties = every(L); w = [p for p, k in o if k]
        print(f'{L["name"]}: {len(o)} plays, {len(w)} win ({len(w) / max(1, len(o)):.0%}), ties {ties}; ' + " | ".join(" then ".join(f"{t}@{p}" for t, p in q) for q in w[:9]))
