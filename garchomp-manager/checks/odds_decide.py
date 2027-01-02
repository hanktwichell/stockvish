# gain in odds from the deciding match's files, my own sum: DIR (all games; the faulty ones aren't left out)
import sys,glob,json,math,lzma,re
D=sys.argv[1];W={}
for f in glob.glob(D+'/*.jsonl*'):
    m=re.search(r'/(dra|tyr)\.(twin|read)\.(\d+)\.jsonl',f)
    if m:
        for l in (lzma.open if f.endswith('.xz') else open)(f,'rt'): W.setdefault(m.groups()[:2],[]).append(json.loads(l)['won'])
p={k:sum(v)/len(v) for k,v in W.items()};l=lambda x:math.log(x/(1-x))
g={e:l(p[e,'read'])-l(p[e,'twin']) for e in('dra','tyr')};print({k:(len(W[k]),round(v,4)) for k,v in p.items()},g,'mean %+.4f'%(sum(g.values())/2))
