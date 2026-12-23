#!/usr/bin/env python3
"""A matchup guide for tournament teams: how each should do against every list of the tournament field, and which Pokemon
to look out for.

  python3 scripts/match-prep.py --sim results/matches/prep-sim.json --out results/matches/prep TEAM.txt ...

The overall level comes from real matches between people (match_model.py). For each opponent, what the simulator says about
that matchup in particular is added with the weight real matches gave it (sim-vs-people.py: COEF), after removing how
strong it thinks both teams are in general and shrinking it for luck. --sim: a run of engine-rate.mjs against the field."""
import argparse, collections, glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

COEF, TAU2 = 0.45, 0.38    # weight of a noise-free matchup difference, and how much those vary (log odds squared)
ap = argparse.ArgumentParser()
ap.add_argument('teams', nargs='+'); ap.add_argument('--sim', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--strengths', default='results/matches/sim-fast.json'); ap.add_argument('--field', default='meta/tour-field')
A = ap.parse_args()
at = lambda p: os.path.join(mm.ROOT, p)
W = json.load(open(at(A.field + '/weights.json')))['weights']; ids = list(W); w = np.array([W[i] for i in ids]); w = w / w.sum()
F = {i: mm.paste(at(f'{A.field}/{i}.txt')) for i in ids}
T = {os.path.basename(f)[:-4]: mm.paste(f) for f in A.teams}
R = mm.load(); m = mm.Model(('skill', 'mon', 'held', 'duo', 'versus')).fit(R)
sig = lambda z: 1 / (1 + np.exp(-z))

# the simulator: a general strength for each team and list, and what is left for each matchup
cells = [(*k.split('|'), *v) for k, v in json.load(open(at(A.strengths)))['cells'].items()]
S = {l.split('\t')[0]: l.rstrip('\n').split('\t')[1:] for l in open(at(A.sim.replace('.json', '.tsv')))}; head = next(iter(S.values()))
new = [(t, o, *map(int, c.split('/'))) for t, r in S.items() if t in T for o, c in zip(head, r) if o in F and '/' in c]
names = sorted({c[0] for c in cells + new} | {c[1] for c in cells + new}); ix = {n: i for i, n in enumerate(names)}
X = np.zeros((len(cells + new), len(names)))
for r, (a, b, *_) in enumerate(cells + new): X[r, ix[a]], X[r, ix[b]] = 1, -1
won, n = (np.array([c[k] for c in cells + new], float) for k in (2, 3)); g = np.zeros(len(names))
for _ in range(40):
    p = sig(X @ g); g += np.linalg.solve(X.T @ (X * (n * p * (1 - p))[:, None]) + 4 * np.eye(len(names)), X.T @ (won - n * p) - 4 * g)
p = sig(X @ g); info = n * p * (1 - p); left = (won - n * p) / (info + 1 / TAU2)   # one shrunken step from the general level
rest = {(c[0], c[1]): x for c, x in zip(cells + new, left)}

use = collections.Counter()
for i, x in zip(ids, w):
    for s, _ in F[i]: use[s] += x
out = {}
for t, team in T.items():
    z = m.logit([(0, 0, (-1, team), (-2, F[i]), 0) for i in ids]); s = np.array([COEF * rest.get((t, i), 0) for i in ids])
    P = sig(z + s); vs = {o: sum(m.weight('versus', a, o) if a < o else -m.weight('versus', o, a) for a, _ in team if a != o) for o in use}
    th = sorted((o for o in use if use[o] >= .05), key=lambda o: vs[o])
    out[t] = {'six': sorted(s for s, _ in team), 'people': round(100 * float(sig(z) @ w), 1), 'both': round(100 * float(P @ w), 1),
              'per': [{'id': i, 'share': round(100 * float(x), 1), 'people': round(100 * float(sig(a)), 1), 'both': round(100 * float(b), 1)} for i, x, a, b in zip(ids, w, z, P)],
              'watch': [[o, round(25 * vs[o], 1), round(100 * use[o])] for o in th[:4]], 'easy': [[o, round(25 * vs[o], 1), round(100 * use[o])] for o in th[::-1][:4]]}
show = lambda i: ' / '.join(s for s, _ in F[i])
md = ['# Matchups of our best tournament teams\n\nMade by `scripts/match-prep.py`: real matches between people, plus what the simulator knows about each matchup. Win rates at equal skill against `' + A.field + '`. Pokemon figures are points of win rate that a Pokemon of theirs costs or gives this team, beyond how good it is against everyone. The teams m01 to m08 were chosen by the same matches, so theirs are about 4 points too high.']
for t, r in sorted(out.items(), key=lambda x: -x[1]['both']):
    q = sorted(r['per'], key=lambda x: x['both'])
    md += [f"\n## {t}: {r['both']}%\n", 'Look out for: ' + ', '.join(f'{o} ({v:+.1f})' for o, v, _ in r['watch']) + '. Good against: ' + ', '.join(f'{o} ({v:+.1f})' for o, v, _ in r['easy']) + '.\n', '| Opponent | Share | Win rate | People only |', '|---|---|---|---|']
    md += [f"| {show(x['id'])} | {x['share']} | {x['both']:.0f} | {x['people']:.0f} |" for x in q[:6]] + ['| ... | | | |'] + [f"| {show(x['id'])} | {x['share']} | {x['both']:.0f} | {x['people']:.0f} |" for x in q[-4:]]
open(at(A.out + '.md'), 'w').write('\n'.join(md) + '\n'); json.dump({'opponents': {i: F[i] for i in ids}, 'teams': out}, open(at(A.out + '.json'), 'w'), indent=0)
print('\n'.join(md))
