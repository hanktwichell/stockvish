#!/usr/bin/env python3
"""Variants of Metagross on the positions of real games, judged by referees.  Usage: vars.py FILE.jsonl NAME1 NAME2 ...
(names in the order of rec's var= list).  Per variant: how often it picks another choice than the engine as played,
and the win chance of its choice minus the played one's, by Salamence's referee and by ours, per decision (all
decisions, zeros included) and with intervals over games.  A choice a referee did not list is left out and counted."""
import sys, json, collections
def clustered(vals):
    by = collections.defaultdict(list)
    for g, v in vals: by[g].append(v)
    n = len(vals); G = len(by)
    if G < 2: return 0.0, 0.0
    m = sum(v for _, v in vals) / n
    return m, 1.96 * (sum((sum(v) - m * len(v)) ** 2 for v in by.values()) * G / (G - 1)) ** .5 / n
names = sys.argv[2:]; gi = 0
R = [dict(n=0, diff=0, miss=0, rs=[], rm=[], t1=[], late=[]) for _ in names]; games = 0; score = []; regret = {"rs": [], "rm": []}
for l in open(sys.argv[1]):
    r = json.loads(l); score.append(r["score"])
    for g in r["games"]:
        gi += 1
        for e in g["d"]:
            d = e["d"]
            if "vars" not in d: continue
            for k in ("rs", "rm"):
                if d[k][1] is not None: regret[k].append((gi, d[k][2] - d[k][1]))
            for k, v in enumerate(d["vars"][:len(names)]):
                x = R[k]; x["n"] += 1; x["diff"] += 1 - v[0]
                if d["rs"][1] is None or v[1] is None: x["miss"] += 1
                else:
                    x["rs"].append((gi, v[1] - d["rs"][1])); (x["t1"] if d["t"] <= 2 else x["late"]).append((gi, v[1] - d["rs"][1]))
                if d["rm"][1] is not None and v[2] is not None: x["rm"].append((gi, v[2] - d["rm"][1]))
m = sum(score) / len(score)
print(f"{2*len(score)} games, Metagross {100*m:.1f}%; {R[0]['n']} open Metagross decisions")
for k in ("rs", "rm"): a, h = clustered(regret[k]); print(f"  the played choice gives up {100*a:.2f} ± {100*h:.2f} points by {'Salamence' if k == 'rs' else 'our'} referee")
print(f"{'variant':22s} differs   unlisted   by Salamence's referee   turns 1-2        turns 3+         by our referee")
for nm, x in zip(names, R):
    f = lambda v: "%+5.2f ± %.2f" % tuple(100 * z for z in clustered(v))
    print(f"{nm:22s} {100*x['diff']/x['n']:5.1f}%   {100*x['miss']/x['n']:5.1f}%     {f(x['rs'])}          {f(x['t1'])}    {f(x['late'])}    {f(x['rm'])}")
