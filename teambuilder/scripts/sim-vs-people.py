#!/usr/bin/env python3
"""Does the simulator know who beats whom between people? Plays the matchups that real tournament matches (meta/matches)
had between teams close to two different lists of the tournament field, then checks the simulator's result against them.

  ENGINE_BIN=... ENGINE_DIR=... python3 scripts/sim-vs-people.py --play --out results/matches/sim-fast [--games 10]
        [--player search:20:hp=0.9:max:p=48:te=5] [--threads 4] [--seed 9721]      resumable: rerun the same command
  python3 scripts/sim-vs-people.py --out results/matches/sim-fast                  the comparison

A team stands for the field list it shares the most sets with (species and item), if at least 5 species match. The test
is a logistic regression of each match on the simulator's log odds for its matchup, with the players' skills taken from
their other events (match_model.py). A coefficient of 1 means the simulator is right, 0 that it knows nothing. Noise in
the simulator's games pulls it down; more `--games` per matchup reduce that."""
import argparse, collections, glob, json, os, subprocess, sys, tempfile, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import match_model as mm

ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True); ap.add_argument('--play', action='store_true')
ap.add_argument('--games', type=int, default=10); ap.add_argument('--threads', type=int, default=4); ap.add_argument('--seed', type=int, default=9721)
ap.add_argument('--player', default='search:20:hp=0.9:max:p=48:te=5')
ap.add_argument('--field', default=os.path.join(mm.ROOT, 'meta/tour-field'))
A = ap.parse_args()
OUT = os.path.join(mm.ROOT, A.out); os.makedirs(os.path.dirname(OUT), exist_ok=True)


def text(f): return '\n'.join(l for l in open(f).read().split('\n') if not l.startswith('#')).strip()
def sets(t): return [tuple(x.strip() for x in b.split('\n')[0].split(' @ ')) for b in t.split('\n\n')]


F = {os.path.basename(f)[:-4]: text(f) for f in sorted(glob.glob(os.path.join(A.field, 'd*.txt')))}
FS = {i: ({s[0] for s in sets(t)}, set(sets(t))) for i, t in F.items()}


def nearest(team):
    sp, full = {s for s, _ in team}, set(team)
    n, m, i = max((len(sp & a), len(full & b), i) for i, (a, b) in FS.items())
    return i if n >= 5 else None


R = mm.load(); cache = {}
near = lambda t: cache.setdefault(tuple(t), nearest(t))
rows = [(r, near(r[2][1]), near(r[3][1])) for r in R]
rows = [x for x in rows if x[1] and x[2] and x[1] != x[2]]
cells = collections.Counter(tuple(sorted(x[1:])) for x in rows)
print(f'{len(rows)} real matches over {len(cells)} matchups of {len(F)} lists')
parts = OUT + '.parts'

if A.play:
    os.makedirs(parts, exist_ok=True)
    B, D, FMT = os.environ['ENGINE_BIN'], os.environ['ENGINE_DIR'], 'gen9championsvgc2026regmd'
    todo = [j for j in F if any(c[1] == j for c in cells) and not os.path.exists(f'{parts}/{j}.tsv')]
    todo.sort(key=lambda j: -sum(c[1] == j for c in cells))
    env = {'VGC_EVAL_WEIGHTS': 'data/candidates/vnet_v13.json', 'VGC_HUMAN': 'data/candidates/human_policy_v13f.json', **os.environ}

    def work():
        while todo:
            j = todo.pop(0)
            with tempfile.TemporaryDirectory() as t:
                for name, ids in (('teams', [c[0] for c in cells if c[1] == j]), ('list', [j])):
                    open(f'{t}/{name}.txt', 'w').write('\n'.join(f'=== [{FMT}] {i} ===\n\n{F[i]}\n' for i in sorted(ids)))
                subprocess.run([B, f'{t}/teams.txt', f'{t}/list.txt', f'games={A.games}', 'threads=1', f'player={A.player}', f'seed={A.seed * 100 + list(F).index(j)}', f'matrix={t}/out.tsv'], cwd=D, env=env, check=True, capture_output=True)
                os.replace(f'{t}/out.tsv', f'{parts}/{j}.tsv') if os.stat(t).st_dev == os.stat(parts).st_dev else open(f'{parts}/{j}.tsv', 'w').write(open(f'{t}/out.tsv').read())
    T = [threading.Thread(target=work) for _ in range(A.threads)]
    [t.start() for t in T]; [t.join() for t in T]
    if any(not os.path.exists(f'{parts}/{j}.tsv') for j in F if any(c[1] == j for c in cells)): sys.exit('some matchups failed')
    res = {}
    for f in glob.glob(parts + '/*.tsv'):
        L = [l.split('\t') for l in open(f).read().strip().split('\n')]
        for l in L[1:]: res[f'{l[0]}|{L[0][1]}'] = [int(x) for x in l[1].split('/')]
    json.dump({'player': A.player, 'games': A.games, 'seed': A.seed, 'cells': res}, open(OUT + '.json', 'w'), indent=0)

if os.path.exists(OUT + '.json'):
    res = json.load(open(OUT + '.json'))['cells']
    rows = [x for x in rows if '|'.join(sorted(x[1:])) in res]; cells = collections.Counter(tuple(sorted(x[1:])) for x in rows)  # newer matches can have matchups not played
    def sim(a, b):
        w, n = res['|'.join(sorted((a, b)))]; p = (w + 1) / (n + 2); z = np.log(p / (1 - p)); return z if a < b else -z
    ev = sorted({r[0] for r in R}); fold = {e: i % 5 for i, e in enumerate(ev)}
    skill, human, x, y = [], [], [], []
    for k in range(5):
        tr = [r for r in R if fold[r[0]] != k]; te = [q for q in rows if fold[q[0][0]] == k]
        rs = [q[0] for q in te]
        full = mm.Model(('skill', 'mon', 'held', 'duo', 'versus')).fit(tr)
        s = np.array([full.weight('skill', r[2][0]) - full.weight('skill', r[3][0]) for r in rs])
        skill += list(s); human += list(full.logit(rs) - s); x += [sim(q[1], q[2]) for q in te]; y += [r[4] for r in rs]
    skill, human, x, y = map(np.array, (skill, human, x, y))

    def reg(cols):
        X = np.column_stack(cols); w = np.zeros(X.shape[1])
        for _ in range(30):
            p = 1 / (1 + np.exp(-X @ w)); H = X.T @ (X * (p * (1 - p))[:, None]); w += np.linalg.solve(H, X.T @ (y - p))
        return w, np.sqrt(np.diag(np.linalg.inv(H)))
    out = [f'{len(y)} real matches over {len(cells)} matchups, `{A.player}`.' if A.play else f'{len(y)} real matches over {len(cells)} matchups.', '', '| Regression | Simulator | People model (other events) | Skill |', '|---|---|---|---|']
    f = lambda w, s, i: f'{w[i]:.2f} ± {s[i]:.2f} (z {w[i] / s[i]:.1f})'
    w, s = reg([x, skill]); out.append(f'| Simulator alone | {f(w, s, 0)} | | {f(w, s, 1)} |')
    w, s = reg([human, skill]); out.append(f'| People model alone | | {f(w, s, 0)} | {f(w, s, 1)} |')
    w, s = reg([x, human, skill]); out.append(f'| Both | {f(w, s, 0)} | {f(w, s, 1)} | {f(w, s, 2)} |')
    # what the simulator says about a team in general (a strength for each list) and about this matchup in particular
    ids, C = sorted(F), [(k.split('|'), v) for k, v in res.items()]; ix = {t: i for i, t in enumerate(ids)}
    X = np.zeros((len(C), len(ids)))
    for r, ((a, b), _) in enumerate(C): X[r, ix[a]], X[r, ix[b]] = 1, -1
    W, N, t = np.array([v[0] for _, v in C], float), np.array([v[1] for _, v in C], float), np.zeros(len(ids))
    for _ in range(40):
        p = 1 / (1 + np.exp(-X @ t)); t += np.linalg.solve(X.T @ (X * (N * p * (1 - p))[:, None]) + 4 * np.eye(len(ids)), X.T @ (W - N * p) - 4 * t)
    p = 1 / (1 + np.exp(-X @ t)); spread = ((W - N * p) ** 2 / (N * p * (1 - p))).sum() / (len(C) - len(ids) + 1)
    st = np.array([t[ix[q[1]]] - t[ix[q[2]]] for k in range(5) for q in rows if fold[q[0][0]] == k])
    w, s = reg([st, x - st, human, skill])
    out += ['', '| Simulator split in two, beside the people model | |', '|---|---|', f'| How strong the team is in general | {f(w, s, 0)} |', f'| This matchup in particular | {f(w, s, 1)} |', f'| People model | {f(w, s, 2)} |',
            '', f'Of the simulated differences between matchups, about {100 * (1 - 1 / spread):.0f}% are real for the simulator and the rest is luck in {A.games} games, so the matchup figure is too low by about that factor.']
    print('\n'.join(out)); open(OUT + '.md', 'w').write('# Simulator against real matches between people\n\n' + '\n'.join(out) + '\n')
