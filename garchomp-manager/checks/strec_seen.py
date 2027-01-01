import sys,glob,collections
d,s=sys.argv[1:3]
G={}
for a in('seen','twin'):
    g=G[a]={};
    for f in sorted(glob.glob(f'{d}/{s}.?.{a}.txt')):
        for l in open(f):
            v=l.split();k=(int(v[0]),int(v[1]));assert k not in g;g[k]=v
    print(a,len(g),'results',collections.Counter(v[2] for v in g.values()))
assert G['seen'].keys()==G['twin'].keys()
lo=int(sys.argv[3])
runs=sorted({r for r,_ in G['seen']});gm=sorted({i for _,i in G['seen']});print('runs',len(runs),'games',gm[0],gm[-1],'counted from',lo)
def ci(step):
    c=collections.defaultdict(list)
    for k in G['seen']:
        if k[1]>=lo:c[k[0]//step].append(float(G['seen'][k][2])-float(G['twin'][k][2]))
    v=[100*sum(x)/len(x) for x in c.values()];n=len(v);m=sum(v)/n;h=1.96*(sum((x-m)**2 for x in v)/(n-1)/n)**.5
    return f'{m:+.3f} ± {h:.3f} [{m-h:.3f},{m+h:.3f}] n={n}'
print('pair of runs',ci(2),'| single runs',ci(1),'| by 10 runs',ci(10))
for a in G:print(a,100*sum(float(v[2]) for k,v in G[a].items() if k[1]>=lo)/sum(k[1]>=lo for k in G[a]))
