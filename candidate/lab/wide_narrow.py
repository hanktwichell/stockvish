"""wide_narrow.py T23 V23 W23 S23: after one second of search, `a128` against `b64` directly (the files of `survive.py`; V23 is not read further than its length). Same squared errors, 2,000 redraws of the positions."""
import sys,random
T,V,W=({int(w[0]):w for w in (l.split() for l in open(f)) if len(w)==n} for f,n in zip(sys.argv[1:4],(9,11,6))); S={int(w[0]):w for w in (l.split() for l in open(sys.argv[4])) if len(w)==9}
rnd=random.Random(1)
def go(K,G,R,what):
    n=len(K); e={}
    for c,i in (('r8',2),('b64',3),('a128',4)):
        e[c]=[(float(W[k][i])-(float(G[k][3])+float(G[k][4]))/2/R)**2-sum(p*(1-p)/(R-1) for p in (float(G[k][3])/R,float(G[k][4])/R))/4 for k in K]
    e['mean of b64 and a128']=[((float(W[k][3])+float(W[k][4]))/2-(float(G[k][3])+float(G[k][4]))/2/R)**2-sum(p*(1-p)/(R-1) for p in (float(G[k][3])/R,float(G[k][4])/R))/4 for k in K]
    D=[[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]
    for a,b in (('a128','b64'),('mean of b64 and a128','a128')):
        z=sorted(sum(e[a][i] for i in d)/sum(e[b][i] for i in d)-1 for d in D); print(what,a,'against',b,f'{100*(sum(e[a])/sum(e[b])-1):+.0f}% [{100*z[50]:+.0f}, {100*z[1949]:+.0f}]')
K=sorted(set(T)&set(W)); go(K,T,4,'all'); go([k for k in K if int(T[k][2])<=1],T,4,'turn 1'); go([k for k in K if int(T[k][2])>1],T,4,'later'); go([k for k in K if k in S],S,2,'400 steps')
