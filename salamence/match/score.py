#!/usr/bin/env python3
"""score.py DIR...: the score of a match of match.js, with its 95% interval worked out over pairs of games
(the two games of a pair share their teams, so they aren't independent)."""
import collections, glob, json, math, sys


def score(rows, key):
    pairs = collections.defaultdict(list)
    for r in rows: pairs[r['pair']].append(0.5 if r['winner'] is None else float(r['winner'] == key))
    x = [sum(v) / 2 for v in pairs.values() if len(v) == 2]
    n, m = len(x), sum(x) / len(x)
    se = math.sqrt(sum((a - m) ** 2 for a in x) / max(1, n - 1) / n)
    return m, se, n


def elo(p): p = min(max(p, 1e-3), 1 - 1e-3); return 400 * math.log10(p / (1 - p))


if __name__ == '__main__':
    for d in sys.argv[1:]:
        rows = [json.loads(l) for f in sorted(glob.glob(f'{d}/games.*.jsonl')) for l in open(f) if l.strip()]
        if len(rows) < 4: print(d, len(rows), 'games'); continue
        a = json.load(open(f'{d}/match.json'))['a'] if glob.glob(f'{d}/match.json') else rows[0]['p1']
        b = next(k for k in rows[0]['trouble'] if k != a)
        m, se, n = score(rows, a); lo, hi = m - 1.96 * se, m + 1.96 * se
        w = sum(r['winner'] == a for r in rows); l = sum(r['winner'] == b for r in rows)
        t = {k: collections.Counter() for k in (a, b)}
        for r in rows:
            for k in t: t[k].update(r['trouble'][k])
        z = list(rows[0]['trouble']).index(a)
        print(f"{d}: {a} {w}-{l} {b} ({len(rows) - w - l} ties), {100 * m:.1f}% [{100 * lo:.1f}, {100 * hi:.1f}], Elo {elo(m):+.0f} [{elo(lo):+.0f}, {elo(hi):+.0f}], {n} pairs, {sum(r['turns'] for r in rows) / len(rows):.1f} turns; "
              f"slowest move {max(r['slow'][z] for r in rows)} / {max(r['slow'][1 - z] for r in rows)} ms, preview {max(r['slowPv'][z] for r in rows)} / {max(r['slowPv'][1 - z] for r in rows)} ms; trouble {dict(t[a])} / {dict(t[b])}")
