#!/usr/bin/env python3
"""The Seniors' and Juniors' standings of the majors in cache/majors, into cache/divisions, for scripts/meta/divisions.py.
Their team lists are already in the rosters. Players' names: stays in cache/. What is there isn't fetched again."""
import json, pathlib, subprocess, time

cache = pathlib.Path(__file__).resolve().parent.parent / 'cache'; out = cache / 'divisions'; out.mkdir(parents=True, exist_ok=True)
for id, title, _ in json.loads((cache / 'majors/events.json').read_text()):
    for d in ('Senior', 'Junior'):
        file = out / f'{id}_{d}.json'
        if file.exists() or 'Professor' in title: continue
        r = subprocess.run(['curl', '-sSf', '-m', '60', '--retry', '2', f'https://www.pokedata.ovh/standings2/standings/{id}_{d}.json'], capture_output=True, text=True); time.sleep(.5)
        try: n = len(json.loads(r.stdout)['standings']['players'])
        except (ValueError, KeyError): print('none:', title, d); continue
        file.write_text(r.stdout); print(title[:40], d, n, flush=True)
