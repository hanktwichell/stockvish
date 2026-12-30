import json,sys,glob,collections
G=sys.argv[1]
for u,h in ((3,1),(55,2),(105,4),(157,8),(207,0)):
    c=collections.Counter(); ex=[]
    for f in glob.glob(f'{G}/{u}/logs.*.jsonl'):
        games={g['g']:g for g in map(json.loads,open(f.replace('logs.','games.')))}
        for l in map(json.loads,open(f)):
            p='p2' if games[l['g']]['p1']=='us' else 'p1'; L=l['log']; L=L if isinstance(L,list) else L.split('\n'); early=False; last=''
            for i,x in enumerate(L):
                y=x.split('|')
                if len(y)<2: continue
                if y[1]=='turn': early=True; seen=set(); fnt=set(); t=int(y[2])
                if y[1] in('move','cant'): early=False; last=x
                if y[1]=='upkeep': early=False
                if y[1]=='switch' and y[2].startswith(p) and 't' in dir():
                    # chosen switches come before every move of the turn
                    k='chosen (before any move)' if early else 'later (move, faint)'
                    c[k]+=1
                    if early and h==4: ex.append(L[max(0,i-4):i+1])
            t=0
    print(h,dict(c)); [print('   ',e) for e in ex[:6]]
