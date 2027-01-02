#!/usr/bin/env python3
"""How many tournament teams are new? Counts only: teams in events from FROM on whose six Pokémon no store of teams in ROOT holds. Nothing about players is printed or kept.
    fresh.py ROOT CACHE FROM [MIN_PLAYERS] [draw:OUT:FINAL] [drawn:FILE ...] [same:FILE]      ROOT = a checkout whose stores count as known; CACHE = a folder outside the repository
draw: also writes the teams, in an order set by a hash of the six Pokémon (nobody chooses): the first FINAL that Showdown accepts to OUT/reserved.txt (the final test's, set aside first), all others to OUT/rest.txt (the strength test's). A later draw names every file drawn before with drawn:FILE; their sixes count as known, so no team comes twice. Stat points as Salamence's list tool gives them. Needs SHOWDOWN_DIR (built). OUT must lie outside the repository.
same: repeats an earlier draw: only the events and the ladder's games of the record FILE (JSON: events = id to sha256 of its lists, main = commit), and says which event's lists have changed since."""
import collections, glob, gzip, hashlib, json, os, re, subprocess, sys, time, urllib.request
ROOT, CACHE, FROM = sys.argv[1:4]; DRAW = next((a.split(':')[1:] for a in sys.argv[4:] if a.startswith('draw:')), None); LEAST = int(([a for a in sys.argv[4:] if a.isdigit()] or [16])[0]); API = 'https://play.limitlesstcg.com/api/tournaments'; os.makedirs(CACHE, exist_ok=True); CACHE = os.path.abspath(CACHE); OUT = DRAW and os.path.abspath(DRAW[0]); DRAWN = [os.path.abspath(a[6:]) for a in sys.argv[4:] if a.startswith('drawn:')]; SAME = next((json.load(open(a[5:])) for a in sys.argv[4:] if a.startswith('same:')), None); os.chdir(ROOT)
src = open('salamence/tools/heldout.py').read(); ns = {'__name__': 'h'}; exec(src[:src.rindex('\nmain()')], ns)      # Salamence's own rule for what counts as the same six
def get(u):
    time.sleep(0.8); return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))
known = ns['known'](); n0 = len(known)
# what the known() of Salamence leaves out: its training pools, and the ladder's games up to today (origin/main as last fetched)
for g in json.loads(subprocess.run(['git', 'show', (SAME['main'] if SAME else 'origin/main') + ':ladder/games.json'], capture_output=True, text=True, check=True).stdout)['games']: known.add(ns['six'](g['oppTeam']))
n1 = len(known); pools = sorted(glob.glob('salamence/train/pool/*.gz')); assert len(pools) == 3
for f in pools:
    for team in re.split(r'^===.*$', gzip.open(f, 'rt').read(), flags=re.M):
        l = [b.strip().splitlines()[0].split('@')[0].strip() for b in re.split(r'\n\s*\n', team.strip()) if '@' in b]; l = [re.sub(r'\s*\((M|F)\)$', '', x) for x in l]; l = [(re.match(r'.*\((.+)\)$', x) or [0, x])[1] for x in l]
        if len(l) == 6: known.add(ns['six'](l))
for f in DRAWN:
    b = [[re.sub(r'\s*\((M|F)\)$', '', l.split('@')[0].strip()) for l in t.splitlines() if '@' in l] for t in re.split(r'^===.*$', open(f).read(), flags=re.M)]; b = [ns['six']((re.match(r'.*\((.+)\)$', x) or [0, x])[1] for x in l) for l in b if l]; assert b and all(len(k) == 6 for k in b), f; known.update(b); print(len(b), 'teams drawn before count as known:', os.path.basename(f))
print(n0, 'known sixes,', n1, 'with the newest ladder games,', len(known), 'with the training pools'); days = collections.defaultdict(lambda: [0] * 5); seen = {}; odd = 0
L = f'{CACHE}/list'      # kept like the events' lists: a run that broke goes on with the same tournaments
if not os.path.exists(L): json.dump(get(f'{API}?game=VGC&limit=300'), open(L + '.new', 'w')); os.replace(L + '.new', L)
for e in json.load(open(L)):
    d = e['date'][:10]
    if d < FROM or e['players'] < LEAST or SAME and e['id'] not in SAME['events']: continue
    p = f"{CACHE}/{e['id']}.json"; new = not os.path.exists(p) or os.path.getsize(p) < 100
    t = get(f"{API}/{e['id']}/standings") if new else json.load(open(p)); r = days[d]; r[0] += 1
    if new: t = [{'decklist': x.get('decklist')} for x in t]; json.dump(t, open(p + '.new', 'w')); os.replace(p + '.new', p)
    if SAME and hashlib.sha256(open(p, 'rb').read()).hexdigest() != SAME['events'][e['id']]: print('changed since:', e['id'])
    for x in t:
        x = x['decklist'] or []
        if len(x) != 6 or not isinstance(x, list): continue
        r[1] += 1
        if any(not m.get('nature') or len(m.get('attacks') or []) < 4 for m in x): continue
        r[2] += 1
        try: k = ns['six'](ns['species'](m) for m in x)
        except KeyError: odd += 1; continue
        if k in known: continue
        r[3] += 1
        if k not in seen: seen[k] = x; r[4] += 1
print('day        events teams full unknown new sixes')
for d in sorted(days): print(d, *(f'{v:6}' for v in days[d]))
print('in all', *(f'{sum(v[i] for v in days.values()):6}' for i in range(5)), '| species not in our list:', odd)
if DRAW:
    os.makedirs(OUT, exist_ok=True); order = sorted(seen, key=lambda k: hashlib.sha256(('garchomp/' + '/'.join(k)).encode()).digest()); raw, full = OUT + '/all.raw', OUT + '/all.txt'
    text = lambda d: '\n\n'.join('\n'.join([f"{ns['species'](x)} @ {x['item']}", f"Ability: {x['ability']}", 'Level: 50', f"{x['nature']} Nature"] + [f'- {a}' for a in x['attacks']]) for x in d)
    open(raw, 'w').write(''.join(f'=== [gen9championsvgc2026regmd] N{n + 1:03} ===\n\n{text(seen[k])}\n\n' for n, k in enumerate(order)))
    subprocess.run([sys.executable, 'tools/logs/fill_spreads.py', raw, full], cwd='engine', check=True, stdout=subprocess.DEVNULL); v = subprocess.run(['node', 'engine/tools/validate_teams.js', full], capture_output=True, text=True); print('Showdown says:', (v.stdout.strip().splitlines() or [v.stderr[-300:]])[-1])
    bad = {l.split(':')[0] for l in v.stdout.splitlines() if ':' in l}; good = [b for b in re.split(r'(?=^=== )', open(full).read(), flags=re.M) if b.strip() and re.search(r'\] (\w+) ===', b).group(1) not in bad]; F = int(DRAW[1]); parts = {'reserved': good[:F], 'rest': good[F:]}
    for n, l in parts.items(): open(f'{OUT}/{n}.txt', 'w').write(''.join(l)); print(n, len(l), 'teams', hashlib.sha256(''.join(l).encode()).hexdigest())
    print(len(order) - len(good), 'rejected by Showdown'); os.remove(raw); os.remove(full)
