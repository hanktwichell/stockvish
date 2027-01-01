#!/usr/bin/env python3
"""Break down full-time Showdown match records (games.*.jsonl of match/mg.sh) by
team, game length and seat.  Usage: showdown.py DIR [DIR...]"""
import sys, json, glob, math, collections

def ci(w, n):
    if n == 0: return (0, 0, 0)
    p = w / n; h = 1.96 * math.sqrt(max(p * (1 - p), 1e-9) / n)
    return (100 * p, 100 * (p - h), 100 * (p + h))

def fmt(w, n):
    p, lo, hi = ci(w, n)
    return f"{w:4d}/{n:4d} {p:5.1f}% [{lo:5.1f}, {hi:5.1f}]"

games = []
for d in sys.argv[1:]:
    for f in sorted(glob.glob(d + "/games.*.jsonl")):
        for line in open(f):
            g = json.loads(line); g["dir"] = d; games.append(g)
for g in games:
    g["win"] = int(g["winner"] == "mg")
    mgp1 = g["p1"] == "mg"
    g["ours"], g["theirs"] = (g["teams"][0], g["teams"][1]) if mgp1 else (g["teams"][1], g["teams"][0])
N = len(games); W = sum(g["win"] for g in games)
print("all      ", fmt(W, N))

def table(title, key, order=None, minn=0):
    print("\n" + title)
    d = collections.defaultdict(lambda: [0, 0])
    for g in games:
        k = key(g); d[k][0] += g["win"]; d[k][1] += 1
    ks = order or sorted(d)
    for k in ks:
        if d[k][1] >= minn: print(f"  {str(k):12s}", fmt(*d[k]))
    return d

table("by seat", lambda g: "p1" if g["p1"] == "mg" else "p2")
def tb(g):
    t = g["turns"]
    return "01-05" if t <= 5 else "06-08" if t <= 8 else "09-11" if t <= 11 else "12-15" if t <= 15 else "16+"
table("by game length (turns)", tb)

# pairs: both games of a pair share the two teams, sides swapped
pairs = collections.defaultdict(list)
for g in games: pairs[(g["dir"], g["pair"])].append(g)
c = collections.Counter(sum(x["win"] for x in v) for v in pairs.values() if len(v) == 2)
print("\npairs by wins of ours (0/1/2):", c[0], c[1], c[2])
# a 1-1 pair means the team decided; 0 or 2 means the player did
# split of a pair: variance check against independent games
p = W / N
print("  expected if games independent: %.0f %.0f %.0f" % (len(pairs) * (1 - p) ** 2, len(pairs) * 2 * p * (1 - p), len(pairs) * p * p))

# by team: how the engine does WITH a team and AGAINST a team
with_ = collections.defaultdict(lambda: [0, 0]); vs = collections.defaultdict(lambda: [0, 0])
for g in games:
    with_[g["ours"]][0] += g["win"]; with_[g["ours"]][1] += 1
    vs[g["theirs"]][0] += g["win"]; vs[g["theirs"]][1] += 1
# team strength-neutral score: (wins with T + wins against T) / games involving T is 50% if the
# engines are equal whatever the team's strength, since each pair plays both seatings
print("\nby team, both seatings (team strength cancels): worst and best 12")
rows = []
for t in set(with_) | set(vs):
    w = with_[t][0] + vs[t][0]; n = with_[t][1] + vs[t][1]
    rows.append((w / n, t, w, n, with_[t], vs[t]))
rows.sort()
for r in rows[:12] + rows[-12:]:
    print(f"  {r[1]:5s} {fmt(r[2], r[3])}   holding it {r[4][0]}/{r[4][1]}  facing it {r[5][0]}/{r[5][1]}")
json.dump({r[1]: [r[2], r[3], r[4], r[5]] for r in rows}, open("/tmp/teamscore.json", "w"))
# is the spread across teams more than chance?
import random
chi = sum((r[2] - p * r[3]) ** 2 / (p * (1 - p) * r[3]) for r in rows)
print(f"  spread across {len(rows)} teams: chi2 {chi:.0f} for {len(rows)} (about equal means no team effect)")
