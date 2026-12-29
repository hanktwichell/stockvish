"""show.py DIR [UNITS]: the one look at show.sh's match. DIR/U/ holds match.json and games.*.jsonl of unit U (1 to UNITS, 40). Score of the new network by pairs (rule: lower end of the 95% interval above 50) and, described, by memories of 50 pairs; faults and slowest answers of both. Refuses when a game or unit is missing or double."""
import sys, json, glob, math, collections
D = sys.argv[1]; U = int((sys.argv[2:3] or [40])[0]); P = []; B = []; bad = {'new': collections.Counter(), 'old': collections.Counter()}; slow = 0; pv = 0; same = set(); seeds = set(); moves = 0; builds = collections.defaultdict(list)
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
for u in range(1, U + 1):
    m = json.load(open(f'{D}/{u}/match.json')); assert m['unit'] == u and m['seed'] not in seeds, u; seeds.add(m['seed']); same.add((m['new'], m['old'], m['our_set'], m['ms'], m['pairs'])); builds[m['build'][:8]].append(u); p = {}
    for f in glob.glob(f'{D}/{u}/games.*.jsonl'):
        for l in open(f):
            g = json.loads(l); k = g['pair'], g['g']; assert k not in p, (u, k); p[k] = 0.5 if g['winner'] is None else float(g['winner'] == 'new'); slow = max(slow, *g['slow']); pv = max(pv, *g['slowPv']); moves += sum(g['moves'])
            for s in bad: bad[s].update(g['trouble'][s])
    assert sorted(p) == [(a, b) for a in range(m['pairs']) for b in (0, 1)], f'unit {u}: {len(p)} games'; v = [(p[a, 0] + p[a, 1]) / 2 for a in range(m['pairs'])]; P += v; B += [sum(x) / len(x) for x in (v[0::2], v[1::2])]
assert len(same) == 1, 'units differ in network or settings'; m, e = ci(P); q, d = ci(B)
print(f'{m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}] over {2 * len(P)} games: {"SHOWN" if m - e > 50 else "NOT SHOWN"} in Showdown'); print(f'by memories of 50 pairs: {q:.2f} ± {d:.2f} over {len(B)}'); print(f'{moves} moves; trouble new {dict(+bad["new"]) or "none"}, old {dict(+bad["old"]) or "none"}; slowest move {slow} ms, preview {pv} ms')
if len(builds) > 1:      # Dec 29: same source, compiled on each machine for its own processor; both sides of a unit always use one file
    for b, l in builds.items(): m, e = ci([x for u in l for x in P[len(P) // U * (u - 1):len(P) // U * u]]); print(f'program file {b}: units {l}, {m:.2f} ± {e:.2f}')
