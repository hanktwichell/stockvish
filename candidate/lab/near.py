"""near.py POOL DEV OTHER GAMES: do the teams of a match stand in the training pools (POOL/train_all.txt, lad.txt, own.txt), and is the score (GAMES/*.games) higher where they resemble a training team (five of six Pokemon alike)? OTHER: a second team list, only counted. Described only."""
import re,sys,glob
import numpy as np
def teams(f):
    r=[]
    for p in re.split(r'(?m)^(?==== )',open(f).read()):
        if not p.startswith('=== '): continue
        s=[]
        for b in re.split(r'\n\s*\n',p.split('\n',1)[1]):
            l=b.strip().split('\n')[0].split(' @ ')[0].strip()
            if not l: continue
            l=re.sub(r'\s*\((M|F)\)$','',l); m=re.search(r'\(([^()]+)\)$',l); s.append(re.sub('[^a-z0-9]','',(m[1] if m else l).lower()))
        r.append(tuple(sorted(s)))
    return r
P,D,F2,G=sys.argv[1:]; ps={x for n in ('train_all','lad','own') for x in teams(f'{P}/{n}.txt')}; fs=[frozenset(x) for x in ps]
ov=lambda d:[max(len(frozenset(x)&y) for y in fs) for x in d]
f2=teams(F2); o=ov(f2); print('final2',len(f2),'in pools',sum(x in ps for x in f2),'in dev',len(set(f2)&set(teams(D))),'5:',sum(x==5 for x in o),'4:',sum(x==4 for x in o),'<=3:',sum(x<=3 for x in o))
o=ov(teams(D)); L=[]
for f in glob.glob(G+'/*.games'):
    r=[l.split() for l in open(f)]; s={}
    for x in r: s.setdefault(x[1],[]).append(x)
    for v in s.values(): L.append((sum(float(x[5]) for x in v)/2, sum(o[int(t)]>=5 for t in v[0][3:5]), {tuple(sorted(x[3:5])) for x in v}, tuple(v[0][3:5])))
assert all(len(x[2])==1 for x in L); print(len(L),'pairs; team numbers', min(int(t) for x in L for t in x[3]), max(int(t) for x in L for t in x[3]))
for k in (0,1,2): v=np.array([x[0] for x in L if x[1]==k]); print(k,'teams near a training team (5 of 6 alike):',len(v),'pairs, %.2f ± %.2f'%(100*v.mean(),196*v.std(ddof=1)/len(v)**.5))
