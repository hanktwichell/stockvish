"""sets_prep.py VERSUS_DIR EXTRACT_DIR OUT MATCH...: the previews of games 2 and 3 in recorded sets of three, for `bin/sets.rs`. EXTRACT_DIR/ver_MATCH.jsonl: a line a game with each side's leads and four, read from
Showdown's log. Each game gives two lines, one for each side as "us": match, team pairing's set, game (1 or 2), our team, their team, their leads and four in this game, then the set's earlier games, oldest first:
their leads, their four, our leads, our four (preview places, joined by +), and 1 if they won, 0 if we did. Previews after a tie, or with a four not all known, are left out and counted."""
import json, sys, re
V, X, out = sys.argv[1:4]; T = []; cur = None
key = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
for l in open(V + '/teams.txt'):
    if l.startswith('==='): T.append((l.split('] ')[1].split(' ===')[0].split('/')[-1].strip(), [])); new = True; continue
    if not l.strip(): new = True; continue
    if new: T[-1][1].append(re.sub(r'\(.*?\)', '', l.split('@')[0]).strip()); new = False
assert len(T) == 15 and all(len(t[1]) == 6 for t in T), [(t[0], t[1]) for t in T]
def place(team, name):
    k = key(name); h = [i for i, m in enumerate(T[team][1]) if key(m) == k] or [i for i, m in enumerate(T[team][1]) if key(m).startswith(k) or k.startswith(key(m))]
    assert len(h) == 1, (T[team], name); return h[0]
bad = n = 0; o = open(out, 'w')
for mi, m in enumerate(sys.argv[4:]):
    G = [json.loads(l) for l in open(f'{X}/ver_{m}.jsonl')]; name = {(r['i'], r['j']): r for r in map(json.loads, open(f'{V}/{m}/games.jsonl'))}; S = {}
    for g in G: S.setdefault((g['i'], g['j'], g['set']), {})[g['n']] = g
    for (i, j, s), x in sorted(S.items()):
        a, b = x[0]['keys']; r = name[i, j]; assert T[i][0] in r[a + '_team'] and T[j][0] in r[b + '_team'], (T[i][0], r[a + '_team'], T[j][0], r[b + '_team'])
        for foe, us, tf, tu in ((a, b, i, j), (b, a, j, i)):
            f = lambda g, who, t: ['+'.join(str(place(t, q)) for q in g[who][w]) for w in ('leads', 'four')]
            for k in (1, 2):
                l = [x[q] for q in range(k + 1)]
                if l[k - 1]['winner'] not in (a, b) or any(len(g[w]['four']) != 4 or len(g[w]['leads']) != 2 for g in l for w in (a, b)): bad += 1; continue
                n += 1; h = [' '.join(f(g, foe, tf) + f(g, us, tu) + [str(int(g['winner'] == foe)) if g['winner'] in (a, b) else '0.5']) for g in l[:k]]
                o.write(f"{mi} {i}_{j}_{s} {k} {tu} {tf} {' '.join(f(l[k], foe, tf))} {foe} {us} {' '.join(h)}\n")
print(n, 'previews,', bad, 'left out')
