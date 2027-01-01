# made-up results for read_real.py; arg: DIR CASE
import sys,os,json,random
D,c=sys.argv[1:3];os.makedirs(D,exist_ok=True);R=random.Random(7)
gain={'plus':.06,'zero':0.}.get(c,.06)
for e,s in(('mg','920101'),('sal','920102')):
  for r in range(20):
    for a in('twin','read'):
      t=[f'{e}{r//2}a',f'{e}{r//2}b'];t=t[::-1] if r%2 else t;L=[]
      for g in range(100):
        y=dict(run=r,g=g,arm=a,seed=s,sheets='ots' if r%4<2 else 'cts',teams=t,me=f'p{g%2+1}',won=int(R.random()<.6+gain*(a=='read')),trouble=[{},{}],slow=[2200,2200],slowPv=[6900,6900],moves=[9,9])
        if a=='read':y.update(learned=f'read learned {g+1} games replies [1, 2, 3, 4, 5] ms 3 x',log=[9,5,3,1],wrong={},other=1,us=40)
        L.append(y)
      if (e,r,a)==('mg',3,'read'):
        if c=='missing':L.pop(50)
        if c=='double':L[50]=dict(L[49])
        if c=='fault':L[50]['trouble']=[{'timeouts':1},{}]
        if c=='foe':
          for y in L[40:60]:y['trouble']=[{},{'crashes':1}]
        if c=='slow':L[50]['slow']=[3001,2200]
        if c=='wrong':L[50]['wrong']={'move':1}
        if c=='seed':L[50]['seed']='1'
        if c=='notlearned':L[99]['learned']='read learned 99 games replies [1, 2, 3, 4, 5] ms 3 x'
      open(f'{D}/{e}.{a}.{r}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
if 1:
  import statistics as st
  # own sum
  d=[]
  for e in('mg','sal'):
    for k in range(10):
      f=lambda a:[json.loads(l)['won'] for r in(2*k,2*k+1) for l in open(f'{D}/{e}.{a}.{r}.jsonl')]
      d.append(100*(st.mean(f('read'))-st.mean(f('twin'))))
  print(f'own: {st.mean(d):+.2f} ± {2.093*st.stdev(d)/20**.5:.2f}')
