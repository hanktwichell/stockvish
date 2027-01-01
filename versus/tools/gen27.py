# Metagross v0.5.1 against the newest three with closed sheets, without AMX: v0.5's matches with v0.5.1's build, open=1 in MG_SET and op in its player line (open=1 does nothing without it); the other sides unchanged
import os
O,D='0d18ce284c3428717e9deebead5e73382adedbe7','8b60c72b87a9b592ac26841f5cd076b88f04b87a'
get=lambda f:open(f'results/{f}/run.sh').read()
def sub(t,a,b): assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
for a,b in (('metagross25','metagross28'),('metagross26','metagross29'),('metagross27','metagross30')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a)
    t=sub(t,f'm05={O}',f'm051={D}'); t=sub(t,':recall=1 MG_BOOK=',':recall=1:open=1 MG_BOOK=')
    t=sub(t,'mem=MEM:bk:own:tp=$W/book/book.json:path=$W/metagross.sh','mem=MEM:bk:own:op:tp=$W/book/book.json:path=$W/metagross.sh')
    c=[y for y in t.split('\n') if y.startswith('# New in v0.5: ')]; assert len(c)==1
    t=t.replace(c[0],"# New in v0.5.1: open=1 with the player option op. On turn 1 it partly expects what a returning opponent did from the same leads in earlier games. The network is v0.5's, named in MG_NET (without it an old one plays, silently).")
    t=t.replace(a,b).replace('/m05/','/m051/').replace('Metagross v0.5 ','Metagross v0.5.1 '); assert 'm05/' not in t and 'm05=' not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); h=m[:i].replace('v0.5','v0.5.1'); assert 'v0.5.1' in h
    open(f'results/{b}/match.json','w').write(h+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
