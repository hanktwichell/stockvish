# the round with Tyranitar v1.12 and Dragonite v1.12: run.sh and match.json from the last round's
import re,os
T1,T2='61d36946a11468962ad4e5b79d23cad514e1b96e','fb5280ef8c84b9f03cd882c9067837fdb8edb90e'
D1,D2='1d1c9eba4656e7d620798c23b54cafa4b4b3e822','c4dcef458b26f68b84c15c54fca088e4c74f5567'
for n,o in [('tyranitar17','tyranitar13'),('tyranitar18','tyranitar14'),('tyranitar19','tyranitar15'),('tyranitar20','tyranitar16'),('salamence23','salamence19'),('salamence24','salamence21')]:
    t=open(f'results/{o}/run.sh').read(); assert t.count(o+'.lock')==1; t=t.replace(o+'.lock',n+'.lock')
    for a,b in [(T1,T2),('61d36946','fb5280ef'),('<61d3694 in','<fb5280e in'),(D1,D2),('1d1c9eba','c4dcef45'),('<1d1c9eb in','<c4dcef4 in'),('Tyranitar v1.11','Tyranitar v1.12'),('Dragonite v1.9','Dragonite v1.12'),('v1.11 needs it','v1.12 needs it'),('unset TYR_TURN','unset TYR_TURN TYR_LADDER')]: t=t.replace(a,b)
    t=re.sub(r'\bt111\b','t112',t); t=re.sub(r'\bd19\b','d112',t)
    if 'A_KEY=dragonite' in t or 'B_KEY=dragonite' in t:
        c=':cts:' in t; x='rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:'+('um:' if c else '')
        assert t.count('rc=6:rh=$N/human_policy_v14.json:')==1,n; t=t.replace('rc=6:rh=$N/human_policy_v14.json:',x)
    assert not re.search(r't111|d19\b|v1\.11|v1\.9|1d1c9|61d36|rh=',t),(n,re.findall(r'.*(?:t111|d19\b|v1\.11|v1\.9|1d1c9|61d36|rh=).*',t))
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Tyranitar v1.11','Tyranitar v1.12').replace('Dragonite v1.9','Dragonite v1.12'))
