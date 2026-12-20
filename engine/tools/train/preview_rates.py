#!/usr/bin/env python3
"""How often human players lead with, bring in the back, or leave out each species on their team (team preview),
from the battle logs (tools/logs/split.py's JSONL); written into the human policy file as `preview`: per base
species, the log of [lead, back, left out] rates, smoothed toward 1/3 each with PRIOR pseudo-teams. Only teams whose
four were all seen count.

    preview_rates.py POLICY.json LOGS.jsonl [...]
"""
import json
import math
import re
import sys
from collections import defaultdict

PRIOR = 10.0


def to_id(x):
    return re.sub(r'[^a-z0-9]', '', x.lower())


def main():
    out, files = sys.argv[1], sys.argv[2:]
    dex = json.load(open('data/dex.json'))
    base = {to_id(sp['name']): to_id(sp.get('baseSpecies') or sp['name']) for sp in dex['species']}
    known = set(base)
    n = defaultdict(lambda: [0, 0, 0])
    teams = 0
    for path in files:
        with open(path) as f:
            for line in f:
                log = json.loads(line)['log'].split('\n')
                sheet = {'p1': [], 'p2': []}
                leads = {'p1': set(), 'p2': set()}
                seen = {'p1': set(), 'p2': set()}
                started = False
                for l in log:
                    if l.startswith('|showteam|'):
                        _, _, side, packed = l.split('|', 3)
                        for e in packed.split(']'):
                            fl = e.split('|')
                            if len(fl) > 1:
                                sid = to_id(fl[1] or fl[0])
                                sheet[side].append(base.get(sid, sid))
                    elif l.startswith('|switch|') or l.startswith('|drag|'):
                        fl = l.split('|')
                        side = fl[2][:2]
                        sid = to_id(fl[3].split(',')[0])
                        b = base.get(sid, sid)
                        seen[side].add(b)
                        if not started:
                            leads[side].add(b)
                    elif l.startswith('|turn|1'):
                        started = True
                for side in ('p1', 'p2'):
                    t = sheet[side]
                    if len(t) != 6 or len(seen[side]) != 4 or len(leads[side]) != 2 or not seen[side] <= set(t):
                        continue
                    if any(x not in known for x in t):
                        continue
                    teams += 1
                    for x in t:
                        k = 0 if x in leads[side] else 1 if x in seen[side] else 2
                        n[x][k] += 1
    rates = {}
    for sp, c in n.items():
        t = sum(c)
        rates[sp] = [round(math.log((c[k] + PRIOR / 3) / (t + PRIOR)), 4) for k in range(3)]
    pol = json.load(open(out))
    pol['preview'] = rates
    json.dump(pol, open(out, 'w'), indent=1)
    top = sorted(n.items(), key=lambda kv: -sum(kv[1]))[:15]
    print(f'{teams} teams, {len(n)} species')
    for sp, c in top:
        t = sum(c)
        print(f'  {sp:14s} {t:6d} lead {c[0]/t:.2f} back {c[1]/t:.2f} out {c[2]/t:.2f}')


if __name__ == '__main__':
    main()
