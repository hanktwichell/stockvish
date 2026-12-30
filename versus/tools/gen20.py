# Metagross v0.4 against the newest three with closed sheets, without AMX: metagross10, 12 and 14 (Metagross v0.3) with v0.4 and its one new setting, pk=0.5
import os
O,N='54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c','ef59aac25bc7c9cde8746a5eeb0a266ff4448a85'
for a,b in ((10,15),(12,16),(14,17)):
    a,b=f'metagross{a}',f'metagross{b}'; os.makedirs(f'results/{b}',exist_ok=True)
    t=open(f'results/{a}/run.sh').read(); assert t.count('recall=1 ')==1 and t.count(O)==1 and t.count('m03')>=3
    t=t.replace(a,b).replace(O,N).replace('m03','m04').replace('Metagross v0.3','Metagross v0.4').replace('recall=1 ','recall=1:pk=0.5 ')
    x="with the settings of the ladder.\n"; assert t.count(x)==1; t=t.replace(x,x+"# pk=0.5, new in v0.4: at team preview it expects, for half, what ladder opponents tend to bring (metagross/nets/picks.json, found by itself).\n")
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); open(f'results/{b}/match.json','w').write(m.replace('Metagross v0.3','Metagross v0.4'))
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
