#!/usr/bin/env python3
"""How often our first guess at an opponent is right. Run it where the raw games are: only totals are printed.
  reads.py [--who FILE] OUT...
OUT: what the reading build (reads.sh) wrote, one or more games each. --who: one line a game, in the order played,
`ROOM<tab>OPPONENT<tab>GROUP`; OPPONENT is anything that stays the same for a player, GROUP is bot, none or unknown.
Without --who every game is its own opponent."""
import sys, json, math, collections

T = {1: 12.71, 2: 4.30, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36, 8: 2.31, 9: 2.26, 10: 2.23, 15: 2.13, 20: 2.09, 30: 2.04, 60: 2.00, 120: 1.98}
def tq(d): return next((T[k] for k in sorted(T, reverse=True) if k <= d), 12.71) if d < 200 else 1.96

def rate(rows):
    """rows: (opponent, right). Middle and 95% interval with the opponent as the unit."""
    n = len(rows)
    if not n: return 'none'
    by = collections.defaultdict(list)
    for o, r in rows: by[o].append(r)
    p = sum(r for _, r in rows) / n; g = len(by)
    if g < 10: return f'{100*p:5.1f}%  ({n} counted, {g} opponents: too few for an interval)'
    se = math.sqrt(g / (g - 1) * sum((sum(v) - p * len(v)) ** 2 for v in by.values())) / n
    if se == 0: return f'{100*p:5.1f}%  ({n} counted, {g} opponents: all alike, no interval)'
    h = tq(g - 1) * se
    return f'{100*p:5.1f}% [{100*max(0, p-h):.1f}, {100*min(1, p+h):.1f}]  ({n} counted, {g} opponents)'

def games(files):
    """game id -> its preview guess, moves and states. A preview belongs to the first game after it with the same six."""
    out = {}
    for f in files:
        waiting, here = [], {}
        for line in open(f):
            if not line.startswith('{"'): continue
            d = json.loads(line)
            if d.get('read') == 'preview': waiting.append(d); continue
            if 'read' not in d: continue
            k = d['game']
            if k not in here:
                here[k] = g = {'pre': None, 'moves': [], 'none': 0, 'lead': None, 'seen': set(), 'first': None}
                if (f, k) in out: raise SystemExit('twice the same game')
                out[(f, k)] = g
            g = here[k]
            if d['read'] == 'move': g['moves'].append(d)
            elif d['read'] == 'none': g['none'] += 1
            else:
                if g['first'] is None:
                    g['first'] = d['turn']
                    i = next((i for i, w in enumerate(waiting) if sorted(w['six']) == sorted(d['six'])), None)
                    if i is not None: g['pre'] = waiting.pop(i)
                    if d['turn'] == 1 and d['request'] == 'move' and len(d['on']) == 2: g['lead'] = set(d['on'])
                g['seen'] |= set(d['seen'])
    return out

def join(a, b):
    """One game recorded in two parts, because the connection broke off: a turn told in both counts once, as the first part has it."""
    if (b['first'] or 0) < (a['first'] or 0): a, b = b, a
    had = {m['turn'] for m in a['moves']}
    return {'pre': a['pre'] or b['pre'], 'moves': a['moves'] + [m for m in b['moves'] if m['turn'] not in had], 'none': a['none'] + b['none'], 'lead': a['lead'] or b['lead'],
            'seen': a['seen'] | b['seen'], 'first': a['first'] if a['first'] is not None else b['first']}

def show(title, gs):
    """gs: (opponent, game)."""
    print(f'\n{title}: {len(gs)} games, {len({o for o, _ in gs})} opponents')
    if not gs: return
    mv = [(o, m) for o, g in gs for m in g['moves']]
    free = [(o, m) for o, m in mv if m['ways'] > 1]
    seen = [(o, m) for o, m in free if m['shown']]
    print('  move, both Pokemon   ', rate([(o, m['right']) for o, m in seen]))
    if seen:
        print(f"    we gave our first guess {100*sum(m['p'] for _, m in seen)/len(seen):.1f}% and what they did {100*sum(m['given'] for _, m in seen)/len(seen):.1f}%; what they did wasn't in the forecast at all: {sum(m['place'] is None for _, m in seen)}")
    print(f"    left out: {len(mv)-len(free)} turns without a choice, {len(free)-len(seen)} where a choice stayed hidden, {sum(g['none'] for _, g in gs)} without a forecast")
    pre = [(o, g) for o, g in gs if g['pre'] and 'lead' in g['pre'] and g['lead']]
    print('  their two leads      ', rate([(o, set(g['pre']['lead']) == g['lead']) for o, g in pre]))
    four = [(o, g) for o, g in pre if len(g['seen']) >= 4]
    print('  leads and back two   ', rate([(o, set(g['pre']['four'][:2]) == g['lead'] and set(g['pre']['four']) == g['seen']) for o, g in four]))
    print(f'    left out: {len(gs)-len(pre)} games without a forecast or a first turn, {len(pre)-len(four)} where not all four were seen')

def main(a):
    who = None
    if a[:1] == ['--who']:
        who = [l.rstrip('\n').split('\t') for l in open(a[1]) if l.strip()]; a = a[2:]
        assert all(len(x) == 3 and x[2] in ('bot', 'none', 'unknown') for x in who), 'a line of --who is not ROOM, OPPONENT, GROUP'
        assert len({x[0] for x in who}) == len(who), 'a room twice in --who'
    all_ = games(a)
    if not who:
        return show('All', [(k, g) for k, g in all_.items()])
    by = {}
    for (f, k), g in all_.items():
        room = k.rsplit(':', 1)[0]
        by[room] = join(by[room], g) if room in by else g
    met, rows, miss = collections.Counter(), [], 0
    for room, opp, grp in who:
        met[opp] += 1
        if room in by: rows.append((opp, by.pop(room), grp, met[opp]))
        else: miss += 1
    print(f'{len(rows)} games read; {miss} listed but not recorded; {len(by)} recorded but not listed')
    for grp, name in (('bot', "With Showdown's bot rank"), ('none', "Without the bot rank (that isn't proof of a person)"), ('unknown', 'Not known')):
        show(name + ', first meetings', [(o, g) for o, g, x, n in rows if x == grp and n == 1])
        show(name + ', later meetings', [(o, g) for o, g, x, n in rows if x == grp and n > 1])
if __name__ == '__main__': main(sys.argv[1:])
