# Salamence v1.8 against the newest three with open sheets, sets of three, without AMX: v1.7's matches with v1.8's build and ":top=wide:t8=1:tw=0.25" at the end of SAL_SET. Dragonite's own mover stays Salamence v1.7's program.
import os
O,D='a8775b4bbb6901786c6681964bb8af6df2a9ae80','1a6589c9813421bed2e62a8bb2466cf81ac30fce'
get=lambda f:open(f'results/{f}/run.sh').read()
def sub(t,a,b): assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
for a,b in (('salamence33','salamence36'),('tyranitar40','tyranitar44'),('metagross22','metagross35')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a)
    t=sub(t,f' s17={O}',f' s18={D}')
    t=sub(t,':pvgrid=1:pn=35; unset SAL_NET   # what v1.7 needs: v1.6\'s with w8=battle',":pvgrid=1:pn=35:top=wide:t8=1:tw=0.25; unset SAL_NET   # what v1.8 needs: v1.7's with top=wide:t8=1:tw=0.25, which bring in the network salamence/nets/v18-wide.bin")
    t=t.replace(a,b).replace('$W/s17/','$W/s18/'); c=t.split('\n')
    c[1]=c[1].replace('Salamence v1.7','Salamence v1.8').replace('v1.8 (a8775b4b)','v1.8 (1a6589c9)'); t='\n'.join(c)
    t=t.replace("as the ladder's machine has none:","as in all our matches so far, so the scores compare (the ladder's machine has had AMX since December 31, 2026):")
    assert 'Salamence v1.8' in c[1] and '$W/s18/engine' in t and '/s18/salamence/target' in t and "has none" not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); h=m[:i].replace('Salamence v1.7','Salamence v1.8'); assert 'v1.8' in h
    open(f'results/{b}/match.json','w').write(h+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
