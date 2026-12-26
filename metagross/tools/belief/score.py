#!/usr/bin/env python3
"""How well a belief over the other side's hidden sets matches the truth.

  score.py DUMP.jsonl [--sets SETS.jsonl] [--json OUT.json] [--half 0|1] [--rows ROWS.tsv]

DUMP.jsonl is dump.js's output (state + truth per decision). Without --sets the belief scored is the harness's own
(`sets` in the state, what the position reader draws worlds from). With --sets it is another belief's, as the `sets`
binary writes it: line i holds {"mons": [{"g": [[w, item, ability, nature, moves], ...], "p": {"item|nature": [[points, w], ...]},
"h": [[w, item, ability, nature, moves, points], ...]} x 6]} for decision i: the sets without stat points, the points that go with
an item and nature, and whole sets taken over from the harness.
--rows: one line per scored Pokémon (the six it is in, chance on its set, on its set with nature and points, the set's log
loss), for compare.py. --half: only the decisions against one half of the teams (split by a hash of the six), to set knobs on one half and report on the other.

Per Pokémon the other side really brought, and only for what is still hidden at that decision: the probability
given to the true item, ability, nature, exact stat points, speed stat, each unseen true move, the whole moveset, and
the whole set (item + ability + four moves; then also nature; then also the points). Mean probabilities reward a belief
that bets everything on its favourite; the log losses (lower is better, floors 1e-3 and for the set 1e-4) reward honest chances. Calibration: every claim
"this Pokémon holds item X / knows move X / has ability X" is binned by its stated probability and compared with how
often it was true.
"""
import json, sys, math, collections, zlib

STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
PLUS = {'lonely': (1, 2), 'adamant': (1, 3), 'naughty': (1, 4), 'brave': (1, 5), 'bold': (2, 1), 'impish': (2, 3), 'lax': (2, 4),
        'relaxed': (2, 5), 'modest': (3, 1), 'mild': (3, 2), 'rash': (3, 4), 'quiet': (3, 5), 'calm': (4, 1), 'gentle': (4, 2),
        'careful': (4, 3), 'sassy': (4, 5), 'timid': (5, 1), 'hasty': (5, 2), 'jolly': (5, 3), 'naive': (5, 4)}


def spe_mult(nature):
    p = PLUS.get(nature)
    return 0 if not p else (1 if p[0] == 5 else -1 if p[1] == 5 else 0)


def sp_of(s):
    sp = s.get('sp') or [0] * 6
    return [sp.get(k, 0) for k in STATS] if isinstance(sp, dict) else list(sp)


def main():
    a = sys.argv[1:]
    dump = a[0]
    alt = open(a[a.index('--sets') + 1]) if '--sets' in a else None
    half = int(a[a.index('--half') + 1]) if '--half' in a else None
    rows = open(a[a.index('--rows') + 1], 'w') if '--rows' in a else None
    acc = collections.defaultdict(lambda: collections.defaultdict(lambda: [0.0, 0]))   # phase -> metric -> [sum, n]
    cal = collections.defaultdict(lambda: [[0.0, 0.0, 0] for _ in range(10)])           # kind -> bins of [sum p, sum hit, n]

    def put(phase, k, v):
        for ph in (phase, 'all'):
            x = acc[ph][k]; x[0] += v; x[1] += 1

    def claim(kind, p, hit):
        b = cal[kind][min(9, int(p * 10))]; b[0] += p; b[1] += hit; b[2] += 1

    for line in open(dump):
        d = json.loads(line)
        st, truth = d['state'], d['truth']
        mons = st['sides'][1 - st['side']]['pokemon']
        other = json.loads(alt.readline())['mons'] if alt else None
        if half is not None and zlib.crc32(','.join(sorted(t['species'] for t in truth)).encode()) % 2 != half:
            continue
        phase = 'preview' if st['request'] == 'teampreview' else 'turn 1' if d['turn'] <= 1 else 'turns 2-3' if d['turn'] <= 3 else 'turn 4+'
        for i, (p, t) in enumerate(zip(mons, truth)):
            if not t['brought'] or p.get('fainted'):
                continue
            # every set: weight, item, ability, nature, moves, and the chance that its points / its speed are the true ones
            if other:
                pts = other[i]['p']
                def odds(item, nature):
                    l = pts.get(f'{item}|{nature}') or []
                    tot = sum(x[1] for x in l) or 1.0
                    return (sum(x[1] for x in l if x[0] == t['sp']) / tot if nature == t['nature'] else 0.0,
                            sum(x[1] for x in l if x[0][5] == t['sp'][5]) / tot if spe_mult(nature) == spe_mult(t['nature']) else 0.0)
                memo = {}
                sets = []
                for w, item, ability, nature, moves in other[i]['g']:
                    if (item, nature) not in memo: memo[(item, nature)] = odds(item, nature)
                    sets.append({'w': w, 'item': item, 'ability': ability, 'nature': nature, 'moves': moves, 'psp': memo[(item, nature)][0], 'pspe': memo[(item, nature)][1]})
                for w, item, ability, nature, moves, sp in other[i].get('h') or []:
                    sets.append({'w': w, 'item': item, 'ability': ability, 'nature': nature, 'moves': moves, 'psp': float(nature == t['nature'] and sp == t['sp']),
                                 'pspe': float(sp[5] == t['sp'][5] and spe_mult(nature) == spe_mult(t['nature']))})
            else:
                sets = []
                for s in p.get('sets') or []:
                    nat = (s.get('nature') or '').lower()
                    sets.append(dict(s, nature=nat, psp=float(nat == t['nature'] and sp_of(s) == t['sp']),
                                     pspe=float(sp_of(s)[5] == t['sp'][5] and spe_mult(nat) == spe_mult(t['nature']))))
            tot = sum(s['w'] for s in sets) or 1.0
            for s in sets: s['w'] /= tot
            seen = set(p.get('moves') or [])
            tm = set(t['moves'])
            item_open, abil_open = p.get('item') == '?', not p.get('ability')
            mass = lambda f: sum(s['w'] for s in sets if f(s))
            ok_item = lambda s: s.get('item') == t['item']
            ok_ab = lambda s: s.get('ability') == t['ability']
            ok_moves = lambda s: set(s.get('moves') or []) == tm
            ok_nat = lambda s: s['nature'] == t['nature']
            if item_open:
                put(phase, 'item', mass(ok_item))
                put(phase, 'item log loss', -math.log(max(1e-3, mass(ok_item))))
                pi = collections.Counter()
                for s in sets: pi[s.get('item')] += s['w']
                for k, v in pi.items(): claim('item', v, k == t['item'])
                if t['item'] not in pi: claim('item', 0.0, 1)
            if abil_open:
                put(phase, 'ability', mass(ok_ab))
            put(phase, 'nature', mass(ok_nat))
            put(phase, 'nature log loss', -math.log(max(1e-3, mass(ok_nat))))
            put(phase, 'points log loss', -math.log(max(1e-3, sum(s['w'] * s['psp'] for s in sets))))
            put(phase, 'points exact', sum(s['w'] * s['psp'] for s in sets))
            put(phase, 'speed exact', sum(s['w'] * s['pspe'] for s in sets))
            hidden = [m for m in t['moves'] if m not in seen]
            if hidden:
                pm = collections.Counter()
                for s in sets:
                    for m in s.get('moves') or []: pm[m] += s['w']
                put(phase, 'unseen move', sum(pm[m] for m in hidden) / len(hidden))
                put(phase, 'moveset', mass(ok_moves))
                put(phase, 'moveset log loss', -math.log(max(1e-3, mass(ok_moves))))
                for k, v in pm.items():
                    if k not in seen: claim('move', min(1.0, v), k in tm)
                for m in hidden:
                    if m not in pm: claim('move', 0.0, 1)
            if hidden or item_open or abil_open:
                core = mass(lambda s: ok_item(s) and ok_ab(s) and ok_moves(s))
                put(phase, 'set log loss', -math.log(max(1e-4, core)))
                best = collections.Counter()
                for s in sets: best[(s.get('item'), s.get('ability'), frozenset(s.get('moves') or []))] += s['w']
                put(phase, 'likeliest set is the true one', float(bool(best) and max(best, key=best.get) == (t['item'], t['ability'], frozenset(tm))))
                put(phase, 'set (item, ability, moves)', core)
                put(phase, 'true set given no chance', float(core < 1e-4))
                put(phase, 'set + nature', mass(lambda s: ok_item(s) and ok_ab(s) and ok_moves(s) and ok_nat(s)))
            put(phase, 'set + nature + points', sum(s['w'] * s['psp'] for s in sets if ok_item(s) and ok_ab(s) and ok_moves(s)))
            put(phase, 'sets listed', len(sets))
            if rows and (hidden or item_open or abil_open):
                full = sum(s['w'] * s['psp'] for s in sets if ok_item(s) and ok_ab(s) and ok_moves(s))
                rows.write(f"{','.join(sorted(x['species'] for x in truth))}\t{core:.6f}\t{full:.6f}\t{-math.log(max(1e-4, core)):.5f}\n")

    phases = ['preview', 'turn 1', 'turns 2-3', 'turn 4+', 'all']
    keys = ['item', 'ability', 'nature', 'points exact', 'speed exact', 'unseen move', 'moveset', 'set (item, ability, moves)', 'set + nature',
            'set + nature + points', 'likeliest set is the true one', 'true set given no chance', 'item log loss', 'moveset log loss', 'set log loss', 'nature log loss', 'points log loss', 'sets listed']
    print(f"{'mean probability on the truth':30s}" + ''.join(f'{p:>11s}' for p in phases))
    for k in keys:
        print(f'{k:30s}' + ''.join(f'{acc[p][k][0] / max(1, acc[p][k][1]):11.3f}' for p in phases))
    print(f"{'Pokémon scored':30s}" + ''.join(f"{acc[p]['nature'][1]:11d}" for p in phases))
    res = {'mean': {p: {k: acc[p][k][0] / max(1, acc[p][k][1]) for k in keys} for p in phases}, 'n': {p: acc[p]['nature'][1] for p in phases}, 'calibration': {}}
    for kind, bins in sorted(cal.items()):
        n = sum(b[2] for b in bins)
        ece = sum(abs(b[0] - b[1]) for b in bins) / max(1, n)
        print(f'\ncalibration of "{kind}" claims ({n} claims, expected calibration error {ece:.4f})')
        print('  said     ' + ''.join(f'{b[0] / b[2]:7.3f}' if b[2] else '      -' for b in bins))
        print('  happened ' + ''.join(f'{b[1] / b[2]:7.3f}' if b[2] else '      -' for b in bins))
        print('  claims   ' + ''.join(f'{b[2]:7d}' for b in bins))
        res['calibration'][kind] = {'ece': ece, 'bins': [{'said': b[0] / b[2], 'happened': b[1] / b[2], 'n': b[2]} for b in bins if b[2]]}
    if '--json' in a:
        json.dump(res, open(a[a.index('--json') + 1], 'w'), indent=1)


main()
