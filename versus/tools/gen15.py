# Salamence v1.5's matches against Tyranitar v1.12 and Dragonite v1.13, from the last rounds'
import re,os
S14='a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e'; S15='79534031ba5b90f95b16ff3258eecec47d0f8799'
for n,o in [('tyranitar23','tyranitar18'),('tyranitar24','tyranitar20'),('salamence25','salamence23'),('salamence26','salamence24')]:
    t=open(f'results/{o}/run.sh').read(); assert t.count(o+'.lock')==1; t=t.replace(o+'.lock',n+'.lock')
    t=t.replace(S14,S15).replace('a2f16218',S15[:8]).replace('Salamence v1.4','Salamence v1.5').replace('what v1.4 needs','what v1.5 needs'); t=re.sub(r'\bs14\b','s15',t)
    assert t.count('pmost=0.9 ')==1; t=t.replace('pmost=0.9 ','pmost=0.9:pvnet=own; unset SAL_NET ')
    if n.startswith('salamence'):
        r=open('results/'+('tyranitar21' if ':ots:' in t else 'tyranitar22')+'/run.sh').read(); a=re.search(r'^# Dragonite v1\.13 is.*\nexport A_SPEC=.*$',r,re.M)[0]
        t,k=re.subn(r'^export A_SPEC=.*$',lambda _:a,t,flags=re.M); assert k==1
        t=t.replace('Dragonite v1.12','Dragonite v1.13').replace('d112=c4dcef458b26f68b84c15c54fca088e4c74f5567','d113=c3614310b7324fb6ba8cb18b1da978736dbf3c09 s14='+S14).replace('d112=<c4dcef4 in full>','d113=<c361431 in full> s14=<a2f1621 in full>').replace('c4dcef45','c3614310')
        t=re.sub(r'\bd112\b','d113',t)
    assert not re.search(r'd112|c4dcef',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Salamence v1.4','Salamence v1.5').replace('Dragonite v1.12','Dragonite v1.13'))
