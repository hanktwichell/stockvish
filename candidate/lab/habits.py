"""habits.py DIR: check 2 (`habits.sh`). Without the reader's arm: how the engine does against each habit (the room). With both: what reading adds on the same pairs. 95% intervals from pairs; for the mean over the eight also from
whole runs of 100 games, as a run shares what the reader learned; the wider decides."""
import sys, glob, math, re, collections
P = collections.defaultdict(dict)
for f in glob.glob(sys.argv[1] + '/*.txt'):
    m = re.match(r'.*/(base|read)\.(\d)\.(\d+)\.txt$', f)
    if not m: continue
    for l in open(f):
        if l[0] != '#': w = l.split(); P[m[1]][int(m[2]), int(m[3]), int(w[0])] = float(w[1])
N = ['no habit (control)', 'opens with Protect', 'never protects', 'aims at the left', 'never switches', 'runs under half', 'repeats its move', 'left protects on odd turns', 'aims at the weak', 'changes halfway (control)']
def ci(v): m = sum(v) / len(v); return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / max(1, len(v) - 1) / len(v))
def runs(d):
    g = collections.defaultdict(list)
    for (k, r, _), v in d.items(): g[k, r].append(v)
    return ci([sum(v) / len(v) for v in g.values()])
B, R = P['base'], P['read']; G = {q: R[q] - B[q] for q in B if q in R}
for k in [*range(1, 9), 0, 9]:
    b = [v for q, v in B.items() if q[0] == k]
    if not b: continue
    s = f'{k} {N[k]:28s} without {ci(b)[0]:.1f} ± {ci(b)[1]:.1f} ({2 * len(b)} games)'; g = [v for q, v in G.items() if q[0] == k]
    if g: s += f'; with {100 * sum(v for q, v in R.items() if q[0] == k) / len(g):.1f}; gain {ci(g)[0]:+.1f} ± {ci(g)[1]:.1f}'
    if g and k == 9: h = [[v for q, v in G.items() if q[0] == 9 and (q[2] >= 25) == z] for z in (False, True)]; s += f'; before the change {ci(h[0])[0]:+.1f} ± {ci(h[0])[1]:.1f}, after it {ci(h[1])[0]:+.1f} ± {ci(h[1])[1]:.1f}'
    print(s)
e = {q: v for q, v in B.items() if 1 <= q[0] <= 8}; print(f'THE EIGHT without: {ci(list(e.values()))[0]:.1f} ± {ci(list(e.values()))[1]:.1f}, so at most {100 - ci(list(e.values()))[0]:.1f} points of room')
e = {q: v for q, v in G.items() if 1 <= q[0] <= 8}
if e: a, b = ci(list(e.values())), runs(e); print(f'THE EIGHT, gain from reading: {a[0]:+.2f} ± {max(a[1], b[1]):.2f} (pairs ± {a[1]:.2f}, runs ± {b[1]:.2f}), {2 * len(e)} games an arm')
