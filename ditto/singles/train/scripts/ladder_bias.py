# Is Ditto's own win estimate off in some kind of position on the ladder? Needs g.json and v.txt (ladder/random-singles.json and -values.txt from main) in the working folder, and the public replays in D.
import json,os,re,collections,math
D='/home/user/cache/sin/lad/'; G=json.load(open('g.json'))['games']; V={}
for l in open('v.txt'):
    p=l.split(); d=V.setdefault(p[0],{})
    for x in p[2:]:
        a,b,c=x.split(':')
        if a!='?' and b!='-': d.setdefault(int(a),int(b)/100)
rows=[]
for g in G:
    if g['version'][-3:] not in('1.1','1.2','1.3') or g['result'] not in('win','loss'): continue
    i=g['room'].split('-')[-1]; f=D+i+'.json'; v=V.get(i[-7:],{})
    if not os.path.exists(f) or not v: continue
    L=json.load(open(f))['log'].split('\n'); us=None
    for l in L:
        if l.startswith('|player|') and l.split('|')[3]=='StockvishDitto': us=l.split('|')[2]
    if not us: continue
    S={p:dict(tera=0,dead=0,seen=set(),b=collections.Counter(),hz=collections.Counter(),act='',hp={},st={},scr=0,sub=0) for p in('p1','p2')}; W=''
    for l in L:
        q=l.split('|')
        if len(q)<3: continue
        c=q[1]; p=q[2][:2] if len(q[2])>1 else ''
        if c in('switch','drag'):
            s=S[p]; s['act']=q[3].split(',')[0]; s['seen'].add(s['act']); s['b'].clear(); s['sub']=0; s['hp'][s['act']]=q[4]
        elif c=='faint': S[p]['dead']+=1; S[p]['b'].clear()
        elif c=='-terastallize': S[p]['tera']=1
        elif c in('-boost','-unboost'): S[p]['b'][q[3]]+=int(q[4])*(1 if c=='-boost' else -1)
        elif c=='-setboost': S[p]['b'][q[3]]=int(q[4])
        elif c=='-clearallboost': [S[x]['b'].clear() for x in S]
        elif c=='-clearboost': S[p]['b'].clear()
        elif c=='-start' and 'Substitute' in l: S[p]['sub']=1
        elif c=='-end' and 'Substitute' in l: S[p]['sub']=0
        elif c in('-damage','-heal') : S[p]['hp'][S[p]['act']]=q[3]
        elif c=='-status': S[p]['st'][S[p]['act']]=q[3]
        elif c=='-curestatus': S[p]['st'].pop(S[p]['act'],0)
        elif c=='-sidestart': S[p]['hz'][q[3].replace('move: ','')]+=1
        elif c=='-sideend': S[p]['hz'].pop(q[3].replace('move: ',''),0)
        elif c=='-weather' : W='' if q[2]=='none' else q[2]
        elif c=='turn' and int(q[2]) in v:
            a,b=S[us],S['p2' if us=='p1' else 'p1']; pos=lambda s:sum(max(0,x) for x in s['b'].values()); H=lambda s:sum(k in s['hz'] for k in('Stealth Rock','Spikes','Toxic Spikes','Sticky Web'))
            def hp(s):
                x=s['hp'].get(s['act'],'1/1').split()[0].split('/')
                return int(x[0])/int(x[1]) if len(x)==2 else 0
            rows.append(dict(g=i,ver=g['version'][-3:],r=int(g['result']=='win'),v=v[int(q[2])],T=int(q[2]),ut=a['tera'],ft=b['tera'],ua=6-a['dead'],fa=6-b['dead'],ub=pos(a),fb=pos(b),uh=H(a),fh=H(b),unseen=6-len(b['seen']),us=a['st'].get(a['act'],''),fs=b['st'].get(b['act'],''),uhp=hp(a),fhp=hp(b),fact=b['act'],uact=a['act'],opp=g['oppRating'] or 0,W=W,fsub=b['sub'],n=g['turns']))
json.dump(rows,open('rows.json','w')); print(len(rows),len({r['g'] for r in rows}))
def res(name,sel):
    d=collections.defaultdict(list)
    for r in rows:
        if sel(r): d[r['g']].append(r['r']-r['v'])
    n=sum(map(len,d.values()))
    if len(d)<30: return
    m=sum(map(sum,d.values()))/n; se=math.sqrt(sum((sum(x)-m*len(x))**2 for x in d.values()))/n
    print(f"{name:34s} {100*m:+6.1f} ±{196*se:4.1f}  z {m/se:+.1f}  games {len(d)} turns {n}")
A=lambda r:.05<r['v']<.95
res('all',A)
for v in('1.1','1.2','1.3'): res(v,lambda r:A(r) and r['ver']==v)
for a,b in((0,2100),(2100,2200),(2200,2300),(2300,2400),(2400,3000)): res(f'opp {a}-{b}',lambda r:A(r) and a<=r['opp']<b)
for u in(0,1):
    for f in(0,1): res(f'tera used: us {u} foe {f}',lambda r:A(r) and r['ut']==u and r['ft']==f)
for k in range(6): res(f'foe unseen {k}',lambda r:A(r) and r['unseen']==k)
for k,n in(('ub','our boosts'),('fb','foe boosts'),('uh','hazards on us'),('fh','hazards on foe')):
    for lo,hi in((0,1),(1,2),(2,3),(3,99)): res(f'{n} {lo}..{hi-1}',lambda r:A(r) and lo<=r[k]<hi)
for s in('','brn','par','tox','psn','slp','frz'): res('our active '+(s or 'healthy'),lambda r:A(r) and r['us']==s); res('foe active '+(s or 'healthy'),lambda r:A(r) and r['fs']==s)
for d in range(-3,4): res(f'alive us-foe {d}',lambda r:A(r) and r['ua']-r['fa']==d)
for k in range(1,7): res(f'our alive {k}',lambda r:A(r) and r['ua']==k); res(f'foe alive {k}',lambda r:A(r) and r['fa']==k)
for w in {r['W'] for r in rows}: res('weather '+w,lambda r:A(r) and r['W']==w)
res('foe substitute',lambda r:A(r) and r['fsub'])
for a,b in((1,2),(2,6),(6,11),(11,21),(21,31),(31,51),(51,999)): res(f'turn {a}-{b-1}',lambda r:A(r) and a<=r['T']<b)
