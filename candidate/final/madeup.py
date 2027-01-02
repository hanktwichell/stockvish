"""madeup.py DIR: tries read.py on made-up results whose true answer is known, before any real result exists. No game is played and none is read.
It writes full sets of units (bar 1: 82,000 games, bars 3 and 4 as the rules say) into DIR/NAME, runs read.py on each and compares its last line and exit code with what must come out. Then it damages a set in one place at a time: read.py must refuse, or count the fault."""
import sys, os, io, json, tarfile, random, subprocess, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; os.makedirs(D, exist_ok=True)
PROG = D + '/prog/final'; os.makedirs(PROG, exist_ok=True); os.makedirs(D + '/prog/match', exist_ok=True); [shutil.copy(f'{HERE}/{x}', PROG) for x in ('read.py', 'ours.sh', 'programs.txt', 'refused.txt')]; shutil.copy(HERE + '/../match/harness.txt', D + '/prog/match'); HARNESS = {l.split()[0]: l.split()[1] for l in open(HERE + '/../match/harness.txt') if l.strip() and l[0] != '#'}; RUN = {'play.sh': 'aaaaaaaa', 'meet.sh': 'bbbbbbbb'}      # the reader with runners.txt as after a freeze
if len(sys.argv) > 2: x = open(PROG + '/ours.sh').read(); open(PROG + '/ours.sh', 'w').write(re.sub(r'^CAND=\$\{CAND:-\w+\}$', f'CAND=${{CAND:-{sys.argv[2]}}}', x, flags=re.M)); open(PROG + '/programs.txt', 'a').write('g6 66666666 invented\n')      # madeup.py DIR BUILD: as if that one were frozen
def frozen(more=''): open(PROG + '/runners.txt', 'w').write(''.join(f'{k} {v}\n' for k, v in RUN.items()) + more)
frozen(); src = open(HERE + '/read.py').read(); cut = lambda name: eval(re.search(rf'^{name} = (.*?)(?:      #.*)?$', src, re.M).group(1), dict(dict=dict))
UNITS1, UNITS2, GAMES2, FROZEN, BASIC, TEAMS = (cut('UNITS1'), cut('UNITS2'), cut('GAMES2'), cut('FROZEN'), cut('BASIC'), re.search(r"^TEAMS = '(\w+)'", src, re.M).group(1))
CAND = re.search(r'^CAND=\$\{CAND:-(\w+)\}$', open(PROG + '/ours.sh').read(), re.M).group(1); BUILD = CAND[:-1] if CAND[-1] == 't' else CAND; OURS = {}; [OURS.setdefault(l.split()[0], []).append(l.split()[1]) for l in open(PROG + '/programs.txt') if l.strip() and l[0] != '#']; OTHER = next(k for k in OURS if k != BUILD); SET = BASIC + ':w8=1' + (':top=cb68851a:t8=1:tw=0.25' if BUILD == 'g6' else '')
names = [f'T{i:02d}' for i in range(100)]
def put(d, job, u, m, files):
    with tarfile.open(f'{d}/f1.{job}.{u}.txz', 'w') as t:
        for n, s in [('match.json', json.dumps(m)), *files]: b = s.encode(); i = tarfile.TarInfo(f'{u}/{n}'); i.size = len(b); t.addfile(i, io.BytesIO(b))
def lines(x): return ''.join(json.dumps(y) + '\n' for y in x)
CLOCK = json.dumps({'start': 1000}) + '\n' + json.dumps({'from': 5000, 'to': 5600, 'gap': 600, 'forward': 600}) + '\n'
def game(**k): return dict(refused=[], at=[2000 + 100000 * k['g'], 90000 + 100000 * k['g']], turns=8, slow=[2100, 2100], slowPv=[6900, 6900], warm=[[8200, 2000], [7000, 2000]], moves=[9, 9], quick=[0, 0], mean=[1900, 1900], why=[], **k)
FOES = {'sal-open': 'v16', 'sal-closed': 'v16', 'dra-open': 'd1141', 'dra-closed': 'd115', 'tyr-open': 't113', 'tyr-closed': 't113', 'met-open': 'm03', 'met-closed': 'm03', 'human': 'm02', 'rules': 'm02', 'd18': 'd18', 's13': 's13', **{f'hab{i}': 's13' for i in (0, 1, 2, 4, 8)}}
def base(job, u, **k): return dict(harness=[HARNESS[CAND], HARNESS[FOES[job]]] if job in UNITS1 else [HARNESS[CAND], HARNESS['v16' if job == 'nor' else CAND], HARNESS[FOES[k['foe']]]], job=job, unit=u, seed=f'final-1-{job}-{u}', build=CAND, net='dcc70495', set=SET, teams=TEAMS, runner=RUN['play.sh' if job in UNITS1 else 'meet.sh'], **k)
def bar1(d, truth, luck=0.0, team=0.0, memory=0.0, seed=1):
    """truth: our chance in points, for all matches or by name; team, memory: how much it swings with the team's name and the unit's half"""
    r = random.Random(seed); os.makedirs(d, exist_ok=True)
    for job, n in UNITS1.items():
        e, s = job.split('-'); p = truth.get(job, truth['*']) if isinstance(truth, dict) else truth; good = {x: r.gauss(0, team) for x in names}
        for u in range(1, n + 1):
            half = [r.gauss(0, memory), r.gauss(0, memory)]; g = []
            for a in range(100):
                i, j = r.sample(names, 2); q = p + half[a % 2] + good[i] + good[j]      # which two teams it is changes how our engine does against theirs
                for c in (0, 1): g.append(game(pair=a, g=c, teams=[i, j] if c == 0 else [j, i], p1='new', winner='new' if r.random() * 100 < q else 'old', trouble=dict(new={}, old={})))
            put(d, job, u, base(job, u, sheets=s, pairs=100, program=OURS[BUILD][0], opponent=FROZEN.get(e) or FROZEN[f'{e}_{s}']), [('games.0.jsonl', lines(g)), ('begun.0.jsonl', ''), ('clock.jsonl', CLOCK), ('void.0.jsonl', '')])
def bars(d, gain, linked=0.0, seed=1):
    """gain: our arm's gain over the other in points, by job (hab: with a habit, hab0: without); linked: how much the gain swings from run to run"""
    r = random.Random(seed); os.makedirs(d, exist_ok=True)
    for job, n in UNITS2.items():
        other = 'best' if job == 'nor' else 'twin'
        for u in range(1, n + 1):
            foe = {'ret': 'd18', 'str': 's13', 'nor': 'rules' if u % 2 else 'human', 'hab': ['hab1', 'hab2', 'hab4', 'hab8', 'hab0', 'hab0', 'hab0', 'hab0'][(u - 1) // 51]}[job]; w = gain['hab0' if foe == 'hab0' else job] + r.gauss(0, linked); f = []
            rows = {a: [] for a in ('cand', other)}
            for g in range(GAMES2[job]):
                t = r.sample(names, 2)
                for a in rows: rows[a].append(game(arm=a, pair=a, g=g, names=0, teams=t, p1='us', winner='us' if r.random() * 100 < 60 + (w if a == 'cand' else 0) else 'them', trouble=dict(us={}, them={})))
            put(d, job, u, base(job, u, sheets='open', games=GAMES2[job], foe=foe, programs=OURS[BUILD][0] + ' x', arms={a: '' for a in rows}), [(f'{k}.{a}.jsonl', lines(rows[a]) if k == 'games' else '') for a in rows for k in ('games', 'begun')] + [('clock.jsonl', CLOCK), ('void.cand.jsonl', '')])
def read(d, bar, **env):
    x = subprocess.run([sys.executable, PROG + '/read.py', d, bar], capture_output=True, text=True, env={**os.environ, **env}); return x.returncode, x.stdout, x.stderr
bad = 0
def want(name, d, bar, ok, show=True, **env):
    """ok: a pattern the output must have, or None: must refuse without a verdict"""
    global bad; c, o, e = read(d, bar, **env); last = o.strip().splitlines()[-1] if o.strip() else ''; good = (c != 0 and 'BAR ' not in o) if ok is None else (c == 0 and re.search(ok, o, re.S) is not None); bad += not good
    print(('as it must   ' if good else 'WRONG        ') + f'{name}: ' + (last if c == 0 else 'refused: ' + e.strip().splitlines()[-1])[:230]); 
    if not good: print(o[-3000:], e[-1500:])
def damage(d, job, u, change):
    """a copy of the unit with one thing changed; put back afterwards by the caller"""
    p = f'{d}/f1.{job}.{u}.txz'; old = open(p, 'rb').read()
    with tarfile.open(p) as t: x = {n.split('/', 1)[1]: t.extractfile(n).read().decode() for n in t.getnames()}
    m = json.loads(x.pop('match.json')); k = next(n for n in x if n.startswith('games')); g = [json.loads(l) for l in x[k].splitlines()]; change(m, g, x) if change.__code__.co_argcount == 3 else change(m, g); x[k] = lines(g); put(d, job, u, m, x.items()); return p, old
def hurt(name, d, bar, job, u, change, ok, **env):
    p, old = damage(d, job, u, change); want(name, d, bar, ok, **env); open(p, 'wb').write(old)
E1, E3 = D + '/one', D + '/two'
bar1(E1, 54); want('bar 1, truth 54 everywhere', E1, '1', r'BAR 1: PASS \[')
hurt('one game missing', E1, '1', 'met-open', 3, lambda m, g: g.pop(), None)
hurt('one game twice', E1, '1', 'met-open', 3, lambda m, g: g.append(dict(g[0])), None)
hurt('two units, one seed', E1, '1', 'met-open', 3, lambda m, g: m.update(seed='final-1-met-open-2'), None)
hurt('another opponent', E1, '1', 'tyr-open', 3, lambda m, g: m.update(opponent='0' * 40), None)
hurt("closed sheets' unit under open", E1, '1', 'dra-open', 3, lambda m, g: m.update(sheets='closed'), None)
hurt('another network of ours', E1, '1', 'sal-open', 3, lambda m, g: m.update(net='46a47ab6'), None)
hurt('another program of ours', E1, '1', 'sal-open', 3, lambda m, g: m.update(program='00000000'), None)
hurt('another build than the frozen one in one unit', E1, '1', 'sal-open', 3, lambda m, g: m.update(build=OTHER, program=OURS[OTHER][0]), None)
hurt("the other build's program under our name", E1, '1', 'sal-open', 3, lambda m, g: m.update(program=OURS[OTHER][0]), None)
hurt('no build named', E1, '1', 'sal-open', 3, lambda m, g: m.pop('build'), None)
hurt('development teams', E1, '1', 'sal-open', 3, lambda m, g: m.update(teams='b99b4aa1'), None)
hurt('another runner', E1, '1', 'sal-open', 3, lambda m, g: m.update(runner='q'), None)
frozen('play.sh cccccccc 1234567 from unit 3, made up\n'); hurt('a runner repaired by the rule, written down', E1, '1', 'sal-open', 3, lambda m, g: m.update(runner='cccccccc'), r'repaired during the test, units by play.sh aaaaaaaa play.sh cccccccc.*BAR 1: PASS'); frozen()
twice = lambda key, f, **more: lambda m, g, x: x.update({f: lines([dict(pair=key, g='warm-up'), dict(pair=key, g=0), dict(pair=key, g=0), dict(pair=key, g=1)]), **more})
hurt('a pair begun twice without a reason written: listed', E1, '1', 'sal-open', 3, twice(4, 'begun.0.jsonl'), r'stops nothing\): 1 starts in 1 pairs\n   sal-open unit 3, pair 4, on None: 1 time\n.*BAR 1: PASS')
hurt('the same when its second game was stopped', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'begun.0.jsonl': lines([dict(pair=4, g=0), dict(pair=4, g=1, first='new'), dict(pair=4, g=0), dict(pair=4, g=1, first='old')])}), r"1 starts in 1 pairs\n   sal-open unit 3, pair 4, on None: 1 time; its first game had been won by \['new'\], counted now old\n.*BAR 1: PASS")
hurt('begun twice because it was void: not listed', E1, '1', 'sal-open', 3, twice(0, 'begun.0.jsonl', **{'clock.jsonl': CLOCK + json.dumps({'from': 91000, 'to': 101000, 'gap': 10000, 'forward': 10000}) + '\n', 'void.0.jsonl': json.dumps(dict(pair=0, g=1, at=90500, until=101500)) + '\n'}), r'stops nothing\): 0 starts.*BAR 1: PASS')
hurt('begun twice because the runner broke: not listed here', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'begun.0.jsonl': lines([dict(pair=4, g=0), dict(pair=4, g=0, died='made up', side='old'), dict(pair=4, g=0), dict(pair=4, g=1)])}), r'stops nothing\): 0 starts.*BAR 1: PASS', EXPLAINED='page.md')
hurt('one illegal answer of ours', E1, '1', 'sal-open', 3, lambda m, g: g[0]['trouble']['new'].update(illegal=1), r'faults 1, 0 of them .*beside them 0 .*NOT CLEAN')
hurt('one illegal answer of theirs', E1, '1', 'sal-open', 3, lambda m, g: g[0]['trouble']['old'].update(illegal=1), r'faults 0, 0 of them .*beside them 0 .*   clean\n')
R = lambda *t, who='new': [dict(who=who, turn=x, choice='move 1, move 2', why='made up') for x in t]; ref = lambda *t: lambda m, g: (g[0]['trouble']['new'].update(trapped=len(t)), g[0].update(refused=R(*t)))
def judge(*l): shutil.copy(HERE + '/refused.txt', PROG); open(PROG + '/refused.txt', 'a').write('\n'.join(l) + '\n')
hurt('a refused choice of ours nobody has judged: no score, not decided', E1, '1', 'sal-open', 3, ref(9), None); p, old = damage(E1, 'sal-open', 3, ref(9)); c, o, e = read(E1, '1'); ok = 'sal-open 3 0 0 9 1 | move 1, move 2 | made up | NOT JUDGED' in o and 'BAR 6 IS NOT DECIDED' in e and 'by memories' not in o; bad += not ok; print('as it must   ' if ok else 'WRONG        ', 'it is named with its turn, and no score stands above it'); open(p, 'wb').write(old)
judge('sal-open 3 0 0 9 1 unknown no move shown, closed sheet'); hurt('the same, judged: nobody could have known', E1, '1', 'sal-open', 3, ref(9), r'1, 0 of them for something a player could have known, 0 not judged.*faults 0, 0 of them .*beside them 1 refused.*   clean\n.*BAR 1: PASS')
hurt('a second one on the next turn, not judged', E1, '1', 'sal-open', 3, ref(9, 10), None); judge('sal-open 3 0 0 9 1 unknown no move shown', 'sal-open 3 0 0 10 1 known Showdown had named it in turn 9'); hurt('the same, judged: known, a fault', E1, '1', 'sal-open', 3, ref(9, 10), r'faults 1, 1 of them .*beside them 1 refused.*NOT CLEAN')
judge('sal-open 3 0 0 9 1 unknown'); hurt('judged without a reason', E1, '1', 'sal-open', 3, ref(9), None); judge('sal-open 3 0 0 9 1 perhaps who knows'); hurt('judged neither known nor unknown', E1, '1', 'sal-open', 3, ref(9), None); judge()
hurt('refusals not written down', E1, '1', 'sal-open', 3, lambda m, g: g[0].pop('refused'), None); hurt("the player's count and the referee's list differ: a fault", E1, '1', 'sal-open', 3, lambda m, g: g[0]['trouble']['new'].update(trapped=1), r'do not add up.*NOT CLEAN'); hurt('a refused choice of theirs: nothing', E1, '1', 'sal-open', 3, lambda m, g: (g[0]['trouble']['old'].update(trapped=1), g[0].update(refused=R(4, who='old'))), r'our refused choices: 0.*   clean\n.*BAR 1: PASS')
hurt('the referee moved for us: a fault', E1, '1', 'sal-open', 3, lambda m, g: (g[0]['trouble']['new'].update(referee=1, trapped=2), g[0].update(refused=R(4, 4, 4))), None); judge(*[f'sal-open 3 0 0 4 {i} unknown made up' for i in (1, 2, 3)]); hurt('the same, judged: still a fault', E1, '1', 'sal-open', 3, lambda m, g: (g[0]['trouble']['new'].update(referee=1, trapped=2), g[0].update(refused=R(4, 4, 4))), r'faults 1, 0 of them.*beside them 3.*NOT CLEAN'); judge(); hurt('the referee moved for them: no score', E1, '1', 'sal-open', 3, lambda m, g: g[0]['trouble']['old'].update(referee=1), None)
OLDH = HARNESS[CAND[:-1] if CAND[-1] == 't' else 'g4t']; hurt('the right program, another harness', E1, '1', 'sal-open', 3, lambda m, g: m.update(harness=[OLDH, m['harness'][1]]), None); hurt("the opponent through ours", E1, '1', 'sal-open', 3, lambda m, g: m.update(harness=[m['harness'][0]] * 2), None); hurt('no harness written down', E1, '1', 'sal-open', 3, lambda m, g: m.pop('harness'), None)
hurt('one move of 3.2 s', E1, '1', 'sal-open', 3, lambda m, g: g[0].update(slow=[3200, 0]), r'NOT CLEAN')
hurt('one preview of 8.0 s', E1, '1', 'sal-open', 3, lambda m, g: g[0].update(slowPv=[8000, 0]), r'NOT CLEAN')
hurt('a game without a warm-up before it', E1, '1', 'sal-open', 3, lambda m, g: g[0].update(warm=None), None); hurt('the warm-up not written down', E1, '1', 'tyr-closed', 2, lambda m, g: g[7].pop('warm'), None); hurt('a warm-up preview of 8.2 s is shown and not counted', E1, '1', 'sal-open', 3, lambda m, g: None, r'slowest preview 8200 ms(.|\n)*BAR 1: PASS')
hurt('one quick answer', E1, '1', 'sal-open', 3, lambda m, g: g[0].update(quick=[1, 0]), r'under 1 s \(fine\): 1 of.*   clean\n')
G = lambda a, z: json.dumps({'from': a, 'to': z, 'gap': z - a, 'forward': z - a}) + '\n'
hurt('the opponent crashes once: no score', E1, '1', 'tyr-open', 3, lambda m, g: g[0]['trouble']['old'].update(crashes=1), None)
hurt('the same, explained: a score, and one without that pair', E1, '1', 'tyr-open', 3, lambda m, g: g[0]['trouble']['old'].update(crashes=1), r'without 1 pairs in which.*BAR 1: PASS \[', EXPLAINED='page.md')
def lucky(m, g):
    for x in g: x['trouble']['old'] = {'crashes': 1}; x['winner'] = 'new'
U = [(u, *damage(E1, 'met-open', u, lucky)) for u in range(1, 11)]; want('a match won only through crashes of the opponent', E1, '1', None); [open(p, 'wb').write(old) for _, p, old in U]
def some(m, g):      # 54 in 100 with the crashes, 50 without
    for x in g: x['winner'] = 'new' if x['pair'] < 8 or x['g'] else 'old'; x['trouble']['old'] = {'crashes': 1} if x['pair'] < 8 else {}
U = [(u, *damage(E1, 'met-open', u, some)) for u in range(1, 11)]; want('the same in 8 pairs of 100, explained: 54, but 50 without them', E1, '1', r'met-open, 2,000 games: 54.00.*without 80 pairs.*: 50.00.*BAR 1: NOT SHOWN', EXPLAINED='page.md'); [open(p, 'wb').write(old) for _, p, old in U]
hurt('the machine stood still in a counted game', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'clock.jsonl': x['clock.jsonl'] + G(50000, 60000)}), None)
hurt('a game nobody watched', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'clock.jsonl': ''}), None)
hurt('a void pair with its gap', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'clock.jsonl': x['clock.jsonl'] + G(91000, 101000), 'void.0.jsonl': json.dumps(dict(pair=0, g=1, at=90500, until=101500)) + '\n'}), r"played again\): 1 beside 82,000 counted games\n   sal-open, on None: 1\n.*BAR 1: PASS")
many = lambda m, g, x: (m.update(machine='garchomp-helper-3'), x.update({'clock.jsonl': x['clock.jsonl'] + G(91000, 101000), 'void.0.jsonl': (json.dumps(dict(pair=0, g=1, at=90500, until=101500)) + '\n') * 821}))
hurt('more than 1 void game in 100: no score', E1, '1', 'sal-open', 3, many, None); hurt('the same, explained', E1, '1', 'sal-open', 3, many, r'on garchomp-helper-3: 821\n.*BAR 1: PASS', EXPLAINED='page.md')
hurt('a void pair without one', E1, '1', 'sal-open', 3, lambda m, g, x: x.update({'void.0.jsonl': json.dumps(dict(pair=0, g=1, at=90500, until=101500)) + '\n'}), None)
died = lambda **k: lambda m, g, x: x.update({next(n for n in x if n.startswith('begun')): json.dumps(dict(pair=4, g=1, died='made up', **k)) + '\n'})
hurt('the runner breaks: no score', E1, '1', 'sal-open', 3, died(), None); hurt('the same in our player, explained: not clean', E1, '1', 'sal-open', 3, died(side='new'), r'without 1 pairs.*faults 1, .*counted as faults: 1.*NOT CLEAN', EXPLAINED='page.md'); hurt('the same in theirs: clean', E1, '1', 'sal-open', 3, died(side='old'), r'without 1 pairs.*faults 0.*   clean\n', EXPLAINED='page.md')
x = [f'{E1}/f1.met-closed.7.txz']; os.rename(x[0], x[0] + '.away'); want('one unit missing', E1, '1', None); os.rename(x[0] + '.away', x[0])
bar1(E1, {'*': 54, 'sal-open': 50}, seed=2); want('bar 1, 54, but 50 against Salamence open', E1, '1', r'BAR 1: (NOT SHOWN|FAIL)')
bar1(E1, {'*': 54, 'tyr-closed': 45}, seed=3); want('bar 1, 54, but 45 against Tyranitar closed', E1, '1', r'BAR 1: FAIL')
bar1(E1, {'*': 60, 'sal-open': 51, 'sal-closed': 51}, team=9, seed=4); want('bar 1, 51 against Salamence, swinging by 9 with each team', E1, '1', r'by teams')
bar1(E1, {'*': 60, 'met-open': 52.6}, memory=12, seed=5); want('bar 1, swinging by 12 with each memory', E1, '1', r'by memories')
full = dict(ret=8, hab=6, hab0=0, str=0, nor=6)
bars(E3, full); want('bar 3, all true', E3, '3', r'BAR 3: PASS'); want('bar 4, six points better (one point is less than 3,000 games can show here)', E3, '4', r'BAR 4: PASS')
hurt('arms with other teams', E3, '3', 'str', 3, lambda m, g: g[0].update(teams=['T98', 'T99']), None)
hurt('an arm one game short', E3, '3', 'hab', 3, lambda m, g: g.pop(), None)
hurt('bar 3: a game of one arm begun twice: listed', E3, '3', 'str', 3, lambda m, g, x: x.update({'begun.cand.jsonl': lines([dict(pair='cand', g=6), dict(pair='cand', g=7), dict(pair='cand', g=7)])}), r'stops nothing\): 1 starts in 1 games\n   str s13 unit 3, arm cand game 7, on None: 1 time\n.*BAR 3: PASS')
def his(arm): return lambda m, g, x: x.update({f'games.{arm}.jsonl': lines([dict(y, **(dict(refused=R(5, who='us'), trouble=dict(us={'trapped': 1}, them={})) if y['g'] == 2 else {})) for y in map(json.loads, x[f'games.{arm}.jsonl'].splitlines())])})
def hurt2(name, arm, ok):
    p = f'{E3}/f1.str.3.txz'; old = open(p, 'rb').read(); t = tarfile.open(p); x = {n.split('/', 1)[1]: t.extractfile(n).read().decode() for n in t.getnames()}; m = json.loads(x.pop('match.json')); his(arm)(m, None, x); put(E3, 'str', 3, m, x.items()); want(name, E3, '3', ok); open(p, 'wb').write(old)
hurt2('bar 3: a refused choice of ours, not judged', 'cand', None); judge('str 3 cand 2 5 1 unknown made up'); hurt2('the same, judged', 'cand', r'str 3 cand 2 5 1 .*beside them 1 refused.*BAR 3: PASS'); judge(); hurt2('one of the twin: nothing', 'twin', r'our refused choices: 0.*BAR 3: PASS')
hurt('a habit under another number', E3, '3', 'hab', 3, lambda m, g: m.update(foe='hab4'), None)
hurt('a stranger crashes against the twin, explained', E3, '3', 'str', 3, lambda m, g: g[0]['trouble']['them'].update(crashes=1), r'without the games.*11,999 games a side.*BAR 3: PASS', EXPLAINED='page.md'); hurt('the same, not explained', E3, '3', 'str', 3, lambda m, g: g[0]['trouble']['them'].update(crashes=1), None)
def beside(m, g, x): k = 'games.best.jsonl'; l = [json.loads(y) for y in x[k].splitlines()]; l[3]['trouble']['us'] = {'timeouts': 1}; x[k] = lines(l)
hurt('the best engine beside ours has a timeout', E3, '4', 'nor', 3, beside, None); hurt('the same, explained', E3, '4', 'nor', 3, beside, r'2,999 games a side.*faults 0.*BAR 4: PASS', EXPLAINED='page.md')
bars(E3, dict(full, hab0=6), seed=2); want('bar 3, gains as much without a habit', E3, '3', r'BAR 3: (NOT SHOWN|FAIL)')
bars(E3, dict(full, str=-6, nor=-9), seed=3); want('bar 3, loses 6 to strangers', E3, '3', r'BAR 3: FAIL'); want('bar 4, 9 points worse', E3, '4', r'BAR 4: FAIL')
bars(E3, dict(full, ret=0), seed=4); want('bar 3, no gain against returning opponents', E3, '3', r'BAR 3: (NOT SHOWN|FAIL)')
# the question before the first game of a unit (read.py MATCH.JSON check)
def ask(name, m, ok, *mode):
    global bad; p = D + '/match.json'; json.dump(m, open(p, 'w')); x = subprocess.run([sys.executable, PROG + '/read.py', p, 'check', *mode], capture_output=True, text=True); good = (x.returncode == 0) == ok; bad += not good; print(('as it must   ' if good else 'WRONG        ') + f'before the first game, {name}: ' + (x.stdout + x.stderr).strip().splitlines()[-1][:200])
one = base('sal-open', 1, sheets='open', pairs=100, program=OURS[BUILD][0], opponent=FROZEN['sal']); two = base('hab', 103, sheets='closed', games=50, foe='hab4', programs=OURS[BUILD][0] + ' x', arms=dict(cand='', twin=''))
ask('a unit of bar 1', one, True); ask('the right program, another harness', dict(one, harness=[OLDH, one['harness'][1]]), False); ask('the same in a trial', dict(one, harness=[OLDH, one['harness'][1]]), False, 'trial'); ask("bar 3: the twin through another harness", dict(two, harness=[two['harness'][0], OLDH, two['harness'][2]]), False); ask('a unit of bar 3', two, True); ask('a program nobody knows', dict(one, program='71dc3f79'), False); ask('the same in a trial: named, not refused', dict(one, program='71dc3f79'), True, 'trial'); ask("the other build's program", dict(one, program=OURS[OTHER][0]), False); ask("the other build's program in a trial", dict(one, program=OURS[OTHER][0]), False, 'trial')
ask('the other build', dict(one, build=OTHER, program=OURS[OTHER][0]), False); ask('90 pairs', dict(one, pairs=90), False); ask('another opponent', dict(one, opponent='0' * 40), False); ask('development teams', dict(one, teams='b99b4aa1'), False); ask('a unit too many', dict(one, unit=101, seed='final-1-sal-open-101'), False); ask('another seed', dict(one, seed='final-1-sal-open-2'), False); ask('another habit', dict(two, foe='hab8'), False); ask('other arms', dict(two, arms=dict(cand='', best='')), False); ask('other settings', dict(two, set=BASIC), False)
ask('another runner', dict(one, runner='cccccccc'), False); ask("meet.sh's sum for play.sh", dict(one, runner=RUN['meet.sh']), False); open(PROG + '/runners.txt', 'w').write('# not frozen yet\n'); ask('no runner written down yet', one, False); ask('the same in a trial', one, True, 'trial'); frozen()
print('ALL AS IT MUST' if not bad else f'{bad} WRONG')
