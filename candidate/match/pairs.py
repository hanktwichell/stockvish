"""pairs.py DIR JOB UNITS: the one look at a match of pairs.sh. DIR holds JOB.U.txz for U = 1 to UNITS. Score of "new" by pairs, 95% interval (the verdict is on all games together); described only: closed and open sheets apart, memories of 50 pairs, program files, faults and slowest answers of both. Refuses when a unit or game is missing or double, a seed comes twice, units differ in network, settings, teams or runner, or they aren't what the job's rule says (WANT: written here before the match starts, by hand, not taken from pairs.sh). Pairs played again after a stop are listed with the faults.
strength2: a pair during which the machine stood still was void and played again, by the record of clock.py alone; every counted game and every void one is held against that record here. A crash, timeout, restart or stand-in move of EITHER side, another fault, a move over 3 s or a preview over 8 s: then no score is shown until they are explained in writing (EXPLAINED=the page that does it); then the games count as they were played, and the verdict must also hold without the pairs in which Salamence had such a fault: if the two disagree, NOT SHOWN. Faults of ours stay in as played. begun.*.jsonl shows every game begun: a pair in which the program that plays the games broke by itself was played again and is a fault too (no score until explained; the second score leaves it out, whoever's player threw); one stopped from outside (machine restarted, all killed) is shown and stops nothing.
second1 (g6 against g4, 95%, docs/SECOND_OPINION.md): held to the same strict rules, g4 in Salamence's place. Its teams may meet twice within a memory, as in every match on the development teams."""
import sys, os, json, math, tarfile, collections
HARNESS = {l.split()[0]: l.split()[1] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'harness.txt')) if l.strip() and l[0] != '#'}      # the harness a side plays through isn't in its program's sum (harness.py)
BASIC = 'floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own'; OURS = {'81fa7564', '74a63fb6', '2b208792'}   # OURS: the program files the clean games were played with, helpers 3 and 6; helpers 1, 2, 4, 5, 7, 8; machine 0
WANT = {'strength1': dict(new=['dcc70495', BASIC + ':w8=1'], old=['46a47ab6', BASIC], ms=2000, again=700, pairs=100, units=80, teams='eaba6b1f'),   # teams: the first 8 of try1.txt's sha256, written at the draw (Dec 29, 13:53 UTC)
        'strength2': dict(new=['dcc70495', BASIC + ':w8=1'], old=['46a47ab6', BASIC], ms=2000, again=700, pairs=100, units=80, teams='NOT YET', harness=('g4', 'g3')),   # g4 against Salamence v1.6, 99%: docs/STRENGTH_G4.md; each side's harness (harness.txt): ours without told.patch, whose sealing test failed by its rule (the manager, Jan 2, 12:08), and for v1.6 the one it had in strength1; the teams' sha256 is written at the draw, before the first game
        'strength2b': dict(new=['dcc70495', BASIC + ':w8=1:top=cb68851a:t8=1:tw=0.25'], old=['46a47ab6', BASIC], ms=2000, again=700, pairs=100, units=80, teams='NOT YET', harness=('g6', 'g3')),   # the same test played by g6, if it has held second1 by then (one of the two, never both)
        'second1': dict(new=['dcc70495', BASIC + ':w8=1:top=cb68851a:t8=1:tw=0.25'], old=['dcc70495', BASIC + ':w8=1'], ms=2000, again=700, pairs=100, units=80, teams='b99b4aa1', programs=('fd2de769', '28bbadaf')),   # g6 against g4; programs: g6's files on tracks 2, 3 and on 4, 5, from their trials of Jan 2
        'repair1': dict(new=['dcc70495', BASIC + ':w8=1'], old=['dcc70495', BASIC + ':w8=1'], ms=1000, again=700, pairs=50, units=160, teams='b99b4aa1'),   # g4 (track 3's repairs) against g3: the programs differ, nothing else; line 49
        'cleanr': dict(new=['dcc70495', BASIC + ':w8=1'], old=['dcc70495', BASIC + ':w8=1'], ms=2000, again=700, pairs=50, units=None, teams='b99b4aa1')}
STRICT = {'strength2': 'Salamence', 'strength2b': 'Salamence', 'second1': 'g4'}; STRONG = ('strength2', 'strength2b')   # held to the clock's record, no score while a fault is unexplained; whose faults a verdict must not rest on
def take(m, u, J):
    """everything a unit's match.json must say; pairs.sh asks the same before the first game of every unit of these matches"""
    W = WANT[J]; assert (m['job'], m['unit']) == (J, u) and m['sheets'] == ('cts' if u % 2 else 'ots') and (J not in STRICT or m['seed'] == f'{J}{u}'), f'unit {u}: another match'; assert W['units'] is None or 1 <= u <= W['units'], f'unit {u}: too many'
    assert [m['new'][0], m['new'][2]] == W['new'] and [m['old'][0], m['old'][2]] == W['old'] and m['teams'] == W['teams'] and all(m[k] == W[k] for k in ('ms', 'again', 'pairs')), f'unit {u}: not what the rule says: {m}'
    assert (m['new'][1] != m['old'][1] if J in ('repair1', *STRICT) else m['new'][1] in OURS and (W['new'] == W['old']) == (m['new'][1] == m['old'][1])), f'unit {u}: programs {m["new"][1]} and {m["old"][1]}'
    if J in STRICT: g, name = m['new' if J in STRONG else 'old'][1], 'g6' if J == 'strength2b' else 'g4'; assert [name, g] in [l.split()[:2] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../final/programs.txt'))], f'unit {u}: {g} is no program file of {name} that played clean games (final/programs.txt)'
    assert 'harness' not in W or m.get('harness') == [HARNESS[k] for k in W['harness']], f'unit {u}: harness {m.get("harness")}, not that of {W["harness"]} (harness.txt)'
    assert 'programs' not in W or m['new'][1] in W['programs'], f'unit {u}: {m["new"][1]} is no program file of the trials'
if sys.argv[3] == 'check': m = json.load(open(sys.argv[1])); take(m, m['unit'], sys.argv[2]); sys.exit()      # MATCH.JSON JOB check: will the one look take this unit?
D, J, U = sys.argv[1], sys.argv[2], int(sys.argv[3]); R = {}; same = set(); seeds = set(); bad = {s: collections.Counter() for s in ('new', 'old')}; slow = collections.Counter(); moves = 0; cut = []; run = set(); faults = []; theirs = set(); broke = set(); void = []; refused = []; W = WANT[J]; assert W['units'] in (None, U), 'another number of units'
Z = 257.6 if J in STRONG else 196   # the second strength test counts at 99%
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, Z * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
def say(name, x, k=2): m, e = ci(x); print(f'{name}: {m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}] over {k * len(x)}'); return m, e
for u in range(1, U + 1):
    with tarfile.open(f'{D}/{J}.{u}.txz') as t:
        m = json.load(t.extractfile(f'{u}/match.json')); g, b = [[json.loads(l) for n in t.getnames() if n.startswith(f'{u}/{k}.') for l in t.extractfile(n).read().decode().splitlines()] for k in ('games', 'begun')]
    take(m, u, J); assert m['seed'] not in seeds, f'unit {u}: a seed twice'; seeds.add(m['seed']); same.add(json.dumps([m['new'][0], m['new'][2], m['old'][0], m['old'][2], m['ms'], m['again'], m['pairs'], m['teams']])); p = {}
    run.add(m.get('runner')); N = collections.Counter((x['pair'], x['g']) for x in b if 'died' not in x)
    assert J not in ('strength1', 'repair1', *STRICT) or (m.get('runner') and len(N) == 2 * m['pairs']), f'unit {u}: no record of its starts'
    for x in g:
        k = x['pair'], x['g']; assert k not in p, (u, k); p[k] = 0.5 if x['winner'] is None else float(x['winner'] == 'new'); moves += sum(x['moves'])
        refused += [f"unit {u} pair {x['pair']} game {x['g']} turn {y['turn']}, {y['who']}: {y['why']} ({y['choice']})" for y in x.get('refused', [])]; assert 'harness' not in W or 'refused' in x, f'unit {u}: refusals not written down'
        for z, s in enumerate(('new', 'old')): bad[s].update(x['trouble'][s]); slow[s] = max(slow[s], x['slow'][z]); slow[s + ' preview'] = max(slow[s + ' preview'], x['slowPv'][z])
    assert sorted(p) == [(a, b) for a in range(m['pairs']) for b in (0, 1)], f'unit {u}: {len(p)} games'; 
    if J in STRICT:
        with tarfile.open(f'{D}/{J}.{u}.txz') as t: C, vd = [[json.loads(l) for n in t.getnames() if n.startswith(f'{u}/{k}.') for l in t.extractfile(n).read().decode().splitlines()] for k in ('clock', 'void')]
    else: C = vd = []
    for a in sorted({k[0] for k, v in N.items() if v > 1} | {x.get('pair') for x in b if 'died' in x}, key=str):
        d = [f"{x.get('g')}, {x.get('side', 'neither side')}: {x['died']}" for x in b if 'died' in x and x.get('pair') == a]; f = [x['first'] for x in b if x.get('g') == 1 and x.get('pair') == a and 'first' in x][:-1]
        cut.append(f"unit {u} pair {a}: begun {N[a, 0]} times, " + (f"the runner died in game {'; '.join(d)}" if d else f'{h} times void, {N[a, 0] - 1 - h} times stopped from outside' if (h := sum(x['pair'] == a and x['g'] != 'warm-up' for x in vd)) else 'stopped from outside') + (f"; first game had already been won by {f}, counted now {[x['winner'] for x in g if (x['pair'], x['g']) == (a, 0)][0]}" if f else ''))
    if J in STRICT:
        for x in b:
            if 'died' in x: broke.add((u, x.get('pair'))); faults.append(f"unit {u} pair {x.get('pair')} game {x.get('g')}: the runner broke by itself, in the player of {x.get('side', 'neither side')}: {x['died']}")
        gaps = lambda a, b: [x for x in C if x.get('gap', 0) > 1000 and min(x['from'], x['to']) <= b and max(x['from'], x['to']) >= a]
        for x in g:
            assert any('start' in c and c['start'] <= x['at'][0] for c in C) and not gaps(*x['at']), f"unit {u} pair {x['pair']}: not watched by clock.py, or counted although the machine stood still"
            for z, s in enumerate(('new', 'old')):
                f = {k: v for k, v in x['trouble'][s].items() if k != 'trapped'}
                if f or x['slow'][z] > 3000 or x['slowPv'][z] > 8000: theirs.update([(u, x['pair'])] if s == 'old' and set(f) & {'crashes', 'timeouts', 'restarts', 'fallbacks', 'referee'} else []); faults.append(f"unit {u} pair {x['pair']} game {x['g']}, {s}: {f}, slowest {x['slow'][z]} and {x['slowPv'][z]} ms")
        for x in vd: assert gaps(x['at'], x['until']), f"unit {u} pair {x['pair']}: void, but the machine didn't stand still"; void.append(f"unit {u} pair {x['pair']} game {x['g']}")
    if J in STRONG:   # no two teams twice within a memory of 50 pairs
        q = collections.Counter((a % 2, a // 100, *sorted(x['teams'])) for x in g if x['g'] == 0 for a in [x['pair']]); assert max(q.values()) == 1, f'unit {u}: two teams met twice within a memory'
    R[u] = m, [(p[a, 0] + p[a, 1]) / 2 for a in range(m['pairs'])]
assert len(same) == 1 and (J not in ('strength1', 'repair1', *STRICT) or len(run) == 1), 'units differ in networks, settings, teams or runner'
print(f'{moves} moves; trouble new {dict(+bad["new"]) or "none"}, old {dict(+bad["old"]) or "none"}; slowest ms {dict(slow)}')
if J in STRONG: print('intervals: 99%; no two teams met twice within a memory')
print(f'pairs begun again: {len(cut)}'); [print('  ' + c) for c in cut]
if J in STRICT:
    print(f"void, the machine stood still (played again): {len(void)} {void or ''}"); print(f'faults of either side or the runner: {len(faults)}'); [print('  ' + f) for f in faults]
    if 'harness' in W or refused: print(f'choices refused by Showdown, both sides (listed, stop nothing here): {len(refused)}'); [print('  ' + f) for f in refused]
    if faults and not os.environ.get('EXPLAINED'): sys.exit('STOPPED: no score until these are explained in writing (EXPLAINED=page)')
m, e = say('ALL GAMES, the verdict', [x for r in R.values() for x in r[1]])
theirs |= broke
if theirs: m2, e2 = say(f'  without the {len(theirs)} pairs in which {STRICT[J]} had a fault or the runner broke', [v for u, r in R.items() for a, v in enumerate(r[1]) if (u, a) not in theirs]); both = (m - e > 50) == (m2 - e2 > 50)
for k, w in (('cts', 'closed sheets'), ('ots', 'open sheets')): say('  ' + w, [x for r in R.values() if r[0]['sheets'] == k for x in r[1]])
B = [sum(v) / len(v) for r in R.values() for h in (0, 1) for v in [r[1][h::2][i:i + 50] for i in range(0, len(r[1][h::2]), 50)]]; a, c = say('  by memories', B, 1)
print(('PASSED, no harm: lower end above 49' if m - e > 49 else 'NOT PASSED: lower end 49 or lower; g3 stays') if J == 'repair1' else 'NOT SHOWN' if m - e <= 50 else f'NOT SHOWN: the score holds only with the games in which {STRICT[J]} had a fault or the runner broke' if theirs and not both else 'SHOWN: lower end above 50' + ('' if a - c > 50 else f', BUT by memories, which 50 pairs share, the lower end is {a - c:.2f}: the two belong in one sentence'))
for f in sorted({(r[0]['new'][1], r[0]['old'][1]) for r in R.values()}): say(f'  programs {f[0]} and {f[1]}', [x for r in R.values() if (r[0]['new'][1], r[0]['old'][1]) == f for x in r[1]])
