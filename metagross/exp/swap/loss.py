import json,sys,math,re
from collections import defaultdict
B=sys.argv[1].rstrip('/')+'/'   # versus/results of a checkout of main
def ci(x):
    n=len(x); m=sum(x)/n; return f'{100*m:+.1f}±{196*math.sqrt(sum((v-m)**2 for v in x)/n/n):.1f}'
for d in ['metagross11','metagross12','metagross13','metagross14']:
    G=[json.loads(l) for l in open(B+d+'/games.jsonl') if l.strip()]
    m=json.load(open(B+d+'/match.json')); usA=m['a']['key']=='metagross'
    step=defaultdict(list); pv=[]; by=defaultdict(list); fsum=[]
    for g in G:
        e,o=dict(g['eval']),dict(g['other_eval']); w=float(g['winner']=='metagross')
        P=[(e[t]+1-o[t])/2 if usA else (o[t]+1-e[t])/2 for t in sorted(e) if t in o]
        if not P: continue
        pv.append(P[0]-.5); fsum.append(w-P[0]); q=P+[w]
        cuts=[0,1,2,3,5,8,99]
        for a,b in zip(cuts,cuts[1:]): step[f't{a+1}-{b+1}'].append(q[min(b,len(q)-1)]-q[min(a,len(q)-1)])
        r=g.get('game',0); by['first5' if r<5 else 'last5'].append((P[0]-.5,w-P[0]))
    print(d,m['title'],'| preview',ci(pv),'| play',ci(fsum),'|',{k:ci(v) for k,v in step.items()})
    print('   ',{k:(ci([x[0] for x in v]),ci([x[1] for x in v])) for k,v in by.items()})
