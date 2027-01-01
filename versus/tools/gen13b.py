# Dragonite v1.13 (its preview and memory, Salamence v1.4's moves) against Tyranitar v1.12: run.sh and match.json from the last round's
import re,os
D1,D2='c4dcef458b26f68b84c15c54fca088e4c74f5567','c3614310b7324fb6ba8cb18b1da978736dbf3c09'; S14='a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e'
for n,o in [('tyranitar21','tyranitar17'),('tyranitar22','tyranitar19')]:
    t=open(f'results/{o}/run.sh').read(); t=t.replace(o+'.lock',n+'.lock').replace('Dragonite v1.12','Dragonite v1.13')
    c=':cts:' in t
    t=t.replace(f'd112={D1}',f'd113={D2} s14={S14}').replace('d112=<c4dcef4 in full>','d113=<c361431 in full> s14=<a2f1621 in full>').replace('c4dcef45','c3614310')
    t=re.sub(r'\bd112\b','d113',t)
    k=re.search(r'^export A_SPEC=.*$',t,re.M)
    mv='mv=$W/s14/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5'
    a='eng:2000:%s:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=%s:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:%s%s'%(('cts','0.9/4','um:',mv) if c else ('ots','0.9/4/0.35','',mv))
    t=t[:k.start()]+"# Dragonite v1.13 is Dragonite's team preview and memory with Salamence v1.4's moves (mv=, ms=), so it needs a processor with AMX (lscpu | grep amx_tile).\n"+f'export A_SPEC="{a}"'+t[k.end():]
    assert not re.search(r'd112|c4dcef|v1\.12(?=.*Dragonite)',t),t
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    open(f'results/{n}/match.json','w').write(open(f'results/{o}/match.json').read().replace('Dragonite v1.12','Dragonite v1.13'))
