#!/usr/bin/env python3
"""Greedy against cautious for every team, over all six opponent styles (each counted equally), and against our ladder games.

    python3 scripts/team-styles/greedy_cautious.py
"""
import json,collections,numpy as np,glob,re,os,math
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(H));R=H+'/results/';W=json.load(open(ROOT+'/teambuilder/meta/ladder-field/weights.json'))['weights']
NAMES=json.load(open(H+'/names.json'));nm=NAMES.get
D=collections.defaultdict(dict)
for f in glob.glob(R+'*.tsv'):
    opp=os.path.basename(f)[:-4].split('-')[2:] or ['greedy']
    for x in open(f):
        s,l,t,v=x.rstrip('\n').split('\t');g=[{'W':1,'L':0,'T':.5}[c] for c in v]
        D[t,s,opp[0]].setdefault(l,[]).extend((g[i]+g[i+1])/2 for i in range(0,len(g)-1,2))
def mean(c):
    tot=sum(W[l] for l in c);p=[x-np.mean(v) for v in c.values() if len(v)>1 for x in v];dof=sum(len(v)-1 for v in c.values() if len(v)>1);var=sum(x*x for x in p)/dof
    return 100*sum(W[l]*np.mean(v) for l,v in c.items())/tot,100*(sum((W[l]/tot)**2*var/len(v) for l,v in c.items()))**.5
O=['greedy','lookahead','minimax','aggressive','cautious','erratic'];teams=sorted({k[0] for k in D});rows=[]
for t in teams:
    G=[mean(D[t,'greedy',o]) for o in O];C=[mean(D[t,'cautious',o]) for o in O];dif=[]
    for o in O:
        a,b=D[t,'cautious',o],D[t,'greedy',o];dif.append(mean({l:[x-y for x,y in zip(a[l],b[l])] for l in a if l in b}))
    A=lambda z:(np.mean([x[0] for x in z]),1.96*math.sqrt(sum(x[1]**2 for x in z))/len(z))
    rows.append((nm(t),t,A(G),A(C),A(dif),[round(x[0]) for x in G],[round(x[0]) for x in C]))
rows.sort(key=lambda r:-max(r[2][0],r[3][0]))
for r in rows: print(r[0][:48].ljust(48),'greedy %.1f±%.1f cautious %.1f±%.1f  c-g %+.1f±%.1f'%(*r[2],*r[3],*r[4]),r[5],r[6])
for i,n in ((5,'greedy'),(6,'cautious')): print(n,'by opponent',dict(zip(O,np.mean([r[i] for r in rows],0).round(1))))
print('avg greedy %.1f cautious %.1f'%(np.mean([r[2][0] for r in rows]),np.mean([r[3][0] for r in rows])))
print('\n== against the ladder (Dragonite v1.5)')
g=[x for x in json.load(open(ROOT+'/ladder/games.json'))['games'] if str(x['version'])=='1.5' and x.get('oppRating')]
def perf(r):
    lo,hi=800,3000;w=sum(x['result']=='win' for x in r)
    for _ in range(50):
        m=(lo+hi)/2;s=sum(1/(1+10**((x['oppRating']-m)/400)) for x in r);lo,hi=(m,hi) if s<w else (lo,m)
    i=sum((lambda p:p*(1-p))(1/(1+10**((x['oppRating']-m)/400))) for x in r)*(math.log(10)/400)**2
    return m,1/i**.5
fix=lambda s:s.replace('Recommended S','Team S').strip()
L=collections.defaultdict(list)
for x in g: L[fix(x['team']),x.get('arm')].append(x);L[fix(x['team']),None].append(x)
xs=[];dn=[]
for r in rows:
    n=fix(r[0])
    if (n,None) not in L: print('no ladder games:',n);continue
    p,e=perf(L[n,None]);xs.append((r[2][0]/2+r[3][0]/2,p,e))
    a,b=L.get((n,'cautious'),[]),L.get((n,'greedy'),[])
    if len(a)>5 and len(b)>5:
        c,d=perf(a),perf(b);dn.append((c[0]-d[0],c[1]**2+d[1]**2))
a=np.array(xs);print('teams',len(a),'correlation of team strength %.2f'%np.corrcoef(a[:,0],a[:,1])[0,1])
w=sum(1/v for _,v in dn);print('ladder cautious minus greedy, same team: %+.0f ± %.0f Elo'%(sum(d/v for d,v in dn)/w,1.96/w**.5))
m=np.mean([r[4][0] for r in rows]);se=(sum((r[4][1]/1.96)**2 for r in rows))**.5/len(rows)
print('simulated, same: %+.1f ± %.1f points, about %+.0f Elo'%(m,1.96*se,400*math.log10((.538+m/100)/(1-.538-m/100)*(.462/.538))))
