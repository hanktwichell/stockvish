# score.py [DIR]: each arm's score and its difference from `mg` on the same pairs, 95% ranges over pairs
import json,sys,math,os
d=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/swap')
R={p:{(r:=json.loads(l))['g']:r['score'] for l in open(f'{d}/{p}.jsonl')} for p in ('mg','hysm','hyms','hyss') if os.path.exists(f'{d}/{p}.jsonl')}
def ci(x): n=len(x); m=sum(x)/n; return f'{100*m:5.1f} ± {196*math.sqrt(sum((v-m)**2 for v in x)/(n-1)/n):.1f}'
for p,r in R.items():
    k=[g for g in r if g in R['mg']]; print(f'{p:5} {len(r)} pairs {ci(list(r.values()))}%   over mg {ci([r[g]-R["mg"][g] for g in k])}')
