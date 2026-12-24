#!/usr/bin/env python3
"""What beats a group of Pokemon that many teams share? From real matches between people.

  python3 scripts/match-core.py [--core "Salamence @ Salamencite,Kingambit,Basculegion,Sneasler"] [--since 2026-12-20] [--out results/matches/core.md]

Prints how often teams with the core are brought and how they do, which Pokemon (with their item) have the best records
against them, and three ratings by the match model (match_model.py) at equal skill for our teams and the most played real
ones: against lists with the core, and against the top 8 of the events since `--since`. Raw records include how good the
players were; the ratings don't. A few minutes on one core."""
import argparse, collections, glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

ap = argparse.ArgumentParser()
ap.add_argument('--core', default='Salamence @ Salamencite,Kingambit,Basculegion,Sneasler'); ap.add_argument('--since', default='2026-12-20')
ap.add_argument('--min', type=int, default=40, help='matches a Pokemon needs to be listed'); ap.add_argument('--out')
A = ap.parse_args()
R = mm.load(); m = mm.Model(('skill', 'mon', 'held', 'duo', 'versus')).fit(R)
core = [tuple(y.strip() for y in x.split('@')) for x in A.core.split(',')]
has = lambda t: all((c in t) if len(c) == 2 else any(s == c[0] for s, _ in t) for c in core)
six = lambda t: ', '.join(f'{s} ({i})' for s, i in sorted(t))
out = [f'# What beats {A.core}?', '', f'Made by `scripts/match-core.py` from {len(R)} real matches.', '']

used, entries = collections.Counter(), collections.Counter()
for e, d, p, t in {(r[0], r[1][:10], r[k][0], tuple(r[k][1])) for r in R for k in (2, 3)}: entries[d] += 1; used[d] += has(t)
days = sorted(entries); out += ['| Days | Teams | With the core |', '|---|---|---|']
for i in range(0, len(days), 4):
    ds = days[i:i + 4]; n, u = sum(entries[d] for d in ds), sum(used[d] for d in ds)
    out.append(f'| {ds[0]} to {ds[-1]} | {n} | {u} ({100 * u / n:.1f}%) |')

rec, w, n = collections.Counter(), 0, 0
for r in R:
    a, b = has(r[2][1]), has(r[3][1])
    if a == b: continue
    won = (r[4] == 1) == a; n += 1; w += won
    for x in (r[3][1] if a else r[2][1]): rec[x, won] += 1
out += ['', f'Teams with it won {w} of {n} matches against teams without it ({100 * w / n:.1f}%).', '', f'| Against it (at least {A.min} matches) | Won | Lost | |', '|---|---|---|---|']
L = [(rec[x, False], rec[x, True], x) for x in {x for x, _ in rec} if rec[x, False] + rec[x, True] >= A.min]
out += [f'| {s} ({i}) | {a} | {b} | {100 * a / (a + b):.0f}% |' for a, b, (s, i) in sorted(L, key=lambda t: -t[0] / (t[0] + t[1]))[:12]]

recent = [[(s['species'], s['item']) for s in t['sets']] for f in glob.glob(os.path.join(mm.ROOT, 'meta/events-sets/*.json')) if os.path.basename(f)[:10] >= A.since for t in json.load(open(f))['teams']]
lists = sorted({tuple(sorted(r[k][1])) for r in R for k in (2, 3) if has(r[k][1])}); np.random.default_rng(1).shuffle(lists); lists = [[tuple(x) for x in t] for t in lists[:60]]
rate = lambda t, field: 100 * float(np.mean(1 / (1 + np.exp(-m.logit([(0, 0, (-1, list(t)), (-2, f), 0) for f in field])))))
out += ['', f'By the model, an average list with the core wins {np.mean([rate(t, recent) for t in lists]):.1f}% against the {len(recent)} top-8 lists of the events since {A.since}, at equal skill.', '', f'| Our team | Against the core ({len(lists)} lists) | Against the recent top 8 |', '|---|---|---|']
T = {r['team']: [(x['species'], x['item']) for x in r['members']] for r in json.load(open(os.path.join(mm.ROOT, 'site/ladder.json')))['rows']}
for f in sorted(glob.glob(os.path.join(mm.ROOT, 'meta/match-teams/*.txt'))): T[os.path.basename(f)[:-4] + ' (match-built)'] = mm.paste(f)
S = {k: (rate(t, lists), rate(t, recent)) for k, t in T.items()}
out += [f'| {k} | {a:.1f} | {b:.1f} |' for k, (a, b) in sorted(S.items(), key=lambda t: -t[1][1])]
out += ['', '| Real teams (6 or more matches) best against the core | Against the core | Against the recent top 8 | Matches |', '|---|---|---|---|']
cnt = collections.Counter(tuple(sorted(r[k][1])) for r in R for k in (2, 3)); seen = []
for a, t in sorted(((rate(t, lists), t) for t, c in cnt.items() if c >= 6), reverse=True):
    s = {x for x, _ in t}
    if any(len(s & u) > 4 for u in seen): continue
    seen.append(s); out.append(f'| {six(t)} | {a:.1f} | {rate(t, recent):.1f} | {cnt[t]} |')
    if len(seen) == 10: break
print('\n'.join(out))
if A.out: open(A.out, 'w').write('\n'.join(out) + '\n')
