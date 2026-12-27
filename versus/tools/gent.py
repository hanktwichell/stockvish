import re,os,json
OC,NC='c1970a17d1890a5bf64061f40e3d8431628a3ad0','61d36946a11468962ad4e5b79d23cad514e1b96e'
for n,o in [('tyranitar13','tyranitar11'),('tyranitar14','salamence20'),('tyranitar15','tyranitar12'),('tyranitar16','salamence22')]:
    t=open(f'results/{o}/run.sh').read(); one=lambda a,b:(t.count(a)==1 or exit((n,a,t.count(a)))) and t.replace(a,b)
    t=one(o+'.lock',n+'.lock'); t=t.replace(OC,NC).replace('c1970a17','61d36946').replace('<c1970a1 in','<61d3694 in')
    t,k=re.subn(r"^# Tyranitar v1\.10's program plays.*$","# Nothing sets TYR_TURN: v1.11 needs it on the ladder only (tyranitar/docs/PLAYER.md).\nunset TYR_TURN",t,flags=re.M); assert k==1
    t,k=re.subn(r' t19=(<a47ea9f in full>|[0-9a-f]{40})','',t); assert k==1
    t=one('B=$W/t19/engine','B=$W/t111/engine'); t=re.sub(r'\bt110(?==|/)','t111',t).replace('Tyranitar v1.10','Tyranitar v1.11')
    assert not re.search(r't110|t19|v1\.10|c1970|a47ea',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Tyranitar v1.10','Tyranitar v1.11'))
