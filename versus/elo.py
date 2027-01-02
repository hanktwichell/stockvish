#!/usr/bin/env python3
"""elo.py LADDER_GAMES.json OUT.json: one Elo for every version of the engine, from the ladder games and the matches between
versions together. An opponent on the ladder keeps one strength of its own, found in the same fit (its shown rating is the
starting guess), and so do our teams and play styles, so versions are compared on equal terms. The scale is set so that
Dragonite v1.5 has the rating it performs at on the ladder. Needs numpy."""
import collections, json, os, sys, time
import numpy as np
K = 400 / np.log(10); here = os.path.dirname(os.path.abspath(__file__)); REF = 'd15'
NAMES = {'s18': 'Salamence v1.8', 'm06': 'Metagross v0.6', 'm051': 'Metagross v0.5.1', 'm05': 'Metagross v0.5', 'gg4': 'Garchomp test build 2', 'gtest': 'Garchomp test build', 'd117': 'Dragonite v1.17', 's17': 'Salamence v1.7', 'd116': 'Dragonite v1.16', 't114': 'Tyranitar v1.14', 't113': 'Tyranitar v1.13', 'd115': 'Dragonite v1.15', 'd1141': 'Dragonite v1.14.1', 's16': 'Salamence v1.6', 'd114': 'Dragonite v1.14', 'd113': 'Dragonite v1.13', 's15': 'Salamence v1.5', 'd112': 'Dragonite v1.12', 't112': 'Tyranitar v1.12', 'd19': 'Dragonite v1.9', 't111': 'Tyranitar v1.11', 't110': 'Tyranitar v1.10', 'm04': 'Metagross v0.4', 'm03': 'Metagross v0.3', 'm02': 'Metagross v0.2', 'm01': 'Metagross v0.1', 's14': 'Salamence v1.4', 's13': 'Salamence v1.3', 's12': 'Salamence v1.2', 's11': 'Salamence v1.1', 's10': 'Salamence v1.0', 't19': 'Tyranitar v1.9', 't18': 'Tyranitar v1.8', 't17': 'Tyranitar v1.7', 't16': 'Tyranitar v1.6', 't15': 'Tyranitar v1.5', 't14': 'Tyranitar v1.4', 't13': 'Tyranitar v1.3', 't12': 'Tyranitar v1.2', 't11': 'Tyranitar v1.1', 't10': 'Tyranitar v1.0', 'd18': 'Dragonite v1.8', 'd17': 'Dragonite v1.7', 'd16': 'Dragonite v1.6', 'd15': 'Dragonite v1.5', 'd14': 'Dragonite v1.4', 'd13': 'Dragonite v1.3', 'd12': 'Dragonite v1.2', 'd11': 'Dragonite v1.1', 'd10': 'Dragonite v1.0'}
def score(f, first='dragonite'):   # wins of the first name in a match of ours
    w = [json.loads(l)['winner'] == first for l in open(os.path.join(here, f)) if l.endswith('}\n')]; return sum(w), len(w) - sum(w)
MATCHES = [('d117', 'm06', *score('results/metagross31/games.jsonl')), ('s17', 'm06', *score('results/metagross32/games.jsonl', 'salamence')), ('m06', 't114', *score('results/metagross33/games.jsonl', 'metagross')),
           ('d117', 'm051', *score('results/metagross28/games.jsonl')), ('s17', 'm051', *score('results/metagross29/games.jsonl', 'salamence')), ('m051', 't114', *score('results/metagross30/games.jsonl', 'metagross')),
           ('d117', 'm05', *score('results/metagross25/games.jsonl')), ('s17', 'm05', *score('results/metagross26/games.jsonl', 'salamence')), ('m05', 't114', *score('results/metagross27/games.jsonl', 'metagross')),
           ('d117', 's17', *score('results/salamence34/games.jsonl')), ('d117', 't114', *score('results/tyranitar42/games.jsonl')), ('d117', 'm04', *score('results/metagross24/games.jsonl')),
           ('d116', 's17', *score('results/salamence32/games.jsonl')), ('s17', 't114', *score('results/tyranitar41/games.jsonl', 'salamence')), ('s17', 'm04', *score('results/metagross23/games.jsonl', 'salamence')),
           ('d116', 't114', *score('results/tyranitar38/games.jsonl')), ('d116', 'm04', *score('results/metagross20/games.jsonl')),
           ('s16', 't114', *score('results/tyranitar35/games.jsonl', 'salamence')), ('d115', 't114', *score('results/tyranitar37/games.jsonl')), ('m04', 't114', *score('results/metagross19/games.jsonl', 'metagross')),
           ('d115', 'm04', *score('results/metagross15/games.jsonl')), ('s16', 'm04', *score('results/metagross16/games.jsonl', 'salamence')), ('m04', 't113', *score('results/metagross17/games.jsonl', 'metagross')),
           ('d115', 'm03', *score('results/metagross10/games.jsonl')), ('s16', 'm03', *score('results/metagross12/games.jsonl', 'salamence')), ('m03', 't113', *score('results/metagross14/games.jsonl', 'metagross')),
           ('s16', 't113', *score('results/tyranitar31/games.jsonl', 'salamence')), ('d115', 't113', *score('results/tyranitar33/games.jsonl')),
           ('d115', 't112', *score('results/tyranitar29/games.jsonl')), ('d115', 's16', *score('results/salamence31/games.jsonl')),
           ('d1141', 't112', *score('results/tyranitar28/games.jsonl')), ('d1141', 's16', *score('results/salamence30/games.jsonl')),
           ('d114', 't112', *score('results/tyranitar26/games.jsonl')), ('d114', 's15', *score('results/salamence28/games.jsonl')),
           ('d113', 't112', *score('results/tyranitar22/games.jsonl')), ('s15', 't112', *score('results/tyranitar24/games.jsonl', 'salamence')), ('d113', 's15', *score('results/salamence26/games.jsonl')),
           ('d112', 't112', *score('results/tyranitar19/games.jsonl')), ('s14', 't112', *score('results/tyranitar20/games.jsonl', 'salamence')), ('d112', 's14', *score('results/salamence24/games.jsonl')),
           ('d19', 't111', *score('results/tyranitar15/games.jsonl')), ('m02', 't111', *score('results/metagross8/games.jsonl', 'metagross')), ('s14', 't111', *score('results/tyranitar16/games.jsonl', 'salamence')),
           ('d19', 's14', *score('results/salamence21/games.jsonl')), ('s14', 't110', *score('results/salamence22/games.jsonl', 'salamence')), ('d19', 'm02', *score('results/metagross4/games.jsonl')), ('s14', 'm02', *score('results/metagross5/games.jsonl', 'salamence')), ('m02', 't110', *score('results/metagross6/games.jsonl', 'metagross')),
           ('d19', 's12', *score('results/salamence17/games.jsonl')), ('s12', 't110', *score('results/salamence18/games.jsonl', 'salamence')), ('d19', 't110', *score('results/tyranitar12/games.jsonl')),
           ('d18', 's12', *score('results/salamence13/games.jsonl')), ('s12', 't19', *score('results/salamence14/games.jsonl', 'salamence')),
           ('d18', 's11', *score('results/salamence9/games.jsonl')), ('d18', 't19', *score('results/tyranitar10/games.jsonl')), ('s11', 't19', *score('results/salamence10/games.jsonl', 'salamence')),
           ('d18', 't18', *score('results/tyranitar8/games.jsonl')), ('s10', 't18', *score('results/salamence6/games.jsonl', 'salamence')), ('d18', 's10', *score('results/salamence5/games.jsonl')),
           ('s10', 't17', *score('results/salamence2/games.jsonl', 'salamence')), ('d17', 's10', *score('results/salamence1/games.jsonl')),
           ('s10', 'd15', 393, 207), ('s10', 'd16', 370, 230), ('s10', 't12', 361, 239), ('s10', 't13', 366, 234),   # salamence/match/results/score.txt, hidden teams, 79 tournament teams
           ('d17', 't15', *score('results/tyranitar6/games.jsonl')), ('d17', 't14', *score('results/tyranitar4/games.jsonl')), ('d16', 't14', *score('results/tyranitar5/games.jsonl')),
           ('d16', 't13', *score('results/tyranitar3/games.jsonl')), ('d17', 'd16', 348, 252), ('d16', 'd15', 342, 258),                                          # engine/docs/ENGINE.md; the second before v1.6's last fix
           ('d15', 't11', *score('results/tyranitar2/games.jsonl')), ('d15', 'd14', 1184, 1066), ('d14', 't10', 1507, 743),    # versus/results
           ('t15', 'd17', 113, 87), ('t14', 'd17', 109, 91),                                         # tyranitar/docs/PLAYER.md, hidden teams, both without their memory
           ('m01', 't18', 223, 177),                                                                 # ladder/versions.json, hidden teams, the build on the ladder
           ('t14', 'd15', 125, 75), ('t13', 'd15', 119, 81), ('t12', 'd15', 121, 79),                                                                 # tyranitar/docs/PLAYER.md, hidden teams; v1.4 without its memory
           ('d15', 'd14', 219, 181), ('d14', 'd13', 313, 287),                                        # engine/docs/ENGINE.md
           ('models13', 'd12', 99, 101), ('d13', 'models13', 97, 103),                                 # ladder/versions.json: v1.3 in two steps
           ('d11', 'd10', 36, 24), ('d11', 'd10', 50, 30)]
def who(g):
    v, a = g['version'], g['arm']
    if v == '1.0' or (v == '1.1' and a == 'A'): return 'd10'   # arm A of the 1.1 test was the 1.0 player
    return 'pilots' if v == 'pilots' else ((v[0] + v.split('-')[1]) if '-' in v else 'd' + v).replace('.', '')   # tyranitar-1.5: t15
G = [g for g in json.load(open(sys.argv[1]))['games'] if g['result'] in ('win', 'loss')]
unknown = {who(g) for g in G} - set(NAMES) - {'pilots'}; assert not unknown, unknown
shown = collections.defaultdict(list)
for g in G: shown[g['opp']].append(g['oppRating'])
style = lambda g: g['arm'] if who(g) in ('d12', 'd13', 'd14', 'd15', 'd16', 'd17', 'd18', 'd19', 'd112', 'd113', 'd114', 'd1141', 'd115', 'd116', 'd117') and g['arm'] else None
ix, prior, mean = {}, [], []
def col(n):
    if n not in ix:
        ix[n] = len(ix); prior.append({'m': 1e-6, 't': (K / 60) ** 2, 's': (K / 40) ** 2, 'o': (K / 150) ** 2}[n[0]]); mean.append((np.mean(shown[n[1]]) - 1600) / K if n[0] == 'o' else 0)
    return ix[n]
rows = [([col(('m', who(g))), col(('t', g['team']))] + ([col(('s', style(g)))] if style(g) else []), [col(('o', g['opp']))], g['result'] == 'win', 1) for g in G]
rows += [([col(('m', a))], [col(('m', b))], w / (w + l), w + l) for a, b, w, l in MATCHES]
P = len(ix); X = np.zeros((len(rows), P)); y = np.array([r[2] for r in rows], float); n = np.array([r[3] for r in rows], float); prior, mean = np.array(prior), np.array(mean)
for i, (p, m, _, _) in enumerate(rows): X[i, p] += 1; X[i, m] -= 1
b = mean.copy()
def cost(b): z = X @ b; return np.sum(n * (np.logaddexp(0, z) - y * z)) + np.sum(prior * (b - mean) ** 2) / 2
for _ in range(100):   # a step that doesn't lower the cost is halved: full steps can run off to infinity
    p = 1 / (1 + np.exp(-X @ b)); H = (X * (n * p * (1 - p))[:, None]).T @ X + np.diag(prior); d = np.linalg.solve(H, X.T @ (n * (y - p)) - prior * (b - mean)); f, c = 1., cost(b)
    while f > 1e-9 and cost(b + f * d) > c + 1e-9: f /= 2
    b += f * d
    if abs(d).max() < 1e-7: break
else: sys.exit('the Elo fit did not settle')
C = np.linalg.inv(H)
def ladder_only(k):   # the rating at which a version's ladder wins are what its opponents' shown ratings predict, and its error; no allowance for its teams
    x = [g for g in G if who(g) == k and g['oppRating']]; r = np.array([g['oppRating'] for g in x], float); won = sum(g['result'] == 'win' for g in x); lo, hi = 0., 4000.
    p = lambda m: 1 / (1 + 10 ** ((r - m) / 400))
    while hi - lo > .01: mid = (lo + hi) / 2; lo, hi = (mid, hi) if p(mid).sum() < won else (lo, mid)
    return lo, K / np.sqrt(np.sum(p(lo) * (1 - p(lo)))), len(x)
anchor, perf, _ = ladder_only(REF)
out = []
for k, name in NAMES.items():
    n1, n2 = sum(who(g) == k for g in G), sum(w + l for a, c, w, l in MATCHES if k in (a, c))
    if n1 + n2 == 0: continue
    only = {}
    if n1 >= 100: m, s, _ = ladder_only(k); only = {'only': round(float(m)), 'onlypm': round(float(1.96 * s))}   # shown from 100 ladder games
    if n1 + n2 < 100: out.append({'key': k, 'name': name, 'elo': None, 'ladder': n1, 'matches': n2}); continue   # too few games for a rating
    v = np.zeros(P); v[ix['m', k]] += 1; v[ix['m', REF]] -= 1
    out.append({'key': k, 'name': name, 'elo': round(float(anchor + K * v @ b)), 'pm': round(float(1.96 * (K * np.sqrt(v @ C @ v) if k != REF else perf))), 'ladder': n1, 'matches': n2, **only})
out.sort(key=lambda e: -(e['elo'] or 0))   # those without a rating last
json.dump({'updated': int(time.time()), 'ref': REF, 'engines': out}, open(sys.argv[2], 'w'), indent=1)
for e in out: print(f"{e['name']:24} {e['elo']} ± {e.get('pm')}  ladder {e['ladder']}, matches {e['matches']}, ladder only {e.get('only')} ± {e.get('onlypm')}")
