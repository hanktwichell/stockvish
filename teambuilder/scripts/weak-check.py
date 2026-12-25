#!/usr/bin/env python3
"""Do the weak and strong matchups on the page (ladder-board.mjs, foes) hold? For every team with 150 ladder games or
more: how much worse or better it does against each opposing Pokemon than our other teams do, in the first half of its
games and in the second half.   python3 scripts/weak-check.py ../ladder/games.json"""
import json,collections,math,sys
g=json.load(open(sys.argv[1]))['games']
E=lambda x:1/(1+10**((x['oppRating']-x['rating'])/400))
old={'1.0','1.1','1.2','1.3','pilots'}
G=sorted([x for x in g if x['version'] not in old and x['result'] in('win','loss') and x['rating'] is not None and x['oppRating'] is not None],key=lambda x:x['date'])
T=collections.defaultdict(list)
for x in G: T[x['team']].append(x)
half={}
for t,R in T.items():
    for i,x in enumerate(R): half[id(x)]=i*2>=len(R)
def table(keep,tau):
    r=lambda R:sum((x['result']=='win')-E(x) for x in R)/len(R)
    A=[x for x in G if keep(x)];tb=collections.defaultdict(list);al=collections.defaultdict(list)
    for x in A:
        for m in set(x['oppTeam']): tb[x['team'],m].append(x);al[m].append(x)
    B={t:r(R) for t in T if (R:=[x for x in T[t] if keep(x)])};b0=r(A);o={}
    for (t,m),a in tb.items():
        rest=[x for x in al[m] if x['team']!=t]
        if len(rest)<40 or len(a)<8: continue
        d=(r(a)-B[t])-(r(rest)-b0);v=.24/len(a)+.24/len(rest);o[t,m]=(d,v,d*tau**2/(tau**2+v),len(a))
    return o
big={t for t,R in T.items() if len(R)>=150}
f=table(lambda x:not half[id(x)],.1);s=table(lambda x:half[id(x)],.1)
K=[k for k in f if k in s and k[0] in big]
w=[1/(f[k][1]+s[k][1]) for k in K]
cov=sum(a*f[k][0]*s[k][0] for a,k in zip(w,K))/sum(w);print('pairs',len(K),'true sd of effects ~',round(math.copysign(abs(cov)**.5,cov)*100,1))
for lo,hi in((-1,-.08),(-.08,-.05),(-.05,-.02),(-.02,.02),(.02,.05),(.05,.08),(.08,1)):
    q=[k for k in K if lo<=f[k][2]<hi]
    if q:
        W=sum(1/s[k][1] for k in q);print(f"{100*lo:+.0f}..{100*hi:+.0f}: {len(q)} pairs, first half says {100*sum(f[k][2]/s[k][1] for k in q)/W:+.1f}, second half {100*sum(s[k][0]/s[k][1] for k in q)/W:+.1f} ± {100*W**-.5:.1f}")
