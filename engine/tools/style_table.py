#!/usr/bin/env python3
"""The best play style for each of our teams, per version: from the ladder's games, and from the simulator.

    python3 -I tools/style_table.py LADDER_GAMES_DIR [--sim DIR] [--version V ...]

--version pilots+1.2 fits both versions' styles together (style = version/arm), so each team's twelve styles are
ranked in one table.

Ladder: each game is one of our teams played by one style (the game's `arm`: the heuristic pilots' styles under
version "pilots", the engine's under "1.2", the A/B arms under "1.1"). A team x style cell has a handful of games,
so the table fits one model to all of a version's games instead of reading each cell alone:

    logit P(win) = (our rating - theirs) * ln 10 / 400  +  team  +  style  +  team x style

with the rating difference as a fixed offset (the ladder pairs players by rating, so raw win rates mostly measure
where the account stood) and normal priors on the rest (sd 0.5, 0.5 and 0.3): a cell with few games stays close to
its team's and its style's averages. Each cell is shown as its win chance against an equal-rated opponent, with
its games; the best style per team is the cell with the highest estimate.

--sim DIR: teameval's results, one `STYLE.txt` per style (each team's score against held-out ladder teams played by
the sweep's opponent), printed as a second table with the best style per team.
"""
import glob
import json
import math
import os
import re
import sys
from collections import defaultdict

import numpy as np

PRIOR_SD = (0.5, 0.5, 0.3)


def fit(rows, teams, styles):
    """MAP of the additive logistic model; rows are (offset, team index, style index, won)."""
    nt, ns = len(teams), len(styles)
    k = nt + ns + nt * ns
    X = np.zeros((len(rows), k))
    off = np.zeros(len(rows))
    y = np.zeros(len(rows))
    for r, (o, t, s, w) in enumerate(rows):
        X[r, t] = 1
        X[r, nt + s] = 1
        X[r, nt + ns + t * ns + s] = 1
        off[r] = o
        y[r] = w
    prec = np.concatenate([np.full(nt, PRIOR_SD[0] ** -2), np.full(ns, PRIOR_SD[1] ** -2),
                           np.full(nt * ns, PRIOR_SD[2] ** -2)])
    beta = np.zeros(k)
    for _ in range(50):  # Newton
        p = 1 / (1 + np.exp(-(X @ beta + off)))
        g = X.T @ (y - p) - prec * beta
        H = (X.T * (p * (1 - p))) @ X + np.diag(prec)
        step = np.linalg.solve(H, g)
        beta += step
        if np.abs(step).max() < 1e-6:
            break
    cov = np.linalg.inv(H)
    return beta, cov, nt, ns


def ladder(games_dir, versions):
    games = []
    for f in sorted(glob.glob(os.path.join(games_dir, '*.json'))):
        try:
            games.append(json.load(open(f)))
        except (OSError, ValueError):
            pass
    by = defaultdict(list)
    for g in games:
        v = g.get('version') or '?'
        arm = g.get('arm') or '-'
        if versions:
            group = next((x for x in versions if v in x.split('+')), None)
            if group is None:
                continue
            if '+' in group:  # several versions in one fit: style = version/arm
                arm, v = f'{v}/{arm}', group
        us, them = g.get('us') or {}, g.get('them') or {}
        team = g.get('teamName') or us.get('teamName') or us.get('team')
        if not isinstance(team, str) or not team:
            continue
        try:
            d = (float(us.get('ratingBefore')) - float(them.get('rating'))) * math.log(10) / 400
        except (TypeError, ValueError):
            d = 0.0
        by[v].append((team.replace('Stockvish/', ''), arm, d, g.get('result') == 'win'))
    for v, gs in sorted(by.items()):
        teams = sorted({t for t, _, _, _ in gs})
        styles = sorted({s for _, s, _, _ in gs})
        if len(styles) < 2:
            continue
        ti = {t: i for i, t in enumerate(teams)}
        si = {s: i for i, s in enumerate(styles)}
        beta, cov, nt, ns = fit([(d, ti[t], si[s], w) for t, s, d, w in gs], teams, styles)
        cnt = defaultdict(lambda: [0, 0])
        for t, s, _, w in gs:
            cnt[(t, s)][0] += w
            cnt[(t, s)][1] += 1
        print(f'\n## Version {v}: {len(gs)} games, win chance against an equal-rated opponent (W-L in brackets)\n')
        print('| Team | ' + ' | '.join(styles) + ' | Best |')
        print('|---|' + '---|' * (len(styles) + 1))
        for t in teams:
            cells, best = [], None
            for s in styles:
                j = [ti[t], nt + si[s], nt + ns + ti[t] * ns + si[s]]
                eta = beta[j].sum()
                sd = math.sqrt(cov[np.ix_(j, j)].sum())
                p = 1 / (1 + math.exp(-eta))
                w, n = cnt[(t, s)]
                cells.append(f'{100 * p:.0f}% ({w}-{n - w})')
                if best is None or eta > best[0]:
                    best = (eta, s, sd)
            print(f'| {t} | ' + ' | '.join(cells) + f' | **{best[1]}** |')
        print('\nStyles overall: ' + ', '.join(
            f'{s} {100 / (1 + math.exp(-beta[nt + si[s]])):.0f}%' for s in styles))
        decide(beta, cov, teams, styles, cnt)


SETTLE = 0.9   # a team's best style is settled when it is the best in this share of the posterior's draws
TIE = 0.03     # ... or when the runner-up is within this many win-chance points of it in this share of draws


def decide(beta, cov, teams, styles, cnt):
    """Is each team's best style settled yet? Draws from the fit's posterior (normal, at the MAP): P(best) is the
    share of draws where the style is the team's best; 'tie' when best and runner-up are within TIE of each other in
    SETTLE of the draws (more games would not separate them by enough to matter)."""
    nt, ns = len(teams), len(styles)
    draws = np.random.default_rng(1).multivariate_normal(beta, cov, 4000, method='cholesky')
    print('\nIs the best style settled? (P(best) from the fit\'s posterior; settled at '
          f'{SETTLE:.0%}, a tie when the top two stay within {100 * TIE:.0f} points)\n')
    print('| Team | Games | Best | P(best) | Runner-up | Gap (points) | Verdict |')
    print('|---|---|---|---|---|---|---|')
    for i, t in enumerate(teams):
        eta = np.stack([draws[:, i] + draws[:, nt + j] + draws[:, nt + ns + i * ns + j] for j in range(ns)], 1)
        pw = 1 / (1 + np.exp(-eta))
        pbest = np.bincount(pw.argmax(1), minlength=ns) / len(pw)
        order = np.argsort(-pbest)
        a, b = order[0], order[1]
        gap = pw[:, a] - pw[:, b]
        lo, hi = np.percentile(gap, [5, 95])
        verdict = ('settled' if pbest[a] >= SETTLE else
                   'tie' if np.mean(np.abs(gap) < TIE) >= SETTLE else 'open')
        n = sum(cnt[(t, s)][1] for s in styles)
        print(f'| {t} | {n} | **{styles[a]}** | {pbest[a]:.0%} | {styles[b]} ({pbest[b]:.0%}) | '
              f'{100 * gap.mean():+.1f} [{100 * lo:+.1f}, {100 * hi:+.1f}] | {verdict} |')


SIM_LINE = re.compile(r'^\s*([\d.]+)\s+±([\d.]+)\s+(\S.*?)\s{2,}')


def sim(d):
    res = defaultdict(dict)
    for f in sorted(glob.glob(os.path.join(d, '*.txt'))):
        style = os.path.basename(f)[:-4]
        for line in open(f):
            m = SIM_LINE.match(line)
            if m:
                res[m.group(3).strip().replace('Stockvish/', '')][style] = (float(m.group(1)), float(m.group(2)))
    if not res:
        return
    styles = sorted({s for r in res.values() for s in r})
    print(f'\n## Simulator: each team with each engine style against held-out ladder teams (the opponent named in the sweep)\n')
    print('| Team | ' + ' | '.join(styles) + ' | Best |')
    print('|---|' + '---|' * (len(styles) + 1))
    for t in sorted(res, key=lambda t: -max(x[0] for x in res[t].values())):
        r = res[t]
        best = max(r, key=lambda s: r[s][0])
        print(f'| {t} | ' + ' | '.join(f'{100 * r[s][0]:.1f}' if s in r else '-' for s in styles)
              + f' | **{best}** |')
    print(f'\nEach cell ±{100 * max(x[1] for r in res.values() for x in r.values()):.1f} points at most (95%).')
    paired(d, styles)


def read_matrix(f):
    rows = {}
    lines = open(f).read().split('\n')
    for l in lines[1:]:
        p = l.split('\t')
        if len(p) < 2:
            continue
        cells = []
        for c in p[1:]:
            w, n = (float(x) for x in c.split('/'))
            cells.append((w, n))
        rows[p[0].replace('Stockvish/', '')] = cells
    return rows


def paired(d, styles):
    """Every style plays the same opponents with the same seeds: the best style against the runner-up, opponent by
    opponent (each opponent's games' score difference), so the comparison is sharper than the cells' intervals."""
    mats = {s: read_matrix(os.path.join(d, s + '.tsv')) for s in styles if os.path.exists(os.path.join(d, s + '.tsv'))}
    if len(mats) < 2:
        return
    print('\nBest against runner-up, paired by opponent (difference in points, its 95% interval):\n')
    print('| Team | Best | Runner-up | Difference |')
    print('|---|---|---|---|')
    teams = sorted(set.intersection(*(set(m) for m in mats.values())))
    for t in teams:
        score = {}
        for s, m in mats.items():
            w = sum(c[0] for c in m[t])
            n = sum(c[1] for c in m[t])
            score[s] = w / n if n else 0
        order = sorted(score, key=lambda s: -score[s])
        a, b = order[0], order[1]
        diffs = [x[0] / x[1] - y[0] / y[1] for x, y in zip(mats[a][t], mats[b][t]) if x[1] and y[1]]
        if not diffs:
            continue
        m = sum(diffs) / len(diffs)
        sd = math.sqrt(sum((x - m) ** 2 for x in diffs) / max(1, len(diffs) - 1))
        h = 1.96 * sd / math.sqrt(len(diffs))
        print(f'| {t} | **{a}** | {b} | {100 * m:+.1f} [{100 * (m - h):+.1f}, {100 * (m + h):+.1f}] |')


def main():
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        sys.exit(2)
    versions = [a[i + 1] for i, x in enumerate(a) if x == '--version']
    ladder(a[0], versions)
    if '--sim' in a:
        sim(a[a.index('--sim') + 1])


if __name__ == '__main__':
    main()
