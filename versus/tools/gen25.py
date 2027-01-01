# Dragonite v1.17 against the newest three with closed sheets, without AMX: v1.16's matches with v1.17's build and lshare=0.6 (engine/docs/STATE.md on its branch); the mover and the other side unchanged
import os
O,D='176bfa5873ad36b7cb98d5c6538432e20885bb7f','9b7b26e77246327a5d2e0a39c9cb89cd0479aa80'
get=lambda f:open(f'results/{f}/run.sh').read(); l1=lambda t,s:[x for x in t.split('\n') if x.startswith(s)][0]
for a,b in (('salamence32','salamence34'),('tyranitar38','tyranitar42'),('metagross20','metagross24')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a); assert t.count(f'd116={O}')==1 and t.count('lshare=0.3')==1
    c=[y for y in t.split('\n') if y.startswith('# Dragonite v1.16 is ')]; assert len(c)==1
    t=t.replace(c[0],"# Dragonite v1.17 is v1.16 with lshare=0.6 instead of 0.3 (how much its own look counts at team preview): Dragonite's opponent memory around a mover of its own (s17e; mv=, ms=), Salamence v1.7's program (a8775b4bb, w8=battle) with a time limit for previews. It chooses the team preview too (mb).")
    t=t.replace(f'd116={O}',f'd117={D}').replace('lshare=0.3"','lshare=0.6"').replace(a,b).replace('/d116/','/d117/').replace('Dragonite v1.16','Dragonite v1.17'); assert 'd116' not in t and t.count('lshare=0.6"')==1,b   # the mover's patch is still taken from v1.16's commit
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace('v1.16','v1.17')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
