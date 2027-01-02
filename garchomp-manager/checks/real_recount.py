import json,lzma,statistics as s,math,collections as C,sys
D=sys.argv[1].rstrip('/')+'/'
def rd(f):return [json.loads(l) for l in lzma.open(D+f+'.jsonl.xz','rt')]
P={};G={};seen=set();tr=C.Counter();mx=[0]*4;learn=0;W=C.Counter();vals=C.Counter();n=0;T=[];digest=C.Counter()
for e,sd in(('mg','920101'),('sal','920102')):
  for r in range(20):
    for a in('twin','read'):
      x=rd(f'{e}.{a}.{r}');assert [y['g'] for y in x]==list(range(100)) and all(y['run']==r and y['arm']==a and y['seed']==sd for y in x)
      assert len({tuple(y['teams']) for y in x})==1
      G[e,r,a]=x;n+=100
      for i,y in enumerate(x):
        vals[y['won']]+=1;assert y['me']==f'p{i%2+1}'
        for k in(0,1):
          for q,v in y['trouble'][k].items(): tr[a,k,q]+=v if isinstance(v,(int,float)) else 1
        mx=[max(m,v) for m,v in zip(mx,[y['slow'][0],y['slow'][1],y['slowPv'][0],y['slowPv'][1]])];T+=y['at']
        if a=='read':
          for q,v in y['wrong'].items(): W[q]+=v
      digest[(tuple(y['won'] for y in x),tuple(y['turns'] for y in x))]+=1
      ts=[y['at'] for y in x];assert all(ts[i][1]<=ts[i+1][0] for i in range(99))
print(n,vals,'dup series',max(digest.values()),tr,mx,W)
import time;print(time.gmtime(min(T)/1e3)[:5],time.gmtime(max(T)/1e3)[:5])
tc={18+1:2.093,9:2.262}
def gap(use,f=lambda g:True):
  d=[]
  for e,k in use:
    m=lambda a:s.mean(100*y['won'] for r in(2*k,2*k+1) for y in G[e,r,a] if f(y['g']))
    d.append(m('read')-m('twin'))
  t={19:2.093,18:2.101,9:2.262}[len(d)-1];return d,round(s.mean(d),3),round(t*s.stdev(d)/len(d)**.5,3)
E=[(e,k) for e in('mg','sal') for k in range(10)]
d,m,h=gap(E);print(m,h,[round(x,1) for x in d])
i=d.index(max(d));print('without best',gap(E[:i]+E[i+1:])[1:]);print('median',s.median(d))
for e in('mg','sal'):
  u=[x for x in E if x[0]==e];p={a:s.mean(y['won'] for (q,r,b),x in G.items() if q==e and b==a for y in x) for a in('twin','read')}
  lo=lambda p:math.log(p/(1-p));print(e,gap(u)[1:],p,'odds',lo(p['read'])-lo(p['twin']))
for a,b in((0,10),(10,25),(25,50),(50,100)):print(a,b,gap(E,lambda g:a<=g<b)[1:])
for k in(0,1):print('open' if k==0 else 'closed',gap([x for x in E if x[1]%2==k])[1:])
for e,r in [(e,r) for e in('mg','sal') for r in range(0,20,2)]:
  t=G[e,r,'twin'][0]['teams'];assert t==G[e,r,'read'][0]['teams']==G[e,r+1,'twin'][0]['teams'][::-1]==G[e,r+1,'read'][0]['teams'][::-1]
