"""pairs_recount.py DIR JOB UNITS [LEVEL]: the manager's own count of a match of pairs.sh (files JOB.U.txz). Score of 'new' by pairs of games (teams and seats swapped); LEVEL 0.95 or 0.99. Independent of candidate/match/pairs.py."""
import sys, tarfile, json, math, random, collections as C, statistics as S
D, J, N = sys.argv[1].rstrip('/'), sys.argv[2], int(sys.argv[3]); L = float(sys.argv[4]) if len(sys.argv) > 4 else .95
z = S.NormalDist().inv_cdf((1 + L) / 2); P = {}; sets = C.Counter(); prog = {}; trouble = C.Counter(); mx = C.Counter(); voids = 0; again = 0; whole = C.Counter(); long = []
for u in range(1, N + 1):
    t = tarfile.open(f'{D}/{J}.{u}.txz'); F = {m.name.split('/')[-1]: t.extractfile(m).read().decode() for m in t.getmembers() if m.isfile()}
    m = json.loads(F['match.json']); assert (m['job'], m['unit'], m['seed'], m['sheets']) == (J, u, f'{J}{u}', 'cts' if u % 2 else 'ots'), m
    sets[json.dumps([m['new'][0], m['new'][2], m['old'][0], m['old'][2], m['ms'], m['again'], m['pairs'], m['teams'], m['runner'], m.get('harness')])] += 1; prog[u] = (m['new'][1], m['old'][1])
    g = {}; order = []
    for n in F:
        if n.startswith('games.'):
            for l in F[n].splitlines():
                x = json.loads(l); k = x['pair'], x['g']; assert k not in g, (u, k, 'twice'); g[k] = x
        if n.startswith('void'): voids += len(F[n].splitlines())
        if n.startswith('begun.'): again += sum(c - 1 for c in C.Counter((x['pair'], x['g']) for x in map(json.loads, F[n].splitlines())).values())
    assert set(g) == {(a, b) for a in range(m['pairs']) for b in (0, 1)}, f'unit {u}: games missing'
    for (a, b), x in g.items():
        assert x['winner'] in ('new', 'old', None) and x['p1'] == ('new' if b == 0 else 'old'), (u, a, b, x['p1']); y = g[a, 1 - b]; assert sorted(x['teams']) == sorted(y['teams'])
        for s in ('new', 'old'):
            for q, v in x['trouble'][s].items():
                trouble[s, q] += v if isinstance(v, (int, float)) else 1
        i = 0; mx['move new'] = max(mx['move new'], x['slow'][0]); mx['move old'] = max(mx['move old'], x['slow'][1]); mx['preview new'] = max(mx['preview new'], x['slowPv'][0]); mx['preview old'] = max(mx['preview old'], x['slowPv'][1])
        if max(x['slow']) > 3000 or max(x['slowPv']) > 8000: long.append((u, a, b))
    w = {None: .5, 'new': 1., 'old': 0.}; whole[tuple(g[k]['winner'] for k in sorted(g))] += 1
    for a in range(m['pairs']): P[u, a] = 50 * (w[g[a, 0]['winner']] + w[g[a, 1]['winner']])
assert len(sets) == 1, sets; assert max(whole.values()) == 1, 'two units with the same results'
def say(n, v, q=None): m = S.mean(v); h = (q or z) * S.stdev(v) / len(v) ** .5; print(f'{n}: {m:.3f} +- {h:.3f} [{m - h:.2f}, {m + h:.2f}] ({len(v)})'); return m, h
print(next(iter(sets))); print('games', 2 * len(P), 'void', voids, 'begun again', again, 'trouble', dict(trouble), dict(mx), 'too slow', long); print('program files', dict(C.Counter(prog.values())))
m, h = say('ALL, by pairs', list(P.values())); print('LOWER END ABOVE 50' if m - h > 50 else 'NOT SHOWN')
B = [S.mean(P[u, a] for a in range(100) if a % 2 == e and a // 2 // 50 == k) for u in range(1, N + 1) for e in (0, 1) for k in (0,)]; say('by memories (two a unit)', B, z * 1.01)
say('by units', [S.mean(P[u, a] for a in range(100)) for u in range(1, N + 1)], z * 1.02); say('closed', [v for (u, a), v in P.items() if u % 2]); say('open', [v for (u, a), v in P.items() if u % 2 == 0])
for f in sorted(set(prog.values())): say(f'programs {f}', [v for (u, a), v in P.items() if prog[u] == f])
