#!/usr/bin/env python3
"""compare.py OUT_A OUT_B: two engines' runs of bin/panel on the same panel, teams and seed: A minus B member by member
over the same pairs (the same pair number means the same two teams), in points of score with 95% intervals, and whether
A is ahead of, level with or behind B on the whole panel."""
import json, math, os, sys


def load(d):
    s = json.load(open(os.path.join(d, 'summary.json'))); out = {}
    for m in s['members']:
        out[m['member']] = {json.loads(l)['pair']: json.loads(l)['score'] for l in open(os.path.join(d, m['member'] + '.jsonl')) if l.strip()}
    return s, out


(sa, a), (sb, b) = load(sys.argv[1]), load(sys.argv[2])
assert (sa['seed'], sa['teams'], sa['same']) == (sb['seed'], sb['teams'], sb['same']), 'the two runs differ in seed, teams or fours'
print(f'`{sa["engine"]}` minus `{sb["engine"]}`\n\n| Member | A | B | Difference | 95% interval | Pairs |\n|---|---|---|---|---|---|')
ds = []
for k in a:
    if k not in b: continue
    ps = [p for p in a[k] if p in b[k]]
    if len(ps) < 2: continue
    d = [a[k][p] - b[k][p] for p in ps]; n = len(d); m = sum(d) / n; c = 1.96 * math.sqrt(sum((x - m) ** 2 for x in d) / (n - 1) / n); ds.append((m, c))
    print(f'| {k} | {100 * sum(a[k][p] for p in ps) / n:.1f}% | {100 * sum(b[k][p] for p in ps) / n:.1f}% | {100 * m:+.1f} | ± {100 * c:.1f} | {n} |')
m, c = sum(x[0] for x in ds) / len(ds), math.sqrt(sum(x[1] ** 2 for x in ds)) / len(ds)
print(f'| **Whole panel** | | | **{100 * m:+.1f}** | ± {100 * c:.1f} | |\n\nA is ' + ('ahead of' if m - c > 0 else 'behind' if m + c < 0 else 'level with') + ' B on this panel: the 95% interval of the difference is ' + ('above' if m - c > 0 else 'below' if m + c < 0 else 'around') + ' zero.')
