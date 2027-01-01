# replies.py FILE.. -- NAME..: adds up what `replies` printed. What choices brought against people's real replies (the judge's win chance, points), less the first player's own choice, with 95% ranges over whole games; then ways to choose
# from the first player's figures alone: a draw by its shares, its best figure, the best of both halves of the judge (an upper end for what is to be had). Last: by the rating of the game.
import sys, numpy as np
k=sys.argv.index('--'); names=sys.argv[k+1:]; n=len(names); P=[]
for q,f in enumerate(sys.argv[1:k]):
    for l in open(f):
        x=l.split(); m=int(x[4])
        if len(x)!=6+n+m*(2*n+2): continue
        P.append((q*0+int(x[0]),int(x[1]),int(x[5]),[int(v) for v in x[6:6+n]],np.array(x[6+n:],float).reshape(m,2*n+2)))
seen=set(); g=np.unique([p[0] for p in P],return_inverse=True)[1]; rate=np.array([p[1] for p in P])
def r(x,w=None):
    x=np.array(x,float); w=np.ones(len(x),bool) if w is None else w; x=x[w]; m=x.mean(); return '%+.3f +- %.3f'%(100*m,196*(np.bincount(g[w],x-m)**2).sum()**.5/len(x))
v=lambda a,i:(a[i,-1]+a[i,-2])/8
own=np.array([p[2]>=0 for p in P]); D={}
print(len(P),'choices of',g.max()+1,'games; first player worth %.2f'%(100*np.mean([v(a,c[0]) for _,_,_,c,a in P])))
for j,s in enumerate(names):
    if j: D[s]=[v(a,c[j])-v(a,c[0]) for _,_,_,c,a in P]; print('%-16s %s, another choice %.1f%%'%(s,r(D[s]),100*np.mean([c[j]!=c[0] for _,_,_,c,a in P])))
D['person']=[v(a,o)-v(a,c[0]) if o>=0 else 0 for _,_,o,c,a in P]; print('%-16s %s'%('the person',r(D['person'],own)))
def way(name,f):
    d=[]
    for _,_,_,c,a in P: w=f(a,c); w=w/w.sum(); d.append((w*(a[:,-1]+a[:,-2])).sum()/8-v(a,c[0]))
    D[name]=d; print('%-16s %s'%(name,r(d)))
one=lambda i,m: np.eye(m)[i]
for t in (.05,.1,.2): way('draw over %.2f'%t,lambda a,c: np.where(a[:,0]>=t,a[:,0],0)+1e-9*one(c[0],len(a)))
way('draw squared',lambda a,c:a[:,0]**2+1e-9)
way('best figure',lambda a,c: one(np.where(a[:,0]>=.05,a[:,1],-1+a[:,0]).argmax(),len(a)))
for b in (.25,.5,1.): way('figure+%.2f share'%b,lambda a,c: one((np.where(a[:,0]>=.02,a[:,1],-9)+b*a[:,0]).argmax(),len(a)))
d=[]
for _,_,_,c,a in P: d.append(np.mean([(a[a[:,A].argmax(),B]-a[c[0],B])/4 for A,B in((-2,-1),(-1,-2))]))
print('%-16s %s (knows the reply)'%('the best there is',r(d)))
# second choice against the first: does the gap against real replies equal the search's own?
t=[(a[c[0],1]-a[i,1],v(a,c[0])-v(a,i)) for _,_,_,c,a in P for i in [np.where(np.arange(len(a))==c[0],-1,a[:,0]).argmax()]]; w=np.array([a[np.where(np.arange(len(a))==c[0],-1,a[:,0]).argmax(),0]>=.1 for _,_,_,c,a in P])
print('first less second choice (%d): its own figures %s, against people %s'%(w.sum(),r([x[0] for x in t],w),r([x[1] for x in t],w)))
for lo,hi in ((1800,2000),(2000,2200),(2200,9999)):
    w=(rate>=lo)&(rate<hi)
    if w.sum()>50: print('%d-%d (%d):'%(lo,hi,w.sum()),', '.join('%s %s'%(s,r(D[s],w&own if s=='person' else w)) for s in names[1:]+['person','draw over 0.10']))
