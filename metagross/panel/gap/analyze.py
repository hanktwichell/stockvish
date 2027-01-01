#!/usr/bin/env python3
"""Tables from the records of gap/run.sh:  python3 gap/analyze.py [DIR] [name ...]
Per match: A's score with a 95% interval over pairs, and for each player the search's counts on move decisions
(median steps, mean depth, median positions judged, time used) and the log loss of its searched win chance against the result."""
import json, math, sys, os, statistics as st
D = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/metagross/gap'
names = sys.argv[2:] or sorted((f[:-6] for f in os.listdir(D) if f.endswith('.jsonl')), key=lambda n: (n[0], int(''.join(c for c in n if c.isdigit()) or 0), n))
def load(n):
    seen, rows = set(), []
    for l in open(f'{D}/{n}.jsonl'):
        try: r = json.loads(l)
        except ValueError: continue
        if r['g'] not in seen: seen.add(r['g']); rows.append(r)
    return rows
def ci(x):
    m = sum(x) / len(x); se = (sum((v - m) ** 2 for v in x) / max(len(x) - 1, 1) / len(x)) ** .5
    return 100 * m, 196 * se
def bucket(t): return 0 if t <= 2 else 1 if t <= 5 else 2
if __name__ == '__main__':
    print('| match | A | B | games | A scores | turns |\n|---|---|---|---|---|---|')
    allrows = {}
    for n in names:
        rows = allrows[n] = load(n)
        if not rows: continue
        m, h = ci([r['score'] for r in rows])
        short = lambda s: ':'.join(p for p in s.split(':') if '/' not in p)
        print(f"| {n} | {short(rows[0]['a'])} | {short(rows[0]['b'])} | {2 * len(rows)} | **{m:.1f}% ± {h:.1f}** | {st.mean(g['turns'] for r in rows for g in r['games']):.1f} |")
    print('\n| match | player | steps (median) | depth | judged (median) | ms a move | log loss turns 1-2 | 3-5 | 6+ | preview ms |\n|---|---|---|---|---|---|---|---|---|---|')
    for n in names:
        rows = allrows[n]
        if not rows: continue
        for who in (0, 1):
            d = [x for r in rows for g in r['games'] for x in g['d'] if x[1] == who and x[2] == 0]
            ll = [[], [], []]
            for r in rows:
                for g in r['games']:
                    if g['a'] == 0.5: continue
                    won = g['a'] if who == 0 else 1 - g['a']
                    for x in g['d']:
                        if x[1] == who and x[2] == 0:
                            p = min(max(x[8], .01), .99); ll[bucket(x[0])].append(-math.log(p if won else 1 - p))
            pv = st.mean(g['pus'][who] for r in rows for g in r['games']) / 1000
            f = lambda v: f'{st.mean(v):.3f}' if v else '-'
            print(f"| {n} | {'AB'[who]} | {st.median(x[4] for x in d):.0f} | {st.mean(x[5] for x in d):.2f} | {st.median(x[6] for x in d):.0f} | {st.mean(x[7] for x in d) / 1000:.0f} | {f(ll[0])} | {f(ll[1])} | {f(ll[2])} | {pv:.0f} |")
