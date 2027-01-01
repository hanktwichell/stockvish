import csv,collections,statistics as s
R=list(csv.DictReader(open('/tmp/claude-0/s/022793899145/scratchpad/bo3.tsv'),delimiter='\t'))
P=collections.defaultdict(dict);bad=0
def ci(v):return f"{100*s.mean(v):.2f} ± {196*s.stdev(v)/len(v)**.5:.2f} (n={len(v)})"
G=collections.defaultdict(lambda:collections.defaultdict(list))
for r in R:
    w=[x=='v17' for x in r['winners'].split(',')]
    won=sum(w)==2; bad+= (won!=(r['v17_sets_won']=='1')) or max(sum(w),len(w)-sum(w))!=2 or len(w)>3
    P[r['sheets'],r['pair']][r['set']]=(won,w,r['team_a'],r['team_b'])
print('bad',bad,'pairs',len(P))
m={}
for sh in('open','closed'):
    ps=[p for p in P if p[0]==sh]
    m[sh]={p[1]:(P[p]['0'][0]+P[p]['1'][0])/2 for p in ps}
    assert all(P[p]['0'][2:]==P[p]['1'][3:1:-1] for p in ps)
    print(sh,'sets',ci(list(m[sh].values())),sum(P[p][k][0] for p in ps for k in'01'),'first games',ci([(P[p]['0'][1][0]+P[p]['1'][1][0])/2 for p in ps]))
assert all(P['open',k]['0'][2:]==P['closed',k]['0'][2:] for k in m['open'])
print('diff',ci([m['open'][k]-m['closed'][k] for k in m['open']]))
print('both sets',ci([(m['open'][k]+m['closed'][k])/2 for k in m['open']]))
print('both first',ci([sum(P[sh,k][j][1][0] for sh in('open','closed') for j in'01')/4 for k in m['open']]))
