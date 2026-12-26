#!/usr/bin/env python3
"""side.py DIR...: matches played with FIRST=1 (match/match.js), split by who holds the first team, against each other team.
"pilot" is A's score over both seats (the two engines on the same matchup); "team" is what the first team scores in A's and in B's hands."""
import collections, glob, json, math, sys
def m(x):
    n = len(x); a = sum(x) / n; return f"{100*a:.1f}% ± {196*math.sqrt(sum((v-a)**2 for v in x)/max(1,n-1)/n):.1f}"
for d in sys.argv[1:]:
    M = json.load(open(d + "/match.json")); P = collections.defaultdict(dict); bad = 0
    for f in glob.glob(d + "/games.*.jsonl"):
        for l in open(f):
            r = json.loads(l); P[r["pair"]][r["g"]] = r; bad += any(r["trouble"].values())
    P = {k: v for k, v in P.items() if len(v) == 2}; A = M["a"]
    by = collections.defaultdict(list)
    for v in P.values():
        a = [1.0 if v[g]["winner"] == A else 0.5 if v[g]["winner"] is None else 0.0 for g in (0, 1)]
        for k in ("all", v[0]["teams"][1]): by[k].append(a)
    print(f"{d}: {A} against {M['b']}, {len(P)} pairs, games with trouble {bad}")
    for k, v in by.items():
        print(f"  {k:28s} n={len(v):4d}  pilot A {m([(x+y)/2 for x,y in v])}   first team held by A {m([x for x,_ in v])}, by B {m([1-y for _,y in v])}")
