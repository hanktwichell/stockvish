#!/usr/bin/env python3
"""Turns a Smogon chaos usage file into data/usage.json: per species, normalized distributions of
abilities, items, moves, spreads and teammates (top entries only). Usage:
    python3 tools/usage.py CHAOS_JSON [OUT]"""
import json, sys

def top(d, n, floor=0.005):
    tot = sum(d.values()) or 1.0
    items = sorted(((k, v / tot) for k, v in d.items() if k not in ('', 'nothing')), key=lambda x: -x[1])
    return [[k, round(p, 5)] for k, p in items[:n] if p >= floor]

def main():
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else 'data/usage.json'
    d = json.load(open(src))
    data = d['data']
    tot_raw = sum(v['Raw count'] for v in data.values())
    res = {}
    for name, v in data.items():
        moves = v['Moves']
        # move frequencies are per-slot: normalise so each set has 4 moves on average
        weight = sum(v['Abilities'].values()) or 1.0
        mv = sorted(((k, val / weight) for k, val in moves.items() if k), key=lambda x: -x[1])
        res[name] = {
            'usage': round(v['usage'], 6),
            'raw': v['Raw count'],
            'abilities': top(v['Abilities'], 4),
            'items': top(v['Items'], 10),
            'moves': [[k, round(p, 4)] for k, p in mv[:16] if p >= 0.01],
            'spreads': top(v['Spreads'], 12, 0.002),
            'teammates': top({k: max(x, 0) for k, x in v['Teammates'].items()}, 24),
        }
    json.dump({'source': d['info'], 'species': res}, open(out, 'w'), separators=(',', ':'))
    print(f"{len(res)} species -> {out}")

if __name__ == '__main__':
    main()
