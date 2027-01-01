#!/usr/bin/env python3
"""Tables from bin/shape's records:  python3 gap/shape.py FILE
For each engine and thinking time: the search's counts; how far two searches of the same position agree (same likeliest
choice; total variation between the two strategies); how far the strategy is from the engine's own long answer (`ref`);
what the strategy gives up when judged by that long answer's value of each choice; and for Metagross the tree's shape.
Then what the menus leave out."""
import json, sys, statistics as st
from collections import defaultdict
rows = [json.loads(l) for l in open(sys.argv[1])]
def mixd(r): return {c: p for c, p, e in r['mix']}
def tv(a, b): return .5 * sum(abs(a.get(c, 0) - b.get(c, 0)) for c in set(a) | set(b))
def top(m): return max(m, key=m.get)
def mean(v): return st.mean(v) if v else float('nan')
budgets = sorted({r['ms'] for p in rows for r in p['runs'] if not r['ref']})
print(f'{len(rows)} positions; turns: 1-2 {sum(p["turn"] <= 2 for p in rows)}, 3-5 {sum(3 <= p["turn"] <= 5 for p in rows)}, 6+ {sum(p["turn"] > 5 for p in rows)}\n')
print('| engine | ms | steps | depth | judged | same likeliest, two seeds | distance between two seeds | distance from own long answer | likeliest = long answer\'s | given up by long answer\'s values | weight of the likeliest | chance a draw (floor 0.15) is the likeliest |\n|---|---|---|---|---|---|---|---|---|---|---|---|')
for e in ('mg', 'sal'):
    for ms in budgets:
        S, D, E, same, dist, dref, tref, loss, tw, dr = [], [], [], [], [], [], [], [], [], []
        for p in rows:
            rs = [r for r in p['runs'] if r['e'] == e and r['ms'] == ms and not r['ref']]
            ref = [r for r in p['runs'] if r['e'] == e and r['ref']]
            S += [r['steps'] for r in rs]; D += [r['depth'] for r in rs]; E += [r['evals'] for r in rs]
            ms_ = [mixd(r) for r in rs]
            for m in ms_:
                t = max(m.values()); tw.append(t); keep = [q for q in m.values() if q >= min(.15, t)]; dr.append(t / sum(keep))
            for i in range(len(ms_)):
                for j in range(i + 1, len(ms_)): same.append(top(ms_[i]) == top(ms_[j])); dist.append(tv(ms_[i], ms_[j]))
            if ref:
                rm = defaultdict(float); ev = defaultdict(float)
                for r in ref:
                    for c, q, v in r['mix']: rm[c] += q / len(ref); ev[c] += v / len(ref)
                best = max(ev.values())
                for m in ms_:
                    dref.append(tv(m, rm)); tref.append(top(m) == top(rm)); loss.append(sum(q * (best - ev[c]) for c, q in m.items() if c in ev))
        print(f'| {e} | {ms} | {st.median(S):.0f} | {mean(D):.2f} | {st.median(E):.0f} | {100 * mean(same):.0f}% | {mean(dist):.3f} | {mean(dref):.3f} | {100 * mean(tref):.0f}% | {mean(loss):.4f} | {mean(tw):.2f} | {100 * mean(dr):.0f}% |')
print('\nMetagross\'s tree (means):\n| ms | positions grown at depth 1 | 2 | 3 | 4 | 5+ | root cells | visited | most visits of a cell | most samples of chance | mean samples of a visited cell | share of visits in the 10 busiest cells | cells of a grown position |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for ms in budgets + ['ref']:
    rs = [r for p in rows for r in p['runs'] if r['e'] == 'mg' and (r['ref'] if ms == 'ref' else (r['ms'] == ms and not r['ref']))]
    if not rs: continue
    bd = lambda k: mean([r['by_depth'][k] for r in rs])
    print(f"| {ms if ms != 'ref' else str(rs[0]['ms']) + ' (long)'} | {bd(1):.0f} | {bd(2):.0f} | {bd(3):.0f} | {bd(4):.0f} | {mean([sum(r['by_depth'][5:]) for r in rs]):.1f} | {mean([r['cells'] for r in rs]):.0f} | {mean([r['visited'] for r in rs]):.0f} | {mean([r['max_vis'] for r in rs]):.0f} | {mean([r['max_samp'] for r in rs]):.1f} | {mean([r['mean_samp'] for r in rs]):.2f} | {mean([r['top10'] for r in rs]):.2f} | {mean([r['inner'] for r in rs]):.1f} |")
# menus
cut = [p for p in rows if p['legal'][0] > 16]
print(f"\nMenus: {len(cut)} of {len(rows)} positions have more than 16 choices for the searcher (median {st.median(p['legal'][0] for p in rows):.0f}, most {max(p['legal'][0] for p in rows)}).")
out_prior, sal_out, sal_top_out, mg_out_sal, sal_nl, sal_top_nl = [], [], [], [], [], []
for p in rows:
    pr = sorted(p['prior'], key=lambda x: -x[1])
    out_prior.append(sum(q for c, q in pr[16:]))
    mgm = set(c for r in p['runs'] if r['e'] == 'mg' and r['ref'] for c, q, v in r['mix'])
    sref = [r for r in p['runs'] if r['e'] == 'sal' and r['ref']]
    mref = [r for r in p['runs'] if r['e'] == 'mg' and r['ref']]
    if sref and mgm:
        legal = set(c for c, q in p['prior'])
        for r in sref:
            m = mixd(r)
            sal_out.append(sum(q for c, q in m.items() if c not in mgm and c in legal)); sal_top_out.append(top(m) not in mgm and top(m) in legal)
            sal_nl.append(sum(q for c, q in m.items() if c not in legal)); sal_top_nl.append(top(m) not in legal)
        salm = set(c for r in sref for c, q, v in r['mix'])
        for r in mref: mg_out_sal.append(sum(q for c, q in mixd(r).items() if c not in salm))
print(f"Network's first-guess weight outside Metagross's 16: mean {mean(out_prior):.4f}, positions over 0.05: {sum(x > .05 for x in out_prior)}.")
if sal_out: print(f"Salamence's long answer: weight on choices that Metagross lists but cuts from its menu: mean {mean(sal_out):.3f}; its likeliest choice is one of those in {100 * mean(sal_top_out):.1f}% of searches. Metagross's long answer outside Salamence's menu: {mean(mg_out_sal):.3f}.\nSalamence's weight on choices Metagross does not list as choices at all (it leaves out some, such as hitting its own partner): mean {mean(sal_nl):.3f}; likeliest among them in {100 * mean(sal_top_nl):.1f}% of searches.")
# the two engines against each other's long answers
print('\n| ms | Metagross likeliest = Salamence long likeliest | Salamence likeliest = Salamence long likeliest | Metagross gives up by Salamence\'s long values | Salamence gives up by Metagross\'s long values |\n|---|---|---|---|---|')
def refof(p, e):
    ref = [r for r in p['runs'] if r['e'] == e and r['ref']]
    rm = defaultdict(float); ev = defaultdict(float)
    for r in ref:
        for c, q, v in r['mix']: rm[c] += q / len(ref); ev[c] += v / len(ref)
    return rm, ev
for ms in budgets:
    a, b, la, lb = [], [], [], []
    for p in rows:
        srm, sev = refof(p, 'sal'); mrm, mev = refof(p, 'mg')
        if not srm or not mrm: continue
        for r in p['runs']:
            if r['ref'] or r['ms'] != ms: continue
            m = mixd(r)
            if r['e'] == 'mg':
                a.append(top(m) == top(srm)); la.append(sum(q * (max(sev.values()) - sev[c]) for c, q in m.items() if c in sev))
            else:
                b.append(top(m) == top(srm)); lb.append(sum(q * (max(mev.values()) - mev[c]) for c, q in m.items() if c in mev))
    print(f'| {ms} | {100 * mean(a):.0f}% | {100 * mean(b):.0f}% | {mean(la):.4f} | {mean(lb):.4f} |')
