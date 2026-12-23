"""Checks scripts/match_model.py on made-up matches with known strengths. Run by match.test.mjs."""
import os, random, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../scripts'))
import numpy as np
import match_model as mm

rng = random.Random(1); mons = [f'M{i:02d}' for i in range(14)]
true = {s: 0.6 if s == 'M00' else -0.6 if s == 'M01' else 0.0 for s in mons}
team = lambda: [(s, 'Item') for s in rng.sample(mons, 6)]
rows = []
for k in range(4000):
    a, b, p, q = team(), team(), rng.randrange(60), rng.randrange(60)
    z = sum(true[s] for s, _ in a) - sum(true[s] for s, _ in b) + (1.0 if p < 10 else 0) - (1.0 if q < 10 else 0)
    if ('M02', 'Item') in a and ('M03', 'Item') in b: z += 1.5     # M02 beats M03
    if ('M02', 'Item') in b and ('M03', 'Item') in a: z -= 1.5
    rows.append((k // 100, '', (p, a), (q, b), float(rng.random() < 1 / (1 + np.exp(-z)))))
m = mm.Model(('skill', 'mon', 'held', 'duo', 'versus')).fit(rows)
value = {s: m.weight('mon', s) + m.weight('held', s, 'Item') for s in mons}
plain = [value[s] for s in mons[4:]]     # M02 and M03 also gain and lose by their matchup
assert value['M00'] > max(plain) + 0.2 and value['M01'] < min(plain) - 0.2, value
assert np.mean([m.weight('skill', i) for i in range(10)]) > np.mean([m.weight('skill', i) for i in range(10, 60)]) + 0.4
beats = {k[1:]: w for k, i in m.ix.items() if k[0] == 'versus' for w in [m.w[i]]}
assert max(beats, key=lambda k: abs(beats[k])) == ('M02', 'M03') and beats['M02', 'M03'] > 0
back = [(e, d, B, A, 1 - y) for e, d, A, B, y in rows[:200]]
assert np.allclose(m.logit(rows[:200]), -m.logit(back)), 'the two sides are not treated alike'
assert abs(m.logit([(0, '', (-1, [('new', 'x')] * 6), (-2, [('other', 'y')] * 6), 0)])[0]) < 1e-9
keep = [r[2][0] != 3 and r[3][0] != 3 for r in rows]
a, b = m.refit(keep), mm.Model(m.blocks).fit([r for r, k in zip(rows, keep) if k])
assert np.abs(a.logit(rows[:200]) - b.logit(rows[:200])).max() < 0.02, 'refit differs from a fresh fit'
with tempfile.TemporaryDirectory() as d:
    f = os.path.join(d, 't.txt'); open(f, 'w').write('# note\n=== [fmt] a ===\n\nRaichu @ Raichunite Y\nAbility: X\n\nNick (Indeedee-F) (F) @ Focus Sash\n- Trick Room\n\nBasculegion (M) @ Life Orb\n')
    assert mm.paste(f) == [('Raichu', 'Raichunite Y'), ('Indeedee-F', 'Focus Sash'), ('Basculegion', 'Life Orb')], mm.paste(f)
print('ok')
