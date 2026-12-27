import json,glob,sys,collections
for t in sys.argv[1:]:
    c=collections.Counter(); ms=[]; err=[]; think=0
    for f in glob.glob(f'/home/user/cache/sin/local/{t}/*/*.json'):
        g=json.load(open(f)); c['files']+=1; c[g['result']]+=1; c['choices']+=len(g['choices']); err+=[(f.split('/')[-2:],e) for e in g['errors']]
        for x in g['thinking'] or []: ms.append(x['ms']); c['default']+=x['answer'] in (None,'default')
    ms.sort(); print(t,dict(c),'refused',len(err),'ms median',ms[len(ms)//2],'99%',ms[len(ms)*99//100],'max',ms[-1]); [print('  ',e) for e in err[:8]]
