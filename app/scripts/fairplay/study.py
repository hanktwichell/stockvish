"""Fair play study, step 2: how well do the best people play, how do engines differ, and how often is the check wrong?

    python3 scripts/fairplay/study.py [--write]     reads cache/fairplay (extract.ts, people.py, advice.ts, play.ts); --write makes src/engine/fairplay-model.json

Only turns where the log shows exactly one play count. If several fit (Follow Me drew it, a Pokémon fainted before it
could act), adding their chances up would count as evidence against the player.

Every number about a person comes from models and thresholds made without that person, every number about an engine
or a bot from an engine model that never saw it, every number about a simulated match from one without that match. The same team in two events is taken as one person.
"""
import collections, datetime, glob, json, sys
import numpy as np
import model as M

ENGINES = ['dragonite', 'tyranitar', 'salamence']
M.PLAIN = '--plain' in sys.argv  # without the facts on what kind of play it is, which may only describe the engines' own teams
rows, games = M.load()
links = json.load(open('cache/fairplay/people.json'))
seen = collections.Counter('one play' if r['w'] and len(r['y']) == 1 else 'several fit' if r['w'] else 'partly seen' for r in rows)
rows = [r for r in rows if r['w'] and len(r['y']) == 1]
def who(r):
    g = games[r['g']]
    if g['src'] == 'closed': return 'closed, person' if g['kind'][r['s']] == 'person' else 'closed, bot'
    return g['kind'][r['s']] if g['src'] in ('bots', 'external', 'sim') else 'top ladder' if g['src'] == 'ladder' else 'tournament'
def match(r):
    g = games[r['g']]
    return (g.get('match') or links[r['g']]['match'] or g['g'], g['players'][r['s']])

# One person: the labels and teams that belong together.
root = {}
def find(a):
    root.setdefault(a, a)
    while root[a] != a: root[a] = root[root[a]]; a = root[a]
    return a
for r in rows:
    if games[r['g']]['src'] == 'tour' and links[r['g']]['teams'][r['s']]: root[find(games[r['g']]['players'][r['s']])] = find('team ' + links[r['g']]['teams'][r['s']])
person = [find(games[r['g']]['players'][r['s']]) for r in rows]

kind = np.array([who(r) for r in rows]); d = M.Data(rows); fold = np.array([sum(map(ord, p)) % 5 for p in person])
people = np.isin(kind, ['tournament', 'top ladder']); T = kind == 'tournament'; E = np.isin(kind, ENGINES)
best = np.array([r['b'] for r in rows]); open_ = (best > .05) & (best < .97)
print(dict(seen), 'turns;', len(games), 'games;', len({p for p, k in zip(person, people) if k}), 'people')

# ---- 1. how well each group plays, by the judge's values ----
V = np.full(len(rows), np.nan); top1 = V.copy(); top3 = V.copy(); usual = V.copy()
for i, r in enumerate(rows):
    v = np.array(r['v']); y = r['y'][0]
    if not open_[i] or v[y] < 0: continue
    V[i] = (v.max() - v[y]) / 100
    order = np.sort(v[v >= 0])[::-1]
    top1[i] = v[y] >= order[0]; top3[i] = v[y] >= order[min(2, len(order) - 1)]
    h = np.array(r['h'], float); usual[i] = h[y] / max(h.sum(), 1)
def of(name, default=None): return np.array([games[r['g']].get(name, default) for r in rows])
place = np.array([(games[r['g']].get('place') or [999, 999])[r['s']] or 999 for r in rows])
won = of('won') == np.array([r['s'] for r in rows]); bracket = of('phase', '') == 'bracket'; game = of('game', 0); reg = np.array([r['g'].split('-')[0].replace('gen9championsvgc2026', '').replace('bo3', '') for r in rows])
# Whom to draw when working out an error: people; for the few engines, their matches.
units = np.array([str(p) if k not in ENGINES + ['otherbot', 'unknown', 'outside', 'closed, bot', 'follower', 'half follower', 'simulated person'] else str(match(r)) for p, k, r in zip(person, kind, rows)])
def boot(a, u, n=300):
    """The error of a mean over turns, drawing whole people."""
    _, k = np.unique(u, return_inverse=True); s = np.bincount(k, a); c = np.bincount(k); g = np.random.default_rng(1)
    i = g.integers(0, len(s), (n, len(s))); return float(np.std(s[i].sum(1) / c[i].sum(1)))
print(f"\n{'group':34}{'turns':>7}{'people':>8}{'given up':>14}{'engine pick':>13}{'top 3':>8}{'15+ lost':>10}{'usual play':>12}")
def line(name, sel):
    s = sel & ~np.isnan(V)
    if s.sum() < 40: return
    print(f"{name:34}{s.sum():7}{len(set(np.array(person)[s])):8}{V[s].mean():8.2f} ±{2 * boot(V[s], units[s]):4.2f}{100 * top1[s].mean():12.1f}%{100 * top3[s].mean():7.1f}%{100 * (V[s] >= 15).mean():9.1f}%{100 * usual[s].mean():11.1f}%")
line('tournament, all', T); line('  finished 1st to 4th', T & (place <= 4)); line('  finished 5th to 16th', T & (place > 4) & (place <= 16)); line('  finished 17th to 48th', T & (place > 16) & (place <= 48)); line('  below 48th', T & (place > 48) & (place < 999))
line('  bracket (top cut)', T & bracket); line('  games won', T & won); line('  games lost', T & ~won)
for k in ('regmb', 'regmc', 'regmd'): line('  ' + k, T & (reg == k))
for k in (1, 2, 3): line(f'  game {k}', T & (game == k))
line('best rated, best of three', kind == 'top ladder')
line('engines, all', E)
for e in ENGINES: line('  ' + e, kind == e); line('    games won', (kind == e) & won); line('    games lost', (kind == e) & ~won)
for k in (1, 2, 3): line(f'  engines, game {k}', E & (game == k))
line("other people's bots, met by ours", kind == 'otherbot'); O = kind == 'outside'; line("bots we didn't write", O)
# Each outside bot by a letter, the most points kept first.
bot = np.array([games[r['g']].get('version') if k in ('outside', 'closed, bot') else None for r, k in zip(rows, kind)], object)
outside = sorted({b for b in bot if b}, key=lambda b: np.nanmean(V[bot == b])); letter = {b: 'ABCDEFGHIJ'[i] for i, b in enumerate(outside)}; rated = np.array([(games[r['g']].get('ratings') or [0, 0])[r['s']] or 0 for r in rows])
for b in outside: line(f"  bot {letter[b]}, rated about {np.median(rated[bot == b]):.0f}{', closed sheets' if 'closed, bot' in kind[bot == b] else ''}", bot == b)
line('follows Stockvish, whole games played', kind == 'follower'); line('  on half the turns', kind == 'half follower'); line('  their opponents, from the human model', kind == 'simulated person'); line('best rated people, closed sheets', kind == 'closed, person'); line("our bots' other opponents", kind == 'unknown')

# How much people truly differ, luck taken out, and where the best of them would be.
def truly(sel, least=25):
    s = np.flatnonzero(sel & ~np.isnan(V)); _, k = np.unique(units[s], return_inverse=True); c = np.bincount(k); keep = c >= least
    m = np.bincount(k, V[s]) / c; within = np.bincount(k, (V[s] - m[k]) ** 2) / np.maximum(c - 1, 1)
    if keep.sum() < 10: return None
    real = max(0, np.var(m[keep], ddof=1) - np.mean((within / c)[keep])); mean = np.average(m[keep], weights=c[keep])
    return int(keep.sum()), float(mean), float(np.sqrt(real)), float(np.sort(m[keep])[0])
skill = truly(T)
if skill: print('\nTournament players with 25+ open turns: %d; mean %.2f given up a turn, true spread between them +-%.2f, so 1 in 100 truly gives up about %.1f; best seen %.1f (luck included)' % (skill[0], skill[1], skill[2], skill[1] - 2.33 * skill[2], skill[3]))

# ---- 2. the two models, held out ----
def sub(sel): return M.Data([rows[i] for i in np.flatnonzero(sel)])
human_all = M.fit(sub(people)); M.STAKE = round(float(d.stake[people].mean()), 4)
keys = [match(r)[0] for r in rows]; part = np.array([int(k.split('-')[-1]) % 5 if k.startswith('sim') else -1 for k in keys])
def engines_without(name=None, fold_=None):
    """The engine model. Our engines, people following Stockvish through whole simulated matches, and the bots we didn't
    write (open sheets) taken together count the same. Leaves out one engine or bot, or the simulated matches of one fold."""
    lots = [kind == e for e in ENGINES if e != name] + [(kind == 'follower') & (part != fold_)]
    others = [(kind == 'outside') & (bot == b) for b in outside if b != name and ((kind == 'outside') & (bot == b)).any()]
    lots = [(l, 300) for l in lots] + [(l, 300 / len(others)) for l in others]
    i = np.concatenate([np.flatnonzero(l) for l, _ in lots]); w = np.concatenate([np.full(l.sum(), n / max(l.sum(), 1)) for l, n in lots])
    return M.fit(M.Data([rows[x] for x in i]), weight=w)
engine_all = engines_without()
print(f"\n{'what a play is weighed by':28}{'people':>9}{'engines':>9}")
for n, a, b in zip(M.FEATURES, human_all, engine_all): print(f'{n:28}{a:9.2f}{b:9.2f}')
bits = np.zeros(len(rows)); mean = bits.copy(); var = bits.copy()
def judge(sel, hw, ew, X=None):
    if sel.any(): bits[sel], mean[sel], var[sel] = M.evidence(sub(sel), hw, ew)
for k in range(5): judge(people & (fold == k), M.fit(sub(people & (fold != k))), engine_all)
for e in ENGINES: judge(kind == e, human_all, engines_without(e))
for b in outside: judge((kind == 'outside') & (bot == b), human_all, engines_without(b))
for k in range(5): judge(np.isin(kind, ['follower', 'half follower', 'simulated person']) & (part == k), human_all, engines_without(fold_=k))
judge(np.isin(kind, ['otherbot', 'unknown', 'closed, person', 'closed, bot']), human_all, engine_all)
print('\nIs the human model at home here? Its chance for the play made, against an even guess (bits a turn):')
lp = np.log2(np.maximum(d.sum(np.exp(d.X[:, 0]) * d.y), 1e-9) * np.bincount(d.of)); date = of('date', '')
for name, s in [('M-C', T & (reg == 'regmc')), ('M-D to 16 December', T & (reg == 'regmd') & (date < '2026-12-20')), ('M-D 23 December (after its training)', T & (date >= '2026-12-20')), ('ladder', kind == 'top ladder'), ('engines', E)]:
    if s.sum() > 40: print(f'  {name:38}{lp[s].mean():6.2f} +-{2 * boot(lp[s], units[s]):.2f}  ({s.sum()} turns)')

# ---- 3. a match; then several matches of one person ----
def add(keys, sel=None, least=5, b=None):
    """Sums by key: excess evidence, variance, turns."""
    g = collections.defaultdict(list)
    for i, k in enumerate(keys):
        if sel is None or sel[i]: g[k].append(i)
    b = bits if b is None else b
    return {k: (float((b[ii] - mean[ii]).sum()), float(var[ii].sum()), len(ii)) for k, ii in ((k, np.array(v)) for k, v in g.items()) if len(ii) >= least}
match_keys = [(k,) + match(r) for k, r in zip(kind, rows)]
by_match = add(match_keys); by_person = add([(k, p) for k, p in zip(kind, person)])
def table(x, k): return np.array([v for key, v in x.items() if key[0] == k]).reshape(-1, 3)
keys_p = [k for k in by_person if k[0] in ('tournament', 'top ladder')]; hp = np.array([by_person[k] for k in keys_p]); fp = np.array([sum(map(ord, k[1])) % 5 for k in keys_p])
phi, tau = M.spread(*hp.T)
tuned = {k: M.spread(*hp[fp != k].T) for k in range(5)}
def z(t, pt=None): p, s = pt or (phi, tau); t = np.asarray(t).reshape(-1, 3); return t[:, 0] / np.sqrt(p * t[:, 1] + (s * t[:, 2]) ** 2)
def held(x, keys): return np.array([z(x[k], tuned[sum(map(ord, find(k[-1]))) % 5])[0] for k in keys])
zp = held(by_person, keys_p)
print(f'\nHow people differ from the human model: luck x{phi:.2f}, style +-{tau:.3f} bits a turn ({len(hp)} people)')
def odds(q, level):
    """Share over a level, with a 95% interval (Wilson)."""
    n, p = len(q), (q > level).mean(); w = 1.96; c = (p + w * w / 2 / n) / (1 + w * w / n); h = w * np.sqrt(p * (1 - p) / n + w * w / 4 / n / n) / (1 + w * w / n)
    return f'{100 * p:5.1f}% ({100 * max(0, c - h):.1f}-{100 * (c + h):.1f})'
print(f"\nFalse alarms, thresholds made without the person{'':8}{'n':>5}{'z mean':>8}{'z sd':>6}{'over 1.64 (should be 5%)':>28}{'over 2.33 (1%)':>22}")
def alarms(name, q):
    if len(q) > 9: print(f'  {name:46}{len(q):6}{q.mean():8.2f}{q.std():6.2f}{odds(q, 1.64):>28}{odds(q, 2.33):>22}')
alarms('people, all their games', zp)
turns_p = hp[:, 2]
alarms('  with 30 turns or more', zp[turns_p >= 30]); alarms('  with 60 turns or more', zp[turns_p >= 60])
hm_keys = [k for k in by_match if k[0] in ('tournament', 'top ladder')]; alarms('single matches', held(by_match, hm_keys))
lead = {k: [won[i], place[i], reg[i]] for i, k in enumerate(match_keys)}; wins = collections.defaultdict(list)
for i, k in enumerate(match_keys): wins[k].append(won[i])
alarms('  matches mostly won', held(by_match, [k for k in hm_keys if np.mean(wins[k]) > .5])); alarms('  matches mostly lost', held(by_match, [k for k in hm_keys if np.mean(wins[k]) <= .5]))
alarms('  finished in the top 16', held(by_match, [k for k in hm_keys if lead[k][1] <= 16]))
for g in ('regmc', 'regmd'): alarms('  ' + g, held(by_match, [k for k in hm_keys if lead[k][2] == g]))
alarms('  top ladder', held(by_match, [k for k in hm_keys if k[0] == 'top ladder']))
for name, t in (('closed sheets, all their games', by_person), ('closed sheets, single games', by_match)):
    t = table(t, 'closed, person')
    if len(t) > 9: alarms(name, z(t)); print(f'{"":48} excess a turn {t[:, 0].sum() / t[:, 2].sum():.3f}')
print('  highest:', np.round(np.sort(zp)[::-1][:8], 2))

rng = np.random.default_rng(2)
def caught(t, n, level=2.33): return 100 * float((z(t[rng.integers(0, len(t), (20000, n))].sum(1)) > level).mean())
COUNTS = (1, 2, 3, 5, 8, 12, 20); tables = {k: table(by_match, k) for k in ENGINES + ['otherbot']}
print(f"\n{'Noticed at 2.33, by matches':34}{'matches':>8}{'excess a turn':>15}" + ''.join(f'{n:>6}' for n in COUNTS))
def power(name, t):
    if len(t) < 4: return None
    by = [[n, round(caught(t, n))] for n in COUNTS]
    print(f'{name:34}{len(t):8}{t[:, 0].sum() / t[:, 2].sum():15.3f}' + ''.join(f'{p:5}%' for _, p in by)); return by
for k, t in tables.items(): power(k, t)
def of_bot(b, bb=None): return np.array(list(add(match_keys, bot == b, b=bb).values())).reshape(-1, 3)
for k in ('follower', 'half follower', 'simulated person'): power(k, table(by_match, k))
for b in outside: power(f'outside bot {letter[b]}', of_bot(b))

# ---- 4. a person who follows an engine's advice on some of the turns ----
# When they ask goes by what the advice itself says (its own look, its own seed), never by the judge's values.
follow = table(by_match, 'follower'); level = {'Follows Stockvish every turn': follow}
advice = {}
for f in sorted(glob.glob('cache/fairplay/advice-1500-*.jsonl')):
    for l in open(f):
        if l.strip() and l.endswith('\n'): x = json.loads(l); advice[x['g'], x['t'], x['s']] = x
has = T & np.array([(r['g'], r['t'], r['s']) in advice for r in rows]); told = np.full(len(rows), -1); slip = np.zeros(len(rows)); hard = slip.copy(); close = slip.copy(); gain = slip.copy()
filled = lambda v: np.where(np.array(v) >= 0, v, min([x for x in v if x >= 0], default=0)) / 100
for i in np.flatnonzero(has):
    r = rows[i]; x = advice[r['g'], r['t'], r['s']]; told[i] = x['y']; v = filled(x['v']); j = filled(r['v']); h = np.array(r['h'], float); y = r['y'][0]
    slip[i] = v.max() - v[y]; hard[i] = (h * (v.max() - v)).sum() / max(h.sum(), 1); close[i] = abs(v.max() - 50); gain[i] = j[told[i]] - j[y]
if has.sum() > 500:
    dd = sub(has); dd.y[:] = False; dd.y[dd.start + told[has]] = True
    ab = np.zeros(len(rows)); idx = np.flatnonzero(has); fo = fold[has]
    for k in range(5): ab[idx[fo == k]] = M.evidence(dd, M.fit(sub(people & (fold != k))), engine_all)[0][fo == k]
    sat = np.array([f"{r['g']} {r['s']}" for r in rows]); own = told == np.array([r['y'][0] for r in rows]); seats = len(set(sat[idx]))
    def biggest(n):
        m = np.zeros(len(rows), bool)
        for g in set(sat[idx]): ii = idx[sat[idx] == g]; m[ii[np.argsort(-slip[ii])][:n]] = True
        return m & (slip > 0)
    chance = rng.random(len(rows)); q = lambda share: has & (hard >= np.quantile(hard[idx], 1 - share))
    print(f"\nThe advice is what the player did anyway in {100 * own[idx].mean():.0f}% of {len(idx)} turns ({seats} times a player in a game); it is the judge's first choice in {100 * np.mean([rows[i]['v'][told[i]] == max(rows[i]['v']) for i in idx]):.0f}%")
    print(f"{'who asks when':34}{'follows':>8}{'changes':>9}{'points gained a game':>22}" + ''.join(f'{n:>6}' for n in COUNTS))
    for name, use in (('no help', has & False), ('every turn', has), ('half the turns, any', has & (chance < .5)), ('a quarter of the turns, any', has & (chance < .25)), ('the hardest half', q(.5)), ('the hardest quarter', q(.25)), ('the hardest tenth', q(.1)), ('while the game is close (35-65%)', has & (close <= 15)),
                      *[(f'only to stop slips of {k}+ points', has & (slip >= k)) for k in (5, 10, 15, 25)], ('the biggest slip of each game', biggest(1)), ('the two biggest of each game', biggest(2))):
        t = level[name] = table(add(match_keys, has, b=np.where(use, ab, bits)), 'tournament')
        print(f'  {name:32}{100 * use[idx].mean():7.0f}%{100 * (use & ~own)[idx].mean():8.0f}%{gain[use].sum() / seats:22.1f}' + ''.join(f'{caught(t, n):5.0f}%' for n in COUNTS))
helped = [{'name': n, 'by': [[k, round(caught(level[w], k))] for k in COUNTS]} for w, n in (('Follows Stockvish every turn',) * 2, ('half the turns, any', '... on half the turns'), ('the hardest quarter', '... on the hardest quarter'), ('only to stop slips of 15+ points', '... only to stop big slips')) if w in level]

fa = float((zp > 2.33).mean()); right = lambda c: 100 * .01 * c / (.01 * c + .99 * max(fa, .01))
print('\nIf 1 player in 100 has help, a flag at 2.33 is right this often:')
print('  following Stockvish every turn: ' + ', '.join(f'{right(caught(follow, n) / 100):.0f}% after {n}' for n in (1, 2, 3, 5)))
for n in (5, 12, 20): c = np.mean([caught(t, n) for k, t in tables.items() if k in ENGINES]) / 100; print(f'  after {n} matches: {right(c):.0f}%')

# ---- 5. the file the app reads ----
if '--write' in sys.argv:
    def group(key, name, sel, engine=False):
        s = sel & ~np.isnan(V)
        return {'key': key, 'name': name, 'turns': int(s.sum()), 'givenUp': round(V[s].mean(), 2), 'error': round(2 * boot(V[s], units[s]), 2), 'picks': round(100 * top1[s].mean(), 1), 'top3': round(100 * top3[s].mean(), 1), 'blunders': round(100 * (V[s] >= 15).mean(), 1), **({'engine': True} if engine else {})}
    def like(t):
        phi_, tau_ = M.spread(t[:, 0] - t[:, 0].sum() / t[:, 2].sum() * t[:, 2], t[:, 1], t[:, 2])
        return {'mean': round(float(t[:, 0].sum() / t[:, 2].sum()), 4), 'variance': round(float(t[:, 1].sum() / t[:, 2].sum()), 4), 'phi': round(float(phi_), 3), 'tau': round(float(tau_), 4)}
    off = (bits - mean)[people]; off = off - off.mean()  # a turn's own luck and its long upper tail, for simulating honest people (fairplay/src/looks.ts)
    NS = (1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 30); te = np.concatenate([tables[k] for k in ENGINES])
    out = {
        'made': datetime.date.today().isoformat(), 'formats': ['gen9championsvgc2026regmc', 'gen9championsvgc2026regmd'], 'features': M.FEATURES,
        'weights': {'people': [round(float(w), 4) for w in human_all], 'engines': [round(float(w), 4) for w in engine_all]},
        'people': {'phi': round(float(phi), 3), 'tau': round(float(tau), 4), 'turn_phi': round(float((off ** 2).mean() / var[people].mean()), 3), 'skew': round(float((off ** 3).mean() / (off ** 2).mean() ** 1.5), 2), 'count': len(hp), 'highest': [round(float(x), 2) for x in np.sort(zp)[::-1][:max(20, len(zp) // 10)]]},
        'help': M.HELP, 'stake': M.STAKE,
        'variance': round(float(hp[:, 1].sum() / hp[:, 2].sum()), 4),
        'engines': like(te), 'followers': like(follow),
        'caught': [[round(n * te[:, 2].mean(), 1), round(float(np.mean([caught(tables[k], n) for k in ENGINES])), 1)] for n in NS],
        'followed': [[round(n * follow[:, 2].mean(), 1), round(caught(follow, n), 1)] for n in NS], 'least': 90,
        'power': helped + [{'name': k.capitalize() + ' itself', 'by': [[n, round(caught(tables[k], n))] for n in COUNTS]} for k in ENGINES[:2]] + [{'name': 'Bots we didn’t write', 'by': [[n, round(float(np.mean([caught(of_bot(b), n) for b in outside if ((kind == 'outside') & (bot == b)).any() and len(of_bot(b)) > 3])))] for n in COUNTS]}],
        'groups': [group('top', 'Tournament players, finished in the top 16', T & (place <= 16)), group('all', 'Tournament players, all', T)] + ([group('ladder', 'Best rated on the best-of-three ladder', kind == 'top ladder')] if (kind == 'top ladder').sum() > 300 else [])
            + [group('follower', 'Following Stockvish every turn (simulated)', kind == 'follower', True), group('engines', 'Our engines on the ladder, all three', E, True)] + [group(k, 'Stockvish ' + k.capitalize(), kind == k, True) for k in ENGINES] + [group('outside', 'Bots we didn’t write, eight of them', kind == 'outside', True)],
        'text': json.load(open('scripts/fairplay/text.json')),
    }
    json.dump(out, open('src/engine/fairplay-model.json', 'w'), indent=1, ensure_ascii=False)
    print('\nwrote src/engine/fairplay-model.json')
