#!/usr/bin/env python3
"""The Victory Road Circuit's monthly challenges (circuit.victoryroad.pro: 180 to 400 players, open team sheets), which
aren't on Limitless: teams and results, without player names, into cache/online/vr-<...>.json, the same form as
fetch-online.py's. The date is the weekend's last day. What is there already isn't fetched again.
Usage: python3 scripts/fetch-vr.py vr-dec26:2026-12-13:M-D vr-dec26-2:2026-12-20:M-D"""
import concurrent.futures, html, json, pathlib, re, subprocess, sys, time

out = pathlib.Path(__file__).resolve().parent.parent / 'cache/online'; out.mkdir(parents=True, exist_ok=True)
def get(url):
    r = subprocess.run(['curl', '-sSf', '-m', '60', '--retry', '3', url], capture_output=True, text=True); time.sleep(.5)
    return r.stdout if r.returncode == 0 else None

def team(row):
    """The six with their moves from the paste; from the standings page, which has only the items, if the paste can't be read."""
    paste = re.search(r'href="https://www\.vrpastes\.com/(\w+)"', row)
    six = [[html.unescape(a), html.unescape(b or ''), '', [], '', None] for a, b in re.findall(r'class="mon-slot"[^>]*title="([^"@]*?)(?: @ ([^"]*))?"', row)]
    if paste:
        try:
            full = [[m.get('species') or m.get('name'), m.get('item'), m.get('ability'), m.get('moves') or [], m.get('nature'), None] for m in json.loads(get(f'https://vrpaste-backend.vercel.app/api/paste/{paste.group(1)}?lang=english') or '{}').get('teams') or []]
            if len(full) == 6: return full, True
        except (ValueError, AttributeError): pass
    return six, False

for spec in sys.argv[1:]:
    id, date, reg = spec.split(':'); file = out / f'{id}.json'
    if file.exists(): print(id, 'is here'); continue
    page = get(f'https://circuit.victoryroad.pro/tournament/{id}'); assert page, id
    title = html.unescape(re.search(r'<title>(.*?) ·', page).group(1)); players = int(re.search(r'(\d+) players', page).group(1)); rows = re.split(r'<tr data-b=', page)[1:]
    with concurrent.futures.ThreadPoolExecutor(4) as pool: six = list(pool.map(team, rows))
    teams = []
    for row, (t, _) in zip(rows, six):
        rec = [int(x) for x in re.findall(r'\d+', re.search(r'class="c-rec">([^<]*)<', row).group(1))]; place = re.search(r'class="c-pos">(\d+)<', row)
        teams.append({'place': int(place.group(1)) if place else None, 'drop': None, 'rec': (rec + [0, 0, 0])[:3], 'team': t})
    assert teams, id
    file.write_text(json.dumps({'id': id, 'name': title, 'date': date, 'format': reg, 'players': players, 'teams': teams}, ensure_ascii=False))
    print(title, date, reg, players, 'players,', sum(len(t['team']) == 6 for t in teams), 'teams,', sum(f for _, f in six), 'with moves')
