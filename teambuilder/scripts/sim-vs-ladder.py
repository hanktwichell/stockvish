#!/usr/bin/env python3
"""Does a simulator setting predict our ladder results? Scores engine-rate.mjs runs over the ladder field against ladder games.

Usage: python3 -I scripts/sim-vs-ladder.py LABEL=run.tsv[,run2.tsv] [LABEL=...] [--games ../ladder/games.json]
           [--since 2026-12-22T08:32] [--field meta/ladder-field]

Each run is the matrix engine-rate.mjs writes (rows = teams named as in TEAMS below, columns = the field's lists).
Two tests per run:
  - teams: correlation of the share-weighted win rate with the ladder performance rating (greedy pilot only);
  - matchups: does a team doing better against one list than its own level and the list's level suggest win more of
    the real games against it? A logistic regression of every ladder game on that surprise (in logits), with the
    rating gap as an offset and a (lightly shrunk) effect for every team and every opponent. 1 would be perfect,
    0 useless; noise in the run pulls it down, so compare runs with the same number of games.
Use one engine version's games, or versions that play alike: v1.3 did much worse than v1.3.1 against some opponents.
"""
import argparse, collections, csv, glob, json, math, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ap = argparse.ArgumentParser()
ap.add_argument('runs', nargs='+')
ap.add_argument('--games', default=os.path.join(ROOT, '..', 'ladder', 'games.json'))
ap.add_argument('--since', default='2026-12-22T08:32')
ap.add_argument('--field', default='meta/ladder-field')
args = ap.parse_args()

# run name -> how the ladder's team name starts
TEAMS = {'snow': 'Recommended S', 'team-a': 'Team A (', 'team-a-volcarona': 'Team A-Volc', 'team-b': 'Team B',
         'gardevoir': 'Mega Gardevoir', 'sand': 'Mega Tyranitar', 'raichu-staraptor': 'Mega Raichu-Y + Mega Star',
         'salamence-kingambit': 'Mega Salamence + King', 'raichu-salamence': 'Mega Raichu-Y + Mega Sal',
         'froslass-veil': 'Mega Froslass + Regi', 'floette-kingambit': 'Mega Floette Goodstuff (K',
         'garchomp-z': 'Mega Floette + Mega G', 'perish': 'Mega Gengar', 'froslass-staraptor': 'Mega Froslass + Mega Star'}
base = lambda n: re.sub(r'-(Mega.*|Eternal|F|M)$', '', n.strip())
six = lambda names: tuple(sorted(map(base, names)))
logit = lambda p: math.log(p / (1 - p))
clamp = lambda p, lo=.02: min(max(p, lo), 1 - lo)

raw = json.load(open(args.games))
raw = raw if isinstance(raw, list) else raw['games']
field = os.path.join(ROOT, args.field)
lists = {six(open(f).readline().split(':', 1)[1].split('/')): os.path.basename(f)[:-4] for f in glob.glob(os.path.join(field, '*.txt'))}
share = json.load(open(os.path.join(field, 'weights.json')))['weights']
greedy, games = collections.defaultdict(list), []
for x in raw:
    if x['date'] < args.since or not x['oppRating']: continue
    t = next((k for k, p in TEAMS.items() if x['team'].startswith(p)), None)
    if not t: continue
    won = float(x['result'] == 'win')
    if x['arm'] == 'greedy': greedy[t].append((x['oppRating'], won))
    l = lists.get(six(x['oppTeam']))
    if l and x.get('rating'): games.append((t, l, won, 1 / (1 + 10 ** ((x['oppRating'] - x['rating']) / 400))))

def performance(v):
    """The rating at which the expected wins against the opponents met equal the wins."""
    lo, hi = 800, 2600
    for _ in range(50):
        mid = (lo + hi) / 2
        if sum(1 / (1 + 10 ** ((r - mid) / 400)) for r, _ in v) < sum(w for _, w in v): lo = mid
        else: hi = mid
    return lo

def corr(x, y):
    mx, my = sum(x) / len(x), sum(y) / len(y)
    return sum((a - mx) * (b - my) for a, b in zip(x, y)) / math.sqrt(sum((a - mx) ** 2 for a in x) * sum((b - my) ** 2 for b in y))

def fit(X, ridge):
    """Logistic regression with the rating expectation as offset; returns coefficients and standard errors."""
    k = len(X[0]); w = [0.] * k
    for _ in range(12):
        g = [-ridge[i] * w[i] for i in range(k)]
        H = [[ridge[i] * (i == j) for j in range(k)] for i in range(k)]
        for xi, (_, _, y, e) in zip(X, games):
            nz = [i for i in range(k) if xi[i]]
            m = 1 / (1 + math.exp(-logit(clamp(e)) - sum(w[i] * xi[i] for i in nz)))
            for i in nz:
                g[i] += (y - m) * xi[i]
                for j in nz: H[i][j] += m * (1 - m) * xi[i] * xi[j]
        A = [h + [g[i]] + [1. * (i == j) for j in range(k)] for i, h in enumerate(H)]
        for i in range(k):
            A[i] = [z / A[i][i] for z in A[i]]
            for j in range(k):
                if j != i and A[j][i]: c = A[j][i]; A[j] = [u - c * z for u, z in zip(A[j], A[i])]
        w = [u + A[i][k] for i, u in enumerate(w)]
    return w, [math.sqrt(A[i][k + 1 + i]) for i in range(k)]

print(f'{len(games)} ladder games against the field; {len(greedy)} teams with a greedy-pilot rating\n')
print('| Simulator setting | Games per team | Teams: correlation with ladder rating | Matchups: coefficient | z |\n|---|---|---|---|---|')
for run in args.runs:
    label, files = run.split('=', 1)
    c = collections.defaultdict(lambda: [0, 0])
    for f in files.split(','):
        for r in csv.DictReader(open(f), delimiter='\t'):
            if r['team'] in TEAMS:
                for l, v in r.items():
                    if l != 'team': a, n = map(int, v.split('/')); c[r['team'], l][0] += a; c[r['team'], l][1] += n
    T, L = [t for t in TEAMS if greedy[t] and any(c[t, l][1] for l in share)], list(share)
    level = {t: sum(c[t, l][0] for l in L) / sum(c[t, l][1] for l in L) for t in T}
    hard = {l: (sum(c[t, l][0] for t in T) + 1) / (sum(c[t, l][1] for t in T) + 2) for l in L}
    mean = sum(level.values()) / len(T)
    surprise = {}
    for t in T:
        for l in L:
            b = logit(clamp(hard[l], .03)) + logit(level[t]) - logit(mean); p = 1 / (1 + math.exp(-b)); a, n = c[t, l]
            surprise[t, l] = logit(clamp((a + 4 * p) / (n + 4))) - b
    if set(T) != set(TEAMS): raise SystemExit(f'{label}: missing teams {sorted(set(TEAMS) - set(T))}')
    met = {t: sum(share[l] * c[t, l][0] / c[t, l][1] for l in L if c[t, l][1]) / sum(share[l] for l in L if c[t, l][1]) for t in T}
    r = corr([met[t] for t in T], [performance(greedy[t]) for t in T])
    w, s = fit([[surprise[t, l]] + [1. * (t == u) for u in T] + [1. * (l == u) for u in L] for t, l, _, _ in games], [1e-6] + [1.] * (len(T) + len(L)))
    print(f'| {label} | {round(sum(n for _, n in c.values()) / len(T))} | {r:.2f} | {w[0]:.2f} ± {s[0]:.2f} | {w[0] / s[0]:.1f} |', flush=True)
