"""Forecasts what a major will look like from the tournaments before it (docs/META.md).

A Pokémon's usage is first the weighted mean of its usage at earlier events: newer, larger, same regulation, same part of
the world count for more, majors more than online events. That mean is then moved, in log-odds, by
  - trend: how online usage has moved since the majors in the mean were played,
  - response: what won more than half its games at the last majors or online grows, what lost shrinks; the same for what
    was seen more often in the top cut than in the field.
"""
import datetime, math
import numpy as np

def day(d): return datetime.date.fromisoformat(d).toordinal()
def logit(p): return np.log(p / (1 - p))
def expit(x): return 1 / (1 + np.exp(-x))

# Set by fit.py on the 2025-26 Scarlet/Violet season, never on Champions.
PARAMS = {'major_days': 12.5, 'online_days': 20., 'online': .17, 'k': 240., 'region': 3., 'old': .0013, 'old_days': 60., 'prior': .05,
          'trend': .3, 'recent': 8., 'win': .2, 'owin': 0., 'cut': .1, 'sharp': 1.02}

class Book:
    """The events as counts: usage and results of every unit (a Pokémon, or a Pokémon with its Mega Stone)."""
    def __init__(self, majors, online, unit):
        self.unit, ids = unit, {}
        self.events = []
        for kind, list_ in (('major', majors), ('online', online)):
            for e in list_:
                rows, wins, games, cut = [], [], [], []
                rows_of = e['players'] if kind == 'major' else e['teams']
                for p in rows_of:
                    if not p['team']: continue
                    rows.append(sorted({ids.setdefault(u, len(ids)) for m in p['team'] for u in unit(m)}))
                    w, l, t = (list(p['rec']) + [0, 0, 0])[:3]
                    wins.append(w + t / 2); games.append(w + l + t); cut.append(p['place'] or 9999)
                if not rows: continue
                self.events.append({'id': e['id'], 'title': e['title'], 'kind': kind, 'date': e['date'], 'day': day(e['date']), 'reg': e['reg'], 'n': len(rows), 'rows': rows, 'wins': np.array(wins, float), 'games': np.array(games, float), 'place': np.array(cut), 'region': e.get('region')})
        self.names = [None] * len(ids)
        for k, i in ids.items(): self.names[i] = k
        N = len(ids)
        for e in self.events:
            r = np.concatenate([np.array(x, int) for x in e['rows']]); reps = np.array([len(x) for x in e['rows']])
            e['count'] = np.bincount(r, minlength=N).astype(float)
            w, g = np.repeat(e['wins'], reps), np.repeat(e['games'], reps)
            e['w'], e['g'] = np.bincount(r, w, minlength=N), np.bincount(r, g, minlength=N)
            top = np.repeat(e['place'] <= max(8, 0.1 * e['n']), reps)
            e['top'] = np.bincount(r, top, minlength=N)
            e['usage'] = e['count'] / e['n']
            e['slots'] = reps.mean()
        # Which units a regulation has at all, learned as events come (never from the one that's forecast)

REGION = {'Frankfurt': 'EU', 'Lille': 'EU', 'Gda': 'EU', 'Stuttgart': 'EU', 'Birmingham': 'EU', 'Europe': 'EU', 'Seville': 'EU', 'Prague': 'EU', 'Utrecht': 'EU', 'Turin': 'EU', 'Nice': 'EU',
          'Monterrey': 'LA', 'Belo': 'LA', 'Latin': 'LA', 'Mérida': 'LA', 'Santiago': 'LA', 'Curitiba': 'LA', 'Querétaro': 'LA', 'Campinas': 'LA', 'Recife': 'LA', 'Puebla': 'LA', 'Buenos': 'LA',
          'Brisbane': 'OC', 'Sydney': 'OC', 'Melbourne': 'OC'}
def region(title): return next((r for k, r in REGION.items() if k in title), 'NA')

def before(book, target):
    """What could be known: majors that began at least two days earlier (the same weekend isn't known), online events of earlier days."""
    return [e for e in book.events if e['day'] < target['day'] - (1 if e['kind'] == 'major' else 0) and target['day'] - e['day'] <= 150]

def forecast(book, target, P=PARAMS, parts=False):
    N = len(book.names); known = before(book, target); here = region(target['title'])
    num, den = np.zeros(N), 0.0
    M = [e for e in known if e['kind'] == 'major' and e['reg'] == target['reg']]; O = [e for e in known if e['kind'] == 'online' and e['reg'] == target['reg']]
    size = lambda e: e['n'] / (e['n'] + P['k'])
    wm = np.array([math.exp(-(target['day'] - e['day']) / P['major_days']) * size(e) * (P['region'] if region(e['title']) == here else 1) for e in M])
    wo = np.array([P['online'] * math.exp(-(target['day'] - e['day']) / P['online_days']) * size(e) for e in O])
    for w, l in ((wm, M), (wo, O)):
        for x, e in zip(w, l): num += x * e['usage']; den += x
    for e in known:
        if e['reg'] == target['reg']: continue
        x = P['old'] * math.exp(-(target['day'] - e['day']) / P['old_days']) * size(e) * (1 if e['kind'] == 'major' else P['online']); num += x * e['usage']; den += x
    mean = num / den if den else np.zeros(N)
    seen = sum(e['n'] for e in M) + sum(e['n'] for e in O)
    base = (mean * 1000 + P['prior'] / 10) / 1001
    x = logit(np.clip(base, 1e-5, 1 - 1e-5)) * P['sharp']
    # Trend: online now against online around the days the mean is about.
    if O and sum(e['n'] for e in O) > 200:
        days = np.array([target['day'] - e['day'] for e in O], float); n = np.array([float(e['n']) for e in O]); C = np.array([e['count'] for e in O])
        now = n * 0 + np.exp(-days / P['recent'])
        then = np.zeros(len(O))
        for w, e in zip(wm, M): then += w * np.exp(-np.abs(days - (target['day'] - e['day'])) / 7)
        for w, e in zip(wo, O): then += w * np.exp(-np.abs(days - (target['day'] - e['day'])) / 7)
        now, then = now / now.max(), then / max(then.max(), 1e-12)
        A, a, B, b = now @ C, now @ n, then @ C, then @ n
        shift = logit((A + 60 * base) / (a + 60)) - logit((B + 60 * base) / (b + 60)); x = x + P['trend'] * np.clip(shift, -1.5, 1.5)
    # Response: results at the majors and online, shrunk towards even where little was played.
    for key, w, l in (('win', wm, M), ('owin', wo, O)):
        if not l: continue
        w = w / w.max(); W, G = sum(a * e['w'] for a, e in zip(w, l)), sum(a * e['g'] for a, e in zip(w, l)); even = W.sum() / G.sum()
        x = x + P[key] * 10 * (W - even * G) / (G + 300)
    if M:
        w = wm / wm.max(); T, C = sum(a * e['top'] for a, e in zip(w, M)), sum(a * e['count'] for a, e in zip(w, M)); q = T.sum() / C.sum()
        x = x + P['cut'] * np.log((T + 5) / (q * C + 5))
    # Nobody has brought it yet, as far as could be known.
    x[~np.any([e['count'] > 0 for e in known], axis=0)] = -np.inf
    slots = np.mean([e['slots'] for e in (M or O or known)[-5:]])
    for _ in range(6): x = x + 0.8 * math.log(slots / expit(x).sum())  # everybody brings six
    return expit(x)

def overlap(p, q):
    """The share of the field's places that were forecast right: 1 would be every Pokémon at exactly its share."""
    return np.minimum(p / p.sum(), q / q.sum()).sum()

def scores(p, e, last=None):
    q = e['usage']; both = (p >= .03) | (q >= .03); top = np.argsort(-q)
    s = {'overlap': overlap(p, q), 'mae': np.abs(p - q)[both].mean() * 100, 'top10': len(set(top[:10]) & set(np.argsort(-p)[:10])) / 10, 'top20': len(set(top[:20]) & set(np.argsort(-p)[:20])) / 20,
         'corr': np.corrcoef(p[both], q[both])[0, 1]}
    c = np.clip(p, 1e-4, 1 - 1e-4)
    s['loss'] = -(q * np.log(c) + (1 - q) * np.log(1 - c)).sum()
    if last is not None:  # changes of three points or more since the last major: was the direction right?
        moved = np.abs(q - last) >= .03
        s['moves'] = int(moved.sum()); s['right'] = int((np.sign(p - last) == np.sign(q - last))[moved].sum())
    return s

def ceiling(e, rng, k=20):
    """How well anyone could do: the overlap between this field and another drawn from the same players' habits (two halves, scaled to full size)."""
    n = e['n']; out = []
    N = len(e['usage'])
    for _ in range(k):
        a = rng.multinomial(int(e['count'].sum()), e['usage'] / e['usage'].sum()); out.append(overlap(a.astype(float), e['usage']))
    return float(np.mean(out))

species_unit = lambda m: [m['s']]
