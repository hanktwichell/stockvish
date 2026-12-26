#!/usr/bin/env python3
"""score3.py DIR...: the score of a match of bo3.js: games and sets, each with a 95% interval worked out over pairs of sets
(the two sets of a pair share their teams, and a set's games share more, so only pairs are independent), then game by game
within the set, which shows who adapts. A set goes to the first with two wins; a game without a winner is half a win."""
import collections, glob, json, math, sys


def ci(x):
    n, m = len(x), sum(x) / len(x)
    se = math.sqrt(sum((a - m) ** 2 for a in x) / max(1, n - 1) / n)
    return m, m - 1.96 * se, m + 1.96 * se


def set_score(games, key):
    """Of one set's games in order: 1, 0 or 0.5 for `key`, decided at two wins, else by who won more."""
    w = l = 0
    for g in games:
        if g['winner'] == key: w += 1
        elif g['winner'] is not None: l += 1
        if max(w, l) == 2: break
    return 1.0 if w > l else 0.0 if l > w else 0.5


def load(d):
    rows = [json.loads(l) for f in sorted(glob.glob(f'{d}/games.*.jsonl')) for l in open(f) if l.strip()]
    pairs = collections.defaultdict(list)
    for r in rows: pairs[r['pair']].append(r)
    return rows, pairs


def summary(d):
    rows, pairs = load(d)
    if not rows: return f'{d}: no games'
    a = json.load(open(f'{d}/match.json'))['a'] if glob.glob(f'{d}/match.json') else rows[0]['p1']
    b = next(k for k in rows[0]['trouble'] if k != a)
    pt = lambda r: 0.5 if r['winner'] is None else float(r['winner'] == a)
    games, sets = [], []
    for v in pairs.values():
        games.append(sum(map(pt, v)) / len(v))
        s = [sorted((r for r in v if r['set'] == k), key=lambda r: r['n']) for k in (0, 1)]
        sets.append(sum(set_score(x, a) for x in s) / 2)
    out = [f"{d}: {a} against {b}, {len(pairs)} pairs of sets, {len(rows)} games"]
    for name, x in (('games', games), ('sets', sets)):
        m, lo, hi = ci(x); out.append(f"  {name}: {100 * m:.1f}% [{100 * lo:.1f}, {100 * hi:.1f}]")
    for n in (0, 1, 2):
        x = [pt(r) for r in rows if r['n'] == n]
        if x: out.append(f"  game {n + 1} of the set: {100 * sum(x) / len(x):.1f}% of {len(x)}")
    t = {k: collections.Counter() for k in (a, b)}
    for r in rows:
        for k in t: t[k].update(r['trouble'][k])
    z = list(rows[0]['trouble']).index(a)
    out.append(f"  {sum(r['turns'] for r in rows) / len(rows):.1f} turns; slowest move {max(r['slow'][z] for r in rows)} / {max(r['slow'][1 - z] for r in rows)} ms, "
               f"preview {max(r['slowPv'][z] for r in rows)} / {max(r['slowPv'][1 - z] for r in rows)} ms; trouble {dict(t[a])} / {dict(t[b])}")
    return '\n'.join(out)


if __name__ == '__main__':
    for d in sys.argv[1:]: print(summary(d))
