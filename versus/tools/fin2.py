import json,sys,math,collections,random,gzip
# fin.py A.jsonl [B.jsonl]: checks and figures of a finished match; with B, A minus B pairing by pairing (same seeds, sides, pairings)
def load(f):
    R=[];bad=0
    for l in open(f):
        try:R.append(json.loads(l))
        except ValueError:bad+=1
    return R,bad
D=lambda r:r['winner']==next(iter(r['trouble']))
def redraw(v,k=4000):   # v[i][j]=mean; teams drawn afresh
    random.seed(1);T=range(15);o=[]
    for _ in range(k):
        c=random.choices(T,k=15);o.append(sum(v[i][j] for i in c for j in c)/225)
    o.sort();return o[int(.025*k)],o[int(.975*k)]
def se(cells):  # both ways round together
    p=collections.defaultdict(float);m=sum(cells.values())/225
    for (i,j),x in cells.items():p[min(i,j),max(i,j)]+=x-m
    return math.sqrt(sum(x*x for x in p.values()))/225
def cells(R):
    c=collections.defaultdict(list)
    for r in R:c[r['i'],r['j']].append(D(r))
    return {k:sum(v)/len(v) for k,v in c.items()}
M=[]
for f in sys.argv[1:]:
    R,bad=load(f);n=len(R);w=sum(map(D,R));c=cells(R);p=w/n;M.append(c);other=list(R[0]['trouble'])[1]
    print(f"== {f}: {n} games, A side {w}-{sum(r['winner']==other for r in R)} {100*p:.1f} ± {196*se(c):.1f}; Elo {400*math.log10(p/(1-p)):+.0f}; bad {bad}, dup {n-len({(r['i'],r['j'],r['game']) for r in R})}, cells {collections.Counter(collections.Counter((r['i'],r['j']) for r in R).values())}")
    t=collections.Counter((s,k) for r in R for s in r['trouble'] for k,v in r['trouble'][s].items() for _ in range(v if isinstance(v,int) else 1))
    print('trouble',dict(t),'why',[x for r in R for x in r['why']][:5],'decisions',sum(sum(r['decisions']) for r in R))
    lo,hi=redraw([[c[i,j] for j in range(15)] for i in range(15)]);print(f'teams redrawn {100*lo:.1f}-{100*hi:.1f}')
    H=[cells([r for r in R if (r['game']>=5)==h]) for h in (0,1)];d={k:H[1][k]-H[0][k] for k in H[1]}
    print('rounds 1-5 %.1f, 6-10 %.1f, diff %+.1f ± %.1f'%(100*sum(H[0].values())/225,100*sum(H[1].values())/225,100*sum(d.values())/225,196*se(d)))
    g=collections.defaultdict(list)
    for r in R:g[r['game']].append(D(r))
    print('rounds',[f'{100*sum(v)/len(v):.0f}' for k,v in sorted(g.items())])
if len(M)==2:
    d={k:M[0][k]-M[1][k] for k in M[0]};m=sum(d.values())/225;print(f'A - B: {100*m:+.1f} ± {196*se(d):.1f} points')
    lo,hi=redraw([[d[i,j] for j in range(15)] for i in range(15)]);print(f'teams redrawn {100*lo:+.1f} to {100*hi:+.1f}')
    for s,n in ((0,"Dragonite's team"),(1,"opponent's team")):print(n,[f"{t+1}:{100*sum(x for k,x in d.items() if k[s]==t)/15:+.0f}" for t in range(15)])
