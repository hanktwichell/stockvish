"""compare.py WITH WITHOUT: with minus without over the same pairs, by member and by group (mean of its members)."""
import json, math, sys, glob, os
GR = {l.split()[0]: l.split()[1] for l in open(os.path.dirname(os.path.abspath(__file__)) + '/panel.txt') if l.strip() and l[0] != '#'}
def load(d, m):
    r = {}
    for l in open(f'{d}/{m}.jsonl'):
        if l.strip(): x = json.loads(l); r[x['pair']] = x['score']
    return r
g = {}
for m, k in GR.items():
    a, b = load(sys.argv[1], m), load(sys.argv[2], m); p = sorted(set(a) & set(b)); d = [100 * (a[i] - b[i]) for i in p]; n = len(d); u = sum(d) / n
    c = 1.96 * math.sqrt(sum((x - u) ** 2 for x in d) / (n - 1) / n); g.setdefault(k, []).append((u, c))
    print(f'{m:15} {100*sum(a[i] for i in p)/n:5.1f} against {100*sum(b[i] for i in p)/n:5.1f}: {u:+.1f} ± {c:.1f} ({n} pairs)')
for k, v in g.items(): print(f'{k:15} {sum(x for x, _ in v)/len(v):+.1f} ± {math.sqrt(sum(c*c for _, c in v))/len(v):.1f}')
