#!/usr/bin/env python3
"""Ladder strength of every engine and team, allowing for who each of them met.

  git show origin/main:ladder/games.json > /tmp/games.json
  OMP_NUM_THREADS=1 python3 tools/ladder_fit.py /tmp/games.json [--days 1] [--least 40] [--top 20] [--cmp 'A|B']...

One logistic fit over all games: a strength for each version with a team, and for the opponent its rating (with a slope of
its own), an offset for who it is, one for who it is that day (or --days days), and one for the day itself, as the
ladder's ratings drift. The offsets are drawn toward 0 by priors. The performance rating takes an opponent's rating at its word; the regulars are met tens of times each
and many aren't as strong as rated, so two arms that met different ones can't be compared by it.
Read differences between arms (--cmp, each side "version/part of the team's name"), not the levels: 1800 is only where the scale starts.
"""
import argparse, collections, datetime, json, math
import numpy as np

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('games'); ap.add_argument('--days', type=float, default=1); ap.add_argument('--least', type=int, default=40)
ap.add_argument('--top', type=int, default=20); ap.add_argument('--cmp', action='append', default=[])
opt = ap.parse_args()
SCALE = 400 / math.log(10)

games = [g for g in json.load(open(opt.games))['games'] if g['result'] in ('win', 'loss') and g.get('oppRating')]
day = [datetime.datetime.fromisoformat(g['date'].replace('Z', '+00:00')).timestamp() / 86400 for g in games]
arms = [(g['version'], g.get('team') or '?') for g in games]


def number(keys):
    ids = {}
    return np.array([ids.setdefault(k, len(ids)) for k in keys]), ids


y = np.array([g['result'] == 'win' for g in games], float)
rating = np.array([(g['oppRating'] - 1800) / SCALE for g in games])
arm, arm_ids = number(arms)
# (column of each game, its sign, prior's standard deviation) for each kind of effect
kinds = [(arm, 1, 3.0), (number([g['opp'] for g in games])[0], -1, 0.35),
         (number([(g['opp'], int(d / opt.days)) for g, d in zip(games, day)])[0], -1, 0.35),
         (number([int(d) for d in day])[0], -1, 0.5)]
cols, prior, at = [], [1 / 0.2 ** 2], 1   # column 0: the rating's slope, near 1 unless the games say otherwise
for ix, sign, sd in kinds:
    size = ix.max() + 1
    cols.append((ix + at, sign)); prior += [1 / sd ** 2] * size; at += size
prior = np.array(prior)
X = np.zeros((len(games), at), np.float32)
X[:, 0] = -rating
for ix, sign in cols:
    X[np.arange(len(games)), ix] = sign
mean = np.zeros(at); mean[0] = 1
fit = lambda x: float((y * (z := X @ x) - np.logaddexp(0, z)).sum() - 0.5 * (prior * (x - mean) ** 2).sum())

x = mean.copy()
for _ in range(60):
    p = 1 / (1 + np.exp(-(X @ x)))
    grad = X.T @ (y - p) - prior * (x - mean)
    hess = (X.T @ (X * (p * (1 - p))[:, None].astype(np.float32))).astype(float) + np.diag(prior)
    d, step, now = np.linalg.solve(hess, grad), 1.0, fit(x)
    while fit(x + step * d) < now and step > 1e-6:
        step /= 2
    x += step * d
    if abs(step * d).max() < 1e-5:
        break
else:
    raise SystemExit('the fit did not settle')
cov = np.linalg.inv(hess)
first = cols[0][0].min()
place = {k: first + i for k, i in arm_ids.items()}
won, played = collections.Counter(), collections.Counter(arms)
for a, w in zip(arms, y):
    won[a] += int(w)
print(f'{len(games)} games; a point of the opponent\'s rating counts {x[0]:.2f}')
best = sorted((k for k in place if played[k] >= opt.least), key=lambda k: -x[place[k]])
for k in best[:opt.top]:
    print(f'{k[0]:15} {k[1][:60]:60} {won[k]:4}-{played[k] - won[k]:<4} {1800 + SCALE * x[place[k]]:.0f} ±{1.96 * SCALE * math.sqrt(cov[place[k], place[k]]):.0f}')
for c in opt.cmp:
    sides = [next((k for k in best if k[0] == s.split('/')[0] and s.split('/', 1)[1] in k[1]), None) for s in c.split('|')]
    if None in sides:
        print('not found:', c); continue
    i, j = (place[k] for k in sides)
    print(f'{sides[0][0]} {sides[0][1][:40]} - {sides[1][0]} {sides[1][1][:40]}: {SCALE * (x[i] - x[j]):+.0f} ±{1.96 * SCALE * math.sqrt(cov[i, i] + cov[j, j] - 2 * cov[i, j]):.0f}')
