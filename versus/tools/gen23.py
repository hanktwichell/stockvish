# Dragonite v1.16 against the newest Tyranitar and Metagross with open sheets, without AMX: v1.14.1's matches (tyranitar36, metagross9) with w8=battle and v1.16's own mover; the other side unchanged
import os
D,M='176bfa5873ad36b7cb98d5c6538432e20885bb7f','a8775b4bbb6901786c6681964bb8af6df2a9ae80'
get=lambda f:open(f'results/{f}/run.sh').read(); l1=lambda t,s:[x for x in t.split('\n') if x.startswith(s)][0]
setup=f'd116={D} s17e={M}+{D}:engine/patches/salamence_v16_preview_time.patch'
for a,b in (('tyranitar36','tyranitar39'),('metagross9','metagross21')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a); x=l1(t,'# run.sh W')
    rest=[w for w in x.split('setup.sh W ')[1].rstrip('.').split() if w.split('=')[0] not in ('d1141','s16d')]
    t=t.replace(x,'# run.sh W, where W was made by ../../setup.sh W '+' '.join([setup]+rest)+'.')
    s=l1(t,'export A_SPEC='); assert s.count('wont=0.5,')==1 and s.count('/s16d/')==1 and s.count('style=greedy')==1 and s.count('mw=0.9/4/0.35')==1 and ':um' not in s,s
    c=[y for y in t.split('\n') if y.startswith('# Dragonite v1.14.1 ') and ' against ' not in y]; assert len(c)==1,c
    t=t.replace(s,s.replace('wont=0.5,','wont=0.5,w8=battle,')).replace(c[0],"# Dragonite v1.16 is Dragonite's memory of the set around a mover of its own (s17e; mv=, ms=): Salamence's a8775b4bb, a candidate with a new battle network (w8=battle), with a time limit for previews. It chooses the team preview too (mb).")
    t=t.replace(a,b).replace('/s16d/','/s17e/').replace('/d1141/','/d116/').replace('Dragonite v1.14.1','Dragonite v1.16'); assert 'd1141' not in t and 's16d' not in t and '1.14.1' not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace('v1.14.1','v1.16')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
