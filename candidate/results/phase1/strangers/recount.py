"""Own recount of a stage of track 1: recount_t1.py DIR STAGE RUNS GAMES FIRST. Counts files, doubles, gaps; pair of runs as unit; also a resampled interval and by machine."""
import sys, lzma, glob, random
from collections import defaultdict
d,s,R,G,F=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); NEW=sys.argv[6] if len(sys.argv)>6 else 'learn'; D={}   # NEW: 'seen' for the form of candidate/tracks/port
for a in('twin',NEW):
    D[a]={}; n=0; vals=defaultdict(int)
    for k in range(10):
        for l in lzma.open(f'{d}/{s}.{k}.{a}.txt.xz','rt'):
            v=l.split(); c=(int(v[0]),int(v[1])); n+=1
            if c in D[a]: sys.exit(f'double {a} {c}')
            D[a][c]=float(v[2]); vals[v[2]]+=1
    print(a,n,'lines; missing',sum((r,i) not in D[a] for r in range(R) for i in range(G)),'outcomes',dict(vals))
P=[sum(D[NEW][r,i]-D['twin'][r,i] for r in(2*p,2*p+1) for i in range(F,G))*100/(2*(G-F)) for p in range(R//2)]
n=len(P);m=sum(P)/n;se=(sum((x-m)**2 for x in P)/(n-1)/n)**.5
for a in D: print(a, 100*sum(D[a][r,i] for r in range(R) for i in range(F,G))/(R*(G-F)))
print(f'{NEW}-twin {m:+.3f} se {se:.3f} normal [{m-1.96*se:.3f}, {m+1.96*se:.3f}] units {n}')
random.seed(1); b=sorted(sum(random.choices(P,k=n))/n for _ in range(4000)); print('resampled',round(b[100],3),round(b[3899],3))
