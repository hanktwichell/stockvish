#!/usr/bin/env python3
"""The best set (nature and moves) for each Pokemon with its item, from real matches between people.

  python3 scripts/match-sets.py --check                         does it hold up on events it has not seen?
  python3 scripts/match-sets.py --out results/matches/sets      every Pokemon with its item brought 40 times or more

The most used set stays unless another is better by more than one standard error (match_model.py, best_set). The gain is
in points of win rate against an even opponent."""
import argparse, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

ap = argparse.ArgumentParser()
ap.add_argument('--check', action='store_true'); ap.add_argument('--out'); ap.add_argument('--boot', type=int, default=12); ap.add_argument('--min', type=int, default=40)
A = ap.parse_args()
MODEL = ('skill', 'mon', 'held', 'duo', 'versus', 'move', 'nature')
R = mm.load(sets=True)


def pick(rows, boot):
    full = mm.Model(MODEL).fit(rows); M = [full] + [full.refit(c) for c in mm.resamples(rows, boot, 5)]
    return full, {k: (*mm.best_set(M, s), sum(s.values()), s) for k, s in mm.common_sets(rows).items() if sum(s.values()) >= A.min}


if A.check:
    ev = sorted({r[0] for r in R}); random.Random(5).shuffle(ev); side = {e: i % 2 for i, e in enumerate(ev)}
    print('| Chosen with | Pokemon | Sets changed | Own gain | Gain by the other half | Better |\n|---|---|---|---|---|---|')
    H = [pick([r for r in R if side[r[0]] == k], A.boot) for k in (0, 1)]
    for k in (0, 1):
        m, ch = H[1 - k][0], [v for v in H[k][1].values() if v[0] != v[1]]
        val = lambda x: m.weight('nature', x[0], x[3]) + sum(m.weight('move', x[0], y) for y in x[4])
        g = 25 * np.array([val(b) - val(t) for b, t, *_ in ch])
        print(f'| half {k + 1} | {len(H[k][1])} | {len(ch)} | {25 * np.mean([v[2] for v in ch]):+.1f} | {g.mean():+.2f} ± {g.std() / len(g) ** .5:.2f} | {(g > 0).sum()} of {len(g)} |')
    sys.exit()
_, P = pick(R, A.boot)
out = [f'# Best sets by real matches\n\nMade by `scripts/match-sets.py`. Only Pokemon whose most used set was beaten; {len(P)} were looked at.\n', '| Pokemon | Item | Most used | Better | Gain |', '|---|---|---|---|---|']
for (s, i), (b, t, g, n, c) in sorted(P.items(), key=lambda x: -x[1][3]):
    if b != t: out.append(f"| {s} | {i} | {t[3]}: {', '.join(t[4])} ({c[t]} of {n}) | {b[3]}: {', '.join(b[4])} ({c[b]}) | {25 * g:+.1f} |")
print('\n'.join(out))
if A.out:
    open(A.out + '.md', 'w').write('\n'.join(out) + '\n')
    json.dump([{'set': list(b), 'gain': round(25 * g, 2)} for b, t, g, n, c in P.values()], open(A.out + '.json', 'w'), indent=0)
