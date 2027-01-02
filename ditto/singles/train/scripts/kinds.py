# kinds.py JUDGED.txt SPECS KINDS  JUDGED2.txt SPECS2 KINDS2: where does 1.6 misjudge a kind of choice against people's real replies? Fitted on the first pair of files, tried once on the second.
# Of each choice with at least a tenth of the visits and the first choice: the gap against the real reply less the gap of 1.6's own figures, by the difference in kind (switch, other move, with Terastallization, priority; an attack is the measure).
# The correction found is added to figure + share, and the choice then best (2% of the visits or more) is set against 1.6's own.
import sys, numpy as np
NAME=['switch','other move','Terastallization','priority']
def load(f,n,kf):
    K={}
    for l in open(kf):
        x=l.split()
        if len(x)<15: continue
        m=int(x[4]); y=x[12:]
        if len(y)!=3*m: continue
        K.setdefault(tuple(x[:4]),[]).append([(y[3*i],y[3*i+1],y[3*i+2].split(',')) for i in range(m)])
    P=[]; lost=0
    for l in open(f):
        x=l.split()
        if len(x)<5: continue
        m=int(x[4])
        if len(x)!=6+n+m*(2*n+2): continue
        a=np.array(x[6+n:]).reshape(m,2*n+2); F=None
        for k in K.get(tuple(x[:4]),[]):
            # the judged choices are some of all those open, in the same order
            at=0; F=[]
            for r in a:
                while at<len(k) and (k[at][0],k[at][1])!=(r[0],r[1]): at+=1
                if at==len(k): F=None; break
                F.append(k[at][2]); at+=1
            if F: break
        if not F: lost+=1; continue
        v=a.astype(float); kind=np.array([[q[0]=='S',q[0].endswith('O'),q[0].startswith('T'),int(q[3])>0] for q in F],float)
        P.append((int(x[0]),int(x[6]),int(x[5]),v[:,0],v[:,1],(v[:,-1]+v[:,-2])/8,kind))
    print(f,len(P),'choices joined,',lost,'not'); return P
def ci(x,g):
    m=x.mean(); return 100*m,196*(np.bincount(g,x-m)**2).sum()**.5/len(x)
def gaps(P):
    X=[];Y=[];G=[]
    for g,c,o,s,f,v,k in P:
        for i in range(len(s)):
            if i!=c and s[i]>=.1: X.append(k[i]-k[c]); Y.append((v[i]-v[c])-(f[i]-f[c])); G.append(g)
    return np.array(X),np.array(Y),np.unique(G,return_inverse=True)[1]
def fit(P):
    X,Y,G=gaps(P); w=np.linalg.lstsq(X,Y,rcond=None)[0]; e=Y-X@w; A=np.linalg.inv(X.T@X); S=np.zeros((G.max()+1,X.shape[1])); np.add.at(S,G,X*e[:,None]); V=A@(S.T@S)@A
    for n,a,b in zip(NAME,w,np.diag(V)**.5): print('   %-17s %+.2f +- %.2f points against what 1.6 thinks'%(n,100*a,196*b))
    return w
def play(P,w):
    d=[];G=[];n=0
    for g,c,o,s,f,v,k in P:
        i=np.where(s>=.02,f+s+k@w,-9).argmax(); d.append(v[i]-v[c]); G.append(g); n+=i!=c
    print('   corrected choice: %+.3f +- %.3f points a choice, another choice %.1f%%'%(*ci(np.array(d),np.unique(G,return_inverse=True)[1]),100*n/len(P)))
a=sys.argv; P=load(a[1],int(a[2]),a[3]); w=fit(P); print(' on the games it was fitted to:'); play(P,w)
Q=load(a[4],int(a[5]),a[6]); print(' by itself, for comparison:'); fit(Q); print(' THE TEST, the first fit on the second games:'); play(Q,w)
