# score.py JUDGED: vote and blend against every single engine, both judges, 95% ranges by game (points of win chance a turn)
import json,sys,math,collections
R=[json.loads(l) for l in open(sys.argv[1])];N=['quick','dragonite','t112','salamence','metagross','tyranitar','blend111','blend112'];G=len({r['g'] for r in R})
def ci(v):  # v: [(game,x)]
    d=collections.defaultdict(list)
    for g,x in v:d[g].append(x)
    n=len(v);m=sum(x for _,x in v)/n;s=sum((sum(xs)-m*len(xs))**2 for xs in d.values());k=len(d)
    return n,100*m,196*math.sqrt(s*k/(k-1))/n
f=lambda t:f'{t[1]:+5.2f} ±{t[2]:4.2f}'
print(len(R),'positions',G,'games')
for a in ('blend112','blend111','t112'):
  for b in N[1:]:
    if a==b:continue
    i,j=N.index(a),N.index(b);o=[]
    for part in (lambda r:True,lambda r:r['turn']<=2,lambda r:r['turn']>2):
      S=[r for r in R if part(r)]
      o.append(' '.join(f(ci([(r['g'],h(r['r'][i])-h(r['r'][j])) for r in S])) for h in (lambda x:x[0],lambda x:x[1],lambda x:sum(x)/2)))
    dif=sum(r['r'][i]!=r['r'][j] for r in R)
    print(f'{a:11} - {b:11} differ {dif:4} | all {o[0]} | t1-2 {o[1]} | later {o[2]}')
print('columns: Tyranitar judge, first engine judge, mean')
