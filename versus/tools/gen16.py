# Dragonite v1.14's matches against Tyranitar v1.12 and Salamence v1.5, from v1.13's
import re,os
S15='79534031ba5b90f95b16ff3258eecec47d0f8799'; D14='57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0'; P='engine/patches/salamence_v15_look.patch'
SETUP=f'd114={D14} s15d={S15}+{D14}:{P}'
for n,o in [('tyranitar25','tyranitar21'),('tyranitar26','tyranitar22'),('salamence27','salamence25'),('salamence28','salamence26')]:
    t=open(f'results/{o}/run.sh').read(); assert t.count(o+'.lock')==1; t=t.replace(o+'.lock',n+'.lock')
    t,k=re.subn(r'd113=\S+( in full>)? s14=\S+( in full>)?',SETUP,t); assert k==1,(n,k)
    t=re.sub(r'^# Dragonite v1\.13 is .*$',"# Dragonite v1.14 is Dragonite's opponent memory around Salamence v1.5 with a patch of its own (s15d; mv=, ms=), which chooses its team preview too (mb).\n# So it needs a processor with AMX (lscpu | grep amx_tile).",t,flags=re.M)
    t=t.replace('Dragonite v1.13','Dragonite v1.14'); t=re.sub(r'\bd113\b','d114',t)
    a=':mv=$W/s14/salamence/target/release/salamence-engine:'; assert t.count(a)==1; t=t.replace(a,':mb:mv=$W/s15d/salamence/target/release/salamence-engine:')
    a='habit=ladder,wont=0.5"'; assert t.count(a)==1; t=t.replace(a,'habit=ladder,wont=0.5,pgames=6,pmost=0.9,pvnet=own,look=$W/d114/engine/$N/look_v114.bin,lshare=0.3"')
    assert not re.search(r's14|d113|v1\.13|c3614310',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Dragonite v1.13','Dragonite v1.14'))
    open('.gitignore','a').write(f'/results/{n}/games*.jsonl\n/results/{n}/mem\n')
