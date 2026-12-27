"""What the app's Meta tab shows, into cache/meta/publish.json; scripts/build-meta.ts makes src/data/meta from it.

The forecast for the next majors, the ranges the blind test says to put on it, teams to bring, the field as real teams,
and what happened at every Champions major so far. `python3 publish.py "Atlanta" 2027-01-15 M-D`"""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '4'
import collections, json, multiprocessing, sys
import blind, data, victoryroad
from blind import *

title, date, reg = (sys.argv[1:] + ['Atlanta', '2027-01-15', 'M-D'][len(sys.argv) - 1:])[:3]
M, O = data.majors(False), data.online(False); out = {}
# After the blind test: a plain "Floette" that holds a Floettite is the Eternal Flower one.
for e in M + O:
    for x in (e['players'] if isinstance(e['players'], list) else e['teams']):
        for m in x['team'] or []:
            if m['s'] == 'floette' and m['mega'] is not None: m['s'] = 'floette-eternal'
S, G = Book(M, O, species_unit), Book(M, O, mega_unit)
for b, l in zip(S.events, M + O): b['teams'] = [x['team'] for x in (l['players'] if b['kind'] == 'major' else l['teams']) if x['team']]
TAG = {id(x['team']): (e['title'], e['date'], x['place']) for e in M + O for x in (e['players'] if isinstance(e['players'], list) else e['teams']) if x['team']}
def tag(team): return dict(zip(('event', 'date', 'place'), TAG[id(team)]))
t = {'id': 'next', 'title': title, 'day': day(date), 'date': date, 'reg': reg}

# How far off the blind forecasts were, by usage: at the first major of a regulation, and later on.
test = json.loads((HERE / 'results/champions.json').read_text())
def off(first):
    r = [(p, logit(np.clip(q, .002, .99)) - logit(p)) for e in test['events'] if e['first'] == first for p, q, _ in e['usage'].values() if p >= .01]
    p, d = np.array(r).T; return [float(np.quantile(np.abs(d[(p >= a) & (p < b)]), .8)) for a, b in ((.01, .06), (.06, .15), (.15, 1))]
first = not any(e['reg'] == reg for e in M); width = off(first); print('80% within, log-odds:', first, width, 'later:', off(not first))
def span(p): w = np.interp(p, [.03, .1, .25], width); return [float(expit(logit(p) - w)), float(expit(logit(p) + w))]

# The forecast counts the Victory Road teams as victoryroad.DEFAULT says; everything else here counts every event as it was.
def ahead(book, unit):
    b = Book(M, victoryroad.weighted(O, *victoryroad.DEFAULT), unit); q = dict(zip(b.names, forecast(b, t))); return np.array([q.get(n, 0.) for n in book.names])
p, pm = ahead(S, species_unit), ahead(G, mega_unit); known = [e for e in S.events if e['reg'] == reg and e['kind'] == 'online' and e['day'] < t['day']]
newest = max(e['day'] for e in known); share = lambda a, b: (lambda l: sum(e['count'] for e in l) / max(1, sum(e['n'] for e in l)))([e for e in known if a <= newest - e['day'] < b])
now, was = share(0, 8), share(8, 16); lastm = max((e for e in S.events if e['kind'] == 'major'), key=lambda e: e['day'])
# The Victory Road challenges among them (scripts/fetch-vr.py), and all the others, for the reader to compare.
vr = [e for e in known if victoryroad.ours(e)]; late = Book(M, [victoryroad.day2(e) for e in O if victoryroad.ours(e) and e['reg'] == reg], species_unit); use = lambda l: sum(e['count'] for e in l) / max(1, sum(e['n'] for e in l))
vrs, rest = use(vr), use([e for e in known if not victoryroad.ours(e)])
late.events = [e for e in late.events if e['kind'] == 'online']; two = dict(zip(late.names, use(late.events))) if vr else {}
teams, X, w = field(S, t, p); model = Matchup(M, {'date': date, 'reg': reg}, full, online=victoryroad.results(O, victoryroad.DEFAULT[1]))
F = np.array([model.vector(x) for x in teams]); V = np.concatenate([model.against(F[i:i + 500], F, w) for i in range(0, len(F), 500)])
rate = lambda i: float((w * X[:, i]) @ V / (w @ X[:, i])) if (w @ X[:, i]) > 1e-6 else None
out['next'] = {'title': title, 'date': date, 'reg': reg, 'made': data.datetime.date.today().isoformat(), 'events': len(known), 'teams': sum(e['n'] for e in known), 'latest': max(e['date'] for e in known), 'last': lastm['title'], 'first': first,
               'vr': [{'title': e['title'], 'date': e['date'], 'teams': int(e['n']), 'day2': next(int(x['n']) for x in late.events if x['id'] == e['id'])} for e in sorted(vr, key=lambda e: e['day'])],
               'usage': [{'id': S.names[i], 'p': float(p[i]), 'range': span(p[i]), 'now': float(now[i]), 'before': float(was[i]), 'major': float(lastm['usage'][i]), **({'vr': float(vrs[i]), 'day2': float(two.get(S.names[i], 0)), 'rest': float(rest[i])} if vr else {}), 'rate': rate(i)} for i in np.argsort(-p)[:60]],
               'megas': [{'id': G.names[i], 'p': float(pm[i]), 'range': span(pm[i])} for i in np.argsort(-pm)[:20]]}
def together(p, X, w, book=S):
    Q = pairs(X, w); u = np.triu_indices(len(p), 1); o = np.argsort(-Q[u])[:300]
    return sorted(({'ids': [book.names[u[0][k]], book.names[u[1][k]]], 'p': float(Q[u][k]), 'lift': float(Q[u][k] / (p[u[0][k]] * p[u[1][k]]))} for k in o[:40]), key=lambda x: -x['p'])[:20]
out['next']['pairs'] = together(p, X, w)

# Builds: the same Pokémon with different items, rated on real teams against the forecast field, its teammates being equal.
def worths(p, teams, w, model, names):
    builds = {}
    for i in np.argsort(-p)[:40]:
        s = names[i]; c = collections.Counter()
        for x, z in zip(teams, w):
            for m in x:
                if m['s'] == s: c[m['item']] += z
        tot = sum(c.values()); b = {k: (v / tot, float(model.beta[model.ids[f'{s}@{k}']]) if f'{s}@{k}' in model.ids else 0.) for k, v in c.items()}; mean = sum(a * z for a, z in b.values())
        builds[s] = [{'item': k, 'share': a, 'worth': (z - mean) * 25} for k, (a, z) in sorted(b.items(), key=lambda x: -x[1][0])[:5]]  # points of win rate
    return builds
builds = worths(p, teams, w, model, S.names)
out['next']['builds'] = builds

# Teams to bring: the best rated, each a different team (at most four Pokémon shared), built the best-rated way it was played.
def best(V, teams, online=O):
    won = collections.defaultdict(lambda: [0, 0, 0]); picks = []
    for e in online + M:
        if e['reg'] != reg: continue
        for x in (e['players'] if 'rounds' in (e['players'][0] if isinstance(e['players'], list) else {}) else e['teams']):
            if x['team']: a = won[sixes(x['team'])]; a[0] += 1; a[1] += x['rec'][0] + x['rec'][2] / 2; a[2] += sum(x['rec'])
    near = lambda s: [sum(z) for z in zip(*[v for k, v in won.items() if len(k & s) >= 5])]
    for i in np.argsort(-V, kind='stable'):
        s = sixes(teams[i])
        # Played by more than one, or by one who did well with it at length; and different from the ones above it.
        if won[s][0] < 2 or any(len(s & sixes(teams[k])) >= 5 for k in picks): continue
        picks.append(i)
        if len(picks) == 12: break
    return [{'n': f"{id(teams[i])}/{won[sixes(teams[i])]}", 'team': teams[i], **tag(teams[i]), 'rate': float(V[i]), 'played': won[sixes(teams[i])], 'near': near(sixes(teams[i]))} for i in picks]
out['next']['bring'] = best(V, teams)

# The field in teams to test against: each next team is the one that brings the usage so far closest to the forecast.
def draw(X, w, p, teams, n=96, V=None):
    use = np.flatnonzero(p > .003); Y = X[:, use]; sofar = np.zeros(len(use)); taken, seen = [], set(); lw = np.log(w / w.max() + 1e-9)
    for k in range(n):
        d = ((sofar + Y - (k + 1) * p[use]) ** 2 / (p[use] + .02)).sum(1) - .35 * lw
        for i in np.argsort(d):
            if sixes(teams[i]) not in seen: break
        taken.append(int(i)); seen.add(sixes(teams[i])); sofar += Y[i]
    q = sofar / n; print('drawn', n, 'teams: slots right', round(float(overlap(q, p[use])), 3)); return taken

# The same forecast, pairs, teams, items and test field with the Victory Road teams counted otherwise, and how each way would have done at the Reg M-C majors.
def view(setting):
    o = victoryroad.weighted(O, *setting); s, g = Book(M, o, species_unit), Book(M, o, mega_unit)
    top = lambda b, k: (lambda q: [{'id': b.names[i], 'p': float(q[i]), 'range': span(q[i])} for i in np.argsort(-q)[:k]])(forecast(b, t))
    # The teams played so far (without Victory Road's where it is left out), rated by their results against this setting's field.
    out_ = not setting[1]; real = [e for e in O if not (out_ and victoryroad.ours(e))]; b = S
    if out_:
        b = Book(M, real, species_unit)
        for x, l in zip(b.events, M + real): x['teams'] = [y['team'] for y in (l['players'] if x['kind'] == 'major' else l['teams']) if y['team']]
    q = dict(zip(s.names, forecast(s, t))); q = np.array([q.get(k, 0.) for k in b.names]); teams, X, z = field(b, t, q)
    m = Matchup(M, {'date': date, 'reg': reg}, full, online=victoryroad.results(O, setting[1])); F = np.array([m.vector(x) for x in teams])
    v = np.concatenate([m.against(F[i:i + 500], F, z) for i in range(0, len(F), 500)])
    return {'teams': setting[0], 'weight': setting[1], 'usage': top(s, 48), 'megas': top(g, 10), 'pairs': together(q, X, z, b)[:8], 'bring': best(v, teams, real), 'builds': worths(q, teams, z, m, b.names), 'field': [{'team': teams[i], **tag(teams[i])} for i in draw(X, z, q, teams)]}
if vr:
    past = {(x['teams'], x['weight']): x for x in json.loads((HERE / 'results/victoryroad.json').read_text())}
    with multiprocessing.get_context('fork').Pool(2, maxtasksperchild=1) as pool: views = pool.map(view, victoryroad.SETTINGS, chunksize=1)
    out['next']['setting'] = dict(zip(('teams', 'weight'), victoryroad.DEFAULT))
    out['next']['views'] = [{**v, **{k: past[v['teams'], v['weight']][k] for k in ('right', 'better', 'of')}} for v in views]

out['field'] = {reg: [{'team': teams[i], **tag(teams[i]), 'weight': float(w[i])} for i in draw(X, w, p, teams)]}

# Every major so far
hist = []
for e, l in zip(S.events, M):
    if e['date'] < '2026-05-25': continue
    blindly = next((x for x in test['events'] if x['id'] == e['id']), None); P = [x for x in l['players'] if x['team']]; even = e['w'].sum() / e['g'].sum()
    cut = 32 if e['n'] >= 300 else 16; T = [x for x in P if x['place'] <= cut]; top = collections.Counter(u for x in T for u in sixes(x['team'])); g = G.events[S.events.index(e)]
    hist.append({'id': e['id'], 'title': e['title'], 'date': e['date'], 'reg': e['reg'], 'players': len(l['players']), 'cut': cut,
                 'usage': [[S.names[i], round(float(e['usage'][i]), 4), round(float(e['w'][i] / max(1, e['g'][i]) - even), 4), int(e['g'][i]), round(top[S.names[i]] / len(T), 4)] for i in np.argsort(-e['usage']) if e['usage'][i] >= .01],
                 'megas': [[G.names[i], round(float(g['usage'][i]), 4), round(float(g['w'][i] / max(1, g['g'][i]) - even), 4)] for i in np.argsort(-g['usage'])[:16]],
                 'foreseen': {k: v[0] for k, v in blindly['usage'].items()}, 'score': {'forecast': blindly['forecast']['overlap'], 'last': blindly['guess']['last major']['overlap'], 'three': blindly['guess']['last three']['overlap'], 'online': blindly['guess']['online']['overlap'], 'ceiling': blindly['ceiling'], 'right': blindly['forecast']['right'], 'moves': blindly['forecast']['moves'], 'fifths': blindly['teams']['fifths']},
                 'top': [{'place': x['place'], 'rec': x['rec'], 'team': x['team']} for x in P if x['place'] <= 8]})
out['history'] = hist; out['test'] = test['summary']; out['response'] = json.loads((data.CACHE / 'meta/response.json').read_text())
# Real top cuts to test against in the regulations that are over: the newest majors', best placings first.
for r, last, most in (('M-C', [e for e in M if e['reg'] == 'M-C'][-6:], 40), ('M-B', [e for e in M if e['reg'] == 'M-B'], 220)):
    out['field'][r] = [{'team': x['team'], 'event': e['title'], 'date': e['date'], 'place': x['place'], 'weight': 1.} for k in range(1, most + 1) for e in reversed(last) for x in e['players'] if x['place'] == k and x['team']]
(data.CACHE / 'meta/publish.json').write_text(json.dumps(out, ensure_ascii=False)); print(len(known), 'online events', len(teams), 'teams')
for x in out['next']['usage'][:24]: print(x['id'].ljust(20), f"{100 * x['p']:.1f}  {100 * x['range'][0]:.0f}-{100 * x['range'][1]:.0f}  week {100 * x['now']:.1f} before {100 * x['before']:.1f}  Las Vegas {100 * x['major']:.1f}  rated {100 * (x['rate'] or 0):.1f}", [(b['item'], round(b['share'], 2), round(b['worth'], 1)) for b in builds.get(x['id'], [])[:3]])
print([(x['id'], round(100 * x['p'], 1)) for x in out['next']['megas']])
for b in out['next']['bring']: print(f"{100 * b['rate']:.1f}", b['played'], b['near'], ' / '.join(f"{m['s']}@{m['item']}" for m in b['team']))
