"""Fair play study: who is the same person, and which games are one match.

    python3 scripts/fairplay/people.py      writes cache/fairplay/people.json: game -> {match, teams: [hash, hash]}

Tournament players are labelled by event and place, so the same person comes back under another label the next week.
The same six with the same items and moves is taken as the same person (study.py joins them). Ladder replays say which
best of three they belong to.
"""
import glob, gzip, hashlib, json, os, re

DIR = 'cache/fairplay'
out = {}
def add(gid, log):
    teams = {}
    for line in log.split('\n'):
        if line.startswith('|showteam|'):
            _, _, side, *rest = line.split('|', 3)
            mons = []
            for mon in rest[0].split(']'):
                f = mon.split('|')
                if len(f) > 4: mons.append('/'.join([f[0] if not f[1] else f[1], f[2], ','.join(sorted(f[4].split(',')))]))
            teams[side] = hashlib.sha256('&'.join(sorted(mons)).encode()).hexdigest()[:10]
        if len(teams) == 2: break
    m = re.search(r'game-bestof3-[a-z0-9]+-\d+', log)
    out[gid] = {'match': m.group(0) if m else None, 'teams': [teams.get('p1'), teams.get('p2')]}
for f in glob.glob(f'{DIR}/tour/logs/*.log.gz'): add(os.path.basename(f)[:-7], gzip.open(f, 'rt').read())
for f in glob.glob(f'{DIR}/ladder/*.json') + glob.glob(f'{DIR}/bots/*.json'): x = json.load(open(f)); add(x['id'], x['log'])
json.dump(out, open(f'{DIR}/people.json', 'w'))
print(len(out), 'games;', sum(not all(x['teams']) for x in out.values()), 'without both teams')
