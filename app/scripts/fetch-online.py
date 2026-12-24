#!/usr/bin/env python3
"""Every online tournament on play.limitlesstcg.com with enough players: teams and results, without player names, into
cache/online/<id>.json (public API; about one request a second; what is there already isn't fetched again).
Usage: python3 scripts/fetch-online.py [min players] [since] [until]"""
import json, pathlib, subprocess, sys, time

least, since, until = int((sys.argv[1:2] or [60])[0]), (sys.argv[2:3] or ['2025-08-15'])[0], (sys.argv[3:4] or ['2099'])[0]
root = pathlib.Path(__file__).resolve().parent.parent / 'cache'
out = root / 'online'; out.mkdir(parents=True, exist_ok=True)
API = 'https://play.limitlesstcg.com/api/tournaments'

def get(url):
    r = subprocess.run(['curl', '-sSf', '-m', '60', '--retry', '3', url], capture_output=True, text=True)
    time.sleep(0.8)
    return json.loads(r.stdout) if r.returncode == 0 else None

events, page = [], 1
while True:
    part = get(f'{API}?game=VGC&limit=2000&page={page}') or []
    events += part; page += 1
    if not part or part[-1]['date'] < since: break
todo = [e for e in events if e['players'] >= least and since <= e['date'][:10] <= until and not (out / f"{e['id']}.json").exists()]
print(len(todo), 'to fetch', flush=True)
for k, e in enumerate(todo):
    table = get(f"{API}/{e['id']}/standings")
    if table is None: print('miss', e['id'], flush=True); continue
    teams = []
    for p in table:
        six = p.get('decklist') or []
        r = p.get('record') or {}
        teams.append({'place': p.get('placing'), 'drop': p.get('drop'), 'rec': [r.get('wins', 0), r.get('losses', 0), r.get('ties', 0)],
                      'team': [[m.get('name'), m.get('item'), m.get('ability'), m.get('attacks') or m.get('moves') or [], m.get('nature'), m.get('tera')] for m in six] if isinstance(six, list) else []})
    (out / f"{e['id']}.json").write_text(json.dumps({'id': e['id'], 'name': e['name'], 'date': e['date'][:10], 'format': e.get('format'), 'players': e['players'], 'teams': teams}, ensure_ascii=False))
    if k % 50 == 0: print(k, e['date'][:10], flush=True)
print('done', flush=True)
