#!/usr/bin/env python3
"""What follows each kind of move: the change of the win chance (mean of the two engines' own searched views) from
the turn a kind of move is played to the next turn (or the result), seen from the player who made it.
Usage: after.py MOVES.json FILE.jsonl...   Intervals are over games.  Both players' moves and the dice are in every
change, so read a row against the same row of the other engine, not against zero."""
import sys, json, collections
sys.argv, args = sys.argv[:1], sys.argv[1:]
import importlib.util
dexm = json.load(open(args[0]))["moves"]; MV = {m["name"]: m for m in dexm}
PROT = {"Protect", "Detect", "Spiky Shield", "King's Shield", "Baneful Bunker", "Burning Bulwark", "Silk Trap", "Obstruct"}
PIVOT = {"U-turn", "Volt Switch", "Flip Turn", "Parting Shot"}
SPEED = {"Tailwind", "Trick Room", "Icy Wind", "Electroweb"}
def kinds(c):
    ks = set(); n_att = 0; tg = []
    for s in c:
        if not s: continue
        p = s.split("|")
        if p[1] == "switch": ks.add("switch"); continue
        if p[1] == "pass": continue
        if p[1] in PROT: ks.add("protect"); continue
        if p[1] == "Fake Out": ks.add("fake out")
        if p[1] in PIVOT: ks.add("pivot move")
        if p[1] in SPEED: ks.add("speed control (tailwind, trick room, icy wind)")
        if len(p) > 3 and p[3] == "mega": ks.add("mega evolves")
        m = MV.get(p[1], {})
        if m.get("category") == "Status":
            if p[1] not in SPEED: ks.add("other status move")
        else:
            n_att += 1
            if m.get("target") in ("allAdjacentFoes", "allAdjacent"): ks.add("spread attack")
            elif p[2] not in ("", "ally"): tg.append(p[2])
            if p[2] == "ally": ks.add("hits own partner")
    live = sum(1 for s in c if s)
    if live == 2 and c[0].split("|")[1] in PROT and c[1].split("|")[1] in PROT: ks.add("double protect")
    if live == 2 and all(s.split("|")[1] == "switch" for s in c): ks.add("double switch")
    if len(tg) == 2 and tg[0] == tg[1]: ks.add("both attack one target")
    if len(tg) == 2 and tg[0] != tg[1]: ks.add("attacks split on two targets")
    if n_att == live: ks.add("all attack")
    return ks
def clustered(vals):
    by = collections.defaultdict(list)
    for g, v in vals: by[g].append(v)
    n = len(vals); G = len(by)
    if G < 2: return 0.0, 0.0
    m = sum(v for _, v in vals) / n
    return m, 1.96 * (sum((sum(v) - m * len(v)) ** 2 for v in by.values()) * G / (G - 1)) ** .5 / n
rows = []; seen = set()
for f in args[1:]:
    for l in open(f):
        try: r = json.loads(l)
        except ValueError: continue
        if (f, r["g"]) not in seen: seen.add((f, r["g"])); rows.append(r)
T = {0: collections.defaultdict(list), 1: collections.defaultdict(list)}; cnt = {0: 0, 1: 0}
BK = lambda t: "turn 1" if t == 1 else "turns 2-3" if t <= 3 else "turns 4-6" if t <= 6 else "turns 7+"
gi = 0
for r in rows:
    for g in r["games"]:
        gi += 1
        by = collections.defaultdict(dict)
        for e in g["d"]: by[e["d"]["t"]][e["d"]["who"]] = e["d"]
        ts = sorted(t for t in by if 0 in by[t] and 1 in by[t])
        cons = {t: (by[t][0]["v"] + 1 - by[t][1]["v"]) / 2 for t in ts}
        for i, t in enumerate(ts):
            if not .03 < cons[t] < .97: continue
            nxt = cons[ts[i + 1]] if i + 1 < len(ts) and ts[i + 1] == t + 1 else (g["a"] if i + 1 == len(ts) else None)
            if nxt is None: continue
            for who in (0, 1):
                d = (nxt - cons[t]) * (1 if who == 0 else -1); cnt[who] += 1
                for k in kinds(by[t][who]["c"]) | {"any move", BK(t)}: T[who][k].append((gi, d))
print(f"{gi} games; open turns counted: {cnt[0]}")
print(f"{'kind of turn':50s} {'Metagross: share, change after':34s} {'Salamence: share, change after':34s} difference (Metagross minus Salamence)")
for k in sorted(set(T[0]) | set(T[1]), key=lambda k: -len(T[0][k])):
    a, b = T[0][k], T[1][k]
    if len(a) < 25 or len(b) < 25: continue
    (ma, ha), (mb, hb) = clustered(a), clustered(b)
    print(f"{k:50s} {100*len(a)/cnt[0]:5.1f}%  {100*ma:+5.2f} ± {100*ha:4.2f}            {100*len(b)/cnt[1]:5.1f}%  {100*mb:+5.2f} ± {100*hb:4.2f}            {100*(ma-mb):+5.2f} ± {100*(ha*ha+hb*hb)**.5:.2f}")
