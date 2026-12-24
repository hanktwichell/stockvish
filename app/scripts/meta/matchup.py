"""How much a team's six Pokémon say about who wins, learned from who beat whom at earlier majors (docs/META.md).

The log-odds that team A beats team B: what each Pokémon is worth on its own, what each does against each of the other
side's, and how good the two players have been. Online tournaments, where only each team's record is known, add to
what each Pokémon is worth on its own. Everything is held towards zero (ridge), so a Pokémon or a pairing nobody
played says nothing. Fitted by gradient descent with momentum; the numbers of KNOBS are set on Scarlet/Violet.
"""
import math
import numpy as np
from forecast import day, expit

KNOBS = {'days': 60., 'main': 20., 'cross': 150., 'player': 3., 'least': 12, 'other': .5, 'online': 1., 'online_days': 60.}
PAIRS = 80  # pairings are learned between the most played ones only

def full(m):
    """A Pokémon, also with its item (a Mega Stone is one) and with each of its moves."""
    return [m['s'], m['s'] + '@' + m['item']] + [m['s'] + '#' + x for x in m['moves']]
class Matchup:
    def __init__(self, majors, target, unit, K=KNOBS, steps=60, online=()):
        """Learns from the majors that began at least two days before the target; other regulations count for less."""
        self.unit = unit
        past = [e for e in majors if day(e['date']) < day(target['date']) - 1 and (e['reg'] == target['reg'] or K['other'] > 0)]
        count = {}
        near = [e for e in online if e['reg'] == target['reg'] and 0 < day(target['date']) - day(e['date']) <= 90] if K['online'] else []
        for e in past:
            for p in e['players']:
                if p['team']:
                    for u in {u for m in p['team'] for u in unit(m)}: count[u] = count.get(u, 0) + 1
        for e in near:
            for p in e['teams']:
                for u in {u for m in p['team'] for u in unit(m)}: count[u] = count.get(u, 0) + K['online']
        self.ids = {u: i for i, u in enumerate(u for u, c in sorted(count.items(), key=lambda x: ('@' in x[0] or '#' in x[0], -x[1], x[0])) if c >= K['least'])}
        n = len(self.ids); c = self.c = min(sum('@' not in u and '#' not in u for u in self.ids), PAIRS); who = {}; rows = []; A, B, y, w, pa, pb = [], [], [], [], [], []
        for e in past:
            f = math.exp(-(day(target['date']) - day(e['date'])) / K['days'] / (1 if e['reg'] == target['reg'] else 1)) * (1 if e['reg'] == target['reg'] else K['other'])
            at = {}
            for i, p in enumerate(e['players']):
                if p['team']: at[i] = len(rows); rows.append(self.vector(p['team']))
            for i, p in enumerate(e['players']):
                for j, r in p['rounds']:
                    if i < j and i in at and j in at and e['players'][j]['team']:
                        A.append(at[i]); B.append(at[j]); y.append(r); w.append(f)
                        pa.append(who.setdefault(p['who'], len(who))); pb.append(who.setdefault(e['players'][j]['who'], len(who)))
        self.beta, self.cross, self.skill, self.games = np.zeros(n), np.zeros((c, c)), {}, len(y)
        L = [(p, K['online'] * math.exp(-(day(target['date']) - day(e['date'])) / K['online_days'])) for e in near for p in e['teams'] if sum(p['rec']) >= 3]
        if not y and not L: return
        if not y: y, w, A, B, pa, pb, rows = [.5], [0.], [0], [0], [0], [0], [np.zeros(n, np.float32)]; who['-'] = 0
        XL = np.array([self.vector(p['team']) for p, _ in L], np.float32).reshape(-1, n); wl = np.array([f for _, f in L], np.float32)
        won, played = np.array([p['rec'][0] + p['rec'][2] / 2 for p, _ in L], np.float32), np.array([sum(p['rec']) for p, _ in L], np.float32)
        even = won.sum() / max(1, played.sum()) if L else .5; off = math.log(even / (1 - even)); XL = XL - ((wl * played) @ XL / max(1e-9, (wl * played).sum())) if L else XL
        X = np.array(rows, np.float32); XA, XB = X[A], X[B]; CA, CB, D = XA[:, :c], XB[:, :c], XA - XB; y, w = np.array(y, np.float32), np.array(w, np.float32); pa, pb = np.array(pa), np.array(pb)
        b, M, s = np.zeros(n, np.float32), np.zeros((c, c), np.float32), np.zeros(len(who), np.float32)
        vb, vM, vs = b * 0, M * 0, s * 0
        # Step sizes from how curved each part is: its data plus its ridge.
        play = np.bincount(pa, w, len(who)) + np.bincount(pb, w, len(who)); use = (w[:, None] * (XA + XB)).sum(0)
        pair = CA.T @ (w[:, None] * CB); pair = pair + pair.T
        hb, hM, hs = use * 1.5 + 1.5 * (wl * played) @ np.abs(XL) + K['main'], pair * 6 + K['cross'], play / 2 + K['player']
        for t in range(steps):
            z = D @ b + ((CA @ M) * CB).sum(1) + s[pa] - s[pb]
            r = w * (y - expit(z)); G = CA.T @ (r[:, None] * CB); G = G - G.T
            gb, gM, gs = D.T @ r + XL.T @ (wl * (won - played * expit(XL @ b + off))) - K['main'] * b, G - K['cross'] * M, np.bincount(pa, r, len(who)) - np.bincount(pb, r, len(who)) - K['player'] * s
            vb, vM, vs = .85 * vb + .35 * gb / hb, .85 * vM + .35 * gM / hM, .85 * vs + .35 * gs / hs
            b, M, s = b + vb, M + vM, (s + vs).astype(np.float32)
        self.beta, self.cross, self.skill = b, M, {k: float(s[i]) for k, i in who.items()}
        self.last = float(np.abs(gb).max())

    def vector(self, team):
        v = np.zeros(len(self.ids), np.float32)
        for m in team:
            for u in self.unit(m):
                if u in self.ids: v[self.ids[u]] = 1
        return v
    def against(self, X, F, share):
        """Each team's expected win rate against a field: teams F, each with its share of the field, the players equal."""
        Z = (X @ self.beta)[:, None] - (F @ self.beta)[None, :] + (X[:, :self.c] @ self.cross) @ F[:, :self.c].T
        return expit(Z) @ (share / share.sum())
