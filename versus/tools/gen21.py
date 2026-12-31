# Tyranitar v1.14 against the newest three, open and closed sheets, without AMX: the matches of v1.13 with v1.14 in its place, same settings
import os
O,N='b259b8a74de990c1cee66cba4e1f930a700ec943','fa6ba893b16a32d5bfe69de4699812d5dc7b65bd'
for a,b in (('tyranitar30','tyranitar34'),('tyranitar31','tyranitar35'),('tyranitar32','tyranitar36'),('tyranitar33','tyranitar37'),('metagross13','metagross18'),('metagross17','metagross19')):
    os.makedirs(f'results/{b}',exist_ok=True); t=open(f'results/{a}/run.sh').read(); assert t.count(O)==1 and t.count('t113')>=3
    t=t.replace(a,b).replace(O,N).replace('t113','t114').replace('v1.13','v1.14'); open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace('v1.13','v1.14')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
