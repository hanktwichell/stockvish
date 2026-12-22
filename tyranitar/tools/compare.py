#!/usr/bin/env python3
"""compare.py BEFORE AFTER...: what each team's score changed by, from teameval's output, and the mean with its error"""
import re, sys
def read(f):
    return {m[2]: float(m[1]) for m in (re.match(r"\s*([\d.]+) ±[\d.]+\s+(.+?)  ", l) for l in open(f)) if m}
a = read(sys.argv[1])
for f in sys.argv[2:]:
    b = read(f); k = [x for x in a if x in b]; d = [b[x] - a[x] for x in k]; n = len(d); m = sum(d) / n
    se = (sum((x - m) ** 2 for x in d) / max(n - 1, 1) / n) ** 0.5
    print(f"{f.split('/')[-1]}: {n} teams, {100*m:+.1f}% ± {100*se:.1f}, {sum(x > 0 for x in d)} up, {sum(x < 0 for x in d)} down")
    for x in sorted(k, key=lambda x: a[x] - b[x]): print(f"  {100*(b[x]-a[x]):+.1f}  {a[x]:.3f} -> {b[x]:.3f}  {x[:60]}")
