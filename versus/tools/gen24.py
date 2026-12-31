# Salamence v1.7 against the newest of the others, closed and open sheets, without AMX: v1.6's matches with v1.7's program, harness and w8=battle in SAL_SET. Dragonite v1.16's side is that of tyranitar38 (closed) and tyranitar39 (open)
import os
D,M='176bfa5873ad36b7cb98d5c6538432e20885bb7f','a8775b4bbb6901786c6681964bb8af6df2a9ae80'
get=lambda f:open(f'results/{f}/run.sh').read(); l1=lambda t,s:[x for x in t.split('\n') if x.startswith(s)][0]
for a,b,d in (('salamence30','salamence32','tyranitar38'),('salamence29','salamence33','tyranitar39'),('tyranitar35','tyranitar41',''),('tyranitar34','tyranitar40',''),('metagross16','metagross23',''),('metagross11','metagross22','')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a); x=l1(t,'# run.sh W')
    rest=[w for w in x.split('setup.sh W ')[1].rstrip('.').split() if w.split('=')[0] in ('t114','m03','m04')]
    new=[f'd116={D}',f's17e={M}+{D}:engine/patches/salamence_v16_preview_time.patch'] if d else []
    t=t.replace(x,'# run.sh W, where W was made by ../../setup.sh W '+' '.join(new+[f's17={M}']+rest)+'.')
    if d:
        o=get(d); t=t.replace(l1(t,'export A_SPEC='),l1(o,'export A_SPEC=')).replace(l1(t,'# Dragonite v1.14.1 is '),l1(o,'# Dragonite v1.16 is ')).replace('Dragonite v1.14.1','Dragonite v1.16').replace('/d1141/','/d116/')
        t=t.replace('Salamence v1.6 (8b0896f8)','Salamence v1.7 (a8775b4b)').replace(' (median 42 for Dragonite, 39 for Salamence)','')
    t=t.replace("Salamence's a8775b4bb, a candidate with a new battle network (w8=battle), with","Salamence v1.7's program (a8775b4bb, w8=battle) with")
    t=t.replace(a,b).replace('/s16/','/s17/').replace('Salamence v1.6','Salamence v1.7').replace('what v1.6 needs (salamence/docs/HANDOFF.md)','what v1.7 needs: v1.6\'s with w8=battle')
    s=l1(t,'export SAL_SET='); assert s.count(':wont=0.5:')==1; t=t.replace(s,s.replace(':wont=0.5:',':wont=0.5:w8=battle:'))
    assert 's16' not in t and 'd1141' not in t and '1.14.1' not in t and t.count('v1.6')==1,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace('Dragonite v1.14.1','Dragonite v1.16').replace('Salamence v1.6','Salamence v1.7')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
