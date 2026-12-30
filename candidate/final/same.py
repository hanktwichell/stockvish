"""same.py V DIR: are the opponents of play.sh set up as in their releases' own match scripts (versus/results/*/run.sh of origin/main 4f2a78ff5)?
V is the folder of the built engines, DIR holds one unit of each match (JOB/UNIT/match.json; a trial will do). Compares the settings word for word and in order.
Allowed to differ is only what slowed an engine down to the ladder's machine: pn=35, the tiles switched off, and with them Salamence's own pvgrid=1, which its project uses only without tiles (salamence/docs/DECISIONS.md)."""
import sys, json, re, glob, subprocess
V, D = sys.argv[1:]; MAIN = '4f2a78ff51dd751952f5756660249712ab318d86'
JOBS = {'sal-open': ('salamence29', 'B'), 'sal-closed': ('salamence31', 'B'), 'dra-open': ('salamence29', 'A'), 'dra-closed': ('salamence31', 'A'), 'tyr-open': ('tyranitar30', 'B'), 'tyr-closed': ('tyranitar31', 'B'), 'met-open': ('metagross9', 'B'), 'met-closed': ('metagross12', 'B')}
FOLDER = {'$W/s16/': 'V/v16/'}


def norm(s):
    for a, b in FOLDER.items():
        s = s.replace(a, b)
    s = s.replace(V, 'V').replace('$W', 'V').replace('$N', 'data/candidates')
    return s


def program(x, own):
    """our stand-in scripts and the word ENGINE, as the program they start"""
    return 'path=' + own if x == 'path=ENGINE' else x


bad = 0
for job, (match, side) in JOBS.items():
    f = sorted(glob.glob(f'{D}/{job}/*/match.json'))
    if not f:
        print(f'{job}: no unit to look at'); bad += 1; continue
    m = json.load(open(f[0]))
    run = subprocess.run(['git', 'show', f'{MAIN}:versus/results/{match}/run.sh'], capture_output=True, text=True, check=True).stdout
    get = lambda k: (re.search(rf'\b{k}="?([^"\s;]+)', run) or [None, None])[1]
    own = 'V/' + {'dra-open': 'd1141', 'dra-closed': 'd115'}.get(job, '?') + '/engine/target/release/engine'
    a = norm(m['b_spec']).split(':'); b = [program(x, own) for x in norm(get(f'{side}_SPEC')).split(':')]
    slow = any('pn=35' in x for x in b); b = [','.join(y for y in x.split(',') if y != 'pn=35') for x in b]
    # programs behind a stand-in script: Salamence by match/old.sh (OLD_BIN, checked by play.sh), Metagross by metagross.sh (the same line in both)
    script = lambda x: x.startswith('path=') and x.endswith('.sh')
    diff = []
    for x, y in zip(a, b):
        if x != y and not (script(x) and (script(y) or y == 'path=V/v16/salamence/target/release/salamence-engine')):
            diff.append((x, y))
    if len(a) != len(b):
        diff.append((len(a), 'settings for', len(b)))
    note = ['the release was held to 35 preview searches'] if slow else []
    if job.startswith('sal'):
        x, y = m['old_set'].split(':'), get('SAL_SET').split(':')
        diff += [('ours only', k) for k in x if k not in y] + [('release only', k) for k in y if k not in x and k not in ('pn=35', 'pvgrid=1')]
        note.append('left out: ' + ', '.join(k for k in y if k not in x))
    if job.startswith('tyr') and m['tyr_trust'] != get('TYR_TRUST'):
        diff.append((m['tyr_trust'], get('TYR_TRUST')))
    bad += bool(diff)
    print(f'{job}: ' + (f'DIFFERENT {diff}' if diff else 'same settings') + (f' ({"; ".join(note)})' if note else ''))
print('ALL THE SAME' if not bad else f'{bad} NOT THE SAME')
