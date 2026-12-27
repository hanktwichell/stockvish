#!/usr/bin/env python3
"""How many tournament teams are new? Counts only: teams in events from FROM on whose six Pokémon no store of teams in ROOT holds. Nothing about players is printed or kept.
    fresh.py ROOT CACHE FROM [MIN_PLAYERS]      ROOT = a checkout whose stores count as known; CACHE = a folder outside the repository"""
import collections, glob, gzip, json, os, re, subprocess, sys, time, urllib.request
ROOT, CACHE, FROM = sys.argv[1:4]; LEAST = int((sys.argv[4:5] or [16])[0]); API = 'https://play.limitlesstcg.com/api/tournaments'; os.makedirs(CACHE, exist_ok=True); CACHE = os.path.abspath(CACHE); os.chdir(ROOT)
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
print(n0, 'known sixes,', n1, 'with the newest ladder games,', len(known), 'with the training pools'); days = collections.defaultdict(lambda: [0] * 5); seen = set(); odd = 0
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
        if k not in seen: seen.add(k); r[4] += 1
print('day        events teams full unknown new sixes')
for d in sorted(days): print(d, *(f'{v:6}' for v in days[d]))
print('in all', *(f'{sum(v[i] for v in days.values()):6}' for i in range(5)), '| species not in our list:', odd)
