#!/usr/bin/env python3
"""Where the win chance goes, turn by turn, from records of the `gap` tool (A = Metagross, B = Salamence).
Usage: traj.py FILE.jsonl [FILE...]
The searched win chance of both engines is recorded at every move decision.  A game's result is
  0.5 + (c_1 - 0.5) + sum over turns of (c_{t+1} - c_t) + (result - c_last)
with c the mean of the two engines' views (A's chance).  The mean step by turn says in which turns A loses its
points; both players' choices and the dice are in a step, but dice average out and pairs swap the teams."""
import sys, json, math, collections
def load(fs):
    seen = set(); rows = []
    for f in fs:
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            k = (f, r['g'])
            if k in seen: continue
            seen.add(k); r['file'] = f; rows.append(r)
    return rows
def ms(x):
    n = len(x)
    if n == 0: return (0, 0, 0)
    m = sum(x) / n; se = (sum((v - m) ** 2 for v in x) / max(n - 1, 1) / n) ** .5
    return m, 1.96 * se, n
def views(g):
    """turn -> [A's view, B's view of A's chance] at move decisions"""
    v = {}
    for x in g['d']:
        if x[2] != 0: continue
        e = v.setdefault(x[0], [None, None])
        e[x[1]] = x[8] if x[1] == 0 else 1 - x[8]
    return v
if __name__ == '__main__':
    rows = load(sys.argv[1:])
    games = [(r, g) for r in rows for g in r['games']]
    print(f"{len(games)} games, A scores {100*sum(g['a'] for _, g in games)/len(games):.1f}%  (pairs: ±{196*ms([r['score'] for r in rows])[1]/1.96:.1f})")
    B = [(1, 1), (2, 2), (3, 3), (4, 5), (6, 8), (9, 99)]
    name = lambda b: f"{b[0]}" if b[0] == b[1] else f"{b[0]}-{b[1] if b[1] < 99 else ''}"
    for label, pick in (("mean of both views", lambda e: (e[0] + e[1]) / 2), ("Metagross's view", lambda e: e[0]), ("Salamence's view", lambda e: e[1])):
        # per pair sums so that the interval is over pairs
        start = []; per = {b: [] for b in B}; tot = []
        for r in rows:
            s0 = 0; sb = {b: 0 for b in B}
            for g in r['games']:
                v = {t: pick(e) for t, e in views(g).items() if e[0] is not None and e[1] is not None}
                ts = sorted(v)
                if not ts: s0 += g['a'] - .5; continue
                s0 += v[ts[0]] - .5
                for i, t in enumerate(ts):
                    nxt = v[ts[i + 1]] if i + 1 < len(ts) else g['a']
                    b = next(b for b in B if b[0] <= t <= b[1]); sb[b] += nxt - v[t]
            start.append(s0 / 2); tot.append(r['score'] - .5)
            for b in B: per[b].append(sb[b] / 2)
        print(f"\n{label}: points of win chance A gains (+) or loses (-) per game, by the turn it happens in")
        m, h, _ = ms(start); print(f"  before turn 1 (view of the opening position) {100*m:+5.2f} ± {100*h:.2f}")
        for b in B:
            m, h, _ = ms(per[b]); print(f"  turn {name(b):5s} {100*m:+5.2f} ± {100*h:.2f}")
        m, h, _ = ms(tot); print(f"  total       {100*m:+5.2f} ± {100*h:.2f}")
    # calibration: each engine's own view of its own chance at its move decisions
    print("\nCalibration of each engine's searched chance (own view), by turn bucket: said -> happened")
    for who, nm in ((0, "Metagross"), (1, "Salamence")):
        for lo, hi in ((1, 2), (3, 5), (6, 99)):
            bins = collections.defaultdict(list); ll = []
            for r, g in games:
                won = g['a'] if who == 0 else 1 - g['a']
                for x in g['d']:
                    if x[1] == who and x[2] == 0 and lo <= x[0] <= hi:
                        bins[min(int(x[8] * 5), 4)].append((x[8], won)); p = min(max(x[8], .01), .99); ll.append(-math.log(p if won else 1 - p) if won in (0, 1) else 0.693)
            s = "  ".join(f"{sum(a for a, _ in bins[k])/max(len(bins[k]),1):.2f}->{sum(b for _, b in bins[k])/max(len(bins[k]),1):.2f} ({len(bins[k])})" for k in range(5))
            print(f"  {nm} turns {lo}-{hi if hi < 99 else ''}: logloss {sum(ll)/len(ll):.4f} | {s}")
    # confident and wrong
    print("\nConfident and wrong: move decisions where an engine gave itself >= 85% and lost (or <= 15% and won)")
    for who, nm in ((0, "Metagross"), (1, "Salamence")):
        n = bad = 0; other = []; byt = collections.Counter(); gms = set()
        for i, (r, g) in enumerate(games):
            won = g['a'] if who == 0 else 1 - g['a']
            v = views(g)
            for t, e in v.items():
                if e[0] is None or e[1] is None: continue
                mine = e[0] if who == 0 else 1 - e[1]; oth = e[1] if who == 0 else 1 - e[0]  # the other engine's view of MY chance
                if mine >= .85:
                    n += 1
                    if won == 0: bad += 1; other.append(oth); byt[min(t, 9)] += 1; gms.add(i)
        print(f"  {nm}: said >=85% at {n} decisions, lost {bad} ({100*bad/max(n,1):.1f}%), in {len(gms)} games; the other engine gave it {100*sum(other)/max(len(other),1):.0f}% there on average, under 70% in {sum(o < .7 for o in other)}; by turn {dict(sorted(byt.items()))}")
