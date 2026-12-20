#!/usr/bin/env python3
"""Gives the sets of a team file that have no stat points (open team sheets show none) the species' most common
spread in the priors (or, for a species with none there, 32 HP and 32 in its better attacking stat), keeping each
set's own nature, so the teams can be played.

    fill_spreads.py IN.txt OUT.txt [--usage data/usage.json]
"""
import json
import re
import sys

STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']


def to_id(s):
    return re.sub(r'[^a-z0-9]', '', s.lower())


def main():
    args = sys.argv[1:]
    upath = 'data/usage.json'
    if '--usage' in args:
        i = args.index('--usage')
        upath = args[i + 1]
        del args[i:i + 2]
    src, dst = args
    usage = {to_id(k): v for k, v in json.load(open(upath))['species'].items()}
    base = {to_id(x['name']): x['baseStats'] for x in json.load(open('data/dex.json'))['species']}
    out, filled, missing = [], 0, 0
    for block in re.split(r'\n\s*\n', open(src).read()):
        lines = [l.rstrip() for l in block.strip().splitlines()]
        if not lines:
            continue
        if lines[0].startswith('===') or any(l.startswith('EVs:') for l in lines):
            out.append('\n'.join(lines))
            continue
        name = lines[0].split('@')[0].strip()
        name = re.sub(r'\s*\((M|F)\)$', '', name)
        m = re.match(r'.*\((.+)\)$', name)
        if m:
            name = m.group(1)
        u = usage.get(to_id(name)) or usage.get(to_id(name.split('-')[0]))
        b = base.get(to_id(name))
        if (u and u.get('spreads')) or b:
            if u and u.get('spreads'):
                sp = u['spreads'][0][0].split(':')[1].split('/')
            else:
                # none in the priors (a species new to the format whose pastes had no EVs): HP and the better
                # attacking stat
                sp = ['32', '32', '0', '0', '2', '0'] if b['atk'] >= b['spa'] else ['32', '0', '0', '32', '2', '0']
                missing += 1
            evs = 'EVs: ' + ' / '.join(f'{v} {STATS[i]}' for i, v in enumerate(sp) if int(v))
            at = next((i for i, l in enumerate(lines) if l.endswith('Nature') or l.startswith('- ')), len(lines))
            lines.insert(at, evs)
            filled += 1
        out.append('\n'.join(lines))
    open(dst, 'w').write('\n\n'.join(out) + '\n')
    print(f'{filled} sets given a spread, {missing} of them a generic one (none in the priors)', file=sys.stderr)


if __name__ == '__main__':
    main()
