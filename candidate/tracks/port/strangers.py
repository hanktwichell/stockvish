"""strangers.py DIR STAGE: the one look at a stage, by the rule in ../1/STRANGERS.md, for the form of README.md, from DIR/STAGE.PART.ARM.txt(.xz) of all ten parts. Seen less twin on the same teams, seats and first dice; two runs on the same two teams count as one (they are linked). Sizes: size.txt."""
import sys, lzma, os
d, s = sys.argv[1:3]; R, G, first, _ = [[int(x) for x in l.split()[1:]] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'size.txt')) if l.startswith(s + ' ')][0]
def load(a):
    g = {}
    for k in range(10):
        f = f'{d}/{s}.{k}.{a}.txt'; h = open(f) if os.path.exists(f) else lzma.open(f + '.xz', 'rt')
        for l in h: v = l.split(); c = int(v[0]), int(v[1]); assert c not in g and k * R // 10 <= c[0] < (k + 1) * R // 10, (f, c); g[c] = float(v[2]), int(v[4]), float(v[6]), float(v[11])
    assert len(g) == R * G and all((r, i) in g for r in range(R) for i in range(G)), 'games missing'; return g
t, l = load('twin'), load('seen')
def show(name, lo, hi, runs):
    v = [100 * sum(l[r + e, i][0] - t[r + e, i][0] for e in (0, 1) for i in range(lo, hi)) / (2 * (hi - lo)) for r in runs]; n = len(v); m = sum(v) / n; sd = (sum((x - m) ** 2 for x in v) / (n - 1)) ** .5; h = (1.96 + 2.4 / n) * sd / n ** .5
    print(f'  {name}: {m:+.2f} ± {h:.2f} [{m - h:.2f}, {m + h:.2f}]'); return m - h
al = range(0, R, 2); score = lambda g: 100 * sum(g[r, i][0] for r in range(R) for i in range(first, G)) / (R * (G - first)); print(f'{s}: twin {score(t):.2f}, seen {score(l):.2f}, {R * (G - first)} games a side counted')
low = show('seen less twin (THE NUMBER)', first, G, al); print(f' lower end {low:.3f}, needed -1:', 'HOLDS' if low >= -1 else 'DROPPED')
print(' deciding nothing:')
for n, a, b in ([('games 1 to 3, the engine', 0, 3), ('games 4 to 8', 3, 8), ('games 9 to 20', 8, 20)] if first else [('first 20 games', 0, 20), ('games 21 to 50', 20, 50), ('last 50 games', 50, 100)]): show(n, a, b, al)
show('open', first, G, range(0, R, 4)); show('closed', first, G, range(2, R, 4)); K = 10; print('  machines, parts 0 to 9:', ' '.join('%+.1f' % (100 * sum(l[r, i][0] - t[r, i][0] for r in range(k * R // K, (k + 1) * R // K) for i in range(first, G)) / (R // K * (G - first))) for k in range(K)))
# the counts in a line run on over the games of a run: turns predicted, turns on which reading changed the move
def turns(r, lo, hi): a = l[r, lo - 1] if lo else (0, 0, 0, 0); b = l[r, hi - 1]; return b[2] - a[2], b[3] - a[3]
print('  trust by game number: middle of the way (0 none, 7 all), share of runs that lean at all, share of predicted turns with another move than the safe one')
for a, b in ([(i, i + 1) for i in range(8)] + [(8, 12), (12, 20)] if first else [(i, i + 1) for i in range(6)] + [(6, 10), (10, 20), (20, 35), (35, 50), (50, 75), (75, 100)]):
    w = [l[r, i][1] for r in range(R) for i in range(a, b)]; x = [turns(r, a, b) for r in range(R)]; print(f'   games {a + 1:3} to {b:3}: {sum(w) / len(w):.2f}  {100 * sum(z > 0 for z in w) / len(w):3.0f}%  {100 * sum(z[1] for z in x) / max(1, sum(z[0] for z in x)):.1f}%')
