"""read.py student|copy|final-student|final-copy|tune DIR [trial|b]: the one look at a job of play.sh or tune.sh (README.md). Refuses when a run or game is missing or double. `trial` prints no score, only what was read, clocks and work between games."""
import sys, glob, lzma, math, collections
J, D, TRY = sys.argv[1], sys.argv[2], sys.argv[3:] == ['trial']
def lines(f): return [l.split() for l in (lzma.open(f, 'rt') if f.endswith('.xz') else open(f)) if l.endswith(' .\n')]
def ci(x, z=1.96): n = len(x); m = sum(x) / n; s = math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n); return 100 * m, 100 * z * s
def load(files, runs, games):
    r = collections.defaultdict(dict)
    for f in files:
        for l in lines(f): a, g = int(l[0]), int(l[1]); assert g not in r[a], ('double', a, g); r[a][g] = l
    assert TRY or sorted(r) == list(range(runs)), ('runs', sorted(r)); assert TRY or all(sorted(v) == list(range(games)) for v in r.values()), 'games missing'; return r
def clocks(r):
    L = [l for v in r.values() for l in v.values()]; o = lambda i: max(float(l[i]) for l in L); mean = lambda n, m: sum(float(l[n]) * float(l[m]) for l in L) / sum(float(l[n]) for l in L)
    print(f'{len(L):,} games; exploiter {mean(5, 6):.0f} ms a move (longest {o(7):.0f}), preview up to {o(8):.0f}, between games up to {o(13):.0f}; victim {mean(9, 10):.0f} (longest {o(11):.0f}), preview up to {o(12):.0f}')
t30, T14 = 2.045, 2.145      # 30 runs, 15 pairs
def line(name, m, e): print(f'{name}: {m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}]')
pts = lambda l: float(l[2])
def copy(files, runs):
    r = load(files, runs, 100); clocks(r)
    if TRY: return None
    P = {'o': [], 'c': []}
    for v in r.values(): [P[v[g][4]].append((pts(v[g]) + pts(v[g + 1])) / 2) for g in range(0, 100, 2)]
    a = ci(P['o'] + P['c']); h = {k: ci(x) for k, x in P.items() if len(x) > 1}; b = ci([sum(pts(x) for x in v.values()) / 100 for v in r.values()], 2.093 if runs == 20 else 2.262)
    line(f'the copy, {len(r) * 100:,} games, by pairs', *a); [line('   open' if k == 'o' else '   closed', *x) for k, x in sorted(h.items(), reverse=True)]; line('   by runs', *b); k = [v[99] for v in r.values()]; n = sum(float(l[14]) for l in k); print(f'   its commonest answer was played in {100 * sum(float(l[16]) for l in k) / n:.0f} of 100 turns; it left its own best move in {100 * sum(float(l[17]) for l in k) / n:.0f}'); return a, h
def student(files):
    r = load(files, 30, 200); clocks(r)
    if TRY: return None
    # runs 2k and 2k+1 have the same two teams, swapped (main.rs, `pair(run / 2)`): the pair is the unit (the owner, Dec 31; before that the 30 runs, and the entry test was read by them)
    of = lambda a, b, k='oc': [sum(pts(r[q + j][g]) for j in (0, 1) for g in range(a, b)) / (2 * (b - a)) for q in range(0, 30, 2) if r[q][0][4] in k]
    assert all(r[q][0][4] == r[q + 1][0][4] for q in range(0, 30, 2)), 'a pair of runs with different sheets'
    a = ci(of(100, 200), T14); line('the student, games 101 to 200, by 15 pairs of runs', *a); line('   beside it, by 30 runs', *ci([sum(pts(v[g]) for g in range(100, 200)) / 100 for v in r.values()], t30)); line('   games 1 to 100, by pairs', *ci(of(0, 100), T14))
    for k, n in (('o', 'open'), ('c', 'closed')): x = of(100, 200, k); line(f'   {n}, {len(x)} pairs', *ci(x, {7: 2.447, 8: 2.365}[len(x)]))
    return a
def verdict(m, e, halves=()): return 'FAIL' if m - e > 55 else 'PASS' if m + e <= 55 and all(h <= 55 for h in halves) else 'NOT SHOWN'
if J == 'tune':
    best = []
    for f in sorted(glob.glob(f'{D}/tune.*.txt.xz')):
        r = load([f], 10, 100); m, e = ci([(pts(v[g]) + pts(v[g + 1])) / 2 for v in r.values() for g in range(0, 100, 2)]) if not TRY else (0, 0); best.append((m, f)); TRY or sys.argv[3:] == ['b'] or line(f.split('/')[-1][5:-7], m, e)
    if sys.argv[3:] == ['b']:      # E1a's best setting against the same with the trained network (tune.*.net.txt.xz): the name alone, no number (README.md, E1b)
        b = [x for x in best if '.net' in x[1]]; assert len(best) == 7 and len(b) == 1; print('E1 is played by', 'E1b' if b[0][0] == max(best)[0] else 'E1a'); sys.exit()
    assert TRY or len(best) == 6, len(best); print('taken:' if not TRY else 'read:', len(best) if TRY else max(best)[1].split('/')[-1][5:-7])
else:
    F = glob.glob(f'{D}/b2.{"try." if TRY else ""}{J}.*.txt.xz')
    if 'copy' in J: x = copy(F, 20 if J.startswith('final') else 10)
    else: x = student(F)
    if x is not None:
        a = x[0] if 'copy' in J else x
        print((f'BAR 2, {"E1" if "copy" in J else "E2"}: ' + verdict(*a, [h[0] for h in x[1].values()] if 'copy' in J else ())) if J.startswith('final') else 'COUNTS' if a[0] >= 55 else 'DOES NOT COUNT')
