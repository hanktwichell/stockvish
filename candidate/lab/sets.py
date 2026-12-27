"""sets.py FILE: reads `bin/sets.rs`. Points a preview (100 x win chance) that a way of expecting them gains over today's, by both judges, and points a game over whole sets of three (the gains of a set's two previews,
divided by its three games). 95% intervals from whole sets, from redrawing our teams, theirs, and both at once; the widest decides."""
import sys, math, collections
R = [l.split() for l in open(sys.argv[1])]; W = 5; J = ('Salamence', 'Metagross')
class E: pass
D = []
for w in R:
    e = E(); e.m, e.set, e.k, e.us, e.foe, e.won = w[0], w[1], int(w[2]), w[3], w[4], float(w[5]); e.p = [float(x) for x in w[6:12]]; e.w = [(int(w[12 + 3 * i]), float(w[13 + 3 * i]), float(w[14 + 3 * i])) for i in range(W)]; D.append(e)
def half(z, key):
    c = collections.defaultdict(float); m = sum(z.values()) / len(z)
    for e, v in z.items(): c[key(e)] += v - m
    return 1.96 * math.sqrt(len(c) / max(1, len(c) - 1) * sum(x * x for x in c.values())) / len(z)
def ci(z):
    m = sum(z.values()) / len(z); s, u, f = half(z, lambda e: e.set), half(z, lambda e: e.us), half(z, lambda e: e.foe); b = math.sqrt(max(0, u * u + f * f - s * s)); return m, max(s, u, f, b), s
def line(name, L, way, base=0, scale=1):
    o = []
    for j in (1, 2): z = {e: 100 * scale * (e.w[way][j] - e.w[base][j]) for e in L}; m, h, s = ci(z); o.append(f'{J[j - 1]} {m:+.2f} ± {h:.2f} (sets alone ± {s:.2f})')
    print(f"  {name}: other plan in {100 * sum(e.w[way][0] != e.w[base][0] for e in L) / len(L):.0f}%; " + '; '.join(o))
won, lost = [e for e in D if e.won == 1], [e for e in D if e.won == 0]; sets = {(e.set, e.us) for e in D}
print(f'{len(D)} previews in {len({e.set for e in D})} sets ({len({(e.us, e.foe) for e in D})} of 225 pairings); {len(won)} after a game they won, {len(lost)} after one they lost')
for n, L in (('after they won', won), ('after they lost', lost)):
    print(f'chance given to their real leads / real plan {n}: ' + ', '.join(f'{t} {sum(e.p[2 * i] for e in L) / len(L):.2f} / {sum(e.p[2 * i + 1] for e in L) / len(L):.2f}' for i, t in enumerate(('today', 'the rule', 'the dumb rule'))))
print('AFTER A GAME THEY WON, points a preview:'); line('the rule', won, 1); line('the dumb rule', won, 2); line('the rule against the dumb one', won, 1, 2); line('told their real plan', won, 3)
print('AFTER A GAME THEY LOST:'); line('the dumb rule', lost, 2); line('told their real plan', lost, 3); line('CONTROL, expecting the same leads all the same (should lose)', lost, 4)
print('POINTS A GAME over whole sets:'); line('the rule', D, 1, 0, 2 / 3); line('the dumb rule', D, 2, 0, 2 / 3); line('told their real plan', D, 3, 0, 2 / 3)
print('the rule after a game they won, by match:')
for m in sorted({e.m for e in D}): line('match ' + m, [e for e in won if e.m == m], 1)
