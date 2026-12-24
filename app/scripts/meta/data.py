"""The tournaments behind the meta forecast (docs/META.md), read into one form.

Majors: pokedata.ovh's downloads (cache/majors). Online: play.limitlesstcg.com's public API (cache/online,
scripts/fetch-online.py). Player names are only used to join a player's team to their results and to know the same player
at another event, as a hash; they are never written anywhere.

`SEALED`: while app/scripts/meta/FROZEN doesn't exist, the Champions events can't be read. The forecaster was made on the
season before (Scarlet/Violet, September 2025 to May 2026) and frozen before the first look at them.
"""
import datetime, hashlib, json, pathlib, re

APP = pathlib.Path(__file__).resolve().parent.parent.parent
CACHE, FROZEN = APP / 'cache', pathlib.Path(__file__).resolve().parent / 'FROZEN'
CHAMPIONS = '2026-05-10'  # Pokémon Champions replaced Scarlet/Violet at the first Regional after this
SEALED = not FROZEN.exists()

MONTHS = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}
FORMS = {'hisuian': 'hisui', 'hisui': 'hisui', 'alolan': 'alola', 'alola': 'alola', 'galarian': 'galar', 'galar': 'galar', 'paldean': 'paldea', 'paldea': 'paldea',
         'blaze': 'blaze', 'aqua': 'aqua', 'wellspring': 'wellspring', 'hearthflame': 'hearthflame', 'cornerstone': 'cornerstone', 'rapid': 'rapid', 'bloodmoon': 'bloodmoon',
         'therian': 'therian', 'ice': 'ice', 'shadow': 'shadow', 'origin': 'origin', 'female': 'f', '♀': 'f', 'f': 'f', 'eternal': 'eternal', 'dusk': 'dusk', 'midnight': 'midnight', 'white': 'white', 'black': 'black',
         'wash': 'wash', 'heat': 'heat', 'mow': 'mow', 'frost': 'frost', 'fan': 'fan', 'dada': '', 'crowned': 'crowned'}
DROP = set('form forme mask style strike single rider breed male ♂ m incarnate teal rotom_ flower family of four three small average large super jumbo variety plumage curly droopy stretchy green blue yellow red orange indigo violet west east sea standard normal combat sword shield hero zero disguised midday amped low key full belly core cloak masterpiece unremarkable phony antique artisan altered segment size two pom sensu baile pau wings mane'.split())
GENDERED = {'indeedee', 'basculegion', 'meowstic', 'oinkologne'}

def species(name):
    """One name for a Pokémon, however a site writes it: "Arcanine [Hisuian Form]", "Hisuian Arcanine", "Arcanine-Hisui"."""
    n = (name or '').lower().replace('é', 'e').replace('’', "'")
    words = [w for w in re.split(r"[^a-z0-9'♀♂.:]+", n) if w]
    if words[:1] and words[0] in ('iron', 'mr.', 'mime', 'great', 'scream', 'brute', 'flutter', 'slither', 'sandy', 'roaring', 'walking', 'raging', 'gouging', 'ting', 'chien', 'wo', 'chi', 'tapu', 'type'):
        return re.sub(r"[^a-z0-9]", '', n.split('[')[0])
    forms, base = [], []
    for w in words:
        if w in FORMS and len(words) > 1: forms.append(FORMS[w])
        elif w not in DROP or len(words) == 1: base.append(w)
    b = re.sub(r"[^a-z0-9]", '', ''.join(dict.fromkeys(base)))
    f = sorted({x for x in forms if x and not (x == 'f' and b not in GENDERED)} - {''})
    if b in ('zacian', 'zamazenta', 'palafin', 'maushold', 'gastrodon'): f = []
    return b + ''.join('-' + x for x in f)

def slug(x): return re.sub(r'[^a-z0-9]', '', (x or '').lower())
def stone(item):
    """The Mega forme an item makes: '' for most, 'x', 'y', 'z'; None if it's no Mega Stone."""
    m = re.fullmatch(r'(?!eviolite|meteorite)[a-z]+ite([xyz]?)', slug(item))
    return m.group(1) if m else None

def mon(name, item, ability, moves, nature=None):
    s, st = species(name), stone(item)
    return {'s': s, 'mega': st, 'item': slug(item), 'ability': slug(ability), 'moves': sorted(slug(m) for m in moves or []), 'nature': slug(nature)}

def when(text):
    m = re.match(r'(\w+) (\d+)', text); y = re.findall(r'\d{4}', text)[-1]
    d = datetime.date(int(y), MONTHS[m.group(1)], int(m.group(2)))
    return d.isoformat()

def regulation(date):
    for since, reg in (('2026-12-07', 'M-D'), ('2026-09-07', 'M-C'), ('2026-06-17', 'M-B'), ('2026-05-25', 'M-A'), ('2026-04-01', 'I'), ('2025-12-01', 'F'), ('2025-08-25', 'H')):
        if date >= since: return reg
    return 'I'

REGION = {'EU': 'IT DE FR ES GB UK PT NL BE PL SE NO DK FI AT CH IE GR CZ HU RO'.split(), 'NA': ['US', 'CA', 'PR'], 'LA': 'BR AR CL PE MX CO UY EC CR GT BO PY VE'.split(), 'OC': ['AU', 'NZ'], 'AS': 'JP KR TW HK SG MY TH ID PH IN'.split()}

def majors(sealed=None):
    """Every major: {id, title, date, reg, players: [{who, country, place, rec, team, rounds: [[opponent's place in the list, 1 | .5 | 0]]}]}."""
    sealed = SEALED if sealed is None else sealed
    out = []
    for id, title, dates in json.loads((CACHE / 'majors/events.json').read_text()):
        date = when(dates)
        if 'Professor' in title or (sealed and date >= '2026-05-25' ): continue
        a, b = CACHE / f'majors/{id}.json', CACHE / f'majors/roster-{id}.json'
        if not a.exists() or not b.exists(): continue
        lists = {(r['n'].strip().lower(), r['c']): r.get('tl') or [] for r in json.loads(b.read_text()) if r['d'].startswith('M')}
        table = json.loads(a.read_text())['standings']['players']
        index = {p['i']: k for k, p in enumerate(table)}
        players = []
        for k, p in enumerate(table):  # listed as they placed
            tl = lists.get((p['n'].strip().lower(), p['c'])) or []
            team = [mon(m[5], m[6], m[4], m[7], m[3]) for m in tl if m[5]]
            rounds = [[index[o], {3: 1, 1: .5}.get(res, 0)] for o, res, *_ in p['r'] if o in index]
            players.append({'who': hashlib.sha1((p['n'].strip().lower() + (p['c'] or '')).encode()).hexdigest()[:12], 'country': p['c'], 'place': k + 1, 'rec': p['s'],
                            'team': team if len(team) == 6 else None, 'rounds': rounds})
        out.append({'id': id, 'title': title, 'date': date, 'reg': regulation(date), 'players': players})
    out.sort(key=lambda e: (e['date'], e['id']))
    return out

CODES = {'SVH': 'H', 'SVF': 'F', 'SVI': 'I', 'M-A': 'M-A', 'M-B': 'M-B', 'M-C': 'M-C', 'M-D': 'M-D'}
def rules(e):
    """An online event's regulation: as listed, else as its name says; None if neither tells."""
    if e['format'] in CODES: return CODES[e['format']]
    m = re.search(r'\bM-?\s?([A-F])\b', e['name'], re.I)
    return f'M-{m.group(1).upper()}' if m else None

JOKES = re.compile(r'no items?\b|metronome|gamba|monotype|weighted|off.?meta|draft|tryout|random|little cup|\bnfe\b|inverse', re.I)  # other rules than the regulation's
def online(sealed=None, least=60):
    sealed = SEALED if sealed is None else sealed
    out = []
    for f in sorted((CACHE / 'online').glob('*.json')):
        e = json.loads(f.read_text())
        reg = rules(e)
        # Online play moved on to Champions while the last Scarlet/Violet Regionals were still to come.
        if e['players'] < least or JOKES.search(e['name']) or (sealed and (e['date'] >= CHAMPIONS or (e['date'] >= '2026-04-01' and reg not in ('F', 'I')))): continue
        teams = [{'place': t['place'], 'rec': t['rec'], 'team': [mon(m[0], m[1], m[2], m[3], m[4]) for m in t['team'] if m[0]]} for t in e['teams']]
        teams = [t for t in teams if len(t['team']) == 6]
        if len(teams) >= least / 2: out.append({'id': e['id'], 'title': e['name'], 'date': e['date'], 'reg': reg, 'players': e['players'], 'teams': teams})
    out.sort(key=lambda e: (e['date'], e['id']))
    for k, e in enumerate(out):
        if e['reg'] is None:
            near = [x['reg'] for x in out[max(0, k - 8):k + 9] if x['reg']]
            e['reg'] = max(set(near), key=near.count) if near and near.count(max(set(near), key=near.count)) >= 0.8 * len(near) else None
    return [e for e in out if e['reg']]
