"""read.py DIR BAR [trial]: the one look at bars 1, 3 and 4 of the final test. DIR holds f1.JOB.U.txz from play.sh and meet.sh. BAR: 1, 3 or 4. Written before any game of the test; every rule below is that of ../docs/FINAL_TEST_DETAILS.md.
It refuses when a unit or game is missing or double, a seed comes twice, or a unit isn't what the rules say (engine commit, networks, settings, teams, runner). With `trial` it takes the units that are there, prints no score, only faults, clocks and whether everything can be read.
Verdicts: pass, fail or not shown. Intervals are 95%; where games are linked, the wider of two ways of counting decides."""
import sys, json, math, glob, re, tarfile, collections
D, BAR, TRY = sys.argv[1], sys.argv[2], sys.argv[3:] == ['trial']
BASIC = 'floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own'
OURS = {'f1a46446', '27b2fca6', 'a5beeec7'}      # the program files of g3 on our machines, all three played the clean games
FROZEN = dict(sal='8b0896f8ad117529aa256e08ba48906280168b40', dra_open='669ed34fa3804d9d5fa88f9a904460c2aae04f43', dra_closed='30ceec1c2c858c2c729b51198ab9971f480eed33', tyr='b259b8a74de990c1cee66cba4e1f930a700ec943', met='54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c')
UNITS1 = {'sal-open': 100, 'sal-closed': 100, 'dra-open': 100, 'dra-closed': 10, 'tyr-open': 10, 'tyr-closed': 10, 'met-open': 10, 'met-closed': 10}      # of 200 games
UNITS2 = {'ret': 6, 'hab': 408, 'str': 120, 'nor': 60}
GAMES2 = {'ret': 200, 'hab': 50, 'str': 100, 'nor': 50}
TEAMS = 'f781c77b'; bad = collections.defaultdict(collections.Counter); slow = collections.Counter(); late = []; seeds = set(); runners = set(); moves = quick = 0
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
def show(name, m, e): print(f'{name}: {m:+.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}]' if BAR != '1' else f'{name}: {m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}]')
def unit(job, u):
    with tarfile.open(f'{D}/f1.{"trial." if TRY else ""}{job}.{u}.txz') as t:
        m = json.load(t.extractfile(f'{u}/match.json')); return m, *[[json.loads(l) for n in t.getnames() if n.startswith(f'{u}/{k}.') and n.endswith('.jsonl') for l in t.extractfile(n).read().decode().splitlines()] for k in ('games', 'begun')]
def check(job, u, m):
    assert (m['job'], m['unit']) == (job, u) and m['seed'] not in seeds, (job, u); seeds.add(m['seed']); runners.add(m['runner'])
    assert m['net'] == 'dcc70495' and m['set'] == BASIC + ':w8=1' and (m['program'] if BAR == '1' else m['programs'].split()[0]) in OURS, (job, u, 'not our build')
    assert TRY or (m['teams'] == TEAMS and m['seed'] == f'final-1-{job}-{u}'), (job, u, 'teams or seed')
def clean(job, u, x, z, k):
    """our side only: z its index in the pairs of numbers, k its name in trouble"""
    global moves, quick; quick += x['quick'][z]; bad[k].update(x['trouble'][k]); moves += x['moves'][z]; slow['move'] = max(slow['move'], x['slow'][z]); slow['preview'] = max(slow['preview'], x['slowPv'][z])
    if x['slow'][z] > 3000 or x['slowPv'][z] >= 8000: late.append((job, u, x.get('pair'), x['g'], x['slow'][z], x['slowPv'][z]))
def have(job, n): return sorted(int(re.search(r'\.(\d+)\.txz$', f).group(1)) for f in glob.glob(f'{D}/f1.trial.{job}.*.txz')) if TRY else range(1, n + 1)
def verdict(lo, hi, line=0.0): return 'PASS' if lo > line else 'FAIL' if hi < line else 'NOT SHOWN'
out = []
if BAR == '1':
    for job, n in UNITS1.items():
        P, B, T = [], [], collections.defaultdict(list); us = have(job, n)
        for u in us:
            m, g, b = unit(job, u); check(job, u, m); e, s = job.split('-'); assert m['sheets'] == s and m['opponent'] == FROZEN.get(e) or m['opponent'] == FROZEN.get(f'{e}_{s}'), (job, u, m['opponent']); p = {}
            for x in g: k = x['pair'], x['g']; assert k not in p, (job, u, k); p[k] = .5 if x['winner'] is None else float(x['winner'] == 'new'); clean(job, u, x, 0, 'new'); T[tuple(sorted(x['teams']))].append(p[k])
            assert sorted(p) == [(a, c) for a in range(m['pairs']) for c in (0, 1)] and (TRY or m['pairs'] == 100), (job, u, len(p)); q = [(p[a, 0] + p[a, 1]) / 2 for a in range(m['pairs'])]; P += q
            B += [sum(v) / len(v) for h in (0, 1) for v in [q[h::2]] if v]      # one memory for each half of a unit's pairs
        if TRY or not P: print(f'{job}: {len(us)} units read'); continue
        a, e = ci(P); c, f = ci(B); v = verdict(a - e, a + e, 50); show(f'{job}, {2 * len(P):,} games', a, e)
        # teams: a pair (i, j) shares i and j with others; variance of the mean with pairs that share a team counted together (two-way cluster on a symmetric pair)
        K = list(T); r = {k: sum(x - a / 100 for x in T[k]) for k in K}; N = sum(len(T[k]) for k in K); at = collections.defaultdict(float)
        for k in K: [at.__setitem__(i, at[i] + r[k]) for i in set(k)]
        h = 196 * math.sqrt(max((sum(x * x for x in at.values()) - sum(x * x for x in r.values())) / N ** 2, (e / 196) ** 2)); low = [n for n, x in (('memories', c - f), ('teams', a - h)) if x <= 50]
        print(f'   by memories ± {f:.2f}, by teams ± {h:.2f}; {v}' + (f' BY PAIRS, BUT NOT SHOWN BY {" OR ".join(low).upper()}: never to be called a plain pass' if v == 'PASS' and low else '') + ('; reaches the goal of 60' if a >= 60 else '')); out.append(v + (f' by pairs, not by {" or ".join(low)}' if v == 'PASS' and low else ''))
else:
    def arms(job, one, two):
        """[(unit's match.json, [one arm's result minus the other's, game by game])]"""
        r = []
        for u in have(job, UNITS2[job]):
            m, g, b = unit(job, u); check(job, u, m); p = {}; assert TRY or m['games'] == GAMES2[job], (job, u); assert set(m['arms']) == {one, two}
            for x in g:
                k = x['arm'], x['g']; assert k not in p, (job, u, k); p[k] = x; 
                if x['arm'] in ('cand',): clean(job, u, x, 0, 'us')
            assert sorted(p) == sorted((a, i) for a in (one, two) for i in range(m['games'])), (job, u, len(p)); w = lambda x: .5 if x['winner'] is None else float(x['winner'] == 'us')
            assert all(p[one, i]['teams'] == p[two, i]['teams'] and p[one, i]['p1'] == p[two, i]['p1'] for i in range(m['games'])), (job, u, 'arms had other teams'); r.append((m, [w(p[one, i]) - w(p[two, i]) for i in range(m['games'])], [w(p[one, i]) for i in range(m['games'])]))
        return r
    def blocks(r, n): return [sum(d[i:i + n]) / n for _, d, *_ in r for i in range(0, len(d), n)]
    def wide(name, d, b):
        (m, e), (_, f) = ci(d), ci(b); show(f'{name}, {len(d):,} games a side, by games', m, e); print(f'   by linked games ± {f:.2f}; the wider decides'); e = max(e, f); return m, e
    def flat(r): return [x for _, d, *_ in r for x in d]
    if BAR == '3':
        A, Hb, S = arms('ret', 'cand', 'twin'), arms('hab', 'cand', 'twin'), arms('str', 'cand', 'twin')
        for m, *_ in Hb: assert m['foe'] == ('hab1' if m['unit'] <= 51 else 'hab2' if m['unit'] <= 102 else 'hab4' if m['unit'] <= 153 else 'hab8' if m['unit'] <= 204 else 'hab0'), m['unit']
        if TRY: print('units read:', len(A), len(Hb), len(S))
        else:
            m, e = wide('returning opponents, gain over the twin', flat(A), blocks(A, 25)); out.append(verdict(m - e, m + e)); print('  ', out[-1]); [print(f'   {x[0]["foe"]} {x[0]["sheets"]}: {ci(x[1])[0]:+.1f} ± {ci(x[1])[1]:.1f}') for x in A]
            on, off = [x for x in Hb if x[0]['foe'] != 'hab0'], [x for x in Hb if x[0]['foe'] == 'hab0']; m, e = wide('players with a habit, gain over the twin', flat(on), blocks(on, 50)); v = verdict(m - e, m + e); print('  ', v); n, f = wide('the same player without a habit', flat(off), blocks(off, 50)); d, h = m - n, math.hypot(e, f); show('gain against habits minus gain without', d, h); w = verdict(d - h, d + h); print('  ', w); out += [v, w]
            for k in ('hab1', 'hab2', 'hab4', 'hab8'): x = [y for y in on if y[0]['foe'] == k]; print(f'   {k}: {ci(flat(x))[0]:+.1f} ± {ci(blocks(x, 50))[1]:.1f}')
            m, e = wide('strangers, difference to the twin', flat(S), blocks(S, 2)); out.append(verdict(m - e, m + e, -2)); print('  ', out[-1], '(lower end above -2)')
    if BAR == '4':
        R = arms('nor', 'cand', 'best')
        if TRY: print('units read:', len(R))
        else:
            m, e = wide('rule-based and human-like players, ours minus the best engine', flat(R), blocks(R, 50)); out.append(verdict(m - e, m + e, -3)); print('  ', out[-1], '(lower end above -3)')
            for k in ('rules', 'human'): x = [y for y in R if y[0]['foe'] == k]; print(f'   {k}: {ci(flat(x))[0]:+.2f} ± {ci(blocks(x, 50))[1]:.2f}; ours wins {100 * sum(sum(y[2]) for y in x) / sum(len(y[2]) for y in x):.1f}')
assert len(runners) <= 1, 'units differ in the runner'
F = {k: v for s in bad.values() for k, v in s.items() if v}; hidden = F.get('trapped', 0); hard = sum(v for k, v in F.items() if k != 'trapped')
print(f'bar 6, our side: {moves:,} moves; faults {hard} without and {hard + hidden} with choices refused for something no player could see (which of the two counts: the owner, else with them); {F or "no trouble"}')
print(f'   slowest move {slow["move"]} ms, preview {slow["preview"]} ms; over 3 s or 8 s: {late or "none"}; answers under 1 s: {quick:,} of {moves:,}')
print('   ' + ('NOT CLEAN' if hard or late else 'clean but for hidden refusals' if hidden else 'clean') + (', but for the answers under 1 s, if "1 to 3 seconds" is read word for word' if quick else ''))
if not TRY: print(f'BAR {BAR}:', 'PASS' if out and all(v == 'PASS' for v in out) else 'FAIL' if 'FAIL' in out else 'NOT SHOWN' if 'NOT SHOWN' in out or not out else 'PASS WITH A RESERVATION', out)
