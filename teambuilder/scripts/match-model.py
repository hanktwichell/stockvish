#!/usr/bin/env python3
"""Rates teams from real matches between people: the expected win rate against the tournament field at equal skill.

  python3 scripts/match-model.py TEAM.txt|DIR|site/ladder.json ... [--field meta/tour-field] [--boot 40] [--out results/matches/teams]
  python3 scripts/match-model.py --test          cross-validation by event: what each part of the model adds
  python3 scripts/match-model.py --unseen ID,ID,...  predicts these events with all the others (put the newest here before
                                                 using them for anything: nothing in the model was chosen with them)

See scripts/match_model.py for the model. It knows species and held items (so which Mega), not moves or stat points. The
± is from refitting on resampled events. "Without its main player" leaves out whoever played teams like it most."""
import argparse, collections, glob, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

ap = argparse.ArgumentParser()
ap.add_argument('teams', nargs='*')
ap.add_argument('--field', default=os.path.join(mm.ROOT, 'meta/tour-field'))
ap.add_argument('--boot', type=int, default=40)
ap.add_argument('--out')
ap.add_argument('--test', action='store_true'); ap.add_argument('--unseen')
A = ap.parse_args()
MODEL = ('skill', 'mon', 'held', 'duo', 'versus')
R = mm.load()


if A.test:
    ev = sorted({r[0] for r in R}); random.Random(1).shuffle(ev); fold = {e: i % 4 for i, e in enumerate(ev)}
    ref = None
    print(f'{len(R)} matches, {len(ev)} events\n\n| Model | Log loss | Right | Gain on the row above, z |\n|---|---|---|---|')
    for blocks in ((), ('skill',), ('skill', 'mon'), ('skill', 'mon', 'versus'), MODEL):
        z, y = [], []
        for k in range(4):
            te = [r for r in R if fold[r[0]] == k]
            z.append(mm.Model(blocks).fit([r for r in R if fold[r[0]] != k]).logit(te) if blocks else np.zeros(len(te))); y += [r[4] for r in te]
        z, y = np.concatenate(z), np.array(y); l = np.logaddexp(0, z) - y * z
        g = '' if ref is None else f'{(ref - l).mean() / ((ref - l).std() / len(l) ** .5):.1f}'
        print(f"| {' + '.join(blocks) or 'coin flip'} | {l.mean():.4f} | {100 * ((z > 0) == (y > 0)).mean() if blocks else 50:.1f}% | {g} |"); ref = l
    sys.exit()

if A.unseen:
    ids = set(A.unseen.split(',')); tr, te = [r for r in R if r[0] not in ids], [r for r in R if r[0] in ids]
    y = np.array([r[4] for r in te]); ref = np.full(len(te), np.log(2))
    print(f'{len(te)} matches at {len({r[0] for r in te})} events, predicted from {len(tr)} at {len({r[0] for r in tr})} others\n\n| Model | Log loss | Right | Gain on the row above, z |\n|---|---|---|---|\n| coin flip | 0.6931 | 50.0% | |')
    for blocks in (('skill',), ('skill', 'mon'), ('skill', 'mon', 'versus'), MODEL):
        m = mm.Model(blocks).fit(tr); z = m.logit(te); l = np.logaddexp(0, z) - y * z
        print(f"| {' + '.join(blocks)} | {l.mean():.4f} | {100 * ((z > 0) == (y > 0)).mean():.1f}% | {(ref - l).mean() / ((ref - l).std() / len(l) ** .5):.1f} |"); ref = l
    # the teams alone, both players unknown: does the better team win as often as it says?
    z = m.logit([(r[0], r[1], (-1, r[2][1]), (-2, r[3][1]), 1.0) for r in te]); p = 1 / (1 + np.exp(-abs(z))); won = (z > 0) == (y > 0)
    print('\n| Edge of the better team | Matches | Should win | Won |\n|---|---|---|---|')
    for lo, hi in ((.5, .54), (.54, .575), (.575, .62), (.62, 1)):
        s = (p >= lo) & (p < hi)
        if s.sum(): print(f'| {100 * lo:.0f}% to {100 * hi:.0f}% | {s.sum()} | {100 * p[s].mean():.1f}% | {100 * won[s].mean():.1f} ± {100 * (won[s].mean() * (1 - won[s].mean()) / s.sum()) ** .5:.1f}% |')
    sys.exit()

files = [f for t in A.teams for f in (sorted(glob.glob(os.path.join(t, '*.txt'))) if os.path.isdir(t) else [t])]
teams = {}
for f in files:
    if f.endswith('.json'): teams.update({r['team']: [(m['species'], m['item']) for m in r['members']] for r in json.load(open(f))['rows']})
    else: teams[os.path.basename(f)[:-4]] = mm.paste(f)
W = json.load(open(os.path.join(A.field, 'weights.json')))['weights']
field = {i: mm.paste(os.path.join(A.field, i + '.txt')) for i in W}
w = np.array(list(W.values())); w = w / w.sum()


def table(m, names=None):
    return np.array([1 / (1 + np.exp(-m.logit([(0, 0, (-1, t), (-2, f), 0) for f in field.values()]))) for t in (teams[n] for n in names or teams)])


full = mm.Model(MODEL).fit(R)
P, B = table(full), [table(full.refit(c)) for c in mm.resamples(R, A.boot, 7)]
se = np.std([b @ w for b in B], axis=0) if B else np.zeros(len(teams))
known = {r[k][1][j][0] for r in R for k in (2, 3) for j in range(6)}


def without(name, i):
    """The rating when the player with the most matches on teams like this one (4 or more of its six) is left out."""
    six, n = {x for x, _ in teams[name]}, collections.Counter()
    for r in R:
        for k in (2, 3):
            if len(six & {x for x, _ in r[k][1]}) >= 4: n[r[k][0]] += 1
    if not n: return P[i] @ w
    who = n.most_common(1)[0][0]
    return table(full.refit([who not in (r[2][0], r[3][0]) for r in R]), [name])[0] @ w


drop = {n: without(n, i) for i, n in enumerate(teams)}
rows = sorted(zip(teams, P @ w, se, P), key=lambda t: -t[1])
ids = list(field)
md = ['| Team | Expected win rate | ± | Without its main player | Best matchups | Worst matchups |', '|---|---|---|---|---|---|']
for n, p, s, q in rows:
    o = np.argsort(q); miss = [x for x, _ in teams[n] if x not in known]
    md.append(f"| {n}{' (no data: ' + ', '.join(miss) + ')' if miss else ''} | {100 * p:.1f} | {100 * s:.1f} | {100 * drop[n]:.1f} | {', '.join(f'{ids[i]} {100 * q[i]:.0f}' for i in o[::-1][:2])} | {', '.join(f'{ids[i]} {100 * q[i]:.0f}' for i in o[:2])} |")
print('\n'.join(md))
if A.out:
    os.makedirs(os.path.dirname(A.out), exist_ok=True)
    open(A.out + '.md', 'w').write(f'# Our teams by real matches between people\n\nMade by `scripts/match-model.py` from {len(R)} matches at {len({r[0] for r in R})} events: expected win rate against `{os.path.relpath(A.field, mm.ROOT)}` at equal skill.\n\n' + '\n'.join(md) + '\n')
    json.dump({'matches': len(R), 'events': len({r[0] for r in R}), 'rows': [{'id': n, 'wr': round(100 * p, 1), 'se': round(100 * s, 1), 'without': round(100 * float(drop[n]), 1), 'per': {i: round(100 * x, 1) for i, x in zip(ids, q)}} for n, p, s, q in rows]}, open(A.out + '.json', 'w'), indent=1)
