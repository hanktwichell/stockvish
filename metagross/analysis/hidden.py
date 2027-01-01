#!/usr/bin/env python3
"""Which hidden things cost the side that does not know them?  Usage: hidden.py TEAMS.txt USAGE.json DIR [DIR...]
DIR: a match where A knows B's sets and B does not know A's (open against closed), same two teams with seats swapped
in a pair.  The pair's score minus one half is what the knowledge was worth over both teams (team strength cancels),
so it is regressed on what the two teams hide: counts over both sixes of each kind of surprise.  One row per kind:
points of the pair's score per occurrence, alone (with an intercept) and with all kinds together."""
import sys, json, glob, re, math, collections
from teams import parse
tid = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
teams = parse(sys.argv[1]); byname = {t["name"]: t for t in teams}
U = json.load(open(sys.argv[2]))["species"]; Uk = {tid(k): v for k, v in U.items()}
def feats(t):
    f = collections.Counter()
    for p in t["mons"]:
        u = Uk.get(tid(p["species"])) or Uk.get(tid(p["species"].split("-")[0]))
        item = tid(p["item"]); 
        if item in ("choicescarf",): f["choice scarf"] += 1
        if item in ("choiceband", "choicespecs"): f["choice band or specs"] += 1
        if item == "focussash": f["focus sash"] += 1
        if item == "assaultvest": f["assault vest"] += 1
        if item.endswith("berry"): f["a berry"] += 1
        if item.endswith("ite") or re.search(r"ite[xyz]$", item): f["a mega stone"] += 1
        if u is None: f["no usage data for the species"] += 1; continue
        pi = dict(u["items"]).get(item, 0); pm = dict(u["moves"]); pa = dict(u["abilities"]).get(tid(p["ability"]), 0)
        if pi < 0.10: f["item run by under 10% of its species"] += 1
        elif pi < 0.35: f["item run by 10 to 35%"] += 1
        n_rare = sum(1 for m in p["moves"] if pm.get(tid(m), 0) < 0.15)
        f["moves run by under 15% (count)"] += n_rare
        f["moves run by 15 to 40% (count)"] += sum(1 for m in p["moves"] if .15 <= pm.get(tid(m), 0) < .40)
        if len(u["abilities"]) > 1 and pa < 0.35: f["ability run by under 35%"] += 1
    return f
F = {t["name"]: feats(t) for t in teams}
rows = []
for d in sys.argv[3:]:
    pairs = collections.defaultdict(list)
    for fn in glob.glob(d + "/games.*.jsonl"):
        for l in open(fn): g = json.loads(l); pairs[g["pair"]].append(g)
    for v in pairs.values():
        if len(v) == 2: rows.append((sum(g["winner"] == "mg" for g in v) / 2 - .5, F[v[0]["teams"][0]] + F[v[0]["teams"][1]]))
keys = sorted({k for _, f in rows for k in f})
y = [r[0] for r in rows]; n = len(y); my = sum(y) / n
print(f"{2*n} games; the knowing side scores {100*(my+.5):.1f}%")
def ols(cols):
    X = [[1.0] + [f[k] for k in cols] for _, f in rows]; p = len(cols) + 1
    A = [[sum(X[i][a] * X[i][b] for i in range(n)) for b in range(p)] for a in range(p)]; bv = [sum(X[i][a] * y[i] for i in range(n)) for a in range(p)]
    # solve and invert by Gauss-Jordan
    M = [A[i] + [1.0 if i == j else 0.0 for j in range(p)] + [bv[i]] for i in range(p)]
    for c in range(p):
        piv = max(range(c, p), key=lambda r: abs(M[r][c])); M[c], M[piv] = M[piv], M[c]
        if abs(M[c][c]) < 1e-9: return None
        d = M[c][c]; M[c] = [x / d for x in M[c]]
        for r in range(p):
            if r != c: fct = M[r][c]; M[r] = [x - fct * z for x, z in zip(M[r], M[c])]
    beta = [M[i][-1] for i in range(p)]; inv = [M[i][p:2 * p] for i in range(p)]
    res = [y[i] - sum(X[i][a] * beta[a] for a in range(p)) for i in range(n)]; s2 = sum(r * r for r in res) / (n - p)
    return beta, [1.96 * math.sqrt(s2 * inv[a][a]) for a in range(p)]
allr = ols(keys)
print(f"{'what the teams hide':44s} per pair (mean)   alone: points per occurrence   with all others")
for j, k in enumerate(keys):
    one = ols([k]); mean = sum(f[k] for _, f in rows) / n
    a = f"{100*one[0][1]:+5.2f} ± {100*one[1][1]:.2f}" if one else "-"
    b = f"{100*allr[0][j+1]:+5.2f} ± {100*allr[1][j+1]:.2f}" if allr else "-"
    print(f"{k:44s} {mean:6.2f}            {a:20s}          {b}")
if allr: print(f"{'(intercept: a pair that hides none of these)':44s}                   {'':20s}          {100*allr[0][0]:+5.2f} ± {100*allr[1][0]:.2f}")
