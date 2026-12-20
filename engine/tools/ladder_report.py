#!/usr/bin/env python3
"""What the ladder games say about the engine: each version's and each arm's record (with a 95% interval), and
from the games' `thinking` (the engine's info line per decision): fallbacks, search time, sims, and how well the
engine's own win estimate at each turn predicted the result.

    python3 -I tools/ladder_report.py LADDER_GAMES_DIR [--version V] [--losses]

LADDER_GAMES_DIR: the ladder client's game files (ladder/games/*.json on main). With --losses, each lost game's
turns are listed with the engine's estimate and choice, to read alongside its replay.
"""
import glob
import json
import math
import os
import re
import sys
from collections import defaultdict


def wilson(w, n, z=1.96):
    if n == 0:
        return (0.0, 1.0)
    p = w / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (c - h, c + h)


INFO = re.compile(r'(?:info )?sims (\d+) rows (\d+) cols (\d+) dets (\d+) value ([\d.]+) time (\d+)')


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(2)
    want = None
    if '--version' in args:
        want = args[args.index('--version') + 1]
    losses = '--losses' in args
    games = []
    for f in sorted(glob.glob(os.path.join(args[0], '*.json'))):
        try:
            g = json.load(open(f))
        except (OSError, ValueError):
            continue
        if want and g.get('version') != want:
            continue
        games.append(g)
    rec = defaultdict(lambda: [0, 0])
    stats = defaultdict(lambda: defaultdict(list))
    calib = defaultdict(lambda: [[0, 0.0, 0] for _ in range(10)])
    for g in games:
        key = (g.get('version') or '?', g.get('arm') or '-')
        win = g.get('result') == 'win'
        rec[key][0] += win
        rec[key][1] += 1
        for t in g.get('thinking') or []:
            s = stats[key]
            if not t.get('engine', True):
                s['fallback'].append(t.get('why') or '?')
            for line in t.get('info') or []:
                m = INFO.search(line)
                if not m:
                    continue
                sims, rows, cols, dets, value, ms = m.groups()
                s['sims'].append(int(sims))
                s['ms'].append(int(ms))
                b = min(9, int(float(value) * 10))
                c = calib[key][b]
                c[0] += 1
                c[1] += float(value)
                c[2] += win
    print(f'{len(games)} games')
    print('version arm  record   win%   95% CI        decisions  fallbacks  median sims  median ms')
    for key in sorted(rec):
        w, n = rec[key]
        lo, hi = wilson(w, n)
        s = stats[key]
        med = lambda xs: sorted(xs)[len(xs) // 2] if xs else 0
        print(f'{key[0]:<7} {key[1]:<4} {w:>3}-{n - w:<4} {100 * w / n:5.1f}  [{100 * lo:4.1f}, {100 * hi:4.1f}]'
              f'  {len(s["sims"]):>9}  {len(s["fallback"]):>9}  {med(s["sims"]):>11}  {med(s["ms"]):>9}')
    print('\nThe engine\'s win estimate at each decision against the result (decisions, mean estimate, won):')
    for key in sorted(calib):
        rows = [f'{10 * i}-{10 * i + 10}%: {c[0]} at {c[1] / c[0]:.2f} won {c[2] / c[0]:.2f}'
                for i, c in enumerate(calib[key]) if c[0]]
        if rows:
            print(f'  {key[0]} {key[1]}: ' + '; '.join(rows))
    for key in sorted(stats):
        fb = stats[key]['fallback']
        if fb:
            print(f'\nFallbacks {key[0]} {key[1]}: ' + '; '.join(sorted(set(fb))[:8]))
    if losses:
        for g in games:
            if g.get('result') == 'win':
                continue
            print(f'\n== {g.get("room")} ({g.get("version")} {g.get("arm") or ""}) vs '
                  f'{" / ".join((g.get("them") or {}).get("brought") or [])}')
            for t in g.get('thinking') or []:
                v = ''
                for line in t.get('info') or []:
                    m = INFO.search(line)
                    if m:
                        v = f'{float(m.group(5)):.2f}'
                pol = t.get('policy') or []
                top = ', '.join(f'{p.get("choice")} {p.get("p")}' for p in pol[:3]) if isinstance(pol, list) else ''
                print(f'  turn {t.get("turn")}: est {v or "-":>4}  played {t.get("choice")}  [{top}]')


if __name__ == '__main__':
    main()
