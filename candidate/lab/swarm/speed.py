"""speed.py REFERENCE.xz FILE: are pairs 1000 to 1199 of the first run at 400 steps the same games on this machine, and is its time a choice within what the first machine itself showed over that run (0.140 to 0.189 s in blocks of 500 pairs), with a tenth more to each side?"""
import sys, lzma
r, m = ({int(x[0]): x for x in map(str.split, f) if len(x) == 10} for f in (lzma.open(sys.argv[1], 'rt'), open(sys.argv[2])))
g = range(1000, 1200); same = sum(k in m and [r[k][i] for i in (1, 2, 3, 4, 5, 7)] == [m[k][i] for i in (1, 2, 3, 4, 5, 7)] for k in g)
def per(z): return sum(float(z[k][6]) + float(z[k][8]) for k in g if k in z) / max(1, sum(int(z[k][5]) + int(z[k][7]) for k in g if k in z))
t = per(m); ok = same == 200 and 0.126 <= t <= 0.208; print(f'{same} of 200 pairs the same games, {t:.4f} s a choice (first machine, same pairs: {per(r):.4f}):', 'JOINS' if ok else 'DOES NOT JOIN'); sys.exit(not ok)
