"""pick.py PREFIX: adds up the quick matches PREFIX.<machine>.txt of all machines (new network first; any number of result lines a file). Prints "keep" only if the new one is clearly worse (upper end of the 95% interval under 50), else "new"."""
import sys, glob, re
R = [tuple(map(float, m)) for f in sorted(glob.glob(sys.argv[1] + '.*.txt')) for m in re.findall(r': ([\d.]+)% ± ([\d.]+) over (\d+) games', open(f).read())]
n = sum(r[2] for r in R); p = sum(r[0] * r[2] for r in R) / n; e = sum((r[1] * r[2]) ** 2 for r in R) ** .5 / n
print(f"{'keep' if p + e < 50 else 'new'}: the new network {p:.1f}% ± {e:.1f} over {n:.0f} quick games")
