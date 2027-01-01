import sys,os,json,random,statistics as st
D,c=sys.argv[1:3];os.makedirs(D,exist_ok=True);R=random.Random(99);A={};K={}
for e,s in(('mg','920101'),('sal','920102')):
  for k in range(5):K[e,k]=[{'start':1}]
  for r in range(20):
    for a in('twin','read'):
      t=[f'{e}{r//2}a',f'{e}{r//2}b'];t=t[::-1] if r%2 else t
      A[e,a,r]=[dict(run=r,g=g,arm=a,seed=s,sheets='ots' if r%4<2 else 'cts',teams=t,me=f'p{g%2+1}',won=int(R.random()<.6+.05*(a=='read')),at=[1000+g*10000,9000+g*10000],trouble=[{},{}],slow=[2200,2200],slowPv=[6900,6900],moves=[9,9],**(dict(learned=f'read learned {g+1} games replies [1, 2, 3, 4, 5] ms 3 x',log=[9,5,3,1],wrong={},other=1,us=40) if a=='read' else {})) for g in range(100)]
V={}
if c=='foe':
  for e in('mg','sal'):
    for r in range(20):
      for g in R.sample(range(100),3):A[e,R.choice(['twin','read']),r][g]['trouble'][1]={'timeouts':1}
if c=='gapedge':K['mg',0].append({'from':9000,'to':10950,'gap':1950,'forward':1950})   # between games 0 and 1
if c=='gapin':K['mg',0].append({'from':9500,'to':11050,'gap':1550,'forward':1550})
if c=='back':K['sal',2].append({'from':15000,'to':12000,'gap':3000,'forward':200})
if c=='deadclock':K['mg',0]+=[{'start':500000}]   # the watcher died and came back at 500000
if c=='voidgame':
  K['mg',0].append({'from':10100,'to':10900,'gap':1800,'forward':1});V['mg','read',0]=[dict(run=0,g=1,arm='read',at=[10050,10950],until=10960,won=0)]
for (e,a,r),L in A.items():open(f'{D}/{e}.{a}.{r}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
for (e,a,r),L in V.items():open(f'{D}/{e}.void.{a}.{r}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
for (e,k),L in K.items():open(f'{D}/{e}.clock.{2*k+(e=="sal")}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
def own(out=()):
  d=[]
  for e in('mg','sal'):
    for k in range(10):
      v=[]
      for r in(2*k,2*k+1):
        f=lambda a:st.mean(y['won'] for y in A[e,a,r] if (e,r,y['g']) not in out);v.append(f('read')-f('twin'))
      d.append(100*st.mean(v))
  return f'{st.mean(d):+.2f} ± {2.093*st.stdev(d)/20**.5:.2f}'
o={(e,r,y['g']) for (e,a,r),L in A.items() for y in L if y['trouble'][1]}
print('own',own(),'without',len(o),own(o))
