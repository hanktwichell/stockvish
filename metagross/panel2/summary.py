#!/usr/bin/env python3
"""summary.py OUT [OTHER_OUT]: the panel's table from a run of showdown.sh: the engine's score against each member, each
group and the whole panel (the mean of the members' scores), with 95% intervals over pairs of games, and the engine's
troubles (fallbacks, illegal choices, timeouts). With OTHER_OUT, another engine's run on the same panel, teams and seed:
also the difference member by member over the same pairs, which is how "at least as good as our best engine" is read."""
import collections, glob, json, math, os, sys


def load(d):
    out = {}
    for mj in sorted(glob.glob(f'{d}/*/match.json')):
        m = json.load(open(mj)); rows = [json.loads(l) for f in sorted(glob.glob(os.path.dirname(mj) + '/games.*.jsonl')) for l in open(f) if l.strip()]
        pairs = collections.defaultdict(dict)
        for r in rows: pairs[r['pair']][r['g']] = 0.5 if r['winner'] is None else float(r['winner'] == m['a'])
        x = {p: (v[0] + v[1]) / 2 for p, v in pairs.items() if len(v) == 2}
        t = collections.Counter()
        for r in rows: t.update(r['trouble'].get(m['a'], {}))
        slow = max((r['slow'][list(r['trouble']).index(m['a'])] for r in rows), default=0)
        if x: out[m['b']] = dict(group=m['group'], x=x, trouble=dict(t), slow=slow, a=m['a'])
    return out


def stat(v):
    n = len(v); m = sum(v) / n
    return m, 1.96 * math.sqrt(sum((a - m) ** 2 for a in v) / max(1, n - 1) / n)


def table(res):
    rows = [(k, v['group'], *stat(list(v['x'].values())), 2 * len(v['x']), v['trouble'], v['slow']) for k, v in res.items()]
    md = ['| Member | Group | Score | 95% interval | Games | Trouble | Slowest move |', '|---|---|---|---|---|---|---|']
    md += [f'| {k} | {g} | {100 * m:.1f}% | ± {100 * c:.1f} | {n} | {t or "none"} | {s} ms |' for k, g, m, c, n, t, s in rows]
    mean = lambda r: (sum(x[2] for x in r) / len(r), math.sqrt(sum(x[3] ** 2 for x in r)) / len(r))
    for g in dict.fromkeys(r[1] for r in rows):
        m, c = mean([r for r in rows if r[1] == g]); md.append(f'| **{g}** | | **{100 * m:.1f}%** | ± {100 * c:.1f} | | | |')
    m, c = mean(rows); md.append(f'| **Whole panel** | | **{100 * m:.1f}%** | ± {100 * c:.1f} | {sum(r[4] for r in rows)} | | |')
    return md, (m, c)


a = load(sys.argv[1])
if not a: sys.exit('no finished pairs yet')
name = next(iter(a.values()))['a']
md = [f'# `{name}` against the panel in Showdown', ''] + table(a)[0]
if len(sys.argv) > 2:
    b = load(sys.argv[2]); other = next(iter(b.values()))['a']
    md += ['', f'## `{name}` minus `{other}`, over the same pairs', '', '| Member | Difference | 95% interval | Pairs |', '|---|---|---|---|']
    ds = []
    for k in a:
        if k not in b: continue
        d = [a[k]['x'][p] - b[k]['x'][p] for p in a[k]['x'] if p in b[k]['x']]
        if len(d) < 2: continue
        m, c = stat(d); ds.append((m, c)); md.append(f'| {k} | {100 * m:+.1f} | ± {100 * c:.1f} | {len(d)} |')
    if ds:
        m, c = sum(x[0] for x in ds) / len(ds), math.sqrt(sum(x[1] ** 2 for x in ds)) / len(ds)
        md.append(f'| **Whole panel** | **{100 * m:+.1f}** | ± {100 * c:.1f} | |')
        md += ['', f'`{name}` is ' + ('ahead of' if m - c > 0 else 'behind' if m + c < 0 else 'level with') + f' `{other}` on this panel: the 95% interval of the difference is ' + ('above zero.' if m - c > 0 else 'below zero.' if m + c < 0 else 'around zero.')]
open(os.path.join(sys.argv[1], 'summary.md'), 'w').write('\n'.join(md) + '\n')
print('\n'.join(md))
