#!/usr/bin/env python3
"""meetings.py: how often does a bot of ours on the ladder meet the same opponent again, both with the same six as before? From ladder/games.json; prints no name.
The reader's file is kept for (opponent, their six, our six), so the k-th meeting is a game after which k - 1 games have taught it something."""
import json, collections, os
G = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../ladder/games.json')))['games']; G.sort(key=lambda g: g['date'])
def table(name, games, team=True):
    n = collections.Counter(); k = []; bots = collections.defaultdict(int)
    for g in games:
        if not g['oppTeam'] or not g['opp']: continue
        key = (g['bot'], g['opp'], ','.join(sorted(g['oppTeam'])), g['teamId'] if team else ''); k.append(n[key]); n[key] += 1
    t = len(k); print(f"{name}: {t} games, {len(n)} different meetings; games with at least so many earlier ones: " + ', '.join(f"{m}: {100 * sum(x >= m for x in k) / t:.1f}%" for m in (1, 3, 10, 25, 50, 100)))
table('all', G); table('opponent a person', [g for g in G if not g['oppBot']]); table('opponent a bot', [g for g in G if g['oppBot']]); table('all, whatever six we play', G, False)
last = sorted({g['date'][:10] for g in G})[-7:]; table('last seven days ' + last[0] + ' on', [g for g in G if g['date'][:10] >= last[0]])
table('Stockvish Bot', [g for g in G if g['bot'] == 'Stockvish Bot']); table('all but the busiest account', [g for g in G if g['bot'] != collections.Counter(x['bot'] for x in G).most_common(1)[0][0]])
