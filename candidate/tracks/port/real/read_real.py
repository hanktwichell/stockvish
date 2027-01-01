#!/usr/bin/env python3
"""read_real.py DIR: the one look at the reader's real test, once every part says ALL DONE and the raw files are committed. DIR holds mg.twin.R.jsonl.xz and so on (or unpacked).
Rule (README.md): the reader's share of points less its twin's, run by run; the two runs on the same teams count as one; both engines together. DROPPED if the middle is under +1. Everything else printed decides nothing."""
import sys, os, json, lzma, statistics as st
D = sys.argv[1]; GAMES, RUNS = int(os.environ.get('GAMES', 100)), int(os.environ.get('RUNS', 20)); T = {1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 9: 2.262, 19: 2.093}
def rows(f):
    for p in (f, f + '.xz'):
        if os.path.exists(f'{D}/{p}'): return [json.loads(l) for l in (lzma.open if p.endswith('xz') else open)(f'{D}/{p}', 'rt')]
    sys.exit(f'{f} is missing: no look')
R = {(e, r, a): rows(f'{e}.{a}.{r}.jsonl') for e in ('mg', 'sal') for r in range(RUNS) for a in ('twin', 'read')}
bad = []
for (e, r, a), x in R.items():
    if [(y['run'], y['g'], y['arm']) for y in x] != [(r, g, a) for g in range(GAMES)]: sys.exit(f'{e} {r} {a}: games missing or double: no look')
    o = R[e, r, 'twin' if a == 'read' else 'read']
    if [(y['teams'], y['me'], y['sheets']) for y in x] != [(y['teams'], y['me'], y['sheets']) for y in o]: sys.exit(f'{e} {r}: the arms met different teams')
    for y in x:
        if set(y['trouble'][0]) - {'trapped'} or y['slow'][0] > 3000 or y['slowPv'][0] > 8000: bad.append((e, r, a, y['g'], y['trouble'][0], y['slow'][0], y['slowPv'][0]))
def gap(use, which=lambda y: True):
    d = []
    for e, k in use:
        v = []
        for r in (2 * k, 2 * k + 1):
            m = {a: [y['won'] for y in R[e, r, a] if which(y)] for a in ('twin', 'read')}; v.append(100 * (st.mean(m['read']) - st.mean(m['twin'])))
        d.append(st.mean(v))
    n = len(d); return st.mean(d), (T.get(n - 1, 2 + 2.4 / max(1, n - 1)) * st.stdev(d) / n ** .5) if n > 1 else float('nan'), n
every = [(e, k) for e in ('mg', 'sal') for k in range(RUNS // 2)]; m, w, n = gap(every)
print(f'The reader less its twin: {m:+.2f} ± {w:.2f} points (95%), {n} pairs of teams, {sum(map(len, R.values()))} games')
print('RULE:', 'goes on (middle at least +1)' if m >= 1 else 'DROPPED (middle under +1)')
print('\nDecides nothing:')
parts = [("Metagross's search, n76", [x for x in every if x[0] == 'mg'], None), ("Salamence's search, a64", [x for x in every if x[0] == 'sal'], None), ('open sheets', [x for x in every if x[1] % 2 == 0], None), ('closed sheets', [x for x in every if x[1] % 2], None)]
parts += [(f'games {a + 1} to {b}', every, lambda y, a=a, b=b: a <= y['g'] < b) for a, b in ((0, 10), (0, 25), (25, 50), (50, 100)) if b <= GAMES]
for t, use, f in parts:
    if use: x = gap(use, f or (lambda y: True)); print(f'  {t}: {x[0]:+.2f} ± {x[1]:.2f}')
p = {a: 100 * st.mean(y['won'] for (e, r, b), x in R.items() if b == a for y in x) for a in ('twin', 'read')}; print(f"  points: twin {p['twin']:.2f}, reader {p['read']:.2f}")
q = [y for (e, r, a), x in R.items() if a == 'read' for y in x]; l = [sum(y['log'][i] for y in q) for i in range(4)]; c = [0] * 5
for (e, r, a), x in R.items():
    if a == 'read' and x[-1]['learned']: c = [i + j for i, j in zip(c, json.loads(x[-1]['learned'].split('replies ')[1].split(']')[0] + ']'))]
pc = lambda a, b: f'{100 * a / max(1, b):.1f}%'
print(f"  replies: {l[0]}, known whole {pc(l[1], l[0])}, in part {pc(l[2], l[0])}, nothing {pc(l[3], l[0])}; read wrongly: {sum(sum(y['wrong'].values()) for y in q)} (none allowed); no option of ours fits: {pc(c[4], c[0])}")
print(f"  moves other than the search's own: {pc(sum(y['other'] for y in q), sum(y['moves'][0] for y in q))}; longest extra time for a move {max(y['us'] for y in q) / 1000:.2f} ms, to learn after a game {max([int(y['learned'].split(' ms ')[1].split()[0]) for y in q if y['learned']] or [0])} ms")
print(f"  slowest move {max(y['slow'][0] for x in R.values() for y in x)} ms, preview {max(y['slowPv'][0] for x in R.values() for y in x)} ms; games with a fault of ours: {len(bad)} {bad[:5]}")
