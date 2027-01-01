#!/usr/bin/env python3
"""fetch.py OUT.jsonl [MAX] [DELAY]: public [Gen 9] Random Battle replays, newest first, one request at a time, into JSONL ({"id","t","rating","log"}).
Run again it goes on below the oldest it has (--new: from the newest down to what it has). The logs hold players' names: keep OUT out of the repository."""
import json, os, sys, time, urllib.parse, urllib.request
B = 'https://replay.pokemonshowdown.com'
def get(u):
    for k in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'replay-reader'}), timeout=60) as r: return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(10 * (k + 1))
        except Exception: time.sleep(5 * (k + 1))
    return None
a = [x for x in sys.argv[1:] if x != '--new']; new = '--new' in sys.argv; out = a[0]; most = int(a[1]) if len(a) > 1 else 10**9; delay = float(a[2]) if len(a) > 2 else .15
seen, low = set(), None
if os.path.exists(out):
    for l in open(out): j = json.loads(l); seen.add(j['id']); low = min(low or j['t'], j['t'])
before, n, bad = None if new else low, 0, 0
with open(out, 'a') as f:
    while n < most:
        q = {'format': 'gen9randombattle', **({'before': before} if before else {})}; res = get(f'{B}/search.json?' + urllib.parse.urlencode(q))
        if not res:
            bad += 1
            if bad > 20: sys.exit('no more')
            time.sleep(60); continue
        bad = 0; known = 0
        for r in res[:50]:
            if r['id'] in seen: known += 1; continue
            if r.get('private') or r.get('password'): continue
            time.sleep(delay); x = get(f"{B}/{r['id']}.json")
            if not x: continue
            f.write(json.dumps({'id': r['id'], 't': r['uploadtime'], 'rating': x.get('rating') or r.get('rating'), 'log': x['log']}) + '\n'); seen.add(r['id']); n += 1
        f.flush(); print(n, r['uploadtime'], flush=True)
        if new and known == len(res[:50]): break
        b = res[-1]['uploadtime']; before = b if b != before else b - 1
