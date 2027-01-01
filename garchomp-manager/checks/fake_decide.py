# made-up results for read_decide.py and my own sum: DIR CASE
import sys,os,json,random,statistics as st
D,c=sys.argv[1:3];os.makedirs(D,exist_ok=True);R=random.Random(4242);A={};K={};B={}
gain={'null':0,'thin':.0215}.get(c,.04)
for e,s in(('dra','940101'),('tyr','940102')):
  for k in range(40):K[e,k]=[{'start':1}]
  for r in range(80):
    for a in('twin','read'):
      t=[f'{e}{r//2}a',f'{e}{r//2}b'];t=t[::-1] if r%2 else t
      A[e,a,r]=[dict(run=r,g=g,arm=a,seed=s,sheets='ots' if r%4<2 else 'cts',teams=t,me=f'p{g%2+1}',won=int(R.random()<.6+gain*(a=='read')),at=[1000+g*10000,9000+g*10000],trouble=[{},{}],slow=[2200,2200],slowPv=[6900,6900],moves=[9,9],**(dict(learned=f'read learned {g+1} games replies [1, 2, 3, 4, 5] ms 3 x',log=[9,5,3,1],wrong={},other=1,us=40) if a=='read' else {})) for g in range(100)]
      B[e,a,r]=[{'run':r,'g':'warm-up','arm':a,'at':500}]+[{'run':r,'g':g,'arm':a,'at':1000+g*10000} for g in range(100)]
out=set()
if c=='foe':
  for (e,a,r),L in A.items():
    if a=='read':
      for g in R.sample(range(100),3):L[g]['trouble'][1]={'crashes':1};L[g]['won']=1;out.add((e,r,g))
if c=='foeonly':   # no true gain, all of it from crashes
  for (e,a,r),L in A.items():
    for g in range(6):
      L[g]['won']=int(a=='read')
      if a=='read':L[g]['trouble'][1]={'timeouts':1};out.add((e,r,g))
    if a=='read':
      for g in range(6,100):L[g]['won']=A[e,'twin',r][g]['won']
if c=='died':
  b=B['tyr','read',31];i=51;b[i:i]=[{**b[i],'died':'boom','side':'ours','until':1}, {'run':31,'g':'warm-up','arm':'read','at':600}][::1] if 0 else [dict(b[i]),{**b[i],'died':'boom','side':'ours'},{'run':31,'g':'warm-up','arm':'read','at':600}];out.add(('tyr',31,50))
if c=='killed':
  b=B['dra','twin',5];i=11;b[i:i]=[dict(b[i]),{'run':5,'g':'warm-up','arm':'twin','at':600}]
if c=='missing':A['dra','read',70].pop()
if c=='swap':A['dra','read',70],A['dra','read',66]=A['dra','read',66],A['dra','read',70]
for n,X in(('',A),('begun.',B)):
  for (e,a,r),L in X.items():open(f'{D}/{e}.{n}{a}.{r}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
for (e,k),L in K.items():open(f'{D}/{e}.clock.{k}.jsonl','w').write(''.join(json.dumps(y)+'\n' for y in L))
def own(o):
  d=[]
  for e in('dra','tyr'):
    for k in range(40):
      v=[]
      for r in(2*k,2*k+1):
        f=lambda a:st.mean(y['won'] for y in A[e,a,r] if (e,r,y['g']) not in o);v.append(f('read')-f('twin'))
      d.append(100*st.mean(v))
  m=st.mean(d);h=2.6395*st.stdev(d)/80**.5;return f'{m:+.2f} ± {h:.2f} [{m-h:+.2f}, {m+h:+.2f}]'
print('own',own(()),'| without',len(out),own(out))
