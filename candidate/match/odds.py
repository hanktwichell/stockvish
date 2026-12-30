"""odds.py: how likely bar 1 is (all eight matches with the lower end of the 95% interval above 50), by drawing 400,000 worlds. Every assumption stands in the table below; change a number and run it again. No games are read.
How a world is drawn: our true edge over Salamence v1.6, EDGE, one number for both kinds of sheets; for every other engine what Salamence scored against it (its true value drawn from that interval) plus our edge; then one match a cell, whose error is what our Showdown matches showed (95% half-width 0.97 with 8,000 games, so 0.97 x sqrt(8000 / games))."""
import numpy as np
N = 400_000; r = np.random.default_rng(1); Z = 1.96
EDGE = (0.78, 0.68)                                  # strength test, 16,000 games: middle and 95% half-width
CELLS = {                                            # what Salamence scored, 95% half-width, what is added for what changed since then (middle, half-width), why
    'Salamence v1.6 open':     (50.0, 0.0, 0.0, 0.0, 'our edge alone'),
    'Salamence v1.6 closed':   (50.0, 0.0, 0.0, 0.0, 'our edge alone'),
    'Dragonite v1.14.1 open':  (50.3, 2.2, 0.0, 0.0, 'Salamence v1.6, without AMX'),
    'Dragonite v1.15 closed':  (61.6, 2.2, 0.0, 0.0, 'Salamence v1.6, without AMX'),
    'Tyranitar v1.12 open':    (56.2, 2.3, 0.0, 1.0, 'Salamence v1.5; v1.6 taken as equal, give or take 1'),
    'Tyranitar v1.12 closed':  (57.5, 2.2, 0.0, 1.0, 'the same'),
    'Metagross v0.3 open':     (52.8, 2.3, 2.0, 3.0, 'Salamence v1.4 against v0.2; v1.5 beat v1.4 by 3.4 +- 1.5, v0.3 has a memory more: +2, give or take 3 (a guess)'),
    'Metagross v0.3 closed':   (67.6, 2.4, 2.0, 3.0, 'the same')}
CARRY = 1.0                                          # how much of our edge over Salamence counts against the other three engines; never measured
def worlds(games, edge=EDGE, n=N, carry=CARRY):
    e = r.normal(edge[0], edge[1] / Z, n); ok = {}
    for k, (m, h, a, b, _) in CELLS.items(): w = 0.97 * (8000 / games[k]) ** .5; true = r.normal(m + a, np.hypot(h, b) / Z, n) + (e if 'Salamence' in k else carry * e); ok[k] = r.normal(true, w / Z) - w > 50
    return ok
def games(sal=2000, dra=2000): return {k: sal if 'Salamence' in k else dra if 'Dragonite v1.14.1' in k else 2000 for k in CELLS}
if __name__ == '__main__':
    PLANS = {'as written: 2,000 each': games(), 'A: 20,000 a sheet kind against Salamence': games(20000), 'B: and 20,000 against Dragonite open': games(20000, 20000)}
    for t, g in PLANS.items():
        ok = worlds(g); print(f'{t}: ALL EIGHT {100 * np.logical_and.reduce(list(ok.values())).mean():.1f} in 100, {sum(g.values()):,} games, {sum(g.values()) * .0035:.0f} machine-hours')
        print('   ' + '; '.join(f'{k} {100 * v.mean():.0f}' for k, v in ok.items()))
    print('all eight, if our true edge were exactly:')
    for x in (0.3, 0.8, 1.2, 2.0, 3.0): print(f'   {x}: ' + ', '.join(f'{100 * np.logical_and.reduce(list(worlds(g, (x, 0.0)).values())).mean():.0f}' for g in PLANS.values()) + ' in 100')
    print('all eight with less kind assumptions (as written, A, B):'); one = lambda **k: ', '.join(f'{100 * np.logical_and.reduce(list(worlds(g, **k).values())).mean():.1f}' for g in PLANS.values()) + ' in 100'
    for t, k in {'the edge counts half against the other engines': dict(carry=.5), 'it counts nothing against them': dict(carry=0.), 'an edge of 0.5 +- 0.55 (a narrow pass tends to shrink)': dict(edge=(.5, .55)), 'both: 0.5 +- 0.55, and nothing against the others': dict(edge=(.5, .55), carry=0.)}.items(): print(f'   {t}: {one(**k)}')
