import sys,glob,collections
d=sys.argv[1];G={a:{} for a in('seen','twin')}
for a in G:
  for f in glob.glob(f'{d}/copy2.?.{a}.txt'):
    for l in open(f):
      v=l.split();G[a][int(v[0]),int(v[1])]=v
print(len({k[0] for k in G['seen']}),sorted({k[1] for k in G['seen']})[::99])
print(G['seen'][0,0][:8],G['twin'][0,0][:8])
def ci(f):
  c=collections.defaultdict(list)
  for k in G['seen']:
    if f(k): c[k[0]//2].append(float(G['seen'][k][2])-float(G['twin'][k][2]))
  v=[100*sum(x)/len(x) for x in c.values()];n=len(v);m=sum(v)/n;h=1.96*(sum((x-m)**2 for x in v)/(n-1)/n)**.5
  return f'{m:+.2f} ± {h:.2f}'
print('first20',ci(lambda k:k[1]<20),'21-50',ci(lambda k:20<=k[1]<50),'51-100',ci(lambda k:k[1]>=50))
for j in(0,1): print('runs pairs parity',j,ci(lambda k:k[0]//2%2==j), 'run parity',ci(lambda k:k[0]%2==j))
