import lzma,sys,random
from statistics import mean,stdev
R=sys.argv[1];D={};bad=0
for s in(1,2):
  for a in('seen','twin'):
    for k in range(10):
      for l in lzma.open(f'{R}/ceil{s}.{k}.{a}.txt.xz','rt'):
        v=l.split();key=(s,a,int(v[0]),int(v[1]))
        if key in D: bad+=1
        D[key]=float(v[2])
miss=sum((s,a,r,g) not in D for s in(1,2) for a in('seen','twin') for r in range(40) for g in range(100))
print('games',len(D),'double',bad,'missing',miss)
def d(s,r,lo=0,hi=100): return mean(D[s,'seen',r,g]-D[s,'twin',r,g] for g in range(lo,hi))*100
T={19:2.093,39:2.0227,9:2.262,79:1.990}
def show(n,x):
  m=mean(x);h=T[len(x)-1]*stdev(x)/len(x)**.5;print(f'{n}: {m:+.2f} ± {h:.2f} [{m-h:.2f},{m+h:.2f}] n={len(x)}')
P={(s,p):(d(s,2*p)+d(s,2*p+1))/2 for s in(1,2) for p in range(20)}
show('ALL (pairs)',list(P.values()));show('ALL (single runs)',[d(s,r) for s in(1,2) for r in range(40)])
for s in(1,2): show(f'ceil{s}',[P[s,p] for p in range(20)])
for o in(0,1): show('even pairs' if o==0 else 'odd pairs',[v for(s,p),v in P.items() if p%2==o])
for lo,hi in((0,25),(25,50),(50,100)): print('games',lo,hi,round(mean(d(s,r,lo,hi) for s in(1,2) for r in range(40)),2))
for s in(1,2): print(s,{a:round(100*mean(D[s,a,r,g] for r in range(40) for g in range(100)),2) for a in('seen','twin')})
x=list(P.values());random.seed(3);b=sorted(mean(random.choices(x,k=40)) for _ in range(20000));print('bootstrap',b[500],b[19500],'P(mean<3)',sum(v<3 for v in b)/20000)
