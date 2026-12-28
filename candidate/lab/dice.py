"""dice.py: draws the exploiter run's hidden settings again from its seed (needs the raw lines as S/copy.txt) and compares their unevenness with 3,000 other seeds."""
import numpy as np
np.seterr(over='ignore'); U=np.uint64
rot=lambda x,k:(x<<U(k))|(x>>U(64-k))
def seedst(z):
    s=[]
    for _ in range(4):
        z=z+U(0x9E3779B97F4A7C15); r=z; r=(r^(r>>U(30)))*U(0xBF58476D1CE4E5B9); r=(r^(r>>U(27)))*U(0x94D049BB133111EB); s.append(r^(r>>U(31)))
    return s
def nx(s):
    res=rot(s[1]*U(5),7)*U(9); t=s[1]<<U(17); s[2]=s[2]^s[0]; s[3]=s[3]^s[1]; s[1]=s[1]^s[2]; s[0]=s[0]^s[3]; s[2]=s[2]^t; s[3]=rot(s[3],45); return res
rnd=lambda s,n:((nx(s)>>U(32))*U(n))>>U(32)
def draw(seed,N=10000,T=5500):
    s=seedst(U(seed*1000003)+np.arange(N,dtype=U)); return [rnd(s,n).astype(int) for n in (T,T,2,4)]
import os; S=os.environ['S']
w=[l.split() for l in open(S+'/copy.txt')]; g=np.array([int(x[0]) for x in w]); v=np.array([int(x[1],16)>0 for x in w]); t=np.array([[0,50,75,100].index(int(x[2])) for x in w])
_,_,d,q=draw(7601); print('same draws as the run:', ((d==0)[g]==v).mean(), (q[g]==t).mean())
def chi(d,q): c=np.bincount(d*4+q,minlength=8); return c,((c-1250)**2/1250).sum(), ((np.bincount(q[d==0],minlength=4)-(d==0).sum()/4)**2/((d==0).sum()/4)).sum()
print('this run', chi(d,q))
X=np.array([chi(*draw(s)[2:])[1:] for s in range(1,3001)]); print('3000 other seeds: mean chi2 of 8 cells',X[:,0].mean(),'(7 expected); of the four with drawing',X[:,1].mean(),'(3 expected)','share at least as uneven', (X[:,0]>=chi(d,q)[1]).mean(), (X[:,1]>=chi(d,q)[2]).mean())
