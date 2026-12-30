import json,glob,collections
import re
def sh(s): m=re.match(r'(\d+)\/(\d+)',s); return 0 if 'fnt' in s or not m else int(m[1])/int(m[2])
import sys
G=sys.argv[1]      # folder of the final test's trial units (KEEPLOGS=1)
for u,h in ((157,8),(207,0),(55,2)):
    c=collections.Counter()
    for f in glob.glob(f'{G}/{u}/logs.*.jsonl'):
        games={g['g']:g for g in map(json.loads,open(f.replace('logs.','games.')))}
        for l in map(json.loads,open(f)):
            p='p2' if games[l['g']]['p1']=='us' else 'p1'; o='p1' if p=='p2' else 'p2'; L=l['log']; L=L if isinstance(L,list) else L.split('\n'); hp={}; at={}; redirect=False
            for x in L:
                y=x.split('|')
                if len(y)<3: continue
                if y[1]=='turn': at=dict(hp); redirect=False       # the shares the player saw when choosing
                if y[1] in('switch','drag') and y[2][:2]==o: hp[y[2][:3]]=sh(y[4])
                if y[1] in('-damage','-heal','-sethp') and y[2][:2]==o: hp[y[2][:3]]=sh(y[3])
                if y[1]=='-singleturn' and ('Follow Me' in x or 'Rage Powder' in x): redirect=True
                if y[1]=='faint' and y[2][:2]==o: hp[y[2][:3]]=0
                if y[1]=='move' and y[2][:2]==p and len(y)>4 and y[4][:2]==o and '[spread]' not in x and not redirect:
                    a,b=at.get(o+'a',0),at.get(o+'b',0)
                    if a>0 and b>0 and abs(a-b)>.05: c['at the weaker' if at[y[4][:3]]==min(a,b) else 'at the stronger']+=1
    print(h,dict(c), f"{100*c['at the weaker']/max(1,sum(c.values())):.0f}% at the weaker")
