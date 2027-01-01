#!/usr/bin/env python3
"""Does it cost when the opponent's move was not among the choices our search gave it?  Usage: offlist.py FILE.jsonl...
Change of the win chance (mean of both engines' own views) over the turn, seen from the searching engine, split by
whether the opponent's actual choice was (a) on the list of the engine's own 400-step search (records with `opp`),
(b) on the wider list of the same engine's referee search (all records)."""
import sys, json, collections
def clustered(vals):
    by = collections.defaultdict(list)
    for g, v in vals: by[g].append(v)
    n = len(vals); G = len(by)
    if G < 2: return 0.0, 0.0
    m = sum(v for _, v in vals) / n
    return m, 1.96 * (sum((sum(v) - m * len(v)) ** 2 for v in by.values()) * G / (G - 1)) ** .5 / n
T = collections.defaultdict(list); gi = 0
for f in sys.argv[1:]:
    for l in open(f):
        r = json.loads(l)
        for g in r["games"]:
            gi += 1
            by = collections.defaultdict(dict)
            for e in g["d"]: by[e["d"]["t"]][e["d"]["who"]] = e["d"]
            ts = sorted(t for t in by if 0 in by[t] and 1 in by[t])
            cons = {t: (by[t][0]["v"] + 1 - by[t][1]["v"]) / 2 for t in ts}
            opp = {(x[0], x[1]): x for x in g.get("opp", [])}
            for i, t in enumerate(ts):
                if not .03 < cons[t] < .97: continue
                nxt = cons[ts[i + 1]] if i + 1 < len(ts) and ts[i + 1] == t + 1 else (g["a"] if i + 1 == len(ts) else None)
                if nxt is None: continue
                for who, nm, ref in ((0, "Metagross", "rm"), (1, "Salamence", "rs")):
                    d = (nxt - cons[t]) * (1 if who == 0 else -1)
                    if (t, who) in opp: T[(nm, "own search's list", "off" if opp[(t, who)][2] is None else "on")].append((gi, d))
                    od = by[t][1 - who]  # the opponent's decision; this engine's referee looked at it from the opponent's seat
                    if ref in od: T[(nm, "its referee's wider list", "off" if od[ref][1] is None else "on")].append((gi, d))
for k in sorted(T):
    m, h = clustered(T[k]); print(f"{k[0]:10s} {k[1]:26s} opponent's move {k[2]:3s} the list: {len(T[k]):5d} turns, change {100*m:+5.2f} ± {100*h:.2f}")
