#!/usr/bin/env python3
"""Which ladder team is the best base for Dragonite? Successive halving over the 8,981 teams of people's open-sheet replays.

    tools/swarm/rank.py DIR HALF [--parts 1] [--smoke]      (DIR from setup.sh; HALF 0 or 1: the players of one half, as in tune_field.py)

Each stage's games are new; half meet field A's teams evenly, half the regulars as often as our bots meet them, previewing as they really do. Every team
previews as Dragonite does (`own`, see teameval), as it would on the ladder: with a person's picks (until Dec 26) some teams lose 4 points and others 17.
The first stage is quick games of the model of people's play, the later ones Dragonite's own style one turn deep (`lite`) against people and against itself.
The last stage meets field B. Teams of data/teams_dragonite_own.txt stay in to the end, for comparison. Resumable: a finished stage isn't played again."""
import json, os, re, subprocess, sys
D, half = os.path.abspath(sys.argv[1]), int(sys.argv[2])
here = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
smoke = '--smoke' in sys.argv
# players, opponents, games a team (over all opponents), kept, ms a preview, opponents met by each of the 2 fields x players
STAGES = [('human', ['human'], 96, 900, 50, 24), ('lite', ['human', 'lite'], 384, 150, 100, 24), ('lite', ['human', 'lite'], 1920, 30, 200, 60), ('lite', ['human', 'lite'], 6000, 16, 300, 150)]
if smoke:
    STAGES = [('human', ['human'], 8, 5, 50, 2), ('lite', ['human', 'lite'], 16, 3, 50, 2), ('lite', ['human', 'lite'], 32, 3, 100, 2)]
env = dict(os.environ, VGC_EVAL_WEIGHTS=here + '/data/candidates/vnet_v16.json', VGC_HUMAN=here + '/data/candidates/human_policy_v16.json')
split = lambda f: {t.split('\n')[0]: t.strip() + '\n' for t in re.split(r'(?m)^(?==== )', open(f).read()) if t.strip()}
name = lambda h: re.match(r'=== \[.*?\] (.*?) ===', h)[1]
pool = f'{D}/pool{half}.txt'
if not os.path.exists(pool):
    subprocess.run([sys.executable, here + '/tools/logs/tune_field.py', pool, '--people', '12' if smoke else '99999', '--half', str(half), '--seed', '7'], check=True)
teams = {name(h): t for h, t in split(pool).items()}
# the same six with the same items: one of them is enough
seen, uniq = set(), {}
for n, t in teams.items():
    k = tuple(sorted(l.strip() for l in t.split('\n') if ' @ ' in l))
    if k not in seen:
        seen.add(k)
        uniq[n] = t
ours = {name(h): t for h, t in split(here + '/data/teams_dragonite_own.txt').items()}
teams, left = {**uniq, **ours}, list(uniq)
print(len(left), 'teams and', len(ours), 'of ours', flush=True)
for i, (play, opps, games, keep, own, foes) in enumerate(STAGES):
    res = f'{D}/own{half}-{i}.json'
    if not os.path.exists(res):
        f = f'{D}/own{half}-{i}.txt'
        open(f, 'w').write('\n'.join(teams[n] for n in left + list(ours)))
        won = {}
        each = games // (2 * len(opps))
        for j, o in enumerate(opps):
            for field in (0, 1):
                out = subprocess.run([D + '/target/release/teameval', f, D + ('/B.txt' if i == len(STAGES) - 1 else '/A.txt'), f'games={each}', f'seed={50000 + 1000 * half + 100 * i + 10 * j + field + 1}',
                                      f'player={play}', f'opp={o}', f'leads={D}/previews.json', f'field={field}', f'own={own}', f'foes={foes}', f'rh={here}/data/candidates/human_policy_v14.json'], env=env, cwd=here, check=True, capture_output=True, text=True).stdout
                for l in out.split('\n'):
                    m = re.match(r'([\d.]+) ±[\d.]+  (.*?)  (.*)', l)
                    if m:
                        won.setdefault(m[2], []).append(float(m[1]))
        json.dump({n: sum(v) / len(v) for n, v in won.items()}, open(res + '.tmp', 'w'))
        os.rename(res + '.tmp', res)
    w = json.load(open(res))
    left = sorted(left, key=lambda n: -w[n])[:keep]
    print(f'stage {i} ({play}, {games} games a team, about ±{98 / games ** .5:.1f}): ours', ', '.join(f'{100 * w[n]:.1f} {n[:36]}' for n in sorted(ours, key=lambda n: -w[n])), flush=True)
    for n in left[:16]:
        print(f'   {100 * w[n]:.1f} {n}:', ' / '.join(l.split(' @ ')[0].strip() for l in teams[n].split('\n') if ' @ ' in l), flush=True)
open(f'{D}/ownbest{half}.txt', 'w').write('\n'.join(teams[n] for n in left))
print('written', f'{D}/ownbest{half}.txt', flush=True)
