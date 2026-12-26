"""versus_gain.py (from the repository's root): what Salamence v1.4 gained on v1.2 in Versus, paired over the 225 team pairings: score, the first and second half of the rounds, and the win chance
its unchanged opponent gave itself on turn 1 (a judge that is the same in both matches, so a drop means that v1.4 comes out of the preview better)."""
import json, math, collections
L = lambda i: [json.loads(l) for l in open(f'versus/results/{i}/games.jsonl')]
def ci(v): n = len(v); m = sum(v) / n; return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1) / n)
def table(gs, o, f):
    d = collections.defaultdict(list)
    for g in gs:
        v = f(g)
        if v is not None: d[g['salamence_team'], g[o + '_team']].append(v)
    return {k: sum(v) / len(v) for k, v in d.items()}
win = lambda g: g['winner'] == 'salamence'
all_ = {}
for sheets, old, new, o, key in (('closed', 'salamence17', 'salamence21', 'dragonite', 'eval'), ('closed', 'salamence18', 'salamence22', 'tyranitar', 'other_eval'),
                                 ('open', 'salamence15', 'salamence19', 'dragonite', 'eval'), ('open', 'salamence16', 'salamence20', 'tyranitar', 'other_eval')):
    A, B = L(old), L(new); mid = max(g['game'] for g in A) // 2
    def gain(f, a=A, b=B): x, y = table(a, o, f), table(b, o, f); return ci([y[k] - x[k] for k in x if k in y])
    first = lambda g: next((p for t, p in g.get(key) or [] if t == 1), None)
    r = gain(win); all_.setdefault(sheets, []).append(r); half = [gain(win, [g for g in A if (g['game'] <= mid) == h], [g for g in B if (g['game'] <= mid) == h]) for h in (True, False)]
    print(f'{sheets}, {o}: score {100 * sum(map(win, A)) / len(A):.1f} -> {100 * sum(map(win, B)) / len(B):.1f}, gain {r[0]:+.1f} ± {r[1]:.1f}; first rounds {half[0][0]:+.1f} ± {half[0][1]:.1f}, later rounds {half[1][0]:+.1f} ± {half[1][1]:.1f}; '
          'the opponent\'s own win chance on turn 1 {:+.1f} ± {:.1f}'.format(*gain(first)))
for s, r in all_.items(): print(f'{s}, both together: {sum(x[0] for x in r) / 2:+.1f} ± {math.hypot(*[x[1] for x in r]) / 2:.1f}')
