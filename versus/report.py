#!/usr/bin/env python3
"""report.py GAMES.jsonl > RESULTS.md: the match's score, each team's record under each engine, and every pairing."""
import json, sys, math, collections
R = [json.loads(l) for l in open(sys.argv[1])]
names = dict((r["i"], r["dragonite_team"]) for r in R) | dict((r["j"], r["tyranitar_team"]) for r in R)
T = sorted(names); n = len(R)
def pts(r): return 1.0 if r["winner"] == "dragonite" else 0.0 if r["winner"] == "tyranitar" else 0.5
def rec(rs, who="dragonite"):
    w = sum(r["winner"] == who for r in rs); t = sum(r["winner"] is None for r in rs)
    return f"{w}-{len(rs)-w-t}" + (f"-{t}" if t else "")
def pct(rs, who="dragonite"):
    p = sum(map(pts, rs)) / len(rs); return 100 * (p if who == "dragonite" else 1 - p)
# games of one pairing share both teams, so the error is taken over pairings
cell = collections.defaultdict(list)
for r in R: cell[r["i"], r["j"]].append(r)
p = sum(map(pts, R)) / n
m = [sum(map(pts, c)) - p * len(c) for c in cell.values()]
se = math.sqrt(sum(x * x for x in m)) / n
print("# Dragonite against Tyranitar\n")
print(f"**Dragonite {rec(R)} Tyranitar** ({100*p:.1f}% ± {196*se:.1f} for Dragonite, 95%) over {n} games, {len(cell)} pairings of {len(T)} teams.\n")
sizes = collections.Counter(len(c) for c in cell.values())
print("Games a pairing: " + ", ".join(f"{k} in {v} pairings" for k, v in sorted(sizes.items())) + ".\n")
mir = [r for r in R if r["i"] == r["j"]]
if mir: print(f"- Same team on both sides: Dragonite {rec(mir)} ({pct(mir):.1f}%)")
for s in ("dragonite", "tyranitar"):
    x = [r for r in R if r["p1"] == s]
    if x: print(f"- With {s.capitalize()} as player 1: Dragonite {rec(x)} ({pct(x):.1f}%)")
print(f"- {sum(r['turns'] for r in R)/n:.1f} turns a game; Tyranitar actions the referee couldn't take as given: {sum(len(r['tyranitar_replaced']) for r in R)} of {sum(r['tyranitar_actions'] for r in R)}\n")
print("## Each team, by who played it\n\n| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |\n|---|---|---|---|---|")
for i in T:
    a = [r for r in R if r["i"] == i]; b = [r for r in R if r["j"] == i]
    if a and b: print(f"| {i+1} | {names[i]} | {rec(a)} ({pct(a):.0f}%) | {rec(b,'tyranitar')} ({pct(b,'tyranitar'):.0f}%) | {pct(a)-pct(b,'tyranitar'):+.0f} |")
print("\n## Every pairing\n\nDragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).\n")
print("| Dragonite's team | " + " | ".join(str(j + 1) for j in T) + " |\n|---|" + "---|" * len(T))
for i in T: print(f"| {i+1}. {names[i]} | " + " | ".join(rec(cell[i, j]) if (i, j) in cell else "" for j in T) + " |")
