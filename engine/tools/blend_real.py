#!/usr/bin/env python3
"""Blends the real tournament teams (teams/real/*.txt, Reg M-D) into the usage priors:
data/usage_chaos.json (Smogon's Reg M-C ladder stats) -> data/usage.json.
For a species seen in n real teams, each distribution (abilities, items, moves, spreads, teammates) becomes
(1-w)*chaos + w*real with w = 0.6*n/(n+3); a species with no chaos entry takes the real one alone.
Sets with no EVs line count for everything but the spread.

    blend_real.py [--ladder FILE...] [--exclude FILE...] [--cap W] [--out PATH]

--ladder adds open-sheet ladder teams (tools/logs/replay_teams.js; a .gz file is read as is) to the real teams' counts; --out writes
elsewhere than data/usage.json. --exclude leaves out every team (same species and moves) found in the given team
files, so priors for an arena test hold none of its teams. --cap sets the real teams' largest weight (default 0.6)."""
import glob, gzip, json, re, sys

ARGS = sys.argv[1:]
OUT = 'data/usage.json'
LADDER = []
EXCLUDE = []
CAP = 0.6
while ARGS:
    a = ARGS.pop(0)
    if a == '--out': OUT = ARGS.pop(0)
    elif a == '--cap': CAP = float(ARGS.pop(0))
    elif a == '--ladder':
        while ARGS and not ARGS[0].startswith('--'): LADDER.append(ARGS.pop(0))
    elif a == '--exclude':
        while ARGS and not ARGS[0].startswith('--'): EXCLUDE.append(ARGS.pop(0))

def to_id(s): return re.sub(r'[^a-z0-9]', '', s.lower())

def blocks(f):
    for block in re.split(r'^===.*===\s*$', (gzip.open(f, 'rt') if f.endswith('.gz') else open(f)).read(), flags=re.M):
        sets = [s.strip().splitlines() for s in re.split(r'\n\s*\n', block) if s.strip()]
        if sets: yield sets

def sig(sets):
    # a team's identity for --exclude: each set's species and moves
    return tuple(sorted((s[0].split('@')[0].strip(), tuple(sorted(l.strip('- ').strip() for l in s if l.startswith('-'))))
                        for s in sets))

LEFT_OUT = {sig(t) for f in EXCLUDE for t in blocks(f)}

def teams():
    for f in sorted(glob.glob('teams/real/*.txt')) + LADDER:
        for sets in blocks(f):
            if sig(sets) not in LEFT_OUT: yield sets

STAT = {'HP': 0, 'Atk': 1, 'Def': 2, 'SpA': 3, 'SpD': 4, 'Spe': 5}
def parse(st):
    head = st[0]
    name = head.split('@')[0].strip()
    name = re.sub(r'\s*\((M|F)\)\s*$', '', name)
    m = re.match(r'.*\((.+)\)$', name)
    if m: name = m.group(1)
    item = to_id(head.split('@')[1]) if '@' in head else ''
    ab = nat = None; sp = None; moves = []
    for l in st[1:]:
        l = l.strip()
        if l.startswith('Ability:'): ab = to_id(l[8:])
        elif l.endswith('Nature'): nat = l.split()[0]
        elif l.startswith('EVs:'):
            sp = [0] * 6
            for part in l[4:].split('/'):
                v, s = part.split()
                sp[STAT[s]] = int(v)
        elif l.startswith('- '): moves.append(to_id(l[2:]))
    return name.strip(), item, ab, nat, sp, moves

chaos = json.load(open('data/usage_chaos.json'))
real = {}
allteams = list(teams())
for t in allteams:
    sets = [parse(s) for s in t]
    names = [s[0] for s in sets]
    for name, item, ab, nat, sp, moves in sets:
        r = real.setdefault(name, {'n': 0, 'abilities': {}, 'items': {}, 'moves': {}, 'spreads': {}, 'teammates': {}, 'nsp': 0,
                                   'natures': {}})
        r['n'] += 1
        if nat: r['natures'][nat] = r['natures'].get(nat, 0) + 1
        if ab: r['abilities'][ab] = r['abilities'].get(ab, 0) + 1
        if item: r['items'][item] = r['items'].get(item, 0) + 1
        for m in moves: r['moves'][m] = r['moves'].get(m, 0) + 1
        if sp and sum(sp) > 0:
            k = (nat or 'Serious') + ':' + '/'.join(map(str, sp))
            r['spreads'][k] = r['spreads'].get(k, 0) + 1; r['nsp'] += 1
        for o in names:
            if o != name: r['teammates'][o] = r['teammates'].get(o, 0) + 1

def norm(d, n): return {k: v / n for k, v in d.items()} if n else {}

BASE = {to_id(x['name']): x['baseStats'] for x in json.load(open('data/dex.json'))['species']}
PLUS = {'Lonely': 'atk', 'Brave': 'atk', 'Adamant': 'atk', 'Naughty': 'atk', 'Bold': 'def', 'Relaxed': 'def',
        'Impish': 'def', 'Lax': 'def', 'Timid': 'spe', 'Hasty': 'spe', 'Jolly': 'spe', 'Naive': 'spe',
        'Modest': 'spa', 'Mild': 'spa', 'Quiet': 'spa', 'Rash': 'spa', 'Calm': 'spd', 'Gentle': 'spd', 'Sassy': 'spd',
        'Careful': 'spd'}
SLOW = {'Brave', 'Relaxed', 'Quiet', 'Sassy'}
CAT = {m['id']: m['category'] for m in json.load(open('data/dex.json'))['moves']}

def side(moves):
    # the attacking stat the species' moves use: 'atk' or 'spa' by the weighted share of physical and special moves
    ph = sum(v for k, v in moves if CAT.get(k) == 'Physical')
    sp = sum(v for k, v in moves if CAT.get(k) == 'Special')
    return 'atk' if ph >= sp else 'spa'

def generic(name, nat, att):
    # a spread for a nature with no spread in the data: 32 in the attacking stat the nature or the moves favour,
    # and 32 Speed unless the nature lowers it or the Pokemon is slow (else 32 HP)
    b = BASE.get(to_id(name)) or BASE.get(to_id(name.split('-')[0])) or {'spe': 0}
    att = PLUS.get(nat) if PLUS.get(nat) in ('atk', 'spa') else att
    sp = [0] * 6
    sp[1 if att == 'atk' else 3] = 32
    if nat in SLOW or (PLUS.get(nat) != 'spe' and b['spe'] < 80):
        sp[0], sp[4] = 32, 2
    else:
        sp[0], sp[5] = 2, 32
    return nat + ':' + '/'.join(map(str, sp))

def with_natures(name, spreads, natures, moves):
    # moves the spreads' natures toward the natures of every real and ladder set (most ladder sets show no stat
    # points, but all show their nature): each spread's weight times target / current share of its nature; a
    # nature the spreads lack gets the commonest spread's points, or a generic spread when there is none
    nn = sum(natures.values())
    if not nn: return spreads
    cur = {}
    for k, v in spreads: cur[k.split(':')[0]] = cur.get(k.split(':')[0], 0) + v
    tot = sum(cur.values())
    w = nn / (nn + 10)
    tgt = {}
    for k in set(cur) | set(natures):
        tgt[k] = (1 - w) * (cur.get(k, 0) / tot if tot else 0) + w * natures.get(k, 0) / nn
    out = {}
    for k, v in spreads:
        nat = k.split(':')[0]
        out[k] = v / cur[nat] * tgt[nat] * (tot or 1)
    top = {}
    for k, v in spreads:
        # the commonest points for each attacking side, to pair with a missing nature
        p = k.split(':')[1]
        top.setdefault(p, 0); top[p] += v
    for nat, t in tgt.items():
        if nat in cur or t <= 0: continue
        att = PLUS.get(nat) if PLUS.get(nat) in ('atk', 'spa') else side(moves)
        pick = None
        for p, _ in sorted(top.items(), key=lambda x: (-x[1], x[0])):
            ev = list(map(int, p.split('/')))
            if att == 'atk' and ev[3] > ev[1] or att == 'spa' and ev[1] > ev[3]: continue
            pick = p; break
        k = nat + ':' + pick if pick else generic(name, nat, att)
        out[k] = out.get(k, 0) + t * (tot or 1)
    s = sum(out.values())
    return sorted(((k, v / s) for k, v in out.items()), key=lambda x: (-x[1], x[0]))

species = chaos['species']
by_id = {to_id(k): k for k in species}
for name, r in real.items():
    key = by_id.get(to_id(name))
    n = r['n']
    rd = {'abilities': norm(r['abilities'], n), 'items': norm(r['items'], n), 'moves': norm(r['moves'], n),
          'spreads': norm(r['spreads'], r['nsp']), 'teammates': norm(r['teammates'], n)}
    share = n / len(allteams)
    if key is None:
        e = species[name] = {'usage': share, 'raw': n, **{k: sorted(v.items(), key=lambda x: (-x[1], x[0])) for k, v in rd.items()}}
    else:
        e = species[key]
        for f, d in rd.items():
            if not d: continue
            m = r['nsp'] if f == 'spreads' else n
            w = CAP * m / (m + 3)
            old = dict(e[f])
            keys = set(old) | set(d)
            e[f] = sorted(((k, (1 - w) * old.get(k, 0) + w * d.get(k, 0)) for k in keys), key=lambda x: (-x[1], x[0]))
        e['usage'] = 0.5 * e['usage'] + 0.5 * share
    e['spreads'] = with_natures(name, e['spreads'], r['natures'], e['moves'])
chaos['source']['blended'] = (f'{len(allteams)} real Reg M-D teams (teams/real' + (' and ' + ', '.join(LADDER) if LADDER else '')
                              + (f', {len(LEFT_OUT)} teams excluded' if EXCLUDE else '') + f'), w = {CAP} n/(n+3)')
json.dump(chaos, open(OUT, 'w'), separators=(',', ':'))
print(len(allteams), 'teams,', len(real), 'species;', 'new:', [k for k in real if to_id(k) not in by_id])
