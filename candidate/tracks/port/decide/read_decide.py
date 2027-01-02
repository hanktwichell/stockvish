#!/usr/bin/env python3
"""read_decide.py DIR: the one look at the reader's deciding match, once all 80 pairs of runs are played, counted by gather.sh and the raw files committed. DIR holds dra.twin.R.jsonl.xz and so on (or unpacked).
Rule (README.md): the reader's share of points less its twin's, run by run; the two runs on the same teams count as one, 80 in all, both engines together. PASSED only if the lower end of the 99% interval is above 0, else DROPPED. One look, nothing is added near the line.
Faults, games that broke off and games during which the machine stood still: as in ../real/read_real.py, of which this is a copy with other opponents, sizes and the other rule. No number while a fault of either side or of the runner isn't explained in writing (EXPLAINED=page); then the verdict must also hold without those games and their partners (same run, same game) in the other arm: if the two disagree, DROPPED.
It refuses to look if a game is missing, double, of another seed or on other teams than its run, if nobody watched it, or if the reader didn't learn from every game of its run (or its twin did).
FOR THE BUILD (Jan 2, 2027): a second line, apart from the verdict: the reader only goes into the build if its gain in odds, ln(p / (1 - p)) of each engine, mean of the two, is 0.076 or more in the middle, with and without the faulty games.
Every game keeps which build of ours played it, its program's sum and the harness of both sides (PLAYED, decide.sh); they must be what stands here in WANT, written by hand before the first game, and the opponents' of ../../../match/harness.txt.
read_decide.py check dra|tyr BUILD PROGRAM HARNESS HARNESS [trial]: only asks whether the look will take them; decide.sh does before every pair.
GAMES=N RUNS=N: for a trial (RUNS: runs against each engine); then there is no verdict."""
import sys, os, json, lzma, math, collections, statistics as st
WANT = 'NOT YET', ()      # the build of both arms (g7t, g5t, ...) and its program files, from the trials; before the first game
OURS = '0deeb967'      # the harness of g5 and g7, in BOTH arms: the twin is the same program through the same harness, without `rd=`
HARNESS = {l.split()[0]: l.split()[1] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../match/harness.txt')) if l.strip() and l[0] != '#'}
def taken(e, played, trial):
    b, x, *h = (played or '? ?').split()
    if (b != WANT[0] or x not in WANT[1]) and not trial: return f'build {b}, program {x}: not what the rule names, {WANT[0]} {" ".join(WANT[1])}'
    if not trial and h[:1] != [OURS]: return f'our side plays through harness {h[0] if h else "?"}, not {OURS}: both arms without told.patch (the manager, Jan 2)'
    w = [HARNESS.get(b), HARNESS[{'dra': 'd112', 'tyr': 't19'}[e]]]; return None if h == w else f'harness {" ".join(h) or "not written down"}, not {w}: ../../../match/harness.txt'
if sys.argv[1] == 'check': sys.exit(taken(sys.argv[2], ' '.join(sys.argv[3:7]), sys.argv[7:] == ['trial']))
D = sys.argv[1]; GAMES, RUNS = int(os.environ.get('GAMES', 100)), int(os.environ.get('RUNS', 80)); TRIAL = (GAMES, RUNS) != (100, 80); SEED = {'dra': '940101', 'tyr': '940102'}; NEED = 0.076
def t99(n):   # the factor of a 99% interval with n degrees of freedom (to 0.002 from 9 on)
    z = st.NormalDist().inv_cdf(.995); return z + (z**3 + z) / (4 * n) + (5 * z**5 + 16 * z**3 + 3 * z) / (96 * n**2) + (3 * z**7 + 19 * z**5 + 17 * z**3 - 15 * z) / (384 * n**3)
def rows(f, must=True):
    for p in (f, f + '.xz'):
        if os.path.exists(f'{D}/{p}'): return [json.loads(l) for l in (lzma.open if p.endswith('xz') else open)(f'{D}/{p}', 'rt')]
    if must: sys.exit(f'{f} is missing: no look')
    return []
R = {(e, r, a): rows(f'{e}.{a}.{r}.jsonl') for e in ('dra', 'tyr') for r in range(RUNS) for a in ('twin', 'read')}
def no(*w): sys.exit(' '.join(map(str, w)) + ': no look')
V = {k: rows(f'{k[0]}.void.{k[2]}.{k[1]}.jsonl', False) for k in R}; CL = {(e, k): rows(f'{e}.clock.{k}.jsonl') for e in ('dra', 'tyr') for k in range((RUNS + 1) // 2)}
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
def gaps(e, r, a, b): return [x for x in CL[e, r // 2] if x.get('gap', 0) > 1000 and min(x['from'], x['to']) <= b and max(x['from'], x['to']) >= a]
def watched(e, r, a): return any('start' in x and x['start'] <= a for x in CL[e, r // 2])
bad = []; theirs = []; wrong = 0
for (e, r, a), x in R.items():
    if [(y['run'], y['g'], y['arm']) for y in x] != [(r, g, a) for g in range(GAMES)]: no(e, r, a, 'games missing or double')
    if {y['seed'] for y in x} != {'940100' if TRIAL else SEED[e]}: no(e, r, a, 'another seed', {y['seed'] for y in x})
    if t := {taken(e, y.get('played'), TRIAL) for y in x} - {None}: no(e, r, a, *t)
    if len({tuple(y['teams']) for y in x}) != 1 or {y['sheets'] for y in x} != {'ots' if r % 4 < 2 else 'cts'} or [y['me'] for y in x] != [f'p{g % 2 + 1}' for g in range(GAMES)]: no(e, r, a, 'teams, sheets or seats change within the run')
    if x[0]['teams'] != R[e, r, 'twin'][0]['teams'] or x[0]['teams'] != R[e, r ^ 1, a][0]['teams'][::-1]: no(e, r, a, "not the teams of its twin, or of its run's other half")
    if [int((y.get('learned') or ' learned 0 ').split(' learned ')[1].split()[0]) for y in x] != [(g + 1) * (a == 'read') for g in range(GAMES)]: no(e, r, a, 'learned from', next(g for g in range(GAMES) if (x[g].get('learned') or '').find(f" learned {g + 1} ") < 0), 'games, then not' if a == 'read' else 'something')
    for y in x:
        if not watched(e, r, y['at'][0]): no(e, r, a, 'game', y['g'], "wasn't watched by clock.py")
        if gaps(e, r, *y['at']): no(e, r, a, 'game', y['g'], 'counts although the machine stood still in it')
        t = {k: n for k, n in y['trouble'][1].items() if k in ('crashes', 'timeouts', 'restarts', 'fallbacks', 'referee')}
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
    n = len(d); return st.mean(d), (t99(n - 1) * st.stdev(d) / n ** .5) if n > 1 else float('nan'), n
print(f'Faults of ours: {len(bad)} games {bad[:20]}; replies read wrongly: {wrong}')
q = [(e, r, a, y['g'], z['turn'], z['choice'], z['why']) for (e, r, a), x in R.items() for y in x for z in y.get('refused') or [] if z['who'] == 'ours']; print(f'Our choices that Showdown refused (listed, stop nothing here): {len(q)}' + ''.join(f'\n  {x}' for x in q[:50]))
print('Faults of the other engine: ' + '; '.join(f"{a} {len(l)} games {l[:20] or ''}".rstrip() for a in ('twin', 'read') for l in [[x for x in theirs if x[2] == a]]))
print('Void, the machine stood still (played again): ' + ', '.join(f"{a} {sum(len([y for y in v if y['g'] != 'warm-up']) for k, v in V.items() if k[2] == a)} games" for a in ('twin', 'read')))
print(f'The runner broke by itself (the game was played again): {len(died)}' + ''.join(f'\n  {e} {a} run {r} game {g}, {s}: {w}' for e, r, a, g, s, w in died[:20]))
print(f'Stopped from outside (went on or played again, no fault): {len(outside)} {outside[:20]}')
mine = [x for x in died if x[4] != 'foe']
if (bad or wrong or theirs or died) and not os.environ.get('EXPLAINED'): sys.exit('STOPPED: no number until these are explained in writing (EXPLAINED=page)')
every = [(e, k) for e in ('dra', 'tyr') for k in range(RUNS // 2)]; m, w, n = gap(every); out = {(e, r, g) for e, r, a, g, t in theirs} | {(e, r, g) for e, r, a, g, s, w in died if g != 'warm-up'}
print(f'The reader less its twin: {m:+.2f} ± {w:.2f} points (99%) [{m - w:+.2f}, {m + w:+.2f}], {n} pairs of teams, {sum(map(len, R.values()))} games')
low = m - w
if out:
    for (e, r, a), x in R.items():
        for y in x: y['left'] = (e, r, y['g']) in out
    m2, w2, n2 = gap(every, lambda y: not y['left']); low = min(m - w, m2 - w2); print(f"Without {len(out)} games with a fault of the other engine, or played again because the runner broke, and their {len(out)} partners: {m2:+.2f} ± {w2:.2f} [{m2 - w2:+.2f}, {m2 + w2:+.2f}]")
print('RULE:', 'A TRIAL, no verdict' if TRIAL else 'DROPPED (the lower 99% end is not above 0' + (' without the faulty games: the two disagree)' if m - w > 0 else ')') if not low > 0 else 'PASSED (the lower 99% end is above 0' + (', faults explained in ' + os.environ['EXPLAINED'] if bad or wrong or theirs or died else ', no fault') + ')' + ('; a fault of OURS stands: the road stays stopped until the manager has accepted its explanation' if bad or wrong or mine else ''))
# for the build alone (README.md; READER_MATCH.md, section 7): the gain in odds, each engine, mean of the two, at least as large as the loss of switcher2
def odds(which=lambda y: True):
    s = {(e, a): [y['won'] for (d, r, b), x in R.items() if (d, b) == (e, a) for y in x if which(y)] for e in ('dra', 'tyr') for a in ('twin', 'read')}; s = {k: st.mean(v) for k, v in s.items()}
    return [math.log(s[e, 'read'] / (1 - s[e, 'read'])) - math.log(s[e, 'twin'] / (1 - s[e, 'twin'])) for e in ('dra', 'tyr')]
if not TRIAL:
    o = [odds()] + ([odds(lambda y: not y['left'])] if out else []); x = min(st.mean(y) for y in o)
    print('FOR THE BUILD, in odds: ' + '; without the faulty games '.join(f'{st.mean(y):+.3f} (Dragonite {y[0]:+.3f}, Tyranitar {y[1]:+.3f})' for y in o) + f', needed {NEED:+.3f} in the middle: ' + ('met' if x >= NEED else 'NOT MET') + ('' if low > 0 else ', and the match itself is lost'))
print('\nDecides nothing (99%):')
parts = [('Dragonite v1.12', [x for x in every if x[0] == 'dra'], None), ('Tyranitar v1.10', [x for x in every if x[0] == 'tyr'], None), ('open sheets', [x for x in every if x[1] % 2 == 0], None), ('closed sheets', [x for x in every if x[1] % 2], None)]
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
