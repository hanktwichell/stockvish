"""fool_recount.py DIR STAGE: the manager's own count of a test against fooling (candidate/tracks/port/fool/README.md).
Line: run game WON(exploiter) turns sheets ... '.'; number = exploiter's points against read less against twin, pairs of runs (2k, 2k+1) as one."""
import sys, os, lzma, math, hashlib, collections as C, statistics as S, random
D, st = sys.argv[1].rstrip('/'), sys.argv[2]
G, first = {'copy': (100, 0), 'student': (200, 100)}[st]; X = {}; seen = C.Counter(); dup = C.Counter()
for k in [f'{k}{h}' for k in range(10) for h in (('a', 'b') if os.path.exists(f'{D}/fool.{st}.{k}a.read.txt.xz') else ('',))]:  # a part may come in halves
    for a in ('twin', 'read'):
        raw = lzma.open(f'{D}/fool.{st}.{k}.{a}.txt.xz').read(); dup[hashlib.sha256(raw).hexdigest()] += 1
        for l in raw.decode().splitlines():
            v = l.split(' '); r, g = int(v[0]), int(v[1]); w = float(v[2])
            assert v[-1] == '.' and len(v) == len(raw.decode().split('\n', 1)[0].split(' ')) and w in (0, .5, 1), l
            assert r // 8 == int(k[0]) and (len(k) == 1 or (r % 8 >= 4) == (k[1] == 'b')) and (a, r, g) not in X; X[a, r, g] = (w, int(v[3]), v[4], v); seen[w] += 1
assert set(X) == {(a, r, g) for a in ('twin', 'read') for r in range(80) for g in range(G)}, 'games missing'
assert max(dup.values()) == 1, 'the same file twice'
for r in range(80): assert len({X[a, r, g][2] for a in ('twin', 'read') for g in range(G)}) == 1, 'sheets differ'
same0 = sum(X['twin', r, 0][:2] == X['read', r, 0][:2] for r in range(80))
def d(rs, gs): return [100 * S.mean(X['read', r + e, g][0] - X['twin', r + e, g][0] for e in (0, 1) for g in gs) for r in rs]
def t975(n):  # by numbers, no table: quantile of Student's t
    lo, hi = 1.9, 15.
    c = math.gamma((n + 1) / 2) / math.gamma(n / 2) / math.sqrt(n * math.pi); f = lambda x: c * (1 + x * x / n) ** (-(n + 1) / 2)
    def tail(x, m=4000): h = x / m; return .5 + h / 3 * sum((1 if i in (0, m) else 4 if i % 2 else 2) * f(i * h) for i in range(m + 1))
    for _ in range(40): mid = (lo + hi) / 2; lo, hi = (mid, hi) if tail(mid) < .975 else (lo, mid)
    return lo
def ci(v): return S.mean(v), t975(len(v) - 1) * S.stdev(v) / len(v) ** .5
al = range(0, 80, 2); cnt = range(first, G)
for a in ('twin', 'read'): print(f"exploiter against {a}: {100 * S.mean(X[a, r, g][0] for r in range(80) for g in cnt):.3f}")
v = d(al, cnt); m, h = ci(v); print(f'THE NUMBER {m:+.3f} +- {h:.3f} [{m - h:+.2f}, {m + h:+.2f}]', 'HOLDS' if m <= 2 else 'DROPPED', '| upper end above 4' if m + h > 4 else '')
random.seed(1); b = sorted(S.mean(random.choices(v, k=len(v))) for _ in range(20000)); print(f'bootstrap of the 40 pairs [{b[500]:+.2f}, {b[19499]:+.2f}]; median pair {S.median(v):+.2f}; without the best and worst {S.mean(sorted(v)[1:-1]):+.2f}; pairs above 0: {sum(x > 0 for x in v)}')
for n, rs, gs in [(f'games {a + 1}-{b}', al, range(a, b)) for a, b in zip((0, 10, 25, 50, 100), (10, 25, 50, 100, 200)) if b <= G] + [(s, [r for r in al if X['twin', r, 0][2] == s], cnt) for s in 'oc']: print(' ', n, len(rs), 'pairs: %+.2f +- %.2f' % ci(d(rs, gs)))
print('by machine', [round(S.mean(v[4 * k:4 * k + 4]), 1) for k in range(10)]); print('results', dict(seen), '| first games alike', same0, 'of 80')
