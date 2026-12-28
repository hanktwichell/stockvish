"""confirm.py TEAMS OUT...: win rate of each team of `confirm.sh`'s runs on field B (b*.out) and the tournament field (t*.out), or of `compare.sh`'s (n*.out), and against TEAMS' first two, game by game."""
import collections, os, re, sys
names = [re.sub(r'^\[[^]]*\] *', '', m) for m in re.findall(r'^=== (.*?) ===', open(sys.argv[1]).read(), re.M)]
W = collections.defaultdict(dict)
for f in sys.argv[2:]:
    for l in open(f):
        t, g, _, w = l.rstrip('\n').split('\t')[:4]
        W[re.sub(r'^\[[^]]*\] *', '', t), os.path.basename(f)[0]][f, g] = float(w)
def ci(v):
    m = sum(v) / len(v)
    return f'{100*m:+6.1f} ±{196*sum((x-m)**2 for x in v)**.5/len(v):.1f}'
for k, what in (('n', 'the lists met now'), ('b', 'field B'), ('t', 'tournament teams')):
    if not any(key[1] == k for key in W): continue
    print(what)
    for n in names:
        w = W[n, k]
        if not w: continue
        d = [[w[x] - W[r, k][x] for x in w if x in W[r, k]] for r in names[:2]]
        print(f'  {n[:58]:58} {len(w):5} games {ci(list(w.values()))}' + ''.join(f'  vs {i+1}: {ci(v)}' if v and r != n else '' for i, (r, v) in enumerate(zip(names[:2], d))))
