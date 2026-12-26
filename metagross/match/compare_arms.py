# cmp.py MEM_DIR BASE_DIR: memory arm minus base arm over the same pairs, and each arm by thirds of the match
import json,glob,sys,math
def load(d):
    r={}
    for f in glob.glob(d+'/games*.jsonl'):
        for l in open(f):
            if not l.strip(): continue
            g=json.loads(l); w=g['winner']; r[(g['pair'],g['g'])]=1 if w=='mg' else 0 if w else .5
    return r
a,b=load(sys.argv[1]),load(sys.argv[2])
def pairs(r): return sorted(p for p in {k[0] for k in r} if (p,0) in r and (p,1) in r)
def ci(x):
    n=len(x); m=sum(x)/n; s=math.sqrt(sum((v-m)**2 for v in x)/max(1,n-1)/n); return m,m-1.96*s,m+1.96*s
for name,r in (('memory',a),('base',b)):
    ps=pairs(r); x=[(r[p,0]+r[p,1])/2 for p in ps]; m,lo,hi=ci(x)
    t=len(ps)//3; th=[100*sum(x[i*t:(i+1)*t if i<2 else len(x)])/max(1,len(x[i*t:(i+1)*t if i<2 else len(x)])) for i in range(3)] if t else []
    print(f'{name}: {len(ps)} pairs {100*m:.1f}% [{100*lo:.1f}, {100*hi:.1f}]  by thirds of the match: '+' / '.join(f'{v:.1f}' for v in th))
ps=[p for p in pairs(a) if p in set(pairs(b))]
if ps:
    d=[(a[p,0]+a[p,1]-b[p,0]-b[p,1])/2 for p in ps]; m,lo,hi=ci(d)
    print(f'memory minus base over {len(ps)} shared pairs: {100*m:+.1f} [{100*lo:+.1f}, {100*hi:+.1f}] points')
