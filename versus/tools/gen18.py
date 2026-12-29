# Dragonite v1.15's matches with closed sheets against Tyranitar v1.12 and Salamence v1.6 without AMX, from v1.14.1's
import re,os
D141='669ed34fa3804d9d5fa88f9a904460c2aae04f43'; D15='30ceec1c2c858c2c729b51198ab9971f480eed33'
for n,o in [('tyranitar29','tyranitar28'),('salamence31','salamence30')]:
    t=open(f'results/{o}/run.sh').read()
    def r(a,b,k=1):
        global t
        assert t.count(a)==k,(a,t.count(a)); t=t.replace(a,b)
    r(o+'.lock',n+'.lock'); t=t.replace(D141,D15).replace('Dragonite v1.14.1','Dragonite v1.15')
    P=f'+{D15}:engine/patches/salamence_v16_look.patch'; r(P,P+P.replace('_look','_preview_time'))
    t=re.sub(r'\bd1141\b','d115',t); t=re.sub(r'\bs16d\b','s16e',t); r(':um:mb:mv=',':um:mo:mv=')
    t,k=re.subn(r'^# Dragonite v1\.15 is Dragonite.*$','# Dragonite v1.15 has its team preview chosen by Salamence v1.6 with two patches of its own (s16e; mv=, ms=, mo): the look at our ladder games and a time limit. It chooses every battle move itself.',t,flags=re.M); assert k==1
    r(':style=greedy:',':style=cautious:')   # it counts again, and v1.15 was tested with it
    assert not re.search(r'1\.14\.1|669ed34f|d1141|s16d',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Dragonite v1.14.1','Dragonite v1.15',1))
    if f'/results/{n}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{n}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
