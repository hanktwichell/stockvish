#!/usr/bin/env python3
"""export.py GAMES.jsonl OUTDIR [--planned N] [--note TEXT] [--site] [--live URL]

Builds the match viewer in OUTDIR: index.html, match.json, games.json, replays/<first engine's team>.json and the sprites.
Who played (names, sprites, colours) is in match.json next to GAMES.jsonl. (Sprites are
fetched from Pokémon Showdown once, then kept). Run it again to add newer games. Look at it with
`python3 -m http.server -d OUTDIR`. --site is for the project's website: sprites load from Showdown instead of being copied,
and the page links back to the overview. There the replays go in
batches, one file a run with that run's new games, so that updating a running match rewrites little. --live: where the page
should look for newer data (another copy of OUTDIR)."""
import gzip, json, os, re, struct, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

a = sys.argv[1:]
opt = {k: a[a.index(k) + 1] if k in a else d for k, d in (('--planned', '0'), ('--note', ''), ('--live', ''))}
src, out = a[0], a[1]
site = '--site' in a
who = json.load(open(os.path.join(os.path.dirname(os.path.abspath(src)), 'match.json'))); A, B = who['a'], who['b']; KA, KB = A['key'], B['key']
SD = 'https://play.pokemonshowdown.com/sprites'
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(out + '/replays', exist_ok=True); keep = os.path.join(os.environ.get('XDG_CACHE_HOME', os.path.expanduser('~/.cache')), 'versus') if site else out; os.makedirs(keep + '/sprites', exist_ok=True)

SHORT = {'Team S (ladder Snow)': 'Team S', 'Team A (run5 built-02)': 'Team A', 'Team B (run3 built-02)': 'Team B', 'Team A-Volcarona (run6 built-04)': 'A-Volcarona', 'Mega Floette Goodstuff': 'Floette',
         'Mega Froslass + Regieleki Aurora Veil': 'Froslass Veil', 'Mega Gardevoir + Indeedee Trick Room': 'Gardevoir TR', 'Mega Raichu-Y + Mega Salamence Offense': 'Raichu Salamence', 'Mega Raichu-Y + Mega Staraptor Tailwind (Pereira)': 'Raichu Staraptor',
         'Mega Salamence + Kingambit + Arcanine-Hisui': 'Salamence', 'Mega Tyranitar Sand': 'Sand', 'Mega Floette Goodstuff (Kingambit)': 'Floette Gambit', 'Mega Floette + Mega Garchomp-Z (Dragapult)': 'Floette Garchomp', 'The Martyrs': 'Martyrs',
         'Mega Gengar + Incineroar Perish Trap (Taoka)': 'Perish Gengar'}

def lines(p):
    for l in open(p):
        try: yield json.loads(l)
        except ValueError: pass  # a line still being written
games = {(r['i'], r['j'], r['game']): r for r in lines(src)}
reps = {(r['i'], r['j'], r['game']): r for r in lines(src.replace('.jsonl', '.replays.jsonl'))}
names = {}
for r in games.values(): names[r['i']] = r[KA + '_team']; names[r['j']] = r[KB + '_team']
order = sorted(games, key=lambda k: (k[2], k[0], k[1]))

def dump(path, rows):  # one record a line; the site's replays are gzipped to keep the repository small
    with (gzip.GzipFile(path + '.new', 'wb', mtime=0) if path.endswith('.gz') else open(path + '.new', 'wb')) as f: f.write(('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in rows) + '\n]\n').encode())
    os.replace(path + '.new', path)
batch = {}
if site:
    for f in os.listdir(out + '/replays'):
        if f.endswith('.json.gz'): batch.update({(r['i'], r['j'], r['game']): f[:-8] for r in json.load(gzip.open(f'{out}/replays/{f}'))})
    batch = {k: b for k, b in batch.items() if k in games}
    new = [k for k in order if k in reps and k not in batch]; n = 1 + max([int(b) for b in batch.values()], default=-1)
    batch.update({k: n for k in new})
# w: 1 the first engine won, 0 the second did, -1 neither; p: which player the first was; e: its estimate (%) turn by turn
dump(out + '/games.json', [{'i': i, 'j': j, 'g': g, 'w': {KA: 1, KB: 0}.get(r['winner'], -1), 'p': 0 if r['p1'] == KA else 1, 't': r['turns'],
                            'e': [round(v * 100) for _, v in r['eval']], **({'b': int(batch[i, j, g])} if (i, j, g) in batch else {})} for (i, j, g) in order for r in [games[i, j, g]]])
if site:
    if new: dump(f'{out}/replays/{n}.json.gz', [reps[k] for k in new])
else:
    for i in sorted({k[0] for k in order}): dump(f'{out}/replays/{i}.json', [reps[k] for k in sorted(reps) if k[0] == i and k in games])

def sid(name):
    b, *f = name.lower().split('-'); f = re.sub('[^a-z0-9]', '', ''.join(f)); b = re.sub('[^a-z0-9]', '', b)
    return f'{b}-{f}' if f else b
def size(b): return struct.unpack('<HH', b[6:10]) if b[:3] == b'GIF' else struct.unpack('>II', b[16:24])
def get(id, back):
    for d, e in (('ani', 'gif'), ('gen5', 'png')):
        p = f'sprites/{id}{"-back" if back else ""}.{e}'
        if not os.path.exists(f'{keep}/{p}'):
            # curl: Showdown's server turns Python's own client away
            c = subprocess.run(['curl', '-sS', '-f', '-m', '20', f'{SD}/{d}{"-back" if back else ""}/{id}.{e}'], capture_output=True)
            if c.returncode:
                if b'404' not in c.stderr: sys.exit(f'{id}: {c.stderr.decode().strip()}')
                continue
            open(f'{keep}/{p}', 'wb').write(c.stdout)
        return [f'{SD}/{d}{"-back" if back else ""}/{id}.{e}' if site else p, *size(open(f'{keep}/{p}', 'rb').read())]
    if not back: print('no sprite:', id)
with ThreadPoolExecutor(8) as ex:
    species = sorted({m[0] for r in reps.values() for s in r['steps'] for x in s['state']['sides'] for m in x['mons']})
    front, back = [list(ex.map(lambda n: get(sid(n), b), species)) for b in (False, True)]
json.dump({'gz': site, 'sets': who.get('sets', 0), 'live': opt['--live'], 'planned': int(opt['--planned']) or len(games), 'note': opt['--note'] or who.get('note', ''), 'updated': int(time.time()), 'teams': {i: {'name': n, 'short': SHORT.get(n, n)} for i, n in sorted(names.items())},
           'sprites': {n: {'front': f, 'back': b} for n, f, b in zip(species, front, back)}}, open(out + '/match.json', 'w'), ensure_ascii=False)
page = open(here + '/index.html').read()
for e in (A, B):
    if not site and not os.path.exists(f'{out}/sprites/{e["key"]}.gif'): subprocess.run(['curl', '-sS', '-f', '-m', '20', '-o', f'{out}/sprites/{e["key"]}.gif', f'{SD}/{e["sprite"]}'], check=True)
at = lambda e: f'{SD}/{e["sprite"]}' if site else f'sprites/{e["key"]}.gif'
for k, v in {'TITLE': who['title'], 'A': A['name'], 'B': B['name'], 'SA': at(A), 'SB': at(B), 'CA': A['colour'], 'CB': B['colour'], 'IA': A['ink'], 'IB': B['ink'], 'COLOUR': A['word']}.items(): page = page.replace('{{' + k + '}}', v)
if site: page = page.replace('<p id="state">', '<p><a href="../../">Stockvish</a></p>' + ''.join(f'<p><a href="{u}">{t}</a></p>' for u, t in who.get('links', [])) + '<p id="state">')
open(out + '/index.html', 'w').write(page)
print(len(games), 'games,', sum(k in games for k in reps), 'replays,', len(species), 'sprites,', sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs) // 1000, 'KB')
