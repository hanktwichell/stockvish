#!/usr/bin/env python3
"""The held-out teams: every full team of events after Dec 20, 2026 whose six Pokémon appear in no team file of
Dragonite's or Tyranitar's (their team books and lists end on Dec 20). Open lists show no stat points, so each set gets
its species' most common spread for its nature (engine/tools/logs/fill_spreads.py). Names of players are left out.

    heldout.py OUTDIR [--into=NAME] TOURNAMENT_ID...      run from the repository's root; needs SHOWDOWN_DIR (built)

Writes dev.txt (for tuning against) and final.txt (for the final match only), split by a hash of the six; with --into, all to NAME.txt.
"""
import glob, hashlib, json, os, re, subprocess, sys, urllib.request

LINES = ('tatsugiri', 'alcremie', 'indeedee', 'basculegion', 'maushold', 'sinistcha', 'polteageist', 'vivillon', 'floette', 'gourgeist', 'furfrou',
         'lycanroc', 'palafin', 'squawkabilly', 'dudunsparce', 'morpeko', 'aegislash', 'mimikyu', 'gastrodon', 'meowstic', 'oinkologne', 'greninja', 'florges')


def norm(s):
    """One key for a species, whoever wrote it; formes that lists write differently count as one, which can only call more teams known"""
    k = re.sub('[^a-z0-9]', '', re.sub(r'-Mega(-[XYZ])?$', '', s).lower())
    return next((l for l in LINES if k.startswith(l)), k)


DEX = {re.sub('[^a-z0-9]', '', x['name'].lower()): x['name'] for x in json.load(open('engine/data/dex.json'))['species']}


def species(x):
    """Limitless's Pokémon as Showdown names it"""
    k = re.sub('[^a-z0-9]', '', x['id'].lower())
    if k == 'floette': k = 'floetteeternal'
    if k == 'indeedee' and 'Follow Me' in x['attacks']: k = 'indeedeef'
    return DEX[k]


six = lambda names: tuple(sorted(norm(x) for x in names))


def known():
    book = json.load(open('engine/data/teams_md.json'))
    out = {six(book['pokemon'][book['sets'][i][0]] for i in t[:6]) for t in book['teams']}
    files = glob.glob('engine/teams/**/*.txt', recursive=True) + ['tyranitar/data/teams.txt'] + glob.glob('teams/**/*.txt', recursive=True) \
        + glob.glob('teambuilder/meta/**/*.txt', recursive=True) + glob.glob('engine/data/teams_*.txt') + glob.glob('salamence/teams/*.txt')
    texts = [open(f).read() for f in files] + [subprocess.run(['zcat', 'engine/teams/ladder/regmd-bo3.txt.gz'], capture_output=True, text=True).stdout]
    for t in texts:
        for team in re.split(r'^===.*$', t, flags=re.M):
            names = []
            for b in re.split(r'\n\s*\n', team.strip()):
                l = next((x for x in b.splitlines() if x.strip() and not x.startswith('#')), '').split('@')[0].strip()
                l = re.sub(r'\s*\((M|F)\)$', '', l)
                m = re.match(r'.*\((.+)\)$', l)
                if l: names.append(m.group(1) if m else l)
            if len(names) == 6: out.add(six(names))
    # the sixes met on the ladder: both engines learned from those games
    for g in json.load(open('ladder/games.json'))['games']: out.add(six(g['oppTeam']))
    return out


def main():
    outdir, ids = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith('--into=')]
    into = next((a[7:] for a in sys.argv[2:] if a.startswith('--into=')), None)
    seen, teams, total = known(), {}, 0
    print(len(seen), 'known sixes')
    for i in ids:
        req = urllib.request.Request(f'https://play.limitlesstcg.com/api/tournaments/{i}/standings', headers={'User-Agent': 'Mozilla/5.0'})
        for p in json.load(urllib.request.urlopen(req)):
            d = p.get('decklist') or []
            if len(d) != 6: continue
            total += 1
            # a Pokémon that isn't in the format: its team is no legal one
            try: k = six(species(x) for x in d)
            except KeyError: continue
            if k in seen or k in teams or any(not x.get('nature') or len(x['attacks']) < 4 for x in d): continue
            teams[k] = '\n\n'.join('\n'.join([f"{species(x)} @ {x['item']}", f"Ability: {x['ability']}", 'Level: 50', f"{x['nature']} Nature"] + [f'- {a}' for a in x['attacks']]) for x in d)
    print(total, 'teams,', len(teams), 'with an unseen six')
    parts = {into: []} if into else {'dev': [], 'final': []}
    for k, t in sorted(teams.items()):
        parts[into if into else 'final' if hashlib.sha256('/'.join(k).encode()).digest()[0] % 2 else 'dev'].append(t)
    for name, l in parts.items():
        raw = os.path.abspath(f'{outdir}/{name}.raw')
        open(raw, 'w').write(''.join(f'=== [gen9championsvgc2026regmd] {name[0].upper()}{n + 1:02} ===\n\n{t}\n\n' for n, t in enumerate(l)))
        out = os.path.abspath(f'{outdir}/{name}.txt')
        subprocess.run([sys.executable, 'tools/logs/fill_spreads.py', raw, out], cwd='engine', check=True)
        os.remove(raw)
        # lists hold typing errors: a team Showdown rejects is left out
        bad = {l.split(':')[0] for l in subprocess.run(['node', 'engine/tools/validate_teams.js', out], capture_output=True, text=True).stdout.splitlines() if ':' in l}
        good = [b for b in re.split(r'(?=^=== )', open(out).read(), flags=re.M) if b.strip() and re.search(r'\] (\w+) ===', b).group(1) not in bad]
        open(out, 'w').write(''.join(good))
        print(name, len(good), 'teams;', len(bad), 'rejected by Showdown')


main()
