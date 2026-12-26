#!/usr/bin/env python3
"""Closed-sheet headroom matches (match/mg.sh, mg against mg2, THINK=1).  Usage: cts.py DIR [DIR...]
Per match: A's score with a 95% interval over pairs, and where A's points come from by turn: the change of the win
chance (mean of both engines' own values at their first decision of each turn, A's view) from one turn to the next."""
import sys, json, glob, collections
def ms(x):
    n = len(x)
    if n < 2: return 0, 0
    m = sum(x) / n; return m, 1.96 * (sum((v - m) ** 2 for v in x) / (n - 1) / n) ** .5
B = [(1, 1), (2, 2), (3, 3), (4, 5), (6, 8), (9, 99)]
for d in sys.argv[1:]:
    pairs = collections.defaultdict(list)
    for f in glob.glob(d + "/games.*.jsonl"):
        for l in open(f):
            g = json.loads(l); pairs[g["pair"]].append(g)
    pairs = {k: v for k, v in pairs.items() if len(v) == 2}
    if not pairs: continue
    sc = [sum(g["winner"] == "mg" for g in v) / 2 for v in pairs.values()]
    m, h = ms(sc); bad = sum(1 for v in pairs.values() for g in v if any(g["trouble"][k] for k in g["trouble"]))
    print(f"\n{d.rstrip('/').split('/')[-1]}: {2*len(pairs)} games, A {100*m:.1f}% ± {100*h:.1f}; turns {sum(g['turns'] for v in pairs.values() for g in v)/2/len(pairs):.1f}; games with trouble {bad}")
    start = []; per = {b: [] for b in B}
    for v in pairs.values():
        s0 = 0; sb = {b: 0 for b in B}
        for g in v:
            a = 1.0 if g["winner"] == "mg" else 0.0 if g["winner"] else 0.5
            view = [{}, {}]
            for z in (0, 1):
                for t, val, pv in g.get("think", [[], []])[z]:
                    if pv or val is None or t in view[z]: continue
                    view[z][t] = val if z == 0 else 1 - val
            ts = sorted(t for t in view[0] if t in view[1] and t > 0)
            if not ts: s0 += a - .5; continue
            c = {t: (view[0][t] + view[1][t]) / 2 for t in ts}
            s0 += c[ts[0]] - .5
            for i, t in enumerate(ts):
                nxt = c[ts[i + 1]] if i + 1 < len(ts) else a
                sb[next(b for b in B if b[0] <= t <= b[1])] += nxt - c[t]
        start.append(s0 / 2)
        for b in B: per[b].append(sb[b] / 2)
    m, h = ms(start); out = [f"before turn 1 {100*m:+.1f} ± {100*h:.1f}"]
    for b in B:
        m, h = ms(per[b]); out.append(f"turn {b[0]}{'' if b[0]==b[1] else '-'+str(b[1]) if b[1]<99 else '+'} {100*m:+.1f} ± {100*h:.1f}")
    print("  A's points by turn: " + "; ".join(out))
