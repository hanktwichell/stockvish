"""many.py FILE100 [FILE400]: reads `bin/many.rs`. What each switch is worth, in points of win rate, from one regression of a pair's score on (A's switches less B's); the time it costs from the same regression on the logarithm of the seconds a
choice; 95% intervals from the spread of redrawn pairs. "Corrected" takes off what the extra time alone would buy, at the exchange rate of "a third fewer steps" in the same half and the same redraw. If that control isn't clearly below zero in a half, its rate isn't
known there: slower switches then pay the dear end of its interval and faster ones get nothing for their time. Rule (LOG.md, Dec 27): the run counts if in the first half a64 (base b64) or a third fewer steps is clearly below zero, neither is clearly above
it in either half, and neither empty switch is clear of it at 99% in either half; a switch goes on if its corrected gain has its lower end above zero in one half, is above zero in both, and is +0.4 or more on average. Nothing of a first run is quoted. A second run (ONLY=mask) carries bit 29, or its gains can't be corrected, and the empty switches 28 and 30 (99%).
many.py --sim N: made-up runs of the real size, nothing planted, then +1 on one switch: how often a false one and the true one go on."""
import os, sys, numpy as np
N = ['our list 16 for 24', 'their list 10 for 16', 'inner lists 4', 'inner lists 8', 'looks around half as much', 'looks around half as much again', 'new throws half as fast', 'new throws twice as fast', 'two throws of every cell first', 'at most 3 turns deep', 'cheap extra throws', 'a quarter: they play first guesses',
     'a quarter: like ladder players', 'share weighed with first guess', 'best win chance, half the top share', 'Protect favoured', 'Protect held back', 'switches favoured', 'switches held back', 'Mega Evolution now favoured', 'both at one target favoured', 'answers their likeliest replies', 'two half searches',
     'DRAWS: likeliest is a Protect', 'DRAWS: turn 1', 'DRAWS: likeliest under half', 'DRAWS: second has four fifths', 'CONTROL a64 for b64', 'CONTROL nothing', 'CONTROL a third fewer steps', 'CONTROL nothing, again', 'root solved three times as long']
E = [(2, 3), (4, 5), (6, 7), (15, 16), (17, 18)]; C = {27, 28, 29, 30}; DR = {23, 24, 25, 26}; rng = np.random.default_rng(os.getpid() if sys.argv[1] == '--sim' else 1)
bits = lambda h: (np.array([int(x, 16) for x in h], dtype=np.int64)[:, None] >> np.arange(32) & 1).astype(float)
def load(f):
    w = [l.split() for l in open(f) if l.endswith(' .\n') and len(l.split()) == 10]; X = bits([x[1] for x in w]) - bits([x[2] for x in w]); y = np.array([float(x[3]) for x in w]) / 2 - .5; s = np.array([x[5:9] for x in w], float)
    return X, 100 * y, np.log(np.maximum(s[:, 1], 1e-3) / np.maximum(s[:, 0], 1)) - np.log(np.maximum(s[:, 3], 1e-3) / np.maximum(s[:, 2], 1)), w
def solve(X, Y, B=300):
    """estimates and redraws of the pairs, for each column of Y"""
    use = np.flatnonzero(np.abs(X).sum(0) > 0); Z = X[:, use]; one = lambda k: np.linalg.solve((Z * k[:, None]).T @ Z + 1e-6 * np.eye(len(use)), (Z * k[:, None]).T @ Y); n = len(X); b = one(np.ones(n)); r = np.array([one(np.bincount(rng.integers(0, n, n), minlength=n).astype(float)) for _ in range(B)])
    full = np.zeros((32, Y.shape[1])); full[use] = b; R = np.zeros((B, 32, Y.shape[1])); R[:, use] = r; return full, R, use
def corrected(b, R):
    lo, hi = b[29, 0] + np.array([-1.96, 1.96]) * R[:, 29, 0].std(); t = lambda b: np.minimum(b[..., 29, 1], -.05)
    if hi < 0: f = lambda b: b[..., 0] - b[..., 1] * (b[..., 29, 0] / t(b))[..., None]
    else: dear = lo / t(b); f = lambda x: x[..., 0] - np.where(b[:, 1] > 0, x[..., 1], 0) * dear
    return f(b), f(R)
def half(X, y, t, B=300):
    b, R, use = solve(X, np.stack([y, t], 1), B); c, S = (corrected(b, R) if 29 in use else (b[:, 0], R[:, :, 0])); q = lambda m, v, z: m + np.array([-z, z])[:, None] * v.std(0); P = R[:, :, 0]; return b, q(b[:, 0], P, 1.96), c, q(c, S, 1.96), q(b[:, 0], P, 2.576), use
def verdict(H):
    """switches that go on, and whether the run counts"""
    ok = any(H[0][1][1, i] < 0 for i in (27, 29)) and not any(h[1][0, i] > 0 for h in H for i in (27, 29)) and all(h[4][0, i] <= 0 <= h[4][1, i] for h in H for i in (28, 30)); m = np.mean([h[2] for h in H], 0)
    return [i for i in range(32) if i not in C and any(h[3][0, i] > 0 for h in H) and all(h[2][i] > 0 for h in H) and m[i] >= .4], ok
def draw(n):
    on = (rng.random((n, 32)) < .3).astype(float)
    for a, b in E: u = rng.random(n); on[:, a] = u < .2; on[:, b] = (u >= .2) & (u < .4)
    return on
if sys.argv[1] == '--sim':
    for plant in (0, 1.0, 2.0):
        false, true, valid, wid = [], 0, 0, []
        for _ in range(int(sys.argv[2])):
            H = []
            for n, scale in ((34000, 1.0), (8500, 1.0)):
                X = draw(n) - draw(n); e = np.zeros(32); e[27], e[29], e[13] = -1.4, -1.0, plant; lt = np.zeros(32); lt[29] = -.35; g = X @ e / 100; u = rng.normal(0, .12, n)
                y = ((rng.random(n) < np.clip(.5 + g + u, 0, 1)).astype(float) + (rng.random(n) < np.clip(.5 + g - u, 0, 1))) / 2 - .5; H.append(half(X, 100 * y, X @ lt + rng.normal(0, .1, n), 60))
            go, ok = verdict(H); valid += ok; true += 13 in go and plant > 0; false.append(len([i for i in go if i != 13 or not plant])); wid.append([(h[1][1, 13] - h[1][0, 13]) / 2 for h in H])
        print(f'planted {plant:+.0f} on one switch, {len(false)} runs: the true one goes on in {100 * true / len(false):.0f}%, false ones a run {np.mean(false):.2f}, the run counts in {100 * valid / len(false):.0f}%; interval ± {np.mean(wid, 0)[0]:.2f} and ± {np.mean(wid, 0)[1]:.2f}', flush=True)
    sys.exit()
H = []
for f in sys.argv[1:]:
    X, y, t, w = load(f); H.append(half(X, y, t)); print(f'{f}: {2 * len(w)} games, {np.mean([float(x[4]) for x in w]) / 2:.1f} turns, {np.sum([float(x[6]) + float(x[8]) for x in w]) / 2 / len(w):.2f} s a game')
go, ok = verdict(H); first = 27 in H[0][5]; print('the controls ' + ('hold' if ok else 'DO NOT HOLD: the run does not count') if first else 'a second run: a corrected interval clear of zero counts; the empty switches ' + ('hold' if all(i in H[0][5] and H[0][4][0, i] <= 0 <= H[0][4][1, i] for i in (28, 30)) else 'DO NOT HOLD or are missing: the run does not count'))
for i in (27, 29):
    if i in H[0][5]: print(f'  {N[i]}: ' + ', '.join(f'{h[0][i, 0]:+.2f} [{h[1][0, i]:+.2f}, {h[1][1, i]:+.2f}]' for h in H) + ('' if i == 27 else '; the rate for time is ' + ', '.join('known' if h[1][1, i] < 0 else 'NOT known (dear end used)' for h in H)))
print(f'{"":38s}' + ''.join(f'| points{"":14s} time   corrected{"":12s}' for _ in H))
for i in range(32):
    if i in H[0][5]: print(f'{N[i]:38s}' + ''.join(f'| {h[0][i, 0]:+.2f} [{h[1][0, i]:+.2f}, {h[1][1, i]:+.2f}] {100 * (np.exp(h[0][i, 1]) - 1):+4.0f}% {h[2][i]:+.2f} [{h[3][0, i]:+.2f}, {h[3][1, i]:+.2f}] ' for h in H) + ('GOES ON' if first and i in go else 'CLEAR OF ZERO' if not first and i not in C and H[0][3][0, i] > 0 else ''))
if 29 not in H[0][5]: print('"a third fewer steps" is not in this run: NOTHING above is corrected for time')
if first and len(H) == 2:
    for i in sorted(DR):
        w = [1 / ((h[1][1, i] - h[1][0, i]) / 3.92) ** 2 for h in H]; p = [h[0][i, 0] for h in H]; m = np.dot(w, p) / sum(w); d = 1.96 / sum(w) ** .5
        print(f'{N[i]}: both halves together {m:+.2f} [{m - d:+.2f}, {m + d:+.2f}]; the halves ' + ('agree' if abs(p[0] - p[1]) < 1.96 * (1 / w[0] + 1 / w[1]) ** .5 else 'DO NOT AGREE, not to be read together'))
if first: print('goes on:', ', '.join(N[i] for i in go) or 'nothing', '| mask for the second run, with "a third fewer steps" for the price of time and both empty switches:', f'{sum(1 << i for i in go) | 7 << 28:08x}')
