#!/usr/bin/env python3
"""New official majors from pokedata.ovh into cache/majors (standings with rounds, and team lists), for scripts/meta. The
files hold players' names, so they stay in cache/. What is there already isn't fetched again; about one request a second."""
import html, json, pathlib, re, subprocess, time

out = pathlib.Path(__file__).resolve().parent.parent / 'cache/majors'; out.mkdir(parents=True, exist_ok=True)
SITE = 'https://www.pokedata.ovh/standings2/'
def get(path):
    r = subprocess.run(['curl', '-sSf', '-m', '90', '--retry', '3', SITE + path], capture_output=True, text=True); time.sleep(1)
    return r.stdout if r.returncode == 0 else None

page = get('') or ''
events = [[id, html.unescape(title), dates] for title, dates, id in re.findall(r'class="tournament vg".*?class="title">(.*?)</div><div class="dates">(.*?)</div>.*?value="(\d+)"', page)]
assert events, 'the list of events has changed its form'
known = json.loads((out / 'events.json').read_text()) if (out / 'events.json').exists() else []
have = {e[0] for e in known}; new = [e for e in events if e[0] not in have]
for id, title, dates in new:
    table, teams = get(f'standings/{id}_Masters.json') or get(f'standings/{id}_Master.json'), get(f'RosterData/{id}.json')
    if not table or not teams or not json.loads(table)['standings']['players']: print('not out yet:', title); continue
    (out / f'{id}.json').write_text(table); (out / f'roster-{id}.json').write_text(teams); known.insert(0, [id, title, dates]); print('got', title)
(out / 'events.json').write_text(json.dumps(known, ensure_ascii=False))
print(len(events), 'listed,', len(known), 'here')
