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
# the older engines of bar 3 (meet.sh, units JOB/UNIT/match.json): their release's spec with that kind of sheets, from a match of their own. v1.3 of Salamence was in none; its handoff gives v1.2's player and a new SAL_SET. v1.8 of Dragonite with open sheets: v1.9's match, which has the same settings.
OLD = {('d18', 'closed'): ('salamence13', 'A'), ('d18', 'open'): ('salamence15', 'A'), ('t18', 'closed'): ('salamence6', 'B'), ('t18', 'open'): ('salamence4', 'B'), ('s13', 'closed'): ('salamence14', 'A'), ('s13', 'open'): ('salamence15', 'B'), ('m02', 'closed'): ('metagross8', 'A'), ('m02', 'open'): ('metagross7', 'A')}
seen = {}
for f in sorted(glob.glob(f'{D}/*/*/match.json')):
    m = json.load(open(f))
    if 'foe_spec' in m and m['foe'] not in ('human', 'rules'): seen[m['foe'], m['sheets']] = (f, m)
same_as = lambda k: 's13' if k.startswith('hab') else k
for (foe, sheets), (f, m) in sorted(seen.items()):
    match, side = OLD[same_as(foe), sheets]
    run = subprocess.run(['git', 'show', f'{MAIN}:versus/results/{match}/run.sh'], capture_output=True, text=True, check=True).stdout
    strip = lambda x: re.sub(r'^path=.*/', 'path=', re.sub(r'V/(s13|s12|d18|d19|t18|m02)/', 'V/', norm(x)).replace('=V/engine/data/candidates/', '=data/candidates/'))      # an engine reads data/... from its own engine folder
    a = [strip(x) for x in m['foe_spec'].split(':')]; b = [strip(x) for x in re.search(rf'\b{side}_SPEC="?([^"\s;]+)', run)[1].split(':')]
    diff = [(x, y) for x, y in zip(a, b) if x != y and not x.startswith('path=')] + ([(len(a), 'settings for', len(b))] if len(a) != len(b) else [])
    if foe in ('s13', 'm02') or foe.startswith('hab'):      # what the program gets from its environment stands in the script that starts it
        sh = next((x[5:] for x in m['foe_spec'].split(':') if x.startswith('path=') and x.endswith('.sh')), None); text = open(sh.replace('V/', V + '/', 1) if sh.startswith('V/') else sh).read() if sh else ''
        want = 'MG_SET=belief=1:blind=0.3' if foe == 'm02' else 'SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5"'; src = run if foe == 'm02' else subprocess.run(['git', 'show', f'{MAIN}:salamence/docs/HANDOFF.md'], capture_output=True, text=True).stdout
        if foe == 'm02' and sheets == 'open': diff += [('ours only', text)] if sh else []
        elif want not in src or want.replace('"', '') not in text or (foe == 'm02' and 'MG_BOOK=' not in text): diff.append(('environment', want))
    bad += bool(diff); print(f'{foe} {sheets}: ' + (f'DIFFERENT {diff}' if diff else f'same settings as in versus/results/{match}'))
print('ALL THE SAME' if not bad else f'{bad} NOT THE SAME')
