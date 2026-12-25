#!/usr/bin/env python3
"""Builds metagross/teams/final.txt, the held-out teams of Metagross's final test.

Takes every full team list of the given Limitless tournaments (public standings API, one request a second), checks that each
tournament is dated after 2026-12-22 (UTC), and keeps one team per six Pokémon whose six appears in no team file of this
repository: Salamence's development and final teams, Metagross's development teams and anything in metagross/data, engine/teams,
the engines' team books, the Teams agent's lists and full sets, and the sixes met on the ladder. Open lists show no stat points,
so each set gets its species' most common spread for its nature (engine/tools/logs/fill_spreads.py). Teams that Showdown's
validator rejects for the format are left out. Players' names, placings and records are never written.

    heldout.py OUT.txt CACHE_DIR TOURNAMENT_ID...     from the repository's root; needs SHOWDOWN_DIR (built) and engine/harness installed

CACHE_DIR holds the downloaded standings (they carry names: keep it outside the repository). A cached tournament is not
fetched again, so the same cache gives the same file. The method follows salamence/tools/heldout.py; there is no dev/final
split here, because these teams are for the final test only.
"""
import glob, gzip, json, os, re, subprocess, sys, time, urllib.request

AFTER = '2026-12-22'
API = 'https://play.limitlesstcg.com/api/tournaments'
# formes that lists write in several ways count as one species, which can only call more teams known
LINES = ('tatsugiri', 'alcremie', 'indeedee', 'basculegion', 'maushold', 'sinistcha', 'polteageist', 'vivillon', 'floette', 'gourgeist', 'furfrou',
         'lycanroc', 'palafin', 'squawkabilly', 'dudunsparce', 'morpeko', 'aegislash', 'mimikyu', 'gastrodon', 'meowstic', 'oinkologne', 'greninja', 'florges')
ident = lambda s: re.sub('[^a-z0-9]', '', s.lower())


def norm(s):
    k = ident(re.sub(r'-Mega(-[XYZ])?$', '', s))
    return next((l for l in LINES if k.startswith(l)), k)


six = lambda names: tuple(sorted(norm(x) for x in names))


def paste_sixes(text):
    """The sixes of a file of Showdown pastes"""
    for team in re.split(r'^===.*$', text, flags=re.M):
        names = []
        for b in re.split(r'\n\s*\n', team.strip()):
            l = next((x for x in b.splitlines() if x.strip() and not x.startswith('#')), '').split('@')[0].strip()
            l = re.sub(r'\s*\((M|F)\)$', '', l)
            m = re.match(r'.*\((.+)\)$', l)
            if l: names.append(m.group(1) if m else l)
        if len(names) == 6: yield six(names)


def known():
    """Every six this repository already holds, by where it is"""
    out = {}
    add = lambda where, k: out.setdefault(k, where)
    files = ['salamence/teams/dev.txt', 'salamence/teams/final.txt', 'metagross/teams/dev.txt', 'tyranitar/data/teams.txt']
    for pat in ('metagross/data/**/*.txt', 'engine/teams/**/*.txt', 'teams/**/*.txt', 'teambuilder/meta/**/*.txt', 'teambuilder/teams/**/*.txt'):
        files += sorted(glob.glob(pat, recursive=True))
    for f in files:
        if os.path.exists(f):
            for k in paste_sixes(open(f, errors='replace').read()): add(f.split('/')[0] + '/' + f.split('/')[1], k)
    for f in sorted(glob.glob('engine/teams/**/*.txt.gz', recursive=True) + glob.glob('metagross/data/**/*.txt.gz', recursive=True)):
        for k in paste_sixes(gzip.open(f, 'rt', errors='replace').read()): add(f.split('/')[0] + '/' + f.split('/')[1], k)
    book = json.load(open('engine/data/teams_md.json'))
    for t in book['teams']: add('engine/data', six(book['pokemon'][book['sets'][i][0]] for i in t[:6]))
    for f in sorted(glob.glob('teambuilder/meta/events-sets/*.json')):
        for t in json.load(open(f))['teams']:
            if len(t['sets']) == 6: add('teambuilder/meta/events-sets', six(s['species'] for s in t['sets']))
    for g in json.load(open('ladder/games.json'))['games']:
        if len(g.get('oppTeam') or []) == 6: add('ladder', six(g['oppTeam']))
    return out


def fetch(cache, i, what):
    path = f'{cache}/{i}.{what}.json'
    if not os.path.exists(path):
        time.sleep(1)
        req = urllib.request.Request(f'{API}/{i}/{what}', headers={'User-Agent': 'heldout-teams/1.0'})
        data = urllib.request.urlopen(req, timeout=60).read()
        json.loads(data)
        open(path, 'wb').write(data)
    return json.load(open(path))


def main():
    out, cache, ids = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3:]
    os.makedirs(cache, exist_ok=True)
    dex = {ident(x['name']): x['name'] for x in json.load(open('engine/data/dex.json'))['species']}
    clean = lambda s: re.sub(r"[^A-Za-z0-9 '\-.:%é,]", '', str(s or ''))[:40].strip()   # everything downloaded is data

    def species(x):
        k = ident(x['id'])
        if k == 'floette': k = 'floetteeternal'
        if k == 'indeedee' and 'Follow Me' in x['attacks']: k = 'indeedeef'
        return dex.get(k)

    seen = known()
    print(len(seen), 'known sixes')
    teams, rows = {}, []
    for i in ids:
        if not re.fullmatch('[0-9a-f]{24}', i): sys.exit(f'not a Limitless id: {i}')
        d = fetch(cache, i, 'details')
        date = d['date'][:10]
        if not date > AFTER: sys.exit(f'{i} is dated {date}, not after {AFTER}')
        n = dict(lists=0, incomplete=0, known=0, repeat=0, new=0)
        for p in fetch(cache, i, 'standings'):
            l = p.get('decklist') or []
            if len(l) != 6: continue
            n['lists'] += 1
            names = [species(x) for x in l]
            if not all(names) or any(not x.get('nature') or not x.get('item') or not x.get('ability') or len(x.get('attacks') or []) != 4 for x in l):
                n['incomplete'] += 1; continue
            k = six(names)
            if k in seen: n['known'] += 1; continue
            if k in teams: n['repeat'] += 1; continue
            n['new'] += 1
            teams[k] = (i, '\n\n'.join('\n'.join([f"{sp} @ {clean(x['item'])}", f"Ability: {clean(x['ability'])}", 'Level: 50', f"{re.sub('[^A-Za-z]', '', x['nature'])} Nature"]
                                                + [f'- {clean(a)}' for a in x['attacks']]) for sp, x in zip(names, l)))
        rows.append((date, i, d.get('format') or '-', d['players'], n))
    order = sorted(teams)
    raw = out + '.raw'
    open(raw, 'w').write(''.join(f'=== [gen9championsvgc2026regmd] X{j + 1:03} ===\n\n{teams[k][1]}\n\n' for j, k in enumerate(order)))
    subprocess.run([sys.executable, 'tools/logs/fill_spreads.py', raw, out], cwd='engine', check=True, stdout=subprocess.DEVNULL)
    os.remove(raw)
    res = subprocess.run(['node', 'engine/tools/validate_teams.js', out], capture_output=True, text=True).stdout
    bad = {l.split(':')[0] for l in res.splitlines() if ':' in l}
    blocks = [b for b in re.split(r'(?=^=== )', open(out).read(), flags=re.M) if b.strip()]
    assert len(blocks) == len(order)
    good, legal = [], {}
    for k, b in zip(order, blocks):
        ok = re.search(r'\] (\w+) ===', b).group(1) not in bad
        legal[teams[k][0]] = legal.get(teams[k][0], 0) + ok
        if ok: good.append(re.sub(r'\] \w+ ===', f'] F{len(good) + 1:03} ===', b, count=1))
    open(out, 'w').write(''.join(good))
    print('| Date | Limitless id | Format | Players | Full lists | Incomplete | Six already in the repository | Six already taken here | New six | Legal, kept |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    for date, i, f, players, n in sorted(rows):
        print(f"| {date} | {i} | {f} | {players} | {n['lists']} | {n['incomplete']} | {n['known']} | {n['repeat']} | {n['new']} | {legal.get(i, 0)} |")
    print(len(good), 'teams written;', len(bad), 'rejected by Showdown')


main()
