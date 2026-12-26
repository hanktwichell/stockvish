"""score.py A.txt [B.txt ...]: scores of matches played by `cl`, and with several files each one's difference from the first on the pairs both have.
`score.py --pool PAIRS A.txt B.txt ...`: files of different seeds as one match."""
import sys, math
read = lambda p: {int(l.split()[0]): float(l.split()[1]) for l in open(p) if l.strip() and l[0] != '#'}
def ci(v): n = len(v); m = sum(v) / n; return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / max(1, n - 1) / n)
if sys.argv[1] == '--pool':      # score.py --pool PAIRS A.txt B.txt ...: files of different seeds as one match, which must hold PAIRS pairs
    v = [x for p in sys.argv[3:] for x in read(p).values()]; m, e = ci(v)
    assert len(v) == int(sys.argv[2]), f'{len(v)} pairs, not {sys.argv[2]}'
    print(f'{len(sys.argv) - 3} files: {m:.2f}% ± {e:.2f} [{m - e:.2f}, {m + e:.2f}] ({2 * len(v)} games)'); sys.exit()
fs = [read(p) for p in sys.argv[1:]]
for p, f in zip(sys.argv[1:], fs):
    m, e = ci(list(f.values())); s = f'{p}: {m:.1f}% ± {e:.1f} ({2 * len(f)} games)'
    if f is not fs[0]:
        k = sorted(set(f) & set(fs[0]))
        if k: d, e = ci([f[i] - fs[0][i] for i in k]); s += f'; against the first on {len(k)} pairs: {d:+.1f} ± {e:.1f}'
    print(s)
