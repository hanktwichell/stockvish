#!/usr/bin/env python3
"""The strength of one version against another on the ladder, in Elo, with what they met accounted for.

  python3 tools/ladder_diff.py ladder/games.json [1.3,1.3.1,1.3.2] [all|bots|others]

A logistic fit of win or loss on the opponent's rating, the opponent itself (`opp`, the integrator's anonymous label of
the account), our team and style, the opponent's six and the version; `bots` and `others` take only the games against
accounts with Showdown's bot rank or without it (`oppBot`). All but the rating and the version as draws from a spread (ridge penalties), so a combination picked because it did well is pulled back.
Opponent ratings get their own slope: on our games it is about a third of Elo's.
"""
import json, collections, math, sys
import numpy as np
F = sys.argv[3] if len(sys.argv) > 3 else 'all'
V = (sys.argv[2] if len(sys.argv) > 2 else '1.3,1.3.1,1.3.2').split(',')
d=json.load(open(sys.argv[1]))
G=[g for g in d['games'] if g['version'] in V and g['result'] in('win','loss') and g.get('oppRating')
   and (F == 'all' or g.get('oppBot') is (F == 'bots'))]
six=collections.Counter(tuple(sorted(g['oppTeam'])) for g in G)
f={}
def ix(k): return f.setdefault(k,len(f))
rows=[]
for g in G:
    o=tuple(sorted(g['oppTeam']))
    r=[(ix('b'),1.0),(ix('rat'),(g['oppRating']-1600)/174),(ix('v'+g['version']),1.0),(ix(('c',g['team'],g['arm'])),1.0),(ix(('t',g['team'])),1.0)]
    if g.get('opp'): r.append((ix(('a',g['opp'])),1.0))
    if six[o]>=3: r.append((ix(('o',o)),1.0)); r.append((ix(('ot',o,g['team'])),1.0))
    rows.append((r,g['result']=='win'))
n=len(f); X=np.zeros((len(rows),n)); y=np.array([w for _,w in rows],float)
for i,(r,_) in enumerate(rows):
    for j,v in r: X[i,j]=v
pen=np.zeros(n)
for k,j in f.items():
    if isinstance(k,tuple): pen[j]=1/{'a':.5,'c':.2,'t':.25,'o':.5,'ot':.5}[k[0]]**2
    elif k[0]=='v': pen[j]=1e-4
    elif k=='b': pen[j]=1e-4
w=np.zeros(n)
for _ in range(30):
    p=1/(1+np.exp(-X@w)); H=(X*(p*(1-p))[:,None]).T@X+np.diag(pen); g=X.T@(y-p)-pen*w; s=np.linalg.solve(H,g); w+=s
    if abs(s).max()<1e-8: break
C=np.linalg.inv(H)
who=collections.Counter(g['opp'] for g in G if g.get('opp'))
if who: print(f"{len(G)} games, {len(who)} opponents; the five met most played {100*sum(c for _,c in who.most_common(5))/len(G):.0f}% of them")
print(f"a rating gap between opponents counts for {-w[f['rat']]:.2f} of Elo's")
for x, a in enumerate(V):
    for b in V[:x]:
        i, j = f['v' + a], f['v' + b]
        e = w[i] - w[j]
        se = math.sqrt(C[i, i] + C[j, j] - 2 * C[i, j])
        print(f'v{a} against v{b}: {174 * e:+.0f} Elo [{174 * (e - 1.96 * se):+.0f}, {174 * (e + 1.96 * se):+.0f}]')
