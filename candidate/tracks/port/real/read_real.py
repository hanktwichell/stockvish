#!/usr/bin/env python3
"""read_real.py DIR: the one look at the reader's real test, once every part says ALL DONE and the raw files are committed. DIR holds mg.twin.R.jsonl.xz and so on (or unpacked).
Rule (README.md): the reader's share of points less its twin's, run by run; the two runs on the same teams count as one; both engines together. DROPPED if the middle is under +1; STOPPED if there is a fault of the port, or a crash, timeout, restart or stand-in move of the other engine, whatever the number: then no number is shown until the faults are explained in writing (EXPLAINED=the page that does it); then the games count as they were played, and the verdict must also hold without the games in which the other engine had such a fault and without their partners (same run, same game) in the other arm: if the two disagree, DROPPED. Everything else printed decides nothing.
A game during which the machine stood still was void and played again, by the record of ../../../match/clock.py alone: here every counted game is held against that record once more, and every void one must have its gap in it.
begun.ARM.RUN.jsonl shows every start and every game begun. A start that ended by itself without being void (an error in a player or in series.js) is a fault: no number until it is explained; whose player threw says whose (neither: counted with ours); the game was played again, so the second number leaves it out with its partner, whoever's fault it was. A start that ended from outside (machine restarted, all killed) is shown and stops nothing. A game without its line there, or a void one: no look.
It refuses to look if a game is missing, double, of another seed or on other teams than its run, or if the reader didn't learn from every game of its run (or its twin did).
GAMES=N RUNS=N: for a trial; then there is no verdict."""
import sys, os, json, lzma, collections, statistics as st
D = sys.argv[1]; GAMES, RUNS = int(os.environ.get('GAMES', 100)), int(os.environ.get('RUNS', 20)); TRIAL = (GAMES, RUNS) != (100, 20); SEED = {'mg': '920101', 'sal': '920102'}; T = {1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 9: 2.262, 19: 2.093}
def rows(f, must=True):
    for p in (f, f + '.xz'):
        if os.path.exists(f'{D}/{p}'): return [json.loads(l) for l in (lzma.open if p.endswith('xz') else open)(f'{D}/{p}', 'rt')]
    if must: sys.exit(f'{f} is missing: no look')
    return []
R = {(e, r, a): rows(f'{e}.{a}.{r}.jsonl') for e in ('mg', 'sal') for r in range(RUNS) for a in ('twin', 'read')}
def no(*w): sys.exit(' '.join(map(str, w)) + ': no look')
V = {k: rows(f'{k[0]}.void.{k[2]}.{k[1]}.jsonl', False) for k in R}; CL = {(e, k): rows(f'{e}.clock.{2 * k + (e == "sal")}.jsonl') for e in ('mg', 'sal') for k in range((RUNS + 3) // 4)}
B = {k: rows(f'{k[0]}.begun.{k[2]}.{k[1]}.jsonl') for k in R}; died = []; outside = []
for (e, r, a), b in B.items():   # start by start: how did it end?
    if set(range(GAMES)) - {x['g'] for x in b if 'died' not in x}: no(e, r, a, 'a game counts that was never begun')
    vt = {y['at'] if isinstance(y['at'], int) else y['at'][0] for y in V[e, r, a]}; starts = []
    if vt - {x['at'] for x in b if 'died' not in x}: no(e, r, a, 'a void game that was never begun')
    for x in b:
        if x.get('g') == 'warm-up' and 'died' not in x or not starts: starts.append([])
        starts[-1].append(x)
    for i, s in enumerate(starts):
        d = next((x for x in s if 'died' in x), None); g = s[-1].get('g')
        if d: died.append((e, r, a, g, d.get('side', 'neither side'), d['died']))
        elif s[-1].get('at') in vt: pass
        elif i < len(starts) - 1: outside.append((e, r, a, g))
        elif g != GAMES - 1: no(e, r, a, 'the last start ended in game', g)
def gaps(e, r, a, b): return [x for x in CL[e, r // 4] if x.get('gap', 0) > 1000 and min(x['from'], x['to']) <= b and max(x['from'], x['to']) >= a]
def watched(e, r, a): return any('start' in x and x['start'] <= a for x in CL[e, r // 4])
bad = []; theirs = []; wrong = 0
for (e, r, a), x in R.items():
    if [(y['run'], y['g'], y['arm']) for y in x] != [(r, g, a) for g in range(GAMES)]: no(e, r, a, 'games missing or double')
    if {y['seed'] for y in x} != {'920100' if TRIAL else SEED[e]}: no(e, r, a, 'another seed', {y['seed'] for y in x})
    if len({tuple(y['teams']) for y in x}) != 1 or {y['sheets'] for y in x} != {'ots' if r % 4 < 2 else 'cts'} or [y['me'] for y in x] != [f'p{g % 2 + 1}' for g in range(GAMES)]: no(e, r, a, 'teams, sheets or seats change within the run')
    if x[0]['teams'] != R[e, r, 'twin'][0]['teams'] or x[0]['teams'] != R[e, r ^ 1, a][0]['teams'][::-1]: no(e, r, a, "not the teams of its twin, or of its run's other half")
    if [int((y.get('learned') or ' learned 0 ').split(' learned ')[1].split()[0]) for y in x] != [(g + 1) * (a == 'read') for g in range(GAMES)]: no(e, r, a, 'learned from', next(g for g in range(GAMES) if (x[g].get('learned') or '').find(f" learned {g + 1} ") < 0), 'games, then not' if a == 'read' else 'something')
    for y in x:
        if not watched(e, r, y['at'][0]): no(e, r, a, 'game', y['g'], "wasn't watched by clock.py")
        if gaps(e, r, *y['at']): no(e, r, a, 'game', y['g'], 'counts although the machine stood still in it')
        t = {k: n for k, n in y['trouble'][1].items() if k in ('crashes', 'timeouts', 'restarts', 'fallbacks')}
        if t: theirs.append((e, r, a, y['g'], t))
        if set(y['trouble'][0]) - {'trapped'} or y['slow'][0] > 3000 or y['slowPv'][0] > 8000: bad.append((e, r, a, y['g'], y['trouble'][0], y['slow'][0], y['slowPv'][0]))
        if a == 'read': wrong += sum(y['wrong'].values())
    for y in V[e, r, a]:
        if not gaps(e, r, y['at'] if y['g'] == 'warm-up' or 'died' in y else y['at'][0], y['until']): no(e, r, a, 'game', y['g'], "is void, but the machine didn't stand still")
def gap(use, which=lambda y: True):
    d = []
    for e, k in use:
        v = []
        for r in (2 * k, 2 * k + 1):
            m = {a: [y['won'] for y in R[e, r, a] if which(y)] for a in ('twin', 'read')}; v.append(100 * (st.mean(m['read']) - st.mean(m['twin'])))
        d.append(st.mean(v))
    n = len(d); return st.mean(d), (T.get(n - 1, 2 + 2.4 / max(1, n - 1)) * st.stdev(d) / n ** .5) if n > 1 else float('nan'), n
print(f'Faults of ours: {len(bad)} games {bad[:20]}; replies read wrongly: {wrong}')
print('Faults of the other engine: ' + '; '.join(f"{a} {len(l)} games {l[:20] or ''}".rstrip() for a in ('twin', 'read') for l in [[x for x in theirs if x[2] == a]]))
print('Void, the machine stood still (played again): ' + ', '.join(f"{a} {sum(len([y for y in v if y['g'] != 'warm-up']) for k, v in V.items() if k[2] == a)} games" for a in ('twin', 'read')))
print(f'The runner broke by itself (the game was played again): {len(died)}' + ''.join(f'\n  {e} {a} run {r} game {g}, {s}: {w}' for e, r, a, g, s, w in died[:20]))
print(f'Stopped from outside (went on or played again, no fault): {len(outside)} {outside[:20]}')
mine = [x for x in died if x[4] != 'foe']
if (bad or wrong or theirs or died) and not os.environ.get('EXPLAINED'): sys.exit('STOPPED: no number until these are explained in writing (EXPLAINED=page)')
every = [(e, k) for e in ('mg', 'sal') for k in range(RUNS // 2)]; m, w, n = gap(every); out = {(e, r, g) for e, r, a, g, t in theirs} | {(e, r, g) for e, r, a, g, s, w in died if g != 'warm-up'}
print(f'The reader less its twin: {m:+.2f} ± {w:.2f} points (95%), {n} pairs of teams, {sum(map(len, R.values()))} games')
low = m
if out:
    for (e, r, a), x in R.items():
        for y in x: y['left'] = (e, r, y['g']) in out
    m2, w2, n2 = gap(every, lambda y: not y['left']); low = min(m, m2); print(f"Without {len(out)} games with a fault of the other engine, or played again because the runner broke, and their {len(out)} partners: {m2:+.2f} ± {w2:.2f}")
print('RULE:', 'A TRIAL, no verdict' if TRIAL else 'DROPPED (middle under +1' + (' without the faulty games: the two disagree)' if m >= 1 else ')') if low < 1 else 'goes on (middle at least +1' + (', faults explained in ' + os.environ['EXPLAINED'] if bad or wrong or theirs or died else ', no fault') + ')' + ('; a fault of OURS stands: the road stays stopped until the manager has accepted its explanation' if bad or wrong or mine else ''))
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
print(f"  slowest move {max(y['slow'][0] for x in R.values() for y in x)} ms, preview {max(y['slowPv'][0] for x in R.values() for y in x)} ms; the other engine {max(y['slow'][1] for x in R.values() for y in x)} and {max(y['slowPv'][1] for x in R.values() for y in x)} ms")
o = {a: sum((collections.Counter(y['trouble'][1]) for (e, r, b), x in R.items() if b == a for y in x), collections.Counter()) for a in ('twin', 'read')}; print(f"  all that the other engine's harness counted: twin {dict(o['twin'])}, reader {dict(o['read'])}")
