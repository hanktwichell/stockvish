#!/usr/bin/env python3
"""Agreement of the engine's search with the players' choices, scored as the App's benchmark scores it
(app/docs/BENCHMARKS.md): for each turn of the winner's side (or both), whether the whole turn's played choice is
the search's top play (top-1), in its top 3, and per Pokémon whether its action matches the top play's.

    bench_agree.py REVIEW.jsonl POSITIONS.jsonl [--side winner|both]

REVIEW.jsonl: `review POSITIONS.jsonl --json` output (its `rank` and `slot_match` fields); POSITIONS.jsonl: the
`tools/logs/ingest.js` records it reviewed (for each game's winner). Turns where a Pokémon's action isn't in the log
(it fainted first, flinched...) have no review row, so they are skipped as the App's benchmark skips them.
"""
import json
import math
import sys


def ci(k, n):
    """95% Wilson interval, in percent."""
    if n == 0:
        return (0.0, 0.0)
    p, z = k / n, 1.96
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return (100 * (c - h), 100 * (c + h))


def main():
    a = sys.argv[1:]
    side = a[a.index('--side') + 1] if '--side' in a else 'winner'
    winner = {}
    for line in open(a[1], encoding='utf-8'):
        v = json.loads(line)
        winner[v['g']] = v.get('winner')
    n = top1 = top3 = mon_n = mon_k = 0
    games = set()
    for line in open(a[0], encoding='utf-8'):
        r = json.loads(line)
        if side == 'winner' and winner.get(r['g']) != r['side']:
            continue
        n += 1
        games.add(r['g'])
        top1 += r['rank'] == 1
        top3 += r['rank'] <= 3
        mon_n += len(r['slot_match'])
        mon_k += sum(r['slot_match'])
    lo, hi = ci(top1, n)
    print(f'{len(games)} games, {n} turns ({side} side), {mon_n} Pokémon choices')
    print(f'top-1 {100 * top1 / max(n, 1):.1f}% (95% CI {lo:.1f}-{hi:.1f}), top-3 {100 * top3 / max(n, 1):.1f}%, '
          f'per-Pokémon {100 * mon_k / max(mon_n, 1):.1f}%')


if __name__ == '__main__':
    main()
