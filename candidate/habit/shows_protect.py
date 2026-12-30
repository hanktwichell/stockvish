import json,sys,glob,collections
G=sys.argv[1]; P={'Protect','Detect','Spiky Shield','Baneful Bunker','King\'s Shield','Silk Trap','Burning Bulwark','Obstruct','Kings Shield','Max Guard','Endure'}
for u,h in ((3,1),(55,2),(105,4),(157,8),(207,0)):
    c=collections.Counter()
    for f in glob.glob(f'{G}/{u}/logs.*.jsonl'):
        games={ (g['g']):g for g in map(json.loads,open(f.replace('logs.','games.')))}
        for l in map(json.loads,open(f)):
            p='p2' if games[l['g']]['p1']=='us' else 'p1'; L=l['log']; L=L if isinstance(L,list) else L.split('\n'); t=0; req=False; prot1=False; fnt=set()
            for x in L:
                y=x.split('|')
                if len(y)<2: continue
                if y[1]=='turn': t=int(y[2]); c['turns']+=1; moved=False
                if y[1]=='move' and y[2].startswith(p):
                    c['moves']+=1; 
                    if y[3] in P: c['protects']+=1; prot1|=t==1
                if y[1]=='switch' and y[2].startswith(p) and t>0:
                    s=y[2][:3]
                    if s in fnt: fnt.discard(s)
                    else: c['switches while standing, incl. forced by moves']+=1
                if y[1]=='faint' and y[2].startswith(p): fnt.add(y[2][:3])
            c['games']+=1; c['protect on turn 1']+=prot1
    print('habit',h,dict(c))
