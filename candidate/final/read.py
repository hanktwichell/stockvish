"""read.py DIR BAR [trial]: the one look at bars 1, 3 and 4 of the final test. DIR holds f1.JOB.U.txz from play.sh and meet.sh. BAR: 1, 3 or 4. Written before any game of the test; every rule below is that of ../docs/FINAL_TEST_DETAILS.md.
It refuses when a unit or game is missing or double, a seed comes twice, or a unit isn't what the rules say (engine commit, networks, settings, teams, runner). With `trial` it takes the units that are there, prints no score, only faults, clocks and whether everything can be read.
Also (accepted by the owner on Jan 1, 20:25 UTC): a game during which the machine stood still is void by the record of ../match/clock.py alone and was played again; every counted and every void game is held against that record here. Void games are listed by opponent and machine; more than 1 in 100 of the bar's games: no score until explained (the manager, Jan 1: our own program could starve a machine). A crash, timeout, restart or stand-in move of the OTHER side, and a break of the program that plays the games (../match/died.py; the game was played again), are listed first, and no score is shown until they are explained in writing (EXPLAINED=page); then a line passes only if it also passes without these games (bar 1: without the pair; bars 3 and 4: without the game in both arms).
Refused choices of ours (the manager, Jan 2, 2027; the owner's words of Dec 31: listed, not counted, is a choice refused "for something no player could have known"): EVERY one is listed by unit, pair, game and turn, and bar 6 is NOT DECIDED, and no score shown, until refused.txt says of each whether a player could have known it. One that a player could have known is a fault. Whoever judges reads the game with refused.py, which doesn't say who won.
Both sides' harness (../match/harness.py) must be that of the frozen build and of the opponent: the program's own sum doesn't show a changed harness.
Verdicts: pass, fail or not shown. Intervals are 95%; where games are linked, the wider of two ways of counting decides.
read.py MATCH.JSON check [trial]: only asks whether the reader will take this unit; play.sh and meet.sh call it before the first game of every unit, so that nothing is played that is refused at the end. In a trial a program file nobody knows is named, not refused.
"""
import sys, os, json, math, glob, re, tarfile, collections
D, BAR, TRY = sys.argv[1], sys.argv[2], sys.argv[3:] in (['trial'], ['older']); OLDER = sys.argv[3:] == ['older']      # older: a trial against older engines in the four's place (older.sh)
BASIC = 'floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own'
HERE = os.path.dirname(os.path.abspath(__file__)); OURS = collections.defaultdict(set); [OURS[l.split()[0]].add(l.split()[1]) for l in open(HERE + '/programs.txt') if l.strip() and l[0] != '#']      # the program files of each build
CAND = re.search(r'^CAND=\$\{CAND:-(\w+)\}$', open(HERE + '/ours.sh').read(), re.M).group(1); builds = set()      # the build set at the freeze
HARNESS = {l.split()[0]: l.split()[1] for l in open(HERE + '/../match/harness.txt') if l.strip() and l[0] != '#'}; FOES = dict(sal='v16', dra_open='d1141', dra_closed='d115', tyr='t113', met='m03', hab1='s13', hab2='s13', hab4='s13', hab8='s13', hab0='s13', human='m02', rules='m02')      # whose harness an opponent plays through
PROGRAM = lambda b: OURS[b[:-1] if b and b[-1] == 't' else b]; SECOND = lambda b: ':top=cb68851a:t8=1:tw=0.25' if b and b.startswith('g6') else ''      # g4t is g4's program with another harness; g6 has a second opinion
FROZEN = dict(sal='8b0896f8ad117529aa256e08ba48906280168b40', dra_open='669ed34fa3804d9d5fa88f9a904460c2aae04f43', dra_closed='30ceec1c2c858c2c729b51198ab9971f480eed33', tyr='b259b8a74de990c1cee66cba4e1f930a700ec943', met='54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c')
if OLDER: FROZEN = dict(sal='c281c101944afd7d0ad973a315e079b50c87b5c4', dra_open='c4dcef458b26f68b84c15c54fca088e4c74f5567', dra_closed='c4dcef458b26f68b84c15c54fca088e4c74f5567', tyr='a47ea9f045a007ec1902784da81d9dc81350bfe3', met='7c52c5f27a45ffd695d1154cf33d42232298de5c'); FOES.update(sal='s13', dra_open='d112', dra_closed='d112', tyr='t19', met='m02')
RUN = collections.defaultdict(list); [RUN[l.split()[0]].append(l.split()[1]) for l in open(HERE + '/runners.txt') if l.strip() and l[0] != '#']      # the sums of play.sh's and meet.sh's files, written at the freeze
UNITS1 = {'sal-open': 100, 'sal-closed': 100, 'dra-open': 100, 'dra-closed': 10, 'tyr-open': 40, 'tyr-closed': 40, 'met-open': 10, 'met-closed': 10}      # of 200 games
UNITS2 = {'ret': 6, 'hab': 408, 'str': 120, 'nor': 60}
GAMES2 = {'ret': 200, 'hab': 50, 'str': 100, 'nor': 50}
TEAMS = 'f781c77b'; bad = collections.defaultdict(collections.Counter); slow = collections.Counter(); late = []; seeds = set(); runners = set(); moves = quick = 0; strange = set(); again = []; theirs = []; broke = []; void = collections.Counter(); played = 0; refused = []; known = []      # refused: our refused choices, as refused.txt names them
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
def show(name, m, e): print(f'{name}: {m:+.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}]' if BAR != '1' else f'{name}: {m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}]')
def unit(job, u):
    with tarfile.open(f'{D}/f1.{"trial." if TRY else ""}{job}.{u}.txz') as t:
        m = json.load(t.extractfile(f'{u}/match.json')); g, b, c, v = [[json.loads(l) for n in t.getnames() if n.startswith(f'{u}/{k}.') and n.endswith('.jsonl') for l in t.extractfile(n).read().decode().splitlines()] for k in ('games', 'begun', 'clock', 'void')]
    return m, g, watch(job if BAR == '1' else f"{job} {m['foe']}", u, g, b, c, v, m.get('machine'))
def watch(job, u, g, b, C, V, on):
    """holds every game against the clock's record; returns what the second score leaves out: pairs (bar 1) or games (bars 3 and 4) in which the other side had a fault or the runner broke"""
    out = set(); gaps = lambda a, z: [x for x in C if x.get('gap', 0) > 1000 and min(x['from'], x['to']) <= z and max(x['from'], x['to']) >= a]; key = (lambda x: x.get('pair')) if BAR == '1' else (lambda x: x.get('g')); them = 'old' if BAR == '1' else 'them'
    for x in g:
        mine = [y for y in x.get('refused', ()) if y['who'] == ('new' if BAR == '1' else 'us')] if BAR == '1' or x['arm'] == 'cand' else []; assert 'refused' in x, (job, u, 'refusals not written down'); assert x.get('warm') and all(len(w) == 2 for w in x['warm']), (job, u, x['pair'], x['g'], 'its programs had played no warm-up'); n = collections.Counter()
        for y in mine: n[y['turn']] += 1; refused.append(((job.split()[0], u, str(x['pair']), x['g'], y['turn'], n[y['turn']]), y['choice'], y['why']))
        t = x['trouble']['new' if BAR == '1' else 'us']; odd = t.get('trapped', 0) + t.get('rejected', 0) + t.get('referee', 0) - len(mine)
        if odd and (BAR == '1' or x['arm'] == 'cand'): bad['new' if BAR == '1' else 'us']['refusals that do not add up'] += abs(odd)
        assert any('start' in c and c['start'] <= x['at'][0] for c in C), (job, u, 'a game that clock.py did not watch'); assert not gaps(*x['at']), (job, u, x['pair'], x['g'], 'counted although the machine stood still')
        f = {k: n for s in [them] + (['us'] if BAR != '1' and x['arm'] != 'cand' else []) for k, n in x['trouble'][s].items() if k in ('crashes', 'timeouts', 'restarts', 'fallbacks', 'referee')}      # bars 3 and 4: the player beside ours too
        if f: theirs.append((job, u, x['pair'], x['g'], f)); out.add(key(x))
    for x in V: assert gaps(x['at'], x['until']), (job, u, x['pair'], x['g'], "void, but the machine didn't stand still"); void[job, on] += 1
    for x in b:
        if 'died' in x: broke.append((job, u, x.get('pair'), x.get('g'), x.get('side', 'neither side'), x['died'])); out.add(key(x))
    # a start that neither counted nor was void nor ended in a break: the game was stopped from outside (machine restarted, all killed) and played again
    N = collections.Counter((x['pair'], x['g']) for x in b if 'died' not in x and x['g'] != 'warm-up'); E = collections.Counter((x['pair'], 0 if BAR == '1' else x['g']) for x in V + [y for y in b if 'died' in y] if x.get('g') not in (None, 'warm-up'))
    for (a, c), n in sorted(N.items(), key=str):
        if (BAR != '1' or c == 0) and (k := n - 1 - E[a, c]) > 0: w = [x['first'] for x in b if BAR == '1' and x.get('pair') == a and x.get('g') == 1 and 'first' in x]; again.append((job, u, a, c, on, k, '' if TRY or len(w) < 2 else f'its first game had been won by {w[:-1]}, counted now {w[-1]}'))
    global played; played += len(g); return out
def check(job, u, m):
    """everything a unit's match.json must say; play.sh and meet.sh ask the same before the unit's first game"""
    assert (m['job'], m['unit']) == (job, u) and m['seed'] not in seeds, (job, u); seeds.add(m['seed']); k = 'play.sh' if job in UNITS1 else 'meet.sh'; runners.add((k, m['runner'])); assert TRY or m['runner'] in RUN[k], (job, u, f'another runner than the one written down at the freeze (runners.txt): {m["runner"]}, not {RUN[k] or "written down yet"}')
    b = m.get('build'); builds.add(b); assert len(builds) == 1 and (TRY or b == CAND), (job, u, 'another build than the one frozen', builds, CAND); assert m['net'] == 'dcc70495' and m['set'] == BASIC + ':w8=1' + SECOND(b), (job, u, 'not our network or settings')
    x = m['program'] if 'program' in m else m['programs'].split()[0]; assert x in PROGRAM(b) or TRY and x not in {y for k in OURS for y in OURS[k]}, (job, u, 'not a program file of this build (programs.txt)', x); x in PROGRAM(b) or strange.add(x)
    assert TRY or (m['teams'] == TEAMS and m['seed'] == f'final-1-{job}-{u}'), (job, u, 'teams or seed')
    e, _, s = job.partition('-'); h = [HARNESS.get(b), HARNESS[FOES.get(e) or FOES[f'{e}_{s}']]] if job in UNITS1 else [HARNESS.get(b), HARNESS[FOES['sal']] if job == 'nor' else HARNESS.get(b), HARNESS[FOES.get(m['foe'], m['foe'])]]; assert m.get('harness') == h, (job, u, 'another harness (../match/harness.txt)', m.get('harness'), 'not', h)
    if job in UNITS1: assert m['sheets'] == s and m['opponent'] == (FROZEN.get(e) or FROZEN.get(f'{e}_{s}')), (job, u, 'not the frozen opponent', m['sheets'], m['opponent']); assert u <= UNITS1[job] and (TRY or m['pairs'] == 100), (job, u, 'size')
    else: assert set(m['arms']) == {'cand', 'best' if job == 'nor' else 'twin'}, (job, u, 'arms'); assert u <= UNITS2[job] and (TRY or m['games'] == GAMES2[job]), (job, u, 'size'); assert job != 'hab' or m['foe'] == ['hab1', 'hab2', 'hab4', 'hab8', 'hab0', 'hab0', 'hab0', 'hab0'][(u - 1) // 51], (job, u, 'another habit')
def clean(job, u, x, z, k):
    """our side only: z its index in the pairs of numbers, k its name in trouble"""
    global moves, quick; quick += x['quick'][z]; bad[k].update(x['trouble'][k]); moves += x['moves'][z]; slow['move'] = max(slow['move'], x['slow'][z]); slow['preview'] = max(slow['preview'], x['slowPv'][z]); slow['warm-up'] = max(slow['warm-up'], x['warm'][z][0])
    if x['slow'][z] > 3000 or x['slowPv'][z] >= 8000: late.append((job, u, x.get('pair'), x['g'], x['slow'][z], x['slowPv'][z]))
def have(job, n): return sorted(int(re.search(r'\.(\d+)\.txz$', f).group(1)) for f in glob.glob(f'{D}/f1.trial.{job}.*.txz')) if TRY else range(1, n + 1)
def explained():
    """before any score: the other side's faults and the runner's breaks"""
    n = sum(void.values()); print(f"void, the machine stood still (played again): {n} beside {played:,} counted games" + ''.join(f'\n   {j}, on {on}: {k}' for (j, on), k in sorted(void.items(), key=str))); print(f'faults of the other side: {len(theirs)} games'); [print('  ', *x) for x in theirs[:50]]; print(f'the runner broke by itself (the game was played again): {len(broke)}'); [print('  ', *x) for x in broke[:50]]
    if (theirs or broke or 100 * n > played) and not TRY and not os.environ.get('EXPLAINED'): sys.exit('STOPPED: no score until these are explained in writing (EXPLAINED=page)' + ('; void games are more than 1 in 100: why did the machines stand still, was it our own program?' if 100 * n > played else ''))
def judged():
    """refused.txt: one line for each refused choice of ours, its name as listed here, known or unknown, and why"""
    J = {}
    for l in open(HERE + '/refused.txt') if os.path.exists(HERE + '/refused.txt') else []:
        if not l.strip() or l[0] == '#': continue
        w = l.split(None, 7); k = (w[0], int(w[1]), w[2], int(w[3]), int(w[4]), int(w[5])); assert k not in J and w[6] in ('known', 'unknown') and len(w) == 8, ('refused.txt', l); J[k] = w[6], w[7].strip()
    open_ = [k for k, *_ in refused if k not in J]; known.extend(k for k, *_ in refused if k in J and J[k][0] == 'known'); print(f'our refused choices: {len(refused)}, {len(known)} of them for something a player could have known, {len(open_)} not judged yet')
    for k, c, w in refused: print('  ', *k, '|', c, '|', w, '|', ': '.join(J.get(k, ('NOT JUDGED',))))
    if open_ and not TRY: sys.exit('STOPPED: BAR 6 IS NOT DECIDED and no score is shown until refused.txt says of each refused choice whether a player could have known it (read the games with refused.py)')
def both(v, w): return v if v != 'PASS' or w == 'PASS' else 'NOT SHOWN'      # a line passes only if it also passes without those games
def verdict(lo, hi, line=0.0): return 'PASS' if lo > line else 'FAIL' if hi < line else 'NOT SHOWN'
out = []
if BAR == 'check':
    m = json.load(open(D)); check(m['job'], m['unit'], m); print(f"the reader takes {m['job']} {m['unit']}" + (f', but not its program {strange}: the real test would end here' if strange else '')); sys.exit()
if BAR == '1':
    DATA = {job: [(u, *unit(job, u)) for u in have(job, n)] for job, n in UNITS1.items()}; judged(); explained()
    for job, n in UNITS1.items():
        P, B, P2, T = [], [], [], collections.defaultdict(list); us = DATA[job]
        for u, m, g, out2 in us:
            check(job, u, m); p = {}
            for x in g: k = x['pair'], x['g']; assert k not in p, (job, u, k); p[k] = .5 if x['winner'] is None else float(x['winner'] == 'new'); clean(job, u, x, 0, 'new'); T[tuple(sorted(x['teams']))].append(p[k])
            assert sorted(p) == [(a, c) for a in range(m['pairs']) for c in (0, 1)], (job, u, len(p)); q = [(p[a, 0] + p[a, 1]) / 2 for a in range(m['pairs'])]; P += q; P2 += [x for a, x in enumerate(q) if a not in out2]
            B += [sum(v) / len(v) for h in (0, 1) for v in [q[h::2]] if v]      # one memory for each half of a unit's pairs
        if TRY or not P: print(f'{job}: {len(us)} units read'); continue
        a, e = ci(P); c, f = ci(B); v = verdict(a - e, a + e, 50); show(f'{job}, {2 * len(P):,} games', a, e)
        if len(P2) < len(P): a2, e2 = ci(P2); show(f'   without {len(P) - len(P2)} pairs in which the other side had a fault or the runner broke', a2, e2); v = both(v, verdict(a2 - e2, a2 + e2, 50))
        # teams: a pair (i, j) shares i and j with others; variance of the mean with pairs that share a team counted together (two-way cluster on a symmetric pair)
        K = list(T); r = {k: sum(x - a / 100 for x in T[k]) for k in K}; N = sum(len(T[k]) for k in K); at = collections.defaultdict(float)
        for k in K: [at.__setitem__(i, at[i] + r[k]) for i in set(k)]
        h = 196 * math.sqrt(max((sum(x * x for x in at.values()) - sum(x * x for x in r.values())) / N ** 2, (e / 196) ** 2)); low = [n for n, x in (('memories', c - f), ('teams', a - h)) if x <= 50]
        print(f'   by memories ± {f:.2f}, by teams ± {h:.2f}; {v}' + (f' BY PAIRS, BUT NOT SHOWN BY {" OR ".join(low).upper()}: never to be called a plain pass' if v == 'PASS' and low else '') + ('; reaches the goal of 60' if a >= 60 else '')); out.append(v + (f' by pairs, not by {" or ".join(low)}' if v == 'PASS' and low else ''))
else:
    DATA = {job: [(u, *unit(job, u)) for u in have(job, UNITS2[job])] for job in (('ret', 'hab', 'str') if BAR == '3' else ('nor',))}; judged(); explained()
    def arms(job, one, two):
        """[(unit's match.json, [one arm's result minus the other's, game by game])]"""
        r = []
        for u, m, g, out2 in DATA[job]:
            check(job, u, m); p = {}; assert set(m['arms']) == {one, two}
            for x in g:
                k = x['arm'], x['g']; assert k not in p, (job, u, k); p[k] = x; 
                if x['arm'] in ('cand',): clean(job, u, x, 0, 'us')
            assert sorted(p) == sorted((a, i) for a in (one, two) for i in range(m['games'])), (job, u, len(p)); w = lambda x: .5 if x['winner'] is None else float(x['winner'] == 'us')
            assert all(p[one, i]['teams'] == p[two, i]['teams'] and p[one, i]['p1'] == p[two, i]['p1'] for i in range(m['games'])), (job, u, 'arms had other teams'); r.append((m, [w(p[one, i]) - w(p[two, i]) for i in range(m['games'])], [w(p[one, i]) for i in range(m['games'])], out2))
        return r
    def blocks(r, n): return [sum(d[i:i + n]) / n for _, d, *_ in r for i in range(0, len(d), n)]
    def wide(name, d, b):
        (m, e), (_, f) = ci(d), ci(b); show(f'{name}, {len(d):,} games a side, by games', m, e); print(f'   by linked games ± {f:.2f}; the wider decides'); e = max(e, f); return m, e
    def flat(r): return [x for _, d, *_ in r for x in d]
    def less(r): return [(m, [x for i, x in enumerate(d) if i not in o], [x for i, x in enumerate(c) if i not in o], set()) for m, d, c, o in r] if any(o & set(range(len(d))) for _, d, _, o in r) else None
    def line(name, r, n, low=0.0):
        m, e = wide(name, flat(r), blocks(r, n)); v = verdict(m - e, m + e, low); q = less(r)
        if q: a, f = wide('   without the games in which the other side had a fault or the runner broke', flat(q), blocks(q, n)); v = both(v, verdict(a - f, a + f, low))
        return m, e, v
    if BAR == '3':
        A, Hb, S = arms('ret', 'cand', 'twin'), arms('hab', 'cand', 'twin'), arms('str', 'cand', 'twin')
        if TRY: print('units read:', len(A), len(Hb), len(S))
        else:
            m, e, v = line('returning opponents, gain over the twin', A, 25); out.append(v); print('  ', out[-1]); [print(f'   {x[0]["foe"]} {x[0]["sheets"]}: {ci(x[1])[0]:+.1f} ± {ci(x[1])[1]:.1f}') for x in A]
            on, off = [x for x in Hb if x[0]['foe'] != 'hab0'], [x for x in Hb if x[0]['foe'] == 'hab0']; m, e, v = line('players with a habit, gain over the twin', on, 50); print('  ', v); n, f = wide('the same player without a habit', flat(off), blocks(off, 50)); d, h = m - n, math.hypot(e, f); show('gain against habits minus gain without', d, h); w = verdict(d - h, d + h)
            if less(on) or less(off): (m, e), (n, f) = [wide('   without those games, ' + t, flat(y), blocks(y, 50)) for t, x in (('with a habit', on), ('without', off)) for y in [less(x) or x]]; w = both(w, verdict(m - n - math.hypot(e, f), m - n + math.hypot(e, f)))
            print('  ', w); out += [v, w]
            for k in ('hab1', 'hab2', 'hab4', 'hab8'): x = [y for y in on if y[0]['foe'] == k]; print(f'   {k}: {ci(flat(x))[0]:+.1f} ± {ci(blocks(x, 50))[1]:.1f}')
            m, e, v = line('strangers, difference to the twin', S, 2, -2); out.append(v); print('  ', out[-1], '(lower end above -2)')
    if BAR == '4':
        R = arms('nor', 'cand', 'best')
        if TRY: print('units read:', len(R))
        else:
            m, e, v = line('rule-based and human-like players, ours minus the best engine', R, 50, -3); out.append(v); print('  ', out[-1], '(lower end above -3)')
            for k in ('rules', 'human'): x = [y for y in R if y[0]['foe'] == k]; print(f'   {k}: {ci(flat(x))[0]:+.2f} ± {ci(blocks(x, 50))[1]:.2f}; ours wins {100 * sum(sum(y[2]) for y in x) / sum(len(y[2]) for y in x):.1f}')
if len(runners) > 1: print('the runner was repaired during the test, units by', *sorted(f'{k} {r}' for k, r in runners), '(runners.txt says why)') if not TRY else print('units differ in the runner:', *sorted(runners))
if strange: print('NOT A PROGRAM FILE WE KNOW (programs.txt), the real test would have refused before its first game:', *sorted(strange))
F = {k: v for s in bad.values() for k, v in s.items() if v}; hidden = len(refused) - len(known); ours = [x for x in broke if x[4] not in ('old', 'them') and x[2] not in ('twin', 'best')]; hard = sum(v for k, v in F.items() if k != 'trapped') + len(ours) + len(known)
print(f'bar 6, our side: {moves:,} moves; faults {hard}, {len(known)} of them choices refused for something a player could have known; beside them {hidden} refused for something no player could have known (listed above, not counted); {F or "no trouble"}; breaks of the runner in our player or in neither, counted as faults: {len(ours)}')
print(f'   slowest move {slow["move"]} ms, preview {slow["preview"]} ms; over 3 s or 8 s: {late or "none"}; answers under 1 s (fine): {quick:,} of {moves:,}; not counted, in an invented game after every start of a program: slowest preview {slow["warm-up"]} ms')
print(f'begun again after a stop from outside (listed, stops nothing): {sum(x[5] for x in again)} starts in {len(again)} {"pairs" if BAR == "1" else "games"}'); [print(f'   {j} unit {u}, {"pair" if BAR == "1" else "arm"} {a}{"" if BAR == "1" else f" game {c}"}, on {on}: {k} time{"s" if k > 1 else ""}{"; " + w if w else ""}') for j, u, a, c, on, k, w in again]
print('   ' + ('NOT CLEAN' if hard or late else 'clean'))
if not TRY: print(f'BAR {BAR}:', 'PASS' if out and all(v == 'PASS' for v in out) else 'FAIL' if 'FAIL' in out else 'NOT SHOWN' if 'NOT SHOWN' in out or not out else 'PASS WITH A RESERVATION', out)
