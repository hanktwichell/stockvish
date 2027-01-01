#!/usr/bin/env python3
"""read_real.py DIR: the one look at the reader's real test, once every part says ALL DONE and the raw files are committed. DIR holds mg.twin.R.jsonl.xz and so on (or unpacked).
Rule (README.md): the reader's share of points less its twin's, run by run; the two runs on the same teams count as one; both engines together. DROPPED if the middle is under +1; STOPPED if there is a fault of the port, whatever the number. Everything else printed decides nothing.
It refuses to look if a game is missing, double, of another seed or on other teams than its run, or if the reader didn't learn from every game of its run (or its twin did).
GAMES=N RUNS=N: for a trial; then there is no verdict."""
import sys, os, json, lzma, statistics as st
D = sys.argv[1]; GAMES, RUNS = int(os.environ.get('GAMES', 100)), int(os.environ.get('RUNS', 20)); TRIAL = (GAMES, RUNS) != (100, 20); SEED = {'mg': '920101', 'sal': '920102'}; T = {1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 9: 2.262, 19: 2.093}
def rows(f):
    for p in (f, f + '.xz'):
        if os.path.exists(f'{D}/{p}'): return [json.loads(l) for l in (lzma.open if p.endswith('xz') else open)(f'{D}/{p}', 'rt')]
    sys.exit(f'{f} is missing: no look')
R = {(e, r, a): rows(f'{e}.{a}.{r}.jsonl') for e in ('mg', 'sal') for r in range(RUNS) for a in ('twin', 'read')}
def no(*w): sys.exit(' '.join(map(str, w)) + ': no look')
bad = []; wrong = 0
for (e, r, a), x in R.items():
    if [(y['run'], y['g'], y['arm']) for y in x] != [(r, g, a) for g in range(GAMES)]: no(e, r, a, 'games missing or double')
    if {y['seed'] for y in x} != {'920100' if TRIAL else SEED[e]}: no(e, r, a, 'another seed', {y['seed'] for y in x})
    if len({tuple(y['teams']) for y in x}) != 1 or {y['sheets'] for y in x} != {'ots' if r % 4 < 2 else 'cts'} or [y['me'] for y in x] != [f'p{g % 2 + 1}' for g in range(GAMES)]: no(e, r, a, 'teams, sheets or seats change within the run')
    if x[0]['teams'] != R[e, r, 'twin'][0]['teams'] or x[0]['teams'] != R[e, r ^ 1, a][0]['teams'][::-1]: no(e, r, a, "not the teams of its twin, or of its run's other half")
    if [int((y.get('learned') or ' learned 0 ').split(' learned ')[1].split()[0]) for y in x] != [(g + 1) * (a == 'read') for g in range(GAMES)]: no(e, r, a, 'learned from', next(g for g in range(GAMES) if (x[g].get('learned') or '').find(f" learned {g + 1} ") < 0), 'games, then not' if a == 'read' else 'something')
    for y in x:
        if set(y['trouble'][0]) - {'trapped'} or y['slow'][0] > 3000 or y['slowPv'][0] > 8000: bad.append((e, r, a, y['g'], y['trouble'][0], y['slow'][0], y['slowPv'][0]))
        if a == 'read': wrong += sum(y['wrong'].values())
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
print(f'  faults of ours: {len(bad)} games {bad[:5]}; replies read wrongly: {wrong}')
print('RULE:', 'A TRIAL, no verdict' if TRIAL else 'DROPPED (middle under +1)' if m < 1 else 'STOPPED until the faults are explained, whatever the number' if bad or wrong else 'goes on (middle at least +1, no fault)')
print('\nDecides nothing:')
parts = [("Metagross's search, n76", [x for x in every if x[0] == 'mg'], None), ("Salamence's search, a64", [x for x in every if x[0] == 'sal'], None), ('open sheets', [x for x in every if x[1] % 2 == 0], None), ('closed sheets', [x for x in every if x[1] % 2], None)]
parts += [(f'games {a + 1} to {b}', every, lambda y, a=a, b=b: a <= y['g'] < b) for a, b in ((0, 10), (0, 25), (25, 50), (50, 100)) if b <= GAMES]
for t, use, f in parts:
    if use: x = gap(use, f or (lambda y: True)); print(f'  {t}: {x[0]:+.2f} ± {x[1]:.2f}')
p = {a: 100 * st.mean(y['won'] for (e, r, b), x in R.items() if b == a for y in x) for a in ('twin', 'read')}; print(f"  points: twin {p['twin']:.2f}, reader {p['read']:.2f}")
q = [y for (e, r, a), x in R.items() if a == 'read' for y in x]; l = [sum(y['log'][i] for y in q) for i in range(4)]; c = [0] * 5
for (e, r, a), x in R.items():
    if a == 'read': c = [i + j for i, j in zip(c, json.loads(x[-1]['learned'].split('replies ')[1].split(']')[0] + ']'))]
pc = lambda a, b: f'{100 * a / max(1, b):.1f}%'
print(f"  replies: {l[0]}, known whole {pc(l[1], l[0])}, in part {pc(l[2], l[0])}, nothing {pc(l[3], l[0])}; no option of ours fits: {pc(c[4], c[0])}")
print(f"  moves other than the search's own: {pc(sum(y['other'] for y in q), sum(y['moves'][0] for y in q))}; longest extra time for a move {max(y['us'] for y in q) / 1000:.2f} ms, to learn after a game {max([int(y['learned'].split(' ms ')[1].split()[0]) for y in q] or [0])} ms")
print(f"  slowest move {max(y['slow'][0] for x in R.values() for y in x)} ms, preview {max(y['slowPv'][0] for x in R.values() for y in x)} ms")
