#!/usr/bin/env python3
"""The ladder results of the versions being compared, in one table (docs/LADDER.md):

    python3 -I tools/ladder_table.py GAMES_JSON [--versions 1.3,1.4] [--out docs/LADDER.md]

GAMES_JSON is ladder/games.json. One row per version, team and style, the same team and style of each version next to
each other, and every row says its version. Versions match exactly.

Two measures, each with two standard deviations:
- Performance rating: the rating at which the opponents met would give that many wins. The one to compare versions by.
- Wins over expectation: wins beyond what the two ratings of each game predicted. It says whether a row played above the
  rating it started from; once the account's rating has settled it goes to zero for any version, strong or weak.
"""
import json
import math
import sys


def main():
    a = sys.argv[1:]

    def opt(k, d):
        if k in a:
            i = a.index(k)
            v = a[i + 1]
            del a[i:i + 2]
            return v
        return d
    versions = opt('--versions', '1.3,1.4').split(',')
    out = opt('--out', '')
    data = json.load(open(a[0]))
    games = data['games'] if isinstance(data, dict) else data
    rows, first = {}, {}
    unrated = {v: 0 for v in versions}
    for g in sorted(games, key=lambda g: g['date']):
        v = g.get('version')
        if v not in versions or g['result'] not in ('win', 'loss'):
            continue
        first.setdefault(v, g['date'])
        won = g['result'] == 'win'
        ours, theirs = g.get('rating'), g.get('oppRating')
        k = ((g.get('team') or '?').replace('Recommended S (ladder Snow)', 'Team S (ladder Snow)'), g.get('arm') or '-')
        for key in ((k, v), (None, v)):
            r = rows.setdefault(key, {'w': 0, 'l': 0, 'over': 0.0, 'var': 0.0, 'opps': [], 'rw': 0})
            r['w'] += won
            r['l'] += not won
            if ours and theirs:
                p = 1 / (1 + 10 ** ((theirs - ours) / 400))
                r['over'] += won - p
                r['var'] += p * (1 - p)
                r['opps'].append(theirs)
                r['rw'] += won
        unrated[v] += not (ours and theirs)

    def performance(opps, wins):
        if not 0 < wins < len(opps):
            return None
        exp = lambda x: [1 / (1 + 10 ** ((o - x) / 400)) for o in opps]
        lo, hi = 0.0, 4000.0
        for _ in range(60):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if sum(exp(mid)) < wins else (lo, mid)
        return lo, 2 * 400 / math.log(10) / math.sqrt(sum(p * (1 - p) for p in exp(lo)))

    def cells(r):
        n, o = r['w'] + r['l'], r['opps']
        pf = performance(o, r['rw'])
        return (f"{n:,} | {r['w']:,}-{r['l']:,} | {100 * r['w'] / n:.1f}% | {sum(o) / len(o):,.0f} | " if o else f"{n:,} | {r['w']:,}-{r['l']:,} | {100 * r['w'] / n:.1f}% | - | ") + (
            f"**{pf[0]:,.0f}** ±{pf[1]:.0f}" if pf else '-') + f" | {r['over']:+.1f} ±{2 * math.sqrt(r['var']):.1f}"
    def bots(v):
        x = [g for g in games if g.get('version') == v and g['result'] in ('win', 'loss')]
        return f"{100 * sum(bool(g.get('oppBot')) for g in x) / max(1, len(x)):.0f}%"
    head = 'Games | Record | Won | Average opponent | Performance rating | Wins over expectation'
    L = ['# Ladder results: ' + 'Stockvish Dragonite ' + ', '.join(f'v{v}' for v in versions), '',
         f'Made by `tools/ladder_table.py` from `ladder/games.json` (games up to {max(g["date"] for g in games)[:16].replace("T", " ")} UTC). Don\'t edit by hand.', '',
         'Every row says which version played it; no row mixes two. Compare the **performance rating**: the rating at which',
         'the opponents met would give that many wins. ± is two standard deviations: two rows differ only if the gap is clearly',
         'larger than either. **Wins over expectation** says whether a row beat the ratings it was playing with; once the',
         "account's rating settles it goes to zero for any version, so it can't show which version is stronger.", '',
         '**Who the opponents are:** almost all other bots. Showdown pairs a registered bot with other bots and with players who',
         'opted in to meeting them. '
         + ', '.join(f'v{v} {bots(v)}' for v in versions)
         + ' of the games were against accounts with the bot rank (`oppBot`).',
         'So this table says how a version does against that field, not against people.', '',
         "Between versions, performance ratings mislead when the opponents' averages differ: on our games a rating gap is worth",
         'about a third of what Elo assumes. `tools/ladder_diff.py` compares two versions with opponents and teams accounted for.', '',
         "The style column is the run's own label. `aceN` is one account's Nth round (`ladder/versions.json`): `ace1` and `ace2` are the greedy style.", '',
         '## By version', '', f'| Version | {head} |', '|---|---|---|---|---|---|---|']
    for v in versions:
        r = rows.get((None, v))
        L.append(f'| **v{v}** | {cells(r)} |' if r else f'| **v{v}** | 0 | not started | - | - | - | - |')
    L += ['', '## By team and style', '', f'| Team | Style | Version | {head} |', '|---|---|---|---|---|---|---|---|---|']
    combos = []
    for (k, v) in rows:
        if k and k not in combos:
            combos.append(k)
    teams = []
    for t, _ in combos:
        if t not in teams:
            teams.append(t)
    combos.sort(key=lambda k: teams.index(k[0]))  # stable: the order played within a team
    for k in combos:
        for v in versions:
            if (k, v) in rows:
                L.append(f'| {k[0]} | {k[1]} | **v{v}** | {cells(rows[(k, v)])} |')
    miss = ', '.join(f'v{v} {n}' for v, n in unrated.items() if n)
    if miss:
        L += ['', f'Games without both ratings count in the record but not in the expectation: {miss}.']
    text = '\n'.join(L) + '\n'
    if out:
        open(out, 'w').write(text)
    else:
        sys.stdout.write(text)


if __name__ == '__main__':
    main()
