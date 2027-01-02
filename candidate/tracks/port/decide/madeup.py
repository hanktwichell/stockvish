#!/usr/bin/env python3
"""madeup.py: tries read_decide.py on invented results: what must be counted, stopped and refused. No real game in it."""
import json, os, random, subprocess, sys, tempfile, copy
H = os.path.dirname(os.path.abspath(__file__)); G, N = 100, 80; rnd = random.Random(7)
src = open(f'{H}/read_decide.py').read(); HARNESS = {l.split()[0]: l.split()[1] for l in open(f'{H}/../../../match/harness.txt') if l.strip() and l[0] != '#'}; PLAYED = {e: f'g7 66666666 {HARNESS["g7"]} {HARNESS[x]}' for e, x in (('dra', 'd112'), ('tyr', 't19'))}
READ = f'{H}/.try.read_decide.py'; open(READ, 'w').write(__import__('re').sub(r"(?m)^WANT = .*$", "WANT = 'g7', ('66666666',)", src)); __import__('atexit').register(os.remove, READ)      # the reader as if an invented program had had its trials
def make():
    F = {}
    for e, seed in (('dra', '940101'), ('tyr', '940102')):
        for k in range(N // 2): F[f'{e}.clock.{k}.jsonl'] = [{'start': 1000}, {'from': 5000, 'to': 5700, 'gap': 700, 'forward': 700}]
        for r in range(N):
            t = ['A', 'B'] if r % 2 == 0 else ['B', 'A']
            for a in ('twin', 'read'):
                F[f'{e}.{a}.{r}.jsonl'] = [dict(run=r, g=g, arm=a, seed=seed, sheets='ots' if r % 4 < 2 else 'cts', teams=[x + str(r >> 1) for x in t], me=f'p{g % 2 + 1}', won=float(rnd.random() < .6), turns=8, at=[2000 + g * 100000, 90000 + g * 100000], seconds=88, slow=[2100, 2100], slowPv=[6900, 7000], moves=[9, 9], after=3, trouble=[{}, {}], played=PLAYED[e], refused=[],
                    **(dict(other=1, us=40, log=[9, 5, 3, 1], wrong={}, show=[], learned=f'info read learned {g + 1} ms 2 replies [1,2,3,4,0]') if a == 'read' else {})) for g in range(G)]
                F[f'{e}.begun.{a}.{r}.jsonl'] = [dict(run=r, g='warm-up', arm=a, at=1500)] + [dict(run=r, g=g, arm=a, at=2000 + g * 100000) for g in range(G)]
    return F
def look(F, **env):
    with tempfile.TemporaryDirectory() as d:
        for f, x in F.items(): open(f'{d}/{f}', 'w').write(''.join(json.dumps(y) + '\n' for y in x))
        p = subprocess.run([sys.executable, READ, d], capture_output=True, text=True, env={**os.environ, **env}); return p.stdout + p.stderr
B = make(); ok = 0
def case(name, change, want, never=(), **env):
    global ok; F = copy.deepcopy(B); change(F); o = look(F, **env); good = all(w in o for w in want) and not any(n in o for n in never); ok += good; print('right' if good else 'WRONG', '|', name); good or print(o)
NUM = 'The reader less its twin'
case('nothing special, two alike: a number, dropped', lambda F: None, [NUM, 'RULE: DROPPED (the lower 99% end is not above 0)', '80 pairs of teams, 32000 games', 'Faults of ours: 0', 'twin 0 games; read 0 games'])
def crash(F):
    for g in range(20): F['dra.read.3.jsonl'][g]['trouble'][1] = {'crashes': 1, 'restarts': 1}
case('the other engine crashes 20 times in one arm: no number', crash, ['twin 0 games; read 20 games', 'STOPPED: no number'], [NUM]); case('the same, explained in writing: a number, and one without these games', crash, [NUM, 'read 20 games', 'Without 20 games'], ['STOPPED'], EXPLAINED='page.md')
def lucky(F):   # the reader's lead comes from crashes alone
    for r in range(N):
        for e in ('dra', 'tyr'):
            for g in range(G):
                a, b = F[f'{e}.twin.{r}.jsonl'][g], F[f'{e}.read.{r}.jsonl'][g]; b['won'] = a['won']
                if g < 6: a['won'], b['won'] = 0.0, 1.0; b['trouble'][1] = {'crashes': 1}
case('a lead that comes from their crashes alone: dropped', lucky, [NUM + ': +6.00', 'Without 960 games', ': +0.00 ±', 'RULE: DROPPED', 'the two disagree'], ['PASSED'], EXPLAINED='page.md')
def good(F):
    lucky(F)
    for r in range(N):
        for e in ('dra', 'tyr'):
            for g in range(6, 12): F[f'{e}.twin.{r}.jsonl'][g]['won'], F[f'{e}.read.{r}.jsonl'][g]['won'] = 0.0, 1.0
case('a lead that holds without them too: goes on', good, [NUM + ': +12.00', ': +6.38 ±', 'PASSED', 'faults explained in page.md'], ['DROPPED', 'OURS stands'], EXPLAINED='page.md')
for k in ('timeouts', 'fallbacks'): case(f'one of the other engine: {k}', lambda F: F['tyr.twin.7.jsonl'][50]['trouble'].__setitem__(1, {k: 1}), ['twin 1 games', 'STOPPED: no number'], [NUM])
case('the other engine is refused a move: shown, no stop', lambda F: F['tyr.twin.7.jsonl'][50]['trouble'].__setitem__(1, {'rejected': 1, 'trapped': 1}), [NUM, "'rejected': 1"], ['STOPPED'])
case('a move of ours takes 3,001 ms', lambda F: F['dra.read.0.jsonl'][5]['slow'].__setitem__(0, 3001), ['Faults of ours: 1', 'STOPPED'], [NUM])
case('the same, explained: still says that ours stands', lambda F: (good(F), F['dra.read.0.jsonl'][50]['slow'].__setitem__(0, 3001)), [NUM, 'a fault of OURS stands'], EXPLAINED='page.md')
case('a reply read wrongly', lambda F: F['dra.read.0.jsonl'][5]['wrong'].__setitem__('move', 1), ['replies read wrongly: 1', 'STOPPED'], [NUM])
gap = lambda F, a, b: F['dra.clock.0.jsonl'].append({'from': a, 'to': b, 'gap': b - a, 'forward': b - a})
case('the machine stood still in a counted game', lambda F: gap(F, 250000, 260000), ['counts although the machine stood still'], [NUM])
case('the machine stood still between two games', lambda F: gap(F, 91000, 101000), [NUM], ['no look'])
again = lambda F, f, g, end=None, at=190500: F[f].__setitem__(slice(g + 1, g + 1), [dict(run=1, g=g, at=at)] + ([dict(run=1, g=g, at=at, **end)] if end else []) + [dict(run=1, g='warm-up', at=at + 1000)])      # game g begun once more before the one that counts
void = lambda F, **x: (F.__setitem__('dra.void.read.1.jsonl', [dict(run=1, g=2, arm='read', at=[190500, 199000], until=199500, void=[], won=1.0, **x)]), again(F, 'dra.begun.read.1.jsonl', 2))
case('a void game with its gap in the record', lambda F: (void(F), gap(F, 191000, 198000)), [NUM, 'twin 0 games, read 1 games', 'Stopped from outside (went on or played again, no fault): 0', 'no fault)']); case('a void game without one', void, ["the machine didn't stand still"], [NUM])
case('a game nobody watched', lambda F: F['dra.clock.2.jsonl'].__setitem__(0, {'start': 150000}), ["wasn't watched"], [NUM]); case("a machine's record is missing", lambda F: F.pop('tyr.clock.3.jsonl'), ['is missing'], [NUM])
case('a game is missing', lambda F: F['dra.twin.9.jsonl'].pop(), ['missing or double'], [NUM]); case('a game not learned from', lambda F: F['tyr.read.2.jsonl'][9].__setitem__('learned', None), ['learned from'], [NUM]); case('another seed', lambda F: F['dra.twin.9.jsonl'][0].__setitem__('seed', '1'), ['another seed'], [NUM])
broke = lambda side, g=2: lambda F: again(F, 'dra.begun.read.1.jsonl', g, dict(died='made up', **({'side': side} if side else {})))
case('the runner breaks in a player of ours: no number', broke('ours'), ['broke by itself (the game was played again): 1', 'dra read run 1 game 2, ours: made up', 'STOPPED: no number'], [NUM])
case('the same, explained: both numbers, and ours stands', lambda F: (good(F), broke('ours', 40)(F)), [NUM, 'Without 961 games', 'OURS stands'], ['STOPPED'], EXPLAINED='page.md')
case('it breaks in the other engine, explained: both numbers, ours has no fault', lambda F: (good(F), broke('foe', 40)(F)), [NUM, 'Without 961 games', 'faults explained in page.md'], ['STOPPED', 'OURS stands'], EXPLAINED='page.md')
case('it breaks in neither: no number', broke(None), ['neither side: made up', 'STOPPED: no number'], [NUM])
case('stopped from outside in a game: shown, no stop', lambda F: again(F, 'dra.begun.read.1.jsonl', 2), [NUM, "no fault): 1 [('dra', 1, 'read', 2)]", 'broke by itself (the game was played again): 0'], ['STOPPED', 'Without'])
def sly(F):   # whenever the reader is about to lose, the runner breaks, and the game played instead is won
    for e in ('dra', 'tyr'):
        for r in range(N):
            for g in range(G):
                a, b = F[f'{e}.twin.{r}.jsonl'][g], F[f'{e}.read.{r}.jsonl'][g]; b['won'] = a['won']
            for g in range(5, 0, -1): F[f'{e}.twin.{r}.jsonl'][g]['won'] = 0.0; F[f'{e}.read.{r}.jsonl'][g]['won'] = 1.0; again(F, f'{e}.begun.read.{r}.jsonl', g, dict(died='made up', side='foe'))
case('a lead that comes from games played again: dropped', sly, [NUM + ': +5.00', 'Without 800 games', ': +0.00 ±', 'RULE: DROPPED', 'the two disagree'], ['PASSED'], EXPLAINED='page.md')
case('a counted game that was never begun', lambda F: F['tyr.begun.twin.3.jsonl'].pop(7), ['never begun'], [NUM]); case('no record of the starts', lambda F: F.pop('tyr.begun.twin.3.jsonl'), ['is missing'], [NUM])
def gain(x):   # about x points more for the reader, by chance game by game
    def f(F):
        for e in ('dra', 'tyr'):
            for r in range(N):
                for y in F[f'{e}.read.{r}.jsonl']: y['won'] = float(rnd.random() < .6 + x / 100)
                for y in F[f'{e}.twin.{r}.jsonl']: y['won'] = float(rnd.random() < .6)
    return f
case('about four points better: passed', gain(4), [NUM, 'RULE: PASSED', 'no fault'], ['DROPPED']); case('half a point better: dropped', gain(.5), [NUM, 'RULE: DROPPED'], ['PASSED'])
def exact(dra, tyr, crashed=0):   # so many games in 100 more for the reader in every run, not by chance; then `crashed` more that it won by a crash of the other engine
    def f(F):
        for e, x in (('dra', dra), ('tyr', tyr)):
            for r in range(N):
                for a, n in (('twin', 60), ('read', 60 + x)):
                    for g, y in enumerate(F[f'{e}.{a}.{r}.jsonl']): y['won'] = float(g < n)
                for y in F[f'{e}.read.{r}.jsonl'][90:90 + crashed]: y['won'] = 1.0; y['trouble'][1] = {'crashes': 1}
    return f
B_ = 'FOR THE BUILD, in odds: '
case('one point better everywhere: the match is won, not enough for the build', exact(1, 1), [NUM + ': +1.00 ± 0.00', 'RULE: PASSED', B_ + '+0.042 (Dragonite +0.042, Tyranitar +0.042), needed +0.076 in the middle: NOT MET'], [': met'])
case('two points better: enough', exact(2, 2), ['RULE: PASSED', B_ + '+0.084 (', ': met'], ['NOT MET'])
case('much against one, a little less than nothing against the other: the mean counts', exact(8, -2), ['RULE: PASSED', B_ + '+0.13', 'Dragonite +0.348, Tyranitar -0.083', ': met'], ['NOT MET'])
case('the match is lost: said there too', exact(-1, -1), ['RULE: DROPPED', 'NOT MET, and the match itself is lost'])
case('enough only with the games they crashed in', exact(1, 1, 2), ['RULE: PASSED', B_ + '+0.127 (', 'without the faulty games +0.0', 'NOT MET'], [': met'], EXPLAINED='page.md')
played = lambda v, f='dra.read.3.jsonl': lambda F: [y.update(played=v) if v else y.pop('played') for y in F[f]]
case('the right program through the repaired harness in one run', played(f'g7 66666666 {HARNESS["g7t"]} {HARNESS["d112"]}'), ['both arms without told.patch', 'no look'], [NUM]); case('another program', played(f'g7 77777777 {HARNESS["g7"]} {HARNESS["d112"]}'), ['not what the rule names', 'no look'], [NUM]); case('not written down which', played(None), ['no look'], [NUM]); case("Tyranitar's harness for Dragonite", played(PLAYED['tyr']), ['harness.txt: no look'], [NUM])
case('a refused choice of ours: listed, no stop', lambda F: F['dra.read.3.jsonl'][5].update(refused=[dict(who='ours', turn=4, choice='move 1', why='made up')], trouble=[{'trapped': 1}, {}]), [NUM, 'refused (listed, stop nothing here): 1', "('dra', 3, 'read', 5, 4, 'move 1', 'made up')"], ['STOPPED']); case('the referee moved for us: no number', lambda F: F['dra.read.3.jsonl'][5]['trouble'][0].update(referee=1), ['Faults of ours: 1', 'STOPPED: no number'], [NUM]); case('the referee moved for them: no number', lambda F: F['dra.read.3.jsonl'][5]['trouble'][1].update(referee=1), ['read 1 games', 'STOPPED: no number'], [NUM])
def ask(name, want, *a, f=READ):      # what decide.sh asks before every pair
    global ok; p = subprocess.run([sys.executable, f, 'check', *a], capture_output=True, text=True); good = (p.returncode == 0) == want; ok += good; print('right' if good else 'WRONG', '| before a pair:', name, '|', p.stderr.strip()[:150])
ask('as the rule says', True, 'dra', *PLAYED['dra'].split()); ask('the repaired harness', False, 'dra', 'g7', '66666666', HARNESS['g7t'], HARNESS['d112']); ask('the same in a trial', False, 'dra', 'g7', '66666666', HARNESS['g7t'], HARNESS['d112'], 'trial'); ask('another program', False, 'dra', 'g7', '77777777', HARNESS['g7'], HARNESS['d112']); ask('another program in a trial', True, 'tyr', 'g7', '77777777', HARNESS['g7'], HARNESS['t19'], 'trial'); ask('the build without the second opinion', False, 'dra', 'g5', '66666666', HARNESS['g5'], HARNESS['d112'])
print(ok, 'right'); sys.exit(ok != 48)
