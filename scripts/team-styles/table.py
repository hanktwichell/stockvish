#!/usr/bin/env python3
"""The best play style for each team, from run.py's files: python3 scripts/team-styles/table.py [FILES] [--json OUT]

Each opponent team counts by how often we meet it. The intervals of a style against the team's best style are paired:
both played the same games with the same seeds. "Level with the best" means the difference is inside its 95% interval.
"""
import collections, glob, json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); W = json.load(open(HERE + '/../../teambuilder/meta/ladder-field/weights.json'))['weights']
STYLES = ['greedy', 'lookahead', 'minimax', 'aggressive', 'cautious', 'erratic']
a = sys.argv[1:]; out = a[a.index('--json') + 1] if '--json' in a else None
files = [x for i, x in enumerate(a) if x != '--json' and (i == 0 or a[i - 1] != '--json')] or sorted(glob.glob(HERE + '/results/block-*.tsv'))
R = collections.defaultdict(dict)   # (team, style) -> {(file, list): scores in pairs of games}
for f in files:
    for x in open(f):
        s, l, t, v = x.rstrip('\n').split('\t'); g = [{'W': 1, 'L': 0, 'T': .5}[c] for c in v]
        R[t, s][os.path.basename(f), l] = [(g[i] + g[i + 1]) / 2 for i in range(0, len(g) - 1, 2)]
name = {}
for x in open(HERE + '/teams.txt'):
    if x.startswith('==='): t = x.split('] ')[1].split(' ===')[0]
    elif ' @ ' in x: name.setdefault(t, []).append(x.split(' @')[0])
def mean(cells):   # {(file, list): values of its pairs of games} -> weighted mean and its standard error
    by = collections.defaultdict(list)
    for (f, l), v in cells.items(): by[l] += v
    tot = sum(W[l] for l in by); pooled = [x - np.mean(v) for v in by.values() if len(v) > 1 for x in v]
    dof = sum(len(v) - 1 for v in by.values() if len(v) > 1); var = sum(x * x for x in pooled) / dof if dof else .125
    return sum(W[l] * np.mean(v) for l, v in by.items()) / tot, (sum((W[l] / tot) ** 2 * var / len(v) for l, v in by.items())) ** .5
rows = []
for t in name:
    m = {s: mean(R[t, s]) for s in STYLES if R.get((t, s))}
    if not m: continue
    best = max(m, key=lambda s: m[s][0]); near = []
    for s in m:
        both = {k: [x - y for x, y in zip(R[t, s][k], R[t, best][k])] for k in R[t, s] if k in R[t, best]}
        d, e = mean(both) if s != best else (0, 0)
        near.append([s, d, e])
    rows.append({'team': t, 'mons': name[t], 'games': {s: 2 * sum(map(len, R[t, s].values())) for s in m}, 'score': {s: [round(100 * x, 1) for x in m[s]] for s in m}, 'best': best,
                 'against_best': {s: [round(100 * d, 1), round(196 * e, 1)] for s, d, e in near if s != best}, 'level': [s for s, d, e in near if s == best or d + 1.96 * e >= 0]})
rows.sort(key=lambda r: -r['score'][r['best']][0])
print('team'.ljust(28) + ''.join(s[:9].rjust(11) for s in STYLES) + '   best (level with it)')
for r in rows: print(r['team'].ljust(28) + ''.join((f"{r['score'][s][0]:.1f}" if s in r['score'] else '-').rjust(11) for s in STYLES) + f"   {r['best']} ±{1.96 * r['score'][r['best']][1]:.1f} ({', '.join(s for s in r['level'] if s != r['best'])})")
print('average'.ljust(28) + ''.join(f"{np.mean([r['score'][s][0] for r in rows if s in r['score']]):.1f}".rjust(11) for s in STYLES), f"  {sum(sum(r['games'].values()) for r in rows)} games")
if out: json.dump(rows, open(out, 'w'), indent=1)
