#!/usr/bin/env python3
"""How many tournament teams are new? Counts only: teams in events from FROM on whose six Pokémon no store of teams in ROOT holds. Nothing about players is printed or kept.
    fresh.py ROOT CACHE FROM [MIN_PLAYERS] [draw:OUT:FINAL]      ROOT = a checkout whose stores count as known; CACHE = a folder outside the repository
draw: also writes the teams, in an order set by a hash of the six Pokémon (nobody chooses): the first FINAL that Showdown accepts to OUT/reserved.txt (the final test's, set aside first), then by turns to OUT/try1.txt and OUT/try2.txt (the strength test's). Stat points as Salamence's list tool gives them. Needs SHOWDOWN_DIR (built). OUT must lie outside the repository."""
import collections, glob, gzip, hashlib, json, os, re, subprocess, sys, time, urllib.request
ROOT, CACHE, FROM = sys.argv[1:4]; DRAW = next((a.split(':')[1:] for a in sys.argv[4:] if a.startswith('draw:')), None); LEAST = int(([a for a in sys.argv[4:] if a.isdigit()] or [16])[0]); API = 'https://play.limitlesstcg.com/api/tournaments'; os.makedirs(CACHE, exist_ok=True); CACHE = os.path.abspath(CACHE); OUT = DRAW and os.path.abspath(DRAW[0]); os.chdir(ROOT)
src = open('salamence/tools/heldout.py').read(); ns = {'__name__': 'h'}; exec(src[:src.rindex('\nmain()')], ns)      # Salamence's own rule for what counts as the same six
def get(u):
    time.sleep(0.8); return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))
known = ns['known'](); n0 = len(known)
# what the known() of Salamence leaves out: its training pools, and the ladder's games up to today (origin/main as last fetched)
for g in json.loads(subprocess.run(['git', 'show', 'origin/main:ladder/games.json'], capture_output=True, text=True, check=True).stdout)['games']: known.add(ns['six'](g['oppTeam']))
n1 = len(known); pools = sorted(glob.glob('salamence/train/pool/*.gz')); assert len(pools) == 3
for f in pools:
    for team in re.split(r'^===.*$', gzip.open(f, 'rt').read(), flags=re.M):
        l = [b.strip().splitlines()[0].split('@')[0].strip() for b in re.split(r'\n\s*\n', team.strip()) if '@' in b]; l = [re.sub(r'\s*\((M|F)\)$', '', x) for x in l]; l = [(re.match(r'.*\((.+)\)$', x) or [0, x])[1] for x in l]
        if len(l) == 6: known.add(ns['six'](l))
print(n0, 'known sixes,', n1, 'with the newest ladder games,', len(known), 'with the training pools'); days = collections.defaultdict(lambda: [0] * 5); seen = {}; odd = 0
for e in get(f'{API}?game=VGC&limit=300'):
    d = e['date'][:10]
    if d < FROM or e['players'] < LEAST: continue
    p = f"{CACHE}/{e['id']}.json"; new = not os.path.exists(p) or os.path.getsize(p) < 100
    t = get(f"{API}/{e['id']}/standings") if new else json.load(open(p)); r = days[d]; r[0] += 1
    if new: t = [{'decklist': x.get('decklist')} for x in t]; json.dump(t, open(p, 'w'))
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
    bad = {l.split(':')[0] for l in v.stdout.splitlines() if ':' in l}; good = [b for b in re.split(r'(?=^=== )', open(full).read(), flags=re.M) if b.strip() and re.search(r'\] (\w+) ===', b).group(1) not in bad]; F = int(DRAW[1]); parts = {'reserved': good[:F], 'try1': good[F::2], 'try2': good[F + 1::2]}
    for n, l in parts.items(): open(f'{OUT}/{n}.txt', 'w').write(''.join(l)); print(n, len(l), 'teams', hashlib.sha256(''.join(l).encode()).hexdigest())
    print(len(order) - len(good), 'rejected by Showdown'); os.remove(raw); os.remove(full)
