"""pick.py PREFIX: adds up the quick matches PREFIX.<machine>.txt of all machines (new network first). Prints "keep" only if the new one is clearly worse (upper end of the 95% interval under 50), else "new"."""
import sys, glob, re
s = v = n = 0
for f in sorted(glob.glob(sys.argv[1] + '.*.txt')):
    m = re.findall(r': ([\d.]+)% ± ([\d.]+) over (\d+) games', open(f).read()); assert len(m) == 1, f
    p, e, g = map(float, m[0]); s += p * g; v += (e * g) ** 2; n += g
p, e = s / n, v ** .5 / n; print(f"{'keep' if p + e < 50 else 'new'}: the new network {p:.1f}% ± {e:.1f} over {n:.0f} quick games")
