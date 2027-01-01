import tarfile,glob,json,sys,math,collections
P=[];tr=collections.Counter();slow=[0,0];cfg=collections.Counter();seeds=collections.Counter();begun=0;bad=0;cl={};why=[];unit=[]
for f in glob.glob(sys.argv[1]+'/*.txz'):
  t=tarfile.open(f);g={};us=[]
  for m in t:
    if not m.isfile(): continue
    b=t.extractfile(m).read().decode()
    if '/games.' in m.name:
      for l in b.splitlines():
        r=json.loads(l);k=(r['pair'],r['g']);bad+=k in g;g[k]=r
    elif 'begun' in m.name: begun+=len(b.splitlines())
    elif m.name.endswith('match.json'):
      mj=json.loads(b)
      if len(cfg)==0: print(json.dumps(mj)[:1800])
      cfg[json.dumps({k:v for k,v in mj.items() if k not in('seed','unit','sheets','programs')},sort_keys=True)[:3000]]+=1;seeds[str(mj.get('seed'))]+=1
  prs={k[0] for k in g}
  if len(prs)!=50 or len(g)!=100: print('incomplete',f,len(g))
  for p in prs:
    a,b=g[p,0],g[p,1];bad+=a['teams']!=b['teams'][::-1] or a['p1']==b['p1']
    s=0
    for r in(a,b):
      w=r['winner'];s+={'new':1,'old':0}.get(w,.5);tr['w '+str(w)]+=1
      for z in('new','old'):
        for x,y in r['trouble'][z].items():tr[z+x]+=y
      if r['why']: why.append(r['why'])
      slow[0]=max(slow[0],*r['slow']);slow[1]=max(slow[1],*r['slowPv'])
    P.append(s/2);us.append(s/2)
  unit.append(sum(us)/len(us))
def ci(v):
  m=sum(v)/len(v);return 100*m,196*math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v))
print(len(P),'pairs',ci(P),'by unit',ci(unit),'units',len(unit));print(tr,slow,'begun',begun,'bad',bad,'distinct configs',len(cfg),'seeds',len(seeds),seeds.most_common(2));print(str(why)[:900])
