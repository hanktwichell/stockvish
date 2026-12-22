#!/usr/bin/env python3
"""Rate Pokemon, and teams of them, by real tournament records.

Every team in meta/events with a win-loss record counts. The model is a ridge
logistic regression: a team's chance to win a match depends on the event and
on the sum of its six Pokemon's ratings (log odds). Reg M-D ratings start from
the Reg M-C ones. Sets, spreads, pairs and the player are not in it, so a
rating says who has been winning with a Pokemon, not why.

  python3 -I scripts/record-rating.py [--teams a.txt b.txt ...] [--out results/records]

Writes <out>/ratings.json (read by scripts/forge.mjs --records) and
<out>/README.md. Needs numpy. Takes a few seconds.
"""
import argparse, bisect, collections, glob, json, os, re
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--teams', nargs='*', default=[])
ap.add_argument('--out', default=os.path.join(ROOT, 'results/records'))
ap.add_argument('--regulation', default='M-D')
ap.add_argument('--start', default='M-C', help='regulation the ratings start from')
ap.add_argument('--ridge', type=float, default=100)
ap.add_argument('--min', type=int, default=5, help='least teams a Pokemon needs')
A = ap.parse_args()


def base(name):
    """One name for a Pokemon whatever its sex, cosmetic form or Mega form."""
    name = re.sub(r'\s*\([MF]\)$', '', name.strip())
    for whole in ('Floette', 'Basculegion', 'Indeedee'):
        if name.startswith(whole):
            return whole
    return re.sub(r'-Mega.*$', '', name)


def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'meta/events/*.json'))):
        d = json.load(open(f))
        for t in d['teams']:
            m = re.match(r'(\d+)-(\d+)', str(t.get('record') or ''))
            if m and t.get('pokemon') and int(m[1]) + int(m[2]):
                rows.append((os.path.basename(f), d['regulation'], frozenset(map(base, t['pokemon'])), int(m[1]), int(m[2])))
    return rows


def fit(rows, start=None):
    count = collections.Counter(p for r in rows for p in r[2])
    mons = [p for p, c in count.items() if c >= A.min]
    ix = {p: i for i, p in enumerate(mons)}
    events = {e: i + len(mons) for i, e in enumerate(sorted({r[0] for r in rows}))}
    X = np.zeros((len(rows), len(mons) + len(events)))
    for i, r in enumerate(rows):
        X[i, [ix[p] for p in r[2] if p in ix] + [events[r[0]]]] = 1
    w = np.array([r[3] for r in rows], float)
    n = w + np.array([r[4] for r in rows])
    ridge = np.full(X.shape[1], 1e-3)
    ridge[:len(mons)] = A.ridge
    mean = np.zeros(X.shape[1])
    for p in mons:
        mean[ix[p]] = (start or {}).get(p, 0)
    b = mean.copy()
    for _ in range(50):
        q = 1 / (1 + np.exp(-X @ b))
        H = (X.T * (n * q * (1 - q))) @ X + np.diag(ridge)
        step = np.linalg.solve(H, X.T @ (w - n * q) - ridge * (b - mean))
        b += step
        if abs(step).max() < 1e-9:
            break
    return {p: b[i] for p, i in ix.items()}, ix, np.linalg.inv(H), count


def gain(rows, b):
    """Log-likelihood gained on `rows` over each event's average win rate."""
    total = 0
    for e in {r[0] for r in rows}:
        q = [r for r in rows if r[0] == e]
        w = np.array([r[3] for r in q], float)
        n = w + np.array([r[4] for r in q])

        def best(o):
            a = 0.0
            for _ in range(50):
                p = 1 / (1 + np.exp(-(a + o)))
                a += (w - n * p).sum() / (n * p * (1 - p)).sum()
            p = 1 / (1 + np.exp(-(a + o)))
            return (w * np.log(p) + (n - w) * np.log(1 - p)).sum()
        total += best(np.array([sum(b.get(p, 0) for p in r[2]) for r in q])) - best(np.zeros(len(q)))
    return total


rows = load()
now = [r for r in rows if r[1] == A.regulation]
before = [r for r in rows if r[1] == A.start]
start = fit(before)[0] if before else {}
fold = np.random.default_rng(1).integers(0, 5, len(now))
heldout = sum(gain([r for r, f in zip(now, fold) if f == k], fit([r for r, f in zip(now, fold) if f != k], start)[0]) for k in range(5))
b, ix, cov, count = fit(now, start)
field = sorted(sum(b.get(p, 0) for p in r[2]) for r in now)


def rate(file):
    mons = [base(l.split(' @ ')[0]) for l in open(file, encoding='utf8') if ' @ ' in l and not l.startswith('#')]
    v = np.zeros(len(cov))
    for p in mons:
        if p in ix:
            v[ix[p]] = 1
    s = sum(b.get(p, 0) for p in mons)
    return s, (v @ cov @ v) ** .5, 100 * bisect.bisect(field, s) / len(field), [p for p in mons if p not in ix]


files = A.teams or sorted(glob.glob(os.path.join(ROOT, 'teams/*.txt')))
teams = sorted(((*rate(f), os.path.basename(f)[:-4]) for f in files), key=lambda t: -t[0])
os.makedirs(A.out, exist_ok=True)
json.dump({'regulation': A.regulation, 'teams': len(now), 'heldOutGain': round(heldout, 1),
           'ratings': {p: {'rating': round(v, 3), 'se': round(cov[ix[p], ix[p]] ** .5, 3), 'teams': count[p]} for p, v in sorted(b.items(), key=lambda x: -x[1])}},
          open(os.path.join(A.out, 'ratings.json'), 'w'), indent=1)
md = [f'# Ratings from tournament records, Reg {A.regulation}', '',
      f'Made by `scripts/record-rating.py` from {len(now)} team records in `meta/events` ({sum(r[3] + r[4] for r in now)} match results, each match counted once per player), starting from the Reg {A.start} ratings ({len(before)} records). '
      f'On players left out of the fit, the ratings predict records better than each event\'s average by {heldout:.1f} in log-likelihood (5 folds).', '',
      '**What it is good for:** a check that does not come from any simulator. It sees only the six Pokemon, not sets, spreads, how they fit together or who played them.', '',
      '## Teams', '', 'Rating: the sum of the six, in log odds. Percentile: against the real teams in these events.', '',
      '| Team | Rating | ± | Percentile | Not rated |', '|---|---|---|---|---|',
      *[f'| {n} | {s:+.2f} | {e:.2f} | {p:.0f} | {", ".join(m)} |' for s, e, p, m, n in teams], '',
      '## Pokemon on 30 or more teams', '', '| Pokemon | Rating | ± | Teams |', '|---|---|---|---|',
      *[f'| {p} | {v:+.2f} | {cov[ix[p], ix[p]] ** .5:.2f} | {count[p]} |' for p, v in sorted(b.items(), key=lambda x: -x[1]) if count[p] >= 30], '']
open(os.path.join(A.out, 'README.md'), 'w', encoding='utf8').write('\n'.join(md))
print('\n'.join(md[:30 + len(teams)][:12 + len(teams)]))
