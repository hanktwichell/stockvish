# regret.py FILE.. -- NAME..: adds up what `regret` printed: for each player the win chance given away a choice (points, 95% range over games), less the first player's, how often its choice was the long search's, ms
import sys, collections, numpy as np
k=sys.argv.index('--'); names=sys.argv[k+1:]; G=[]; D=[]
for f in sys.argv[1:k]:
    for l in open(f):
        x=l.split()
        if len(x)==3+3*len(names): G.append(f+x[0]); D.append([float(y) for y in x[3:]])
D=np.array(D).reshape(len(D),-1,3); ok=~np.isnan(D).any((1,2)); D=D[ok]; G=np.array(G)[ok]; _,g=np.unique(G,return_inverse=True); n=g.max()+1; c=np.bincount(g)
def r(x): m=x.mean(); s=np.bincount(g,x-m); return 100*m,196*(s**2).sum()**.5/len(x)   # choices of one game go together
print(len(D),'choices,',n,'games;',(~ok).sum(),'left out')
for i,a in enumerate(names): print('%-12s %.3f +- %.3f, less first %+.3f +- %.3f, as the long search %.1f%%, %.0f ms'%((a,)+r(D[:,i,0])+r(D[:,i,0]-D[:,0,0])+(100*(abs(D[:,i,0])<1e-9).mean(),D[:,i,2].mean())))
