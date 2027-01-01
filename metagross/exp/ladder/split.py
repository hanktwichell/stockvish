"""split.py DIR FINAL_TEAMS: DIR/t?.jsonl into train, late (the last tenth of the games by date) and new (one opponent in eight, never in train).
Only the opponent's choices are kept: its rating is set to 1, ours to 0 (humanrec's MIN_RATING 1). The FINAL_TEAMS check only bites if a state holds all six; it holds the four brought, so it leaves out nobody. Checked apart on games.json: no opponent played one of those 125 sixes."""
import glob, json, random, re, sys
D, F = sys.argv[1:]
sid = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
final = {frozenset(sid(re.split(r'[@(]', b.strip().split('\n')[0])[0]) for b in t.strip().split('\n\n') if b.strip()) for t in re.split(r'^===.*$', open(F).read(), flags=re.M) if t.strip()}
rows, skip = [], set()
for f in sorted(glob.glob(D + '/t?.jsonl')):
    for l in open(f):
        r = json.loads(l); foe, side, date, bot, i = r['g'].split('/'); side = int(side)
        if frozenset(p['baseSpecies'] for p in r['state']['sides'][side]['pokemon']) in final: skip.add(foe)
        r['rating'] = [0, 0]; r['rating'][side] = 1
        rows.append((date, int(i), foe, bot, json.dumps(r)))
games = sorted({(d, i) for d, i, *_ in rows}); cut = games[int(len(games) * .9)]
out = {k: [] for k in ('train', 'late', 'new')}
for d, i, foe, bot, l in rows:
    if foe in skip: continue
    k = 'new' if int(foe) % 8 == 3 else 'late' if (d, i) >= cut else 'train'
    out[k].append((i, l))
random.seed(1); order = list({i for i, _ in out['train']}); random.shuffle(order); at = {i: n for n, i in enumerate(order)}
out['train'].sort(key=lambda x: at[x[0]])
for k, v in out.items():
    open(f'{D}/{k}.jsonl', 'w').writelines(l + '\n' for _, l in v); print(k, len({i for i, _ in v}), 'games', len(v), 'turns')
print('final teams', len(final), '; opponents left out for them', len(skip), '; late from', cut[0])
