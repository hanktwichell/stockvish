#!/usr/bin/env python3
"""Builds teams from real matches between people: takes the teams people brought that the model of those matches
(match_model.py) expects to win most against the tournament field, and makes the swaps it likes best.

  python3 scripts/match-search.py --check                      is this worth anything? (see below)
  python3 scripts/match-search.py --out meta/match-teams [--top 12] [--swaps 2] [--from TEAM.txt|DIR]

The score is cautious: the expected win rate minus `--caution` times its spread over refits on resampled events. A
Pokemon with its item must have been brought at least `--min-set` times and every pair of Pokemon at least `--min-duo`
times, so nothing rests on a few games.

`--check` splits the events in two halves, builds with one and rates the result with the other, which the search never
saw. `--check later` builds with the earlier events and rates with the later ones. That rating is the honest one; the search's own is always too high."""
import argparse, collections, glob, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

ap = argparse.ArgumentParser()
ap.add_argument('--out'); ap.add_argument('--top', type=int, default=12); ap.add_argument('--boot', type=int, default=24)
ap.add_argument('--caution', type=float, default=1.0); ap.add_argument('--min-set', type=int, default=40); ap.add_argument('--min-duo', type=int, default=15)
ap.add_argument('--swaps', type=int, default=2); ap.add_argument('--field', default=os.path.join(mm.ROOT, 'meta/tour-field'))
ap.add_argument('--from', dest='src'); ap.add_argument('--check', nargs='?', const='halves', choices=('halves', 'later'))
A = ap.parse_args()
SEEDS = {'Grassy Seed': {'Rillaboom'}, 'Psychic Seed': {'Indeedee', 'Indeedee-F'}, 'Electric Seed': {'Raichu'}}   # an item the model can't tell is useless alone
MODEL = ('skill', 'mon', 'held', 'duo', 'versus')
W = json.load(open(os.path.join(A.field, 'weights.json')))['weights']
FIELD = [mm.paste(os.path.join(A.field, i + '.txt')) for i in W]
w = np.array(list(W.values())); w = w / w.sum()
MEGA = lambda item: item.rstrip(' XYZ').endswith('ite') and item != 'Eviolite'


def resample(rows, n, seed):
    by = {}
    for r in rows: by.setdefault(r[0], []).append(r)
    rng = random.Random(seed)
    return [[r for e in rng.choices(list(by), k=len(by)) for r in by[e]] for _ in range(n)]


class Search:
    """The model's weights as tables, so a team's expected win rate in every refit is a few lookups."""
    def __init__(self, rows, boot, seed):
        seen, duo = collections.Counter(), collections.Counter()
        for t in {(r[k][0], r[0], tuple(r[k][1])) for r in rows for k in (2, 3)}:
            seen.update(t[2]); s = sorted(x for x, _ in t[2])
            duo.update((a, b) for i, a in enumerate(s) for b in s[i + 1:])
        self.C = [c for c, n in seen.items() if n >= A.min_set]
        self.sp = sorted({s for s, _ in self.C}); ix = {s: i for i, s in enumerate(self.sp)}
        self.s = np.array([ix[s] for s, _ in self.C]); items = sorted({i for _, i in self.C})
        self.it = np.array([items.index(i) for _, i in self.C]); self.mega = np.array([MEGA(i) for _, i in self.C])
        n = len(self.sp)
        self.ok = np.array([[a != b and duo[min(a, b), max(a, b)] >= A.min_duo for b in self.sp] for a in self.sp])
        M = [mm.Model(MODEL).fit(r) for r in [rows] + resample(rows, boot, seed)]
        self.solo = np.array([[m.weight('mon', s) + m.weight('held', s, i) for s, i in self.C] for m in M])
        self.duo = np.array([[[m.weight('duo', min(a, b), max(a, b)) if a != b else 0 for b in self.sp] for a in self.sp] for m in M])
        vs = lambda m, a, b: 0 if a == b else m.weight('versus', a, b) if a < b else -m.weight('versus', b, a)
        self.vs = np.array([[[sum(vs(m, a, b) for b, _ in f) for f in FIELD] for a in self.sp] for m in M])
        self.foe = np.array([[sum(m.weight('mon', s) + m.weight('held', s, i) for s, i in f) + sum(m.weight('duo', *sorted((f[i][0], f[j][0]))) for i in range(6) for j in range(i)) for f in FIELD] for m in M])

    def rate(self, z):
        """z: refits x teams x field -> (cautious score, expected win rate, its spread), one per team"""
        p = (1 / (1 + np.exp(-z))) @ w; sd = p[1:].std(0) if len(p) > 1 else 0 * p[0]
        return p[0] - A.caution * sd, p[0], sd

    def swaps(self, T, k):
        """Scores of the team with its k-th member replaced by every candidate; illegal ones get -1."""
        R = [c for i, c in enumerate(T) if i != k]; S = self.s[R]
        ok = self.ok[self.s][:, S].all(1) & ~np.isin(self.it, self.it[R])
        ok &= ~(self.mega & (self.mega[R].sum() >= 2))
        for item, setters in SEEDS.items():
            if not setters & {self.C[c][0] for c in R}:
                sets_it = np.array([s in setters for s, _ in self.C]); holds = np.array([i == item for _, i in self.C])
                ok &= sets_it if any(self.C[c][1] == item for c in R) else ~holds
        base = self.solo[:, R].sum(1)[:, None] + self.vs[:, S].sum(1) - self.foe
        base = base + sum(self.duo[:, S[i], S[j]] for i in range(5) for j in range(i))[:, None]
        z = np.full((len(self.solo), len(self.C), len(FIELD)), -50.0); c = np.where(ok)[0]
        z[:, c] = base[:, None] + (self.solo[:, c] + self.duo[:, self.s[c]][:, :, S].sum(2))[:, :, None] + self.vs[:, self.s[c]]
        score, p, sd = self.rate(z); score = np.where(ok, score, -1)
        return score, p, sd

    def improve(self, team, n):
        """The team, then the team after each of up to n best single swaps: [(team, score, expected win rate, spread)]"""
        T = [self.C.index(x) for x in team]; score, p, sd = self.swaps(T, 0); out = [(T, score[T[0]], p[T[0]], sd[T[0]])]
        for _ in range(n):
            best = None
            for k in range(6):
                score, p, sd = self.swaps(T, k); c = int(np.argmax(score))
                if score[c] > out[-1][1] + 1e-9 and (not best or score[c] > best[1]): best = (T[:k] + [c] + T[k + 1:], score[c], p[c], sd[c])
            if not best: break
            out.append(best); T = best[0]
        return [([self.C[c] for c in T], *v) for T, *v in out]

    def best_real(self, rows, n):
        """The n best distinct teams people brought (legal under the limits above), each as [(team, score, ...)]"""
        have, real = set(self.C), sorted({tuple(sorted(r[j][1])) for r in rows for j in (2, 3)})
        L = [self.improve(t, 0)[0] for t in real if have.issuperset(t)]
        return distinct(sorted((t for t in L if t[1] > 0), key=lambda t: -t[1]), n)


def distinct(L, n, same=4):
    out = []
    for t in L:
        if all(len({s for s, _ in t[0]} & {s for s, _ in u[0]}) < same + 1 for u in out): out.append(t)
        if len(out) == n: break
    return out


def judge(m, team):
    return float((1 / (1 + np.exp(-m.logit([(0, 0, (-1, team), (-2, f), 0) for f in FIELD])))) @ w)


show = lambda t: ', '.join(f'{s} ({i})' if MEGA(i) else s for s, i in sorted(t, key=lambda x: (not MEGA(x[1]), x[0])))
R = mm.load()
if A.check:
    ev = sorted({r[0] for r in R}); random.Random(5).shuffle(ev)
    if A.check == 'later': ev = [e for _, e in sorted({(r[1], r[0]) for r in R})]
    side = {e: i % 2 if A.check == 'halves' else 2 * i // len(ev) for i, e in enumerate(ev)}
    H = [[r for r in R if side[r[0]] == k] for k in (0, 1)]
    if A.check == 'later': print(f'Built with the events up to {max(r[1] for r in H[0])[:10]}, rated by the ones after.\n')
    print(f'| Search on | Teams | Own rating | Rated by the other half | Change from the real team | Better |\n|---|---|---|---|---|---|')
    for k in (0, 1)[:1 if A.check == 'later' else 2]:
        S, m = Search(H[k], A.boot, 3), mm.Model(MODEL).fit(H[1 - k])
        real = sorted({tuple(sorted(r[j][1])) for r in H[k] for j in (2, 3)}); random.Random(1).shuffle(real)
        print(f'| {'half ' + str(k + 1) if A.check == 'halves' else 'earlier'}, {len(H[k])} matches | average real team | | {100 * np.mean([judge(m, list(t)) for t in real[:1500]]):.1f} | | |')
        runs = [S.improve(t[0], 5) for t in S.best_real(H[k], 25)]; was = np.array([judge(m, r[0][0]) for r in runs])
        for n in range(6):
            T = [r[min(n, len(r) - 1)] for r in runs]; now = np.array([judge(m, t[0]) for t in T]); d = 100 * (now - was)
            print(f'| | best {len(T)} real teams' + (f', {n} swap{"s" * (n > 1)}' if n else '') + f' | {100 * np.mean([t[2] for t in T]):.1f} | {100 * now.mean():.1f} | ' + (f'{d.mean():+.1f} ± {d.std() / len(d) ** .5:.1f} | {(d > 0).sum()} of {len(d)} |' if n else '| |'), flush=True)
    sys.exit()

S = Search(R, A.boot, 3)
starts = [t[0] for t in S.best_real(R, A.top)] if not A.src else [t for t in map(mm.paste, sorted(glob.glob(os.path.join(A.src, '*.txt'))) if os.path.isdir(A.src) else [A.src]) if set(t) <= set(S.C) or print('too rare to rate:', show(t), '\n')]
T = []
for t in starts:
    L = S.improve(t, A.swaps); T.append(L)
    for u, score, p, sd in L: print(f'{100 * p:.1f} ± {100 * sd:.1f}  {show(u)}' if score > 0 else f'(rare pairs)  {show(u)}')
    print()
if A.out:
    os.makedirs(A.out, exist_ok=True)
    json.dump([[{'team': t, 'wr': round(100 * float(p), 1), 'se': round(100 * float(sd), 1)} for t, _, p, sd in L] for L in T], open(os.path.join(A.out, 'search.json'), 'w'), indent=1)
