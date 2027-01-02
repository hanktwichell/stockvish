# mean3.py NEW:OLD... KEY : mean change of KEY's share over several matches, pairing by pairing
import json,sys
key=sys.argv[-1]; T=[]
L=lambda f:{(x['i'],x['j'],x['game']):x['winner']==key for x in map(json.loads,open(f'results/{f}/games.jsonl'))}
for p in sys.argv[1:-1]:
    a,b=map(L,p.split(':')); c={}
    for R,s in ((a,1),(b,-1)):
        for k,w in R.items(): c[k[:2]]=c.get(k[:2],0)+s*w/10
    v=list(c.values()); m=sum(v)/len(v); se=(sum((x-m)**2 for x in v)/len(v)/(len(v)-1))**.5; T.append((m,se)); print(p,round(100*m,2),'±',round(196*se,2))
print('mean',round(100*sum(m for m,_ in T)/len(T),2),'±',round(196*sum(s*s for _,s in T)**.5/len(T),2))
