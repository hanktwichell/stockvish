import tarfile,glob,json,collections
n=0;tr=collections.Counter();mv=0;s=[0,0];progs=collections.Counter();cfg=collections.Counter();U=set()
for f in glob.glob('candidate/results/phase1/cleanh/*.txz'):
  t=tarfile.open(f)
  for m in t:
    if not m.isfile():continue
    b=t.extractfile(m).read().decode()
    if m.name.endswith('faults.json') or 'games.' in m.name:
      try:d=json.loads(b)['games'] if m.name.endswith('faults.json') else [json.loads(l) for l in b.splitlines()]
      except KeyError:continue
      if m.name.endswith('faults.json') : FA=d;continue
      n+=len(d)
      for g in d:
        mv+=sum(g['moves']);s[0]=max(s[0],*g['slow']);s[1]=max(s[1],*g['slowPv'])
        for z in g['trouble'].values():tr.update(z)
    if m.name.endswith('match.json'):
      j=json.loads(b);U.add(j['unit']);progs[j['new'][1]]+=1;cfg[(j['ms'],j['new'][0],j['new'][1]==j['old'][1],j['new'][2])]+=1
print(n,'games',mv,'moves',s,dict(tr),len(U),'units',progs,cfg)
