#!/usr/bin/env python3
"""How a match's player A drew its moves:  python3 gap/draws.py DIR name ...
Score with a 95% interval over pairs, and over A's move decisions the share that left the strategy's likeliest choice
(needs records that carry the weights: decision fields 10 and 11)."""
import json, sys
D = sys.argv[1]
print('| match | games | A scores | left the likeliest | mean weight of the likeliest |\n|---|---|---|---|---|')
for n in sys.argv[2:]:
    rows = {}
    for l in open(f'{D}/{n}.jsonl'):
        try: r = json.loads(l)
        except ValueError: continue
        rows[r['g']] = r
    x = [r['score'] for r in rows.values()]; m = sum(x) / len(x)
    se = (sum((v - m) ** 2 for v in x) / (len(x) - 1) / len(x)) ** .5
    d = [q for r in rows.values() for g in r['games'] for q in g['d'] if q[1] == 0 and q[2] == 0 and len(q) > 10 and q[9] > 0]
    off = f"{100 * sum(q[10] < q[9] - 1e-6 for q in d) / len(d):.1f}%" if d else '-'
    tw = f"{sum(q[9] for q in d) / len(d):.2f}" if d else '-'
    print(f'| {n} | {2 * len(x)} | {100 * m:.1f}% ± {196 * se:.1f} | {off} | {tw} |')
