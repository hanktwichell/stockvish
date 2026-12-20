#!/usr/bin/env python3
"""Team preview choices from the human battle logs (tools/logs/split.py's JSONL), for the preview model
(fit_preview.py): one JSON line per side whose bring is fully known (six on the sheet, four seen, two leads):
{"g": game id, "own": [6 base species], "items": [6 item ids], "opp": [the other side's 6], "lead": [2 indices],
"back": [2 indices]}.

    preview_data.py OUT.jsonl LOGS.jsonl [...]
"""
import json
import re
import sys


def to_id(x):
    return re.sub(r'[^a-z0-9]', '', x.lower())


def main():
    out, files = sys.argv[1], sys.argv[2:]
    dex = json.load(open('data/dex.json'))
    base = {to_id(sp['name']): to_id(sp.get('baseSpecies') or sp['name']) for sp in dex['species']}
    known = set(base)
    n = 0
    with open(out, 'w') as w:
        for path in files:
            with open(path) as f:
                for line in f:
                    rec = json.loads(line)
                    log = rec['log'].split('\n')
                    sheet = {'p1': [], 'p2': []}
                    items = {'p1': [], 'p2': []}
                    leads = {'p1': [], 'p2': []}
                    seen = {'p1': set(), 'p2': set()}
                    started = False
                    for l in log:
                        if l.startswith('|showteam|'):
                            _, _, side, packed = l.split('|', 3)
                            for e in packed.split(']'):
                                fl = e.split('|')
                                if len(fl) > 3:
                                    sid = to_id(fl[1] or fl[0])
                                    sheet[side].append(base.get(sid, sid))
                                    items[side].append(to_id(fl[2]))
                        elif l.startswith('|switch|') or l.startswith('|drag|'):
                            fl = l.split('|')
                            side = fl[2][:2]
                            sid = to_id(fl[3].split(',')[0])
                            b = base.get(sid, sid)
                            seen[side].add(b)
                            if not started and b not in leads[side]:
                                leads[side].append(b)
                        elif l.startswith('|turn|1'):
                            started = True
                    for side, other in (('p1', 'p2'), ('p2', 'p1')):
                        t = sheet[side]
                        if len(t) != 6 or len(sheet[other]) != 6 or len(set(t)) != 6:
                            continue
                        if len(seen[side]) != 4 or len(leads[side]) != 2 or not seen[side] <= set(t):
                            continue
                        if any(x not in known for x in t + sheet[other]):
                            continue
                        lead = [t.index(x) for x in leads[side]]
                        back = sorted(t.index(x) for x in seen[side] if x not in leads[side])
                        w.write(json.dumps({'g': rec['id'], 'own': t, 'items': items[side], 'opp': sheet[other],
                                            'lead': sorted(lead), 'back': back}) + '\n')
                        n += 1
    print(f'{n} previews', file=sys.stderr)


if __name__ == '__main__':
    main()
