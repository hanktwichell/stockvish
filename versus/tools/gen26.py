# Metagross v0.5 against the newest three with closed sheets, without AMX: v0.4's matches with v0.5's build, its network (MG_NET; without it the old one plays) and no pk=0.5; the other sides unchanged
import os
O,D='ef59aac25bc7c9cde8746a5eeb0a266ff4448a85','0d18ce284c3428717e9deebead5e73382adedbe7'
get=lambda f:open(f'results/{f}/run.sh').read()
def sub(t,a,b): assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
for a,b in (('metagross24','metagross25'),('metagross23','metagross26'),('metagross19','metagross27')):
    os.makedirs(f'results/{b}',exist_ok=True); t=get(a)
    t=sub(t,f'm04={O}',f'm05={D}')
    t=sub(t,':recall=1:pk=0.5 MG_BOOK=%s\\n',':recall=1 MG_BOOK=%s MG_NET=%s\\n'); t=sub(t,'"$W/book/book.json" "$W/m04/metagross/target','"$W/book/book.json" "$W/m05/metagross/nets/q128.bin" "$W/m04/metagross/target')
    c=[y for y in t.split('\n') if y.startswith('# pk=0.5, new in v0.4')]; assert len(c)==1
    t=t.replace(c[0],"# New in v0.5: the network nets/q128.bin, named in MG_NET (without it the old network plays, silently), and v0.4's pk=0.5 is gone.")
    t=t.replace("as the ladder's machine has none:","as in all our matches so far, so the scores compare (the ladder's machine has had AMX since December 31, 2026):")
    t=t.replace(a,b).replace('/m04/','/m05/').replace('Metagross v0.4','Metagross v0.5'); assert 'm04' not in t and 'pk=0.5 MG' not in t,b
    open(f'results/{b}/run.sh','w').write(t); os.chmod(f'results/{b}/run.sh',0o755)
    m=open(f'results/{a}/match.json').read(); i=m.index('"links"'); open(f'results/{b}/match.json','w').write(m[:i].replace('v0.4','v0.5')+'"links": [["../elo/", "Engine Elo"]]}\n')
    if f'/results/{b}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{b}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
