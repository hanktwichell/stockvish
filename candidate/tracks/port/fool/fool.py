#!/usr/bin/env python3
"""fool.py DIR STAGE: the one look at a test against fooling (README.md here), once all ten parts say ALL DONE and the raw files are committed. DIR holds fool.STAGE.PART.ARM.txt.xz (or unpacked), STAGE is copy or student; a part named in halves.txt comes as two files, PARTa (its first four runs) and PARTb.
THE EXPLOITER'S points against the reader less those against its twin, on the same teams, seats and first dice. Two runs on the same two teams count as one.
Rule: HOLDS if the middle is at most +2, else DROPPED. Everything else printed decides nothing."""
import sys, os, lzma
H = os.path.dirname(os.path.abspath(__file__)); d, s = sys.argv[1:3]; R, G, first, _ = [[int(x) for x in l.split()[1:]] for l in open(f'{H}/size.txt') if l.startswith(s + ' ')][0]
T = lambda n: {5: 2.571, 29: 2.045, 59: 2.001}.get(n, 1.96 + 2.4 / max(n, 1))
HALF = [l.split()[1] for l in open(f'{H}/halves.txt') if l.startswith(s + ' ')]; PART = {n: (lo, lo + R // 10 // len(ns)) for k in range(10) for ns in [[f'{k}a', f'{k}b'] if str(k) in HALF else [str(k)]] for i, n in enumerate(ns) for lo in [k * R // 10 + i * (R // 10 // len(ns))]}      # which runs a file may hold
extra = {f.split('.')[2] for f in os.listdir(d) if f.startswith(f'fool.{s}.')} - set(PART); assert not extra, ('files of parts that do not exist', extra)
def load(a):
    g = {}
    for k in PART:
        f = f'{d}/fool.{s}.{k}.{a}.txt'
        for l in (open(f) if os.path.exists(f) else lzma.open(f + '.xz', 'rt')):
            v = l.split(); c = int(v[0]), int(v[1]); assert v[-1] == '.' and c not in g and PART[k][0] <= c[0] < PART[k][1], (f, c); g[c] = dict(w=float(v[2]), moves=int(v[9]), tell=[float(x) for x in v[14:20]], games=int(v[21]), way=int(v[22]), other=int(v[23]))
    assert len(g) == R * G and all((r, i) in g for r in range(R) for i in range(G)), 'games missing: no look'; return g
t, l = load('twin'), load('read')
def show(name, lo, hi, runs):
    v = [100 * sum(l[r + e, i]['w'] - t[r + e, i]['w'] for e in (0, 1) for i in range(lo, hi)) / (2 * (hi - lo)) for r in runs]; n = len(v); m = sum(v) / n; h = T(n - 1) * (sum((x - m) ** 2 for x in v) / (n - 1)) ** .5 / n ** .5 if n > 1 else float('nan'); print(f'  {name}: {m:+.2f} ± {h:.2f} [{m - h:+.2f}, {m + h:+.2f}]'); show.up = m + h; return m
al = range(0, R, 2); score = lambda g: 100 * sum(g[r, i]['w'] for r in range(R) for i in range(first, G)) / (R * (G - first))
print(f"{s}: the exploiter's points against the twin {score(t):.2f}, against the reader {score(l):.2f}; {R * (G - first)} games a side counted"); m = show('reader less twin (THE NUMBER)', first, G, al); up = show.up; print(f'  at most +2 in the middle:', ('HOLDS' + (f'; the upper end is above 4: every claim about the reader says "may give away up to {up:.1f} points to an exploiter"' if up > 4 else '')) if m <= 2 else 'DROPPED')
print(' deciding nothing:'); cut = [0, 10, 25, 50, 100] + ([200] if G == 200 else [])
for a, b in zip(cut, cut[1:]): show(f'games {a + 1} to {b}', a, b, al)
show('open', first, G, range(0, R, 4)); show('closed', first, G, range(2, R, 4))
n = sum(l[r, i]['moves'] for r in range(R) for i in range(first, G)); o = sum(l[r, G - 1]['other'] - (l[r, first - 1]['other'] if first else 0) for r in range(R)); print(f"  the reader: leans in {100 * sum(l[r, i]['way'] > 0 for r in range(R) for i in range(first, G)) / (R * (G - first)):.0f}% of the games, plays another move than the search's in {100 * o / max(1, n):.1f}% of the turns")
if s == 'copy':
    for a, g in (('twin', t), ('read', l)): z = [sum(g[r, G - 1]['tell'][i] for r in range(R)) for i in range(4)]; print(f'  against {a}: the copy names the real move in {100 * z[2] / max(1, z[0]):.1f}% of the turns it asks')
