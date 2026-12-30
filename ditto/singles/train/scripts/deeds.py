# deeds.py FILE.. -- NAME..: adds up what `deeds` printed. Win chance (points) of each player's choice less the first player's, by games played out; the same for the policy's first choice, for the choice the first half of the
# games likes best (judged by the second half, and the other way round), and for the first player's own figure mixed with the first half's. 95% ranges over whole games.
import sys, numpy as np
k=sys.argv.index('--'); names=sys.argv[k+1:]; n=len(names); T=float(__import__('os').environ.get('TIMES',48)); P=[]
for q,f in enumerate(sys.argv[1:k]):
    for l in open(f):
        x=l.split(); m=int(x[2])
        if len(x)!=3+n+5*m: continue
        c=[int(v) for v in x[3:3+n]]; a=np.array(x[3+n:],float).reshape(m,5)
        if min(c)>=0: P.append((q*10**7+int(x[0]),c,a))
g=np.unique([p[0] for p in P],return_inverse=True)[1]; N=g.max()+1
def r(x): x=np.array(x); m=x.mean(); return '%+.3f +- %.3f'%(100*m,196*(np.bincount(g,x-m)**2).sum()**.5/len(x))
print(len(P),'choices,',N,'games; played out',np.mean([(p[2][:,3]>=0).sum() for p in P]).round(2),'of',np.mean([len(p[2]) for p in P]).round(2))
def win(a,i): return (a[i,3]+a[i,4])/2/T
for j,s in enumerate(names):
    if j: print('%-14s less %s %s, another choice %.1f%%'%(s,names[0],r([win(a,c[j])-win(a,c[0]) for _,c,a in P]),100*np.mean([c[j]!=c[0] for _,c,a in P])))
print('policy first   less',names[0],r([win(a,a[:,0].argmax())-win(a,c[0]) for _,c,a in P]))
def pick(f):
    o=[];d=[]
    for _,c,a in P:
        ok=np.where(a[:,3]>=0)[0]; y=0;z=0
        for A,B in ((3,4),(4,3)): i=ok[f(a[ok],a[ok,A]/T,ok==c[0]).argmax()]; y+=(a[i,B]-a[c[0],B])/T/2; z+=(i!=c[0])/2
        o.append(y);d.append(z)
    return r(o)+', another choice %.1f%%'%(100*np.mean(d))
print('played-out best less',names[0],pick(lambda a,w,me:w))
for b in (.02,.05,.1,.2): print(' only if better by %.2f'%b,pick(lambda a,w,me:w+b*me))
for b in (.25,.5,1,2): print(' own figure + %.2f x played out'%b,pick(lambda a,w,me:np.where(a[:,1]>=.01,a[:,2],-9)+b*w))
print('its own figure of its choice %.2f, played out %.2f'%(100*np.mean([a[c[0],2] for _,c,a in P]),100*np.mean([win(a,c[0]) for _,c,a in P])))
