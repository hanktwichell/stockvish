"""real.py ON OFF [ON OFF ...]: folders of real.sh, with and without the setting, against the same engine on the same pairs. Prints each engine's difference (closed and open sheets apart) and all together, read pair by pair, with 95% intervals; faults with them. Several folders against one engine (units of guard.sh, other seeds) are taken together; no seed may come twice. Refuses folders that aren't complete or don't belong together."""
import sys, json, glob, math, collections
def load(d):
    m = json.load(open(d + '/match.json')); p = collections.defaultdict(list); bad = collections.Counter(); slow = 0
    for f in glob.glob(d + '/games.*.jsonl'):
        for l in open(f):
            g = json.loads(l); p[g['pair']].append((g['g'], tuple(g['teams']), 0.5 if g['winner'] is None else float(g['winner'] == 'ours'))); bad.update(g['trouble']['ours'])
            z = list(g['trouble']).index('ours'); slow = max(slow, g['slow'][z])
    assert len(p) == m['pairs'] and all(len(v) == 2 for v in p.values()), f"{d}: {len(p)} of {m['pairs']} pairs"
    return m, {k: ([x[:2] for x in sorted(v)], sum(x[2] for x in v) / 2) for k, v in p.items()}, +bad, slow
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
a = sys.argv[1:]; al = []; on = []; off = []; sh = collections.defaultdict(list); no13 = []; E = {}; seen = set()
for d, e in zip(a[::2], a[1::2]):
    (m, x, f, s), (n, y, g, t) = load(d), load(e); assert m['add'] != 'none' and n['add'] == 'none' and all(m[k] == n[k] for k in ('b', 'sheets', 'ms', 'seed', 'pairs', 'block', 'teams', 'build')), 'not two arms of one match'
    assert all(x[k][0] == y[k][0] for k in x), 'teams differ'
    v = [x[k][1] - y[k][1] for k in x]; al += v; sh[m['sheets']] += v; no13 += v if m['b'] != 's13' else []; on += [z[1] for z in x.values()]; off += [z[1] for z in y.values()]
    q = m['b'], m['sheets'], m['seed']; assert q not in seen, 'a seed twice'; seen.add(q)
    e = E.setdefault((m['b'], m['sheets'], m['add']), [[], [], [], collections.Counter(), collections.Counter(), 0, 0]); e[0] += v; e[1] += [z[1] for z in x.values()]; e[2] += [z[1] for z in y.values()]; e[3] += f; e[4] += g; e[5] = max(e[5], s); e[6] = max(e[6], t)
for (b, h, w), (v, x, y, f, g, s, t) in sorted(E.items()): print(f"{b} {h}: with {w} %.1f ± %.1f, without %.1f ± %.1f, difference %+.2f ± %.2f, {len(v)} pairs; ours: trouble {dict(f) or 'none'} / {dict(g) or 'none'}, slowest move {s} / {t} ms" % (*ci(x), *ci(y), *ci(v)))
print('all: with %.1f ± %.1f, without %.1f ± %.1f, difference %+.2f ± %.2f' % (*ci(on), *ci(off), *ci(al)), f'{len(al)} pairs')
for k, v in sorted(sh.items()): print({'cts': 'closed', 'ots': 'open'}[k] + ' sheets: difference %+.2f ± %.2f' % ci(v), f'{len(v)} pairs')
if no13: print('without Salamence v1.3: difference %+.2f ± %.2f' % ci(no13), f'{len(no13)} pairs')
