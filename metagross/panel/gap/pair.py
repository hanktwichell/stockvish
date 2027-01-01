#!/usr/bin/env python3
"""Two matches played on the same seed, pair by pair:  python3 gap/pair.py DIR NEW OLD
Prints both scores over the pairs both have, and the difference with a 95% interval over pairs."""
import json, sys
def load(p):
    d = {}
    for l in open(p):
        try: r = json.loads(l)
        except ValueError: continue
        d[r['g']] = r['score']
    return d
D, a, b = sys.argv[1:4]
x, y = load(f'{D}/{a}.jsonl'), load(f'{D}/{b}.jsonl')
k = sorted(set(x) & set(y)); n = len(k)
d = [x[g] - y[g] for g in k]; m = sum(d) / n
se = (sum((v - m) ** 2 for v in d) / (n - 1) / n) ** .5
print(f'{a} {100 * sum(x[g] for g in k) / n:.1f}%  {b} {100 * sum(y[g] for g in k) / n:.1f}%  difference {100 * m:+.1f} ± {196 * se:.1f}  ({2 * n} games each)')
