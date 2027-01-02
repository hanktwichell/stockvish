# Metagross v0.6 against the newest three with closed sheets, without AMX: v0.5.1's matches with v0.6's commit and its network q900.bin; everything else unchanged
import os
O,D='8b60c72b87a9b592ac26841f5cd076b88f04b87a','5a9042b779cb57531cf09c2cba50c1db8cd3869d'
get=lambda f:open(f'results/{f}/run.sh').read()
def sub(t,a,b): assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
for a,b in (('metagross28','metagross31'),('metagross29','metagross32'),('metagross30','metagross33')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a)
    t=sub(t,f'm051={O}',f'm06={D}'); t=sub(t,'nets/q128.bin','nets/q900.bin')
    c=[y for y in t.split('\n') if y.startswith('# New in v0.5.1: ')]; assert len(c)==1
    t=t.replace(c[0],"# New in v0.6: the network nets/q900.bin, named in MG_NET (without it an old one plays, silently). As in v0.5.1, open=1 with the player option op: on turn 1 it partly expects what a returning opponent did from the same leads in earlier games.")
    t=t.replace(a,b).replace('/m051/','/m06/').replace('Metagross v0.5.1 ','Metagross v0.6 '); assert 'm051' not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); h=m[:i].replace('v0.5.1','v0.6'); assert 'v0.6' in h
    open(f'results/{b}/match.json','w').write(h+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
