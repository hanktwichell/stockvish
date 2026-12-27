"""people_prep.py DIR ENGINE_DIR: from `fetch.py`'s p.jsonl (people against people) and b.jsonl (people against our bots) to EVENTS and TEAMS for `bin/people.rs`. TEAMS: every sheet once, stat points filled in as the harness does for
open sheets that show none (the species' commonest spread, `engine/tools/logs/fill_spreads.py`). EVENTS, a line a preview of game 2 or 3 and person: P or B, set, game (1 or 2), player, rating, their opponent's team, their team, their leads
and what else they showed in this game, then for each earlier game, oldest first: their leads, all they showed, 1 if they won. Places in the six, joined by +; fewer than four if the game showed fewer."""
import json, sys, re, subprocess, os, collections
D, E = sys.argv[1:3]; T, idx = [], {}; key = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
def team(sheet):
    if sheet not in idx: idx[sheet] = len(T); T.append(sheet)
    return idx[sheet]
def place(six, name):
    k = [i for i, x in enumerate(six) if key(x) == key(name)] or [i for i, x in enumerate(six) if key(x.split('-')[0]) == key(name.split('-')[0])]
    return k[0] if len(k) == 1 else None
j = lambda v: '+'.join(map(str, v)); out = []; left = collections.Counter()
def emit(pop, s, who, rate, us, foe, games):  # games: (what they brought, 1 won 0 lost) in order from game 1
    for k in range(1, len(games)):
        if any(w is None for _, w in games[:k]): left['after a tie'] += 1; continue
        out.append(f"{pop} {s} {k} {who} {rate or 0} {us} {foe} {j(sorted(games[k][0][:2]))} {j(games[k][0])} " + ' '.join(f'{j(sorted(b[:2]))} {j(b)} {w}' for b, w in games[:k]))
S = collections.defaultdict(dict)
for l in open(D + '/p.jsonl'):
    x = json.loads(l)
    if any(x['bot']): left['a bot'] += 1; continue
    if not all(x['sheet']): left['no sheet'] += 1; continue
    if any(len(z) != 6 for z in x['six']): left['a team that is not six'] += 1; continue
    S[x['set']][x['game']] = x
for s, g in S.items():
    n = [g[i] for i in (1, 2, 3) if i in g]
    if 1 not in g or 2 not in g or [x['game'] for x in n] != list(range(1, len(n) + 1)): left['set without its first two games'] += 1; continue
    a = n[0]['who']
    if any(set(x['who']) != set(a) for x in n) or len(set(a)) < 2: left['other players'] += 1; continue
    for w in a:
        side = [x['who'].index(w) for x in n]
        if any(x['six'][q] != n[0]['six'][side[0]] for x, q in zip(n, side)): left['other six in the same set'] += 1; continue
        emit('P', s.rsplit('-', 1)[1], w, n[0]['rate'][side[0]], team(n[0]['sheet'][1 - side[0]]), team(n[0]['sheet'][side[0]]), [(x['brought'][q], None if x['win'] is None else int(x['win'] == q)) for x, q in zip(n, side)])
for l in open(D + '/b.jsonl') if os.path.exists(D + '/b.jsonl') else []:
    x = json.loads(l)
    if x['bot'].count(True) != 1 or not all(x['sheet']): left['B: not one bot, or no sheet'] += 1; continue
    if any(len(z) != 6 for z in x['six']): left['B: a team that is not six'] += 1; continue
    q = x['bot'].index(False); six = x['six'][q]; g = [([place(six, y) for y in z['opp']], {'loss': 1, 'win': 0}.get(z['result'])) for z in x['games']]
    if any(None in b or len(b) < 2 for b, _ in g): left['B: a name not in the six'] += 1; continue
    if g[0][0][:len(x['brought'][q])] != x['brought'][q][:len(g[0][0])]: left['B: game 1 differs from its replay'] += 1; continue
    emit('B', x['set'].rsplit('-', 1)[1], x['opp'], x['rate'][q], team(x['sheet'][1 - q]), team(x['sheet'][q]), g)
open(D + '/events.txt', 'w').write('\n'.join(out) + '\n')
KNOWN = {x['id'] for x in json.load(open(E + '/data/dex.json'))['species']}      # colours of Florges, Furfrou, Alcremie ...: the dex holds them as the base species, as tools/logs/ingest.js does
def paste(sheet):
    o = []
    for m in sheet.split(']'):
        f = m.split('|'); sp = f[1] or f[0]; sp = sp if key(sp) in KNOWN else sp.split('-')[0]; o.append(f"{sp} @ {f[2]}\nAbility: {f[3]}\nLevel: 50\n{f[5]} Nature\n" + '\n'.join('- ' + v for v in f[4].split(',')))
    return '\n\n'.join(o)
open(D + '/bare.txt', 'w').write('\n\n'.join(f'=== [gen9championsvgc2026regmd] T{i} ===\n\n{paste(s)}' for i, s in enumerate(T)) + '\n')
subprocess.run(['python3', 'tools/logs/fill_spreads.py', os.path.abspath(D + '/bare.txt'), os.path.abspath(D + '/teams.txt')], cwd=E, check=True)
print(len(out), 'previews,', len(T), 'teams; left out:', dict(left))
