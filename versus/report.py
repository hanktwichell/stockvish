#!/usr/bin/env python3
"""report.py GAMES.jsonl > RESULTS.md: the match's score, each team's record under each engine, and every pairing."""
import json, os, sys, math, collections
R = [json.loads(l) for l in open(sys.argv[1])]
who = json.load(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), "match.json")))   # who played
A, B, KA, KB = who["a"]["name"], who["b"]["name"], who["a"]["key"], who["b"]["key"]
names = dict((r["i"], r[KA + "_team"]) for r in R) | dict((r["j"], r[KB + "_team"]) for r in R)
T = sorted(names); n = len(R)
def pts(r): return 1.0 if r["winner"] == KA else 0.0 if r["winner"] == KB else 0.5
def rec(rs, of=KA):
    w = sum(r["winner"] == of for r in rs); t = sum(r["winner"] is None for r in rs)
    return f"{w}-{len(rs)-w-t}" + (f"-{t}" if t else "")
def pct(rs, of=KA):
    p = sum(map(pts, rs)) / len(rs); return 100 * (p if of == KA else 1 - p)
# Every pairing is played both ways round, so what one team has over the other cancels between (i, j) and (j, i): the error
# is taken over pairs of teams, both ways round together
cell = collections.defaultdict(list); pair = collections.defaultdict(list)
for r in R: cell[r["i"], r["j"]].append(r); pair[tuple(sorted((r["i"], r["j"])))].append(r)
p = sum(map(pts, R)) / n
m = [sum(map(pts, c)) - p * len(c) for c in pair.values()]
se = math.sqrt(sum(x * x for x in m)) / n
print(f"# {who['title']}\n")
print(f"**{A} {rec(R)} {B}** ({100*p:.1f}% ± {196*se:.1f} for {A}, 95%) over {n} games, {len(cell)} pairings of {len(T)} teams.\n")
sizes = collections.Counter(len(c) for c in cell.values())
print("Games a pairing: " + ", ".join(f"{k} in {v} pairings" for k, v in sorted(sizes.items())) + ".\n")
mir = [r for r in R if r["i"] == r["j"]]
if mir: print(f"- Same team on both sides: {A} {rec(mir)} ({pct(mir):.1f}%)")
for s, nm in ((KA, A), (KB, B)):
    x = [r for r in R if r["p1"] == s]
    if x: print(f"- With {nm} as player 1: {A} {rec(x)} ({pct(x):.1f}%)")
print(f"- {sum(r['turns'] for r in R)/n:.1f} turns a game", end="")
if "tyranitar_actions" in R[0]: print(f"; Tyranitar actions the referee couldn't take as given: {sum(len(r['tyranitar_replaced']) for r in R)} of {sum(r['tyranitar_actions'] for r in R)}", end="")
print("\n")
if "at" in R[0]:   # ladder conditions: blocks of 225 games, each starting with empty memories
    if who.get("sets"):   # best of three: a set's games are 0-2, 3-5, ... of a pairing
        S = collections.defaultdict(list)
        for r in R: S[r["i"], r["j"], r["set"]].append(r)
        full = [sorted(s, key=lambda r: r["n"]) for s in S.values() if len(s) == 3]
        won = lambda s: sum(r["winner"] == KA for r in s) - sum(r["winner"] == KB for r in s)
        a, b = sum(won(s) > 0 for s in full), sum(won(s) < 0 for s in full)
        q = a / max(1, a + b); by = collections.defaultdict(float)
        for s in full: by[tuple(sorted((s[0]["i"], s[0]["j"])))] += (won(s) > 0) - q if won(s) else 0
        print(f"## Sets of three\n\n**{A} {a}-{b} {B}** in sets ({100*q:.1f}% ± {196*math.sqrt(sum(x*x for x in by.values()))/max(1, a+b):.1f}). All three games of a set are played, whatever the score.\n\n| Game of the set | {A} |\n|---|---|")
        for k in range(3):
            x = [r for r in R if r["n"] == k]
            if x: print(f"| {k+1} | {rec(x)} ({pct(x):.1f}%) |")
    elif who.get("rounds"):   # one memory for the whole match, half of the pairings each
        print(f"## Round by round\n\nEach round is every pairing once. The memories last the whole match, one for each half of the pairings.\n\n| Round | {A} |\n|---|---|")
        for k in sorted({r["game"] for r in R}):
            x = [r for r in R if r["game"] == k]; print(f"| {k+1} | {rec(x)} ({pct(x):.1f}%) |")
    else:
        third = len(T) ** 2 // 3
        print("## As the memories fill\n\nEach block of the match starts with both memories empty.\n\n| Games of a block | " + f"{A} | Its games against a team it had met | {B}'s |\n|---|---|---|---|")
        for k in range(3):
            x = [r for r in R if r["at"] // third == k]
            if x: print(f"| {k*third+1}-{(k+1)*third} | {rec(x)} ({pct(x):.1f}%) | {100*sum(r['met'][KA] > 0 for r in x)/len(x):.0f}% | {100*sum(r['met'][KB] > 0 for r in x)/len(x):.0f}% |")
    print("\n## Trouble\n")
    for z, (key, nm) in enumerate(((KA, A), (KB, B))):
        c = collections.Counter()
        for r in R: c.update(r["trouble"][key])
        print(f"- {nm}, {sum(r['decisions'][z] for r in R):,} decisions: " + (", ".join(f"{v} {k}" for k, v in c.most_common()) or "none"))
    print()
print(f"## Each team, by who played it\n\n| # | Team | {A} with it | {B} with it | {A}'s edge |\n|---|---|---|---|---|")
for i in T:
    a = [r for r in R if r["i"] == i]; b = [r for r in R if r["j"] == i]
    if a and b: print(f"| {i+1} | {names[i]} | {rec(a)} ({pct(a):.0f}%) | {rec(b,KB)} ({pct(b,KB):.0f}%) | {pct(a)-pct(b,KB):+.0f} |")
print(f"\n## Every pairing\n\n{A}'s wins and losses. Rows: the team {A} played. Columns: the team {B} played (numbers as above).\n")
print(f"| {A}'s team | " + " | ".join(str(j + 1) for j in T) + " |\n|---|" + "---|" * len(T))
for i in T: print(f"| {i+1}. {names[i]} | " + " | ".join(rec(cell[i, j]) if (i, j) in cell else "" for j in T) + " |")
