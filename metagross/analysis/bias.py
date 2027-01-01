#!/usr/bin/env python3
"""In which kinds of position is each engine's searched value wrong?  Usage: bias.py [/tmp/positions.json from refs.py]
For every kind: mean of (result - value) for Metagross's and Salamence's referee values (Metagross's chance), with
intervals over games (a game's positions are not independent), and the log loss of both."""
import sys, json, math, collections
pos = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "/tmp/positions.json"))
def side(p, s):
    sd = p["s"][s]; act = [a for a in sd["act"] if a]
    alive = len(act) + sum(1 for b in sd["bench"] if b[1] > 0)
    hp = sum(a[1] for a in act) + sum(b[1] for b in sd["bench"])
    return {"alive": alive, "hp": hp, "tw": sd["tw"] > 0, "mega": sd["mega"], "status": sum(a[2] for a in act), "bench": sum(1 for b in sd["bench"] if b[1] > 0)}
def feats(z):
    me, op = side(z["p"], z["aside"]), side(z["p"], 1 - z["aside"])
    d = me["alive"] - op["alive"]
    return {
        "pieces left: ours-theirs": "ahead by 2+" if d >= 2 else "ahead by 1" if d == 1 else "level" if d == 0 else "behind by 1" if d == -1 else "behind by 2+",
        "pieces left in all": "8" if me["alive"] + op["alive"] == 8 else "6-7" if me["alive"] + op["alive"] >= 6 else "4-5" if me["alive"] + op["alive"] >= 4 else "2-3",
        "HP ours-theirs (sum of per cents)": "+100 or more" if me["hp"] - op["hp"] >= 100 else "+25 to +100" if me["hp"] - op["hp"] >= 25 else "-25 to +25" if me["hp"] - op["hp"] > -25 else "-100 to -25" if me["hp"] - op["hp"] > -100 else "-100 or less",
        "trick room": "on" if z["p"]["tr"] else "off", "tailwind": "ours" if me["tw"] and not op["tw"] else "theirs" if op["tw"] and not me["tw"] else "both" if me["tw"] else "none",
        "mega used": "only us" if me["mega"] and not op["mega"] else "only them" if op["mega"] and not me["mega"] else "both" if me["mega"] else "neither",
        "weather": "on" if z["p"]["w"] else "off", "our bench alive": str(me["bench"]), "their bench alive": str(op["bench"]),
        "Metagross's own value": "under 20%" if z["m"] < .2 else "20-40%" if z["m"] < .4 else "40-60%" if z["m"] < .6 else "60-80%" if z["m"] < .8 else "80%+",
        "turn": "1" if z["t"] == 1 else "2-3" if z["t"] <= 3 else "4-6" if z["t"] <= 6 else "7-9" if z["t"] <= 9 else "10+",
    }
ll = lambda p, a: -math.log(min(max(p if a else 1 - p, .01), .99))
def clustered(vals):  # vals: (game, value) -> mean and 95% half width over games
    by = collections.defaultdict(list)
    for g, v in vals: by[g].append(v)
    n = len(vals); G = len(by)
    if G < 2: return float("nan"), float("nan")
    m = sum(v for _, v in vals) / n
    # ratio estimator's linearised variance
    var = sum((sum(v) - m * len(v)) ** 2 for v in by.values()) * G / (G - 1) / n ** 2
    return m, 1.96 * var ** .5
F = [feats(z) for z in pos]
print(f"{len(pos)} positions of {len(set(z['gi'] for z in pos))} games; + means the result was better for Metagross than the value said")
for k in F[0]:
    print(f"\n{k}")
    for lv in sorted(set(f[k] for f in F)):
        q = [z for z, f in zip(pos, F) if f[k] == lv]
        if len(q) < 30: continue
        (bm, hm), (bs, hs) = clustered([(z["gi"], z["a"] - z["m"]) for z in q]), clustered([(z["gi"], z["a"] - z["s"]) for z in q])
        dl, hl = clustered([(z["gi"], ll(z["m"], z["a"]) - ll(z["s"], z["a"])) for z in q])
        print(f"  {lv:14s} {len(q):5d}  Metagross's value off by {100*bm:+5.1f} ± {100*hm:4.1f}   Salamence's {100*bs:+5.1f} ± {100*hs:4.1f}   log loss ours minus theirs {dl:+.3f} ± {hl:.3f}")
