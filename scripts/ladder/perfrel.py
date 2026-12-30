# rounds against Dragonite v1.5 (unchanged) in the same hours: perfrel.py. Each round's games are fitted with v1.5's by 6-hour block; prints round minus v1.5 ± 95%
import os,json,collections,datetime,math
G=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ladder/games.json')))['games'];k=math.log(10)/400
def block(g): d=datetime.datetime.fromisoformat(g['date'].replace('Z','+00:00')); return d.strftime('%m-%d ')+f'{d.hour//6*6:02d}'
def fit(v):
    w=sum(b for _,b in v);lo,hi=0,4000
    for _ in range(60):
        m=(lo+hi)/2
        if sum(1/(1+math.exp(-k*(m-o))) for o,_ in v)<w: lo=m
        else: hi=m
    I=sum((lambda p:p*(1-p))(1/(1+math.exp(-k*(lo-o)))) for o,_ in v)*k*k; return lo,1/math.sqrt(I)
ref=collections.defaultdict(list);R=collections.defaultdict(lambda:collections.defaultdict(list))
for g in G:
    if g['result'] not in('win','loss') or not g.get('oppRating'): continue
    x=(g['oppRating'],g['result']=='win')
    if g['version']=='1.5': ref[block(g)].append(x)
    elif g['version'] in('1.8','1.9','1.12','1.13','tyranitar-1.8','tyranitar-1.9','tyranitar-1.10','tyranitar-1.11','tyranitar-1.12','salamence-1.0','salamence-1.1','salamence-1.2','salamence-1.3','salamence-1.4','metagross-0.1','metagross-0.2','metagross-0.3'): R[(g['version'],g['team'],str(g['arm']))][block(g)].append(x)
base={b:fit(v) for b,v in ref.items() if len(v)>=50 and 0<sum(x[1] for x in v)<len(v)}
for r,bl in R.items():
    n=sum(map(len,bl.values()))
    if n<60: continue
    s=v=used=0;tot=sum(len(x) for b,x in bl.items() if b in base)
    # shift every opponent by v1.5's level in that block, then fit once
    z=[(o-base[b][0],w) for b,x in bl.items() if b in base for o,w in x]
    if len(z)<50: print(r,'too little of v1.5 in the same hours'); continue
    lo,hi=-2000,2000;w=sum(q for _,q in z)
    for _ in range(60):
        m=(lo+hi)/2
        if sum(1/(1+math.exp(-k*(m-o))) for o,_ in z)<w: lo=m
        else: hi=m
    I=sum((lambda p:p*(1-p))(1/(1+math.exp(-k*(lo-o)))) for o,_ in z)*k*k
    e=math.sqrt(1/I+sum((len(x)/tot*base[b][1])**2 for b,x in bl.items() if b in base))
    print(f'{r[0]:14} {r[1][:62]:62} {r[2]} {len(z)}/{n} {lo:+.0f} ± {1.96*e:.0f}  hours {min(bl)} to {max(bl)}')
