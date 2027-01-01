# Dragonite v1.16 against the newest Tyranitar and Metagross without AMX; tyranitar38 and metagross20 have closed sheets, gen23.py's open ones. Its settings are v1.14.1's of salamence30 with w8=battle and its own mover (engine/docs/STATE.md on its branch, "v1.16's");
# the other side is that of tyranitar37 and metagross15, unchanged
import os,re
D,M='176bfa5873ad36b7cb98d5c6538432e20885bb7f','a8775b4bbb6901786c6681964bb8af6df2a9ae80'
get=lambda f:open(f'results/{f}/run.sh').read(); l1=lambda t,s:[x for x in t.split('\n') if x.startswith(s)][0]
spec=l1(get('salamence30'),'export A_SPEC='); assert spec.count('wont=0.5,')==1 and spec.count('/s16d/')==1 and spec.count('/d1141/')==1
spec=spec.replace('wont=0.5,','wont=0.5,w8=battle,').replace('/s16d/','/s17e/').replace('/d1141/','/d116/')
setup=f'd116={D} s17e={M}+{D}:engine/patches/salamence_v16_preview_time.patch'
for a,b in (('tyranitar37','tyranitar38'),('metagross15','metagross20')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a); k='d1141' if a=='salamence30' else 'd115'; v='v1.14.1' if k=='d1141' else 'v1.15'
    x=l1(t,'# run.sh W'); rest=[w for w in x.split('setup.sh W ')[1].rstrip('.').split() if w.split('=')[0] not in (k,'s16d','s16e')]
    t=t.replace(x,'# run.sh W, where W was made by ../../setup.sh W '+' '.join([setup]+rest)+'.').replace(l1(t,'export A_SPEC='),spec)
    c=l1(t,f'# Dragonite {v} '); 
    if c.startswith(f'# Dragonite {v} against'): c=[y for y in t.split('\n') if y.startswith(f'# Dragonite {v} ') and ' against ' not in y][0]
    t=t.replace(c,"# Dragonite v1.16 is Dragonite's opponent memory around a mover of its own (s17e; mv=, ms=): Salamence's a8775b4bb, a candidate with a new battle network (w8=battle), with a time limit for previews. It chooses the team preview too (mb).")
    t=t.replace(a,b).replace(f'$W/{k}/','$W/d116/').replace('Dragonite '+v,'Dragonite v1.16'); assert k+'/' not in t and 's16d' not in t and 's16e' not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace(v,'v1.16')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
