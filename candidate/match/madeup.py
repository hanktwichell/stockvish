#!/usr/bin/env python3
"""madeup.py: tries pairs.py on invented results of the job strength2: what must be counted, stopped and refused. No real game in it."""
import json, os, random, re, subprocess, sys, tempfile, copy, tarfile, io
H = os.path.dirname(os.path.abspath(__file__)); rnd = random.Random(5); src = open(f'{H}/pairs.py').read(); TEAMS = re.search(r"'strength2': dict\(.*?teams='([^']*)'\)", src).group(1); BASIC = re.search(r"BASIC = '([^']*)'", src).group(1)
PROG = next(l.split()[1] for l in open(f'{H}/../final/programs.txt') if l.startswith('g4 '))
def make():
    U = {}
    for u in range(1, 81):
        m = dict(job='strength2', unit=u, sheets='cts' if u % 2 else 'ots', ms=2000, again=700, seed=f'strength2{u}', pairs=100, notiles='', new=['dcc70495', PROG, BASIC + ':w8=1'], old=['46a47ab6', 'bbbbbbbb', BASIC], teams=TEAMS, runner='r')
        U[u] = {'match.json': m, 'clock.jsonl': [{'start': 1000}, {'from': 5000, 'to': 5600, 'gap': 600, 'forward': 600}], 'begun.0.jsonl': [dict(pair=p, g=g, **({'first': 'new'} if g else {})) for p in range(100) for g in (0, 1)],
            'games.0.jsonl': [dict(pair=p, g=g, teams=[f'a{p}', f'b{p}'][::1 - 2 * g], p1='new', winner='new' if rnd.random() < .53 else 'old', turns=8, at=[2000 + 100000 * (2 * p + g), 90000 + 100000 * (2 * p + g)], seconds=88, slow=[2100, 2200], slowPv=[6900, 6900], moves=[9, 9], trouble={'new': {}, 'old': {}}) for p in range(100) for g in (0, 1)]}
    return U
def look(U, **env):
    with tempfile.TemporaryDirectory() as d:
        for u, F in U.items():
            with tarfile.open(f'{d}/strength2.{u}.txz', 'w:xz', preset=0) as t:
                for f, x in F.items(): b = (json.dumps(x) if f == 'match.json' else ''.join(json.dumps(y) + '\n' for y in x)).encode(); i = tarfile.TarInfo(f'{u}/{f}'); i.size = len(b); t.addfile(i, io.BytesIO(b))
        p = subprocess.run([sys.executable, f'{H}/pairs.py', d, 'strength2', '80'], capture_output=True, text=True, env={**os.environ, **env}); return p.stdout + p.stderr
B = make(); ok = n = 0
def case(name, change, want, never=(), **env):
    global ok, n; U = copy.deepcopy(B); change(U); o = look(U, **env); good = all(w in o for w in want) and not any(x in o for x in never); ok += good; n += 1; print('right' if good else 'WRONG', '|', name); good or print(o[-1500:])
NUM = 'ALL GAMES, the verdict'; T = lambda U, s, x: U[7]['games.0.jsonl'][31]['trouble'].__setitem__(s, x)
case('nothing special: a score at 99%', lambda U: None, [NUM, 'intervals: 99%', 'faults of either side or the runner: 0', 'played again): 0'])
case('Salamence crashes once: no score', lambda U: T(U, 'old', {'crashes': 1, 'restarts': 1}), ['faults of either side or the runner: 1', 'unit 7 pair 15 game 1, old', 'STOPPED: no score'], [NUM]); case('the same, explained in writing: a score', lambda U: T(U, 'old', {'crashes': 1}), [NUM], ['STOPPED'], EXPLAINED='page.md')
def lucky(U, n=6, m=0):   # ours leads only through Salamence's crashes (n pairs a unit); m pairs a unit won without one
    for u in U:
        for x in U[u]['games.0.jsonl']:
            x['winner'] = 'new' if x['g'] or x['pair'] < n + m else 'old'
            if x['pair'] < n: x['trouble']['old'] = {'crashes': 1}
case('a lead that comes from its crashes alone: not shown', lucky, [NUM + ': 53.00', 'without the 480 pairs in which Salamence had a fault or the runner broke: 50.00', 'NOT SHOWN: the score holds only with'], ['SHOWN: lower end'], EXPLAINED='page.md')
case('a lead that holds without them too: shown', lambda U: lucky(U, 6, 6), [NUM + ': 56.00', ': 53.19', 'SHOWN: lower end above 50'], ['NOT SHOWN'], EXPLAINED='page.md')
case('ours has a timeout', lambda U: T(U, 'new', {'timeouts': 1}), ['STOPPED'], [NUM]); case('a hidden trap is no fault', lambda U: T(U, 'new', {'trapped': 1}), [NUM, "'trapped': 1"], ['STOPPED'])
gap = lambda U, a, b: U[7]['clock.jsonl'].append({'from': a, 'to': b, 'gap': b - a, 'forward': b - a}); void = lambda U: U[7].__setitem__('void.0.jsonl', [dict(pair=3, g=0, at=590500, until=601500, void=[], rows=[])]) or U[7]['begun.0.jsonl'].insert(6, dict(pair=3, g=0))
case('the machine stood still in a counted game', lambda U: gap(U, 250000, 260000), ['counted although the machine stood still'], [NUM]); case('a void pair with its gap in the record', lambda U: (void(U), gap(U, 590600, 601000)), [NUM, 'played again): 1', 'unit 7 pair 3: begun 2 times, 1 times void, 0 times stopped from outside'])
case('a void pair without one', void, ["the machine didn't stand still"], [NUM]); case('games nobody watched', lambda U: U[9]['clock.jsonl'].__setitem__(0, {'start': 99999999}), ['not watched by clock.py'], [NUM])
died = lambda U, **x: U[7]['begun.0.jsonl'].__setitem__(slice(8, 8), [dict(pair=4, g=0, died='made up', **x), dict(pair=4, g=0)][::1]) or U[7]['begun.0.jsonl'].insert(8, dict(pair=4, g=0))
case('the runner breaks in a player: no score', lambda U: died(U, side='old'), ['unit 7 pair 4 game 0: the runner broke by itself, in the player of old: made up', 'STOPPED: no score'], [NUM]); case('it breaks in neither: no score', died, ['in the player of neither side', 'STOPPED: no score'], [NUM])
case('the same, explained: a score, and one without this pair', lambda U: died(U, side='new'), [NUM, 'without the 1 pairs'], ['STOPPED'], EXPLAINED='page.md')
case('a pair stopped from outside: shown, no stop', lambda U: U[7]['begun.0.jsonl'].insert(8, dict(pair=4, g=0)), [NUM, 'unit 7 pair 4: begun 2 times, stopped from outside', 'or the runner: 0'], ['STOPPED'])
case('a program file that played no clean games', lambda U: U[7]['match.json']['new'].__setitem__(1, '71dc3f79'), ['no program file of g4'], [NUM]); case('other teams in one unit', lambda U: U[7]['match.json'].update(teams='b99b4aa1'), ['not what the rule says'], [NUM]); case('two units, one seed', lambda U: U[7]['match.json'].update(seed='strength29'), ['another match'], [NUM])
def ask(name, want, **change):      # what pairs.sh asks before the first game of a unit
    global ok, n; m = {**B[7]['match.json'], **change}
    with tempfile.NamedTemporaryFile('w', suffix='.json') as f: json.dump(m, f); f.flush(); p = subprocess.run([sys.executable, f'{H}/pairs.py', f.name, 'strength2', 'check'], capture_output=True, text=True)
    good = (p.returncode == 0) == want; ok += good; n += 1; print('right' if good else 'WRONG', '| before the first game:', name)
new = B[7]['match.json']['new']; ask('as the rule says', True); ask('a program nobody knows', False, new=[new[0], '71dc3f79', new[2]]); ask("g3's program", False, new=[new[0], 'f1a46446', new[2]]); ask('another network', False, new=['46a47ab6', *new[1:]]); ask('other teams', False, teams='b99b4aa1'); ask('a unit too many', False, unit=81, seed='strength281'); ask('open for closed', False, sheets='ots'); ask('another seed', False, seed='strength28')
print(ok, 'of', n, 'right'); sys.exit(ok != n)
