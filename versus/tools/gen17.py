# Dragonite v1.14.1's matches against Tyranitar v1.12 and Salamence v1.6 without AMX, from v1.14's
import re,os
S15='79534031ba5b90f95b16ff3258eecec47d0f8799'; S16='8b0896f8ad117529aa256e08ba48906280168b40'; D14='57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0'; D141='669ed34fa3804d9d5fa88f9a904460c2aae04f43'
for n,o in [('tyranitar27','tyranitar25'),('tyranitar28','tyranitar26'),('salamence29','salamence27'),('salamence30','salamence28')]:
    t=open(f'results/{o}/run.sh').read(); assert t.count(o+'.lock')==1; t=t.replace(o+'.lock',n+'.lock')
    t=t.replace(D14,D141).replace('Dragonite v1.14','Dragonite v1.14.1').replace('salamence_v15_look','salamence_v16_look').replace(S15,S16).replace(S15[:8],S16[:8]).replace('Salamence v1.5','Salamence v1.6').replace('what v1.5 needs','what v1.6 needs')
    t=re.sub(r'\bd114\b','d1141',t); t=re.sub(r'\bs15d\b','s16d',t); t=re.sub(r'\bs15\b','s16',t)
    t,k=re.subn(r'^# So it needs a processor with AMX.*$',"# Without AMX, as the ladder's machine has none: SAL_NOTILES turns it off for every Salamence program, and pn=35 stops a preview at 35 searches, a little under what that machine usually manages (median 42 for Dragonite, 39 for Salamence).",t,flags=re.M); assert k==1
    t=t.replace(' Salamence needs a processor with AMX (lscpu | grep amx_tile).','').replace(' (Salamence needs a processor with AMX: lscpu | grep amx_tile)','')
    a='pvnet=own,look='; assert t.count(a)==1; t=t.replace(a,'pvnet=own,pvgrid=1,pn=35,look=')
    if n.startswith('salamence'):
        a='pvnet=own; unset SAL_NET'; assert t.count(a)==1; t=t.replace(a,'pvnet=own:pvgrid=1:pn=35; unset SAL_NET')
    a='[ -n "$MINUTES" ]'; assert t.count(a)==1; t=t.replace(a,'export SAL_NOTILES=1\n'+a)
    assert not re.search(r'v1\.5|79534031|57d75356|\bs15|d114\b|AMX: lscpu|AMX \(lscpu',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    m=open(f'results/{o}/match.json').read().replace('Dragonite v1.14','Dragonite v1.14.1').replace('Salamence v1.5','Salamence v1.6')
    open(f'results/{n}/match.json','w').write(m)
    if f'/results/{n}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(f'/results/{n}/games*.jsonl\n/results/{n}/mem\n')
