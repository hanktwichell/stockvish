import re,os,json
MC='7c52c5f27a45ffd695d1154cf33d42232298de5c'; S14='a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e'
def one(t,a,b):
    assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
def sub1(p,b,t,**k):
    t,c=re.subn(p,lambda m:b,t,flags=re.M,**k); assert c==1,(p,c); return t
W={False:"""# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s\\nexec %s "$@"\\n' "$W/book/book.json" "$W/m02/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
""",True:''}
def mspec(ots): return 'eng:2000:ots:pv=8000:ad:path=$W/m02/metagross/target/release/metagross-engine' if ots else 'eng:2000:cts:pv=8000:ad:tp=$W/book/book.json:path=$W/metagross.sh'
MET='{"key": "metagross", "name": "Metagross", "sprite": "ani/metagross.gif", "colour": "#a98fd8", "ink": "#1b2114"%s}'
for n,o,drop in [('metagross1','salamence19','s'),('metagross2','salamence20','t'),('metagross3','salamence20','s'),('metagross4','salamence21','s'),('metagross5','salamence22','t'),('metagross6','salamence22','s')]:
    t=open(f'results/{o}/run.sh').read(); ots='sets of three' in t; side='B' if '%s_KEY=%s'%('B',{'s':'salamence','t':'tyranitar'}[drop]) in t else 'A'
    old,oldname,oldv={'s':('s14','salamence','Salamence v1.4'),'t':('t110','tyranitar','Tyranitar v1.10')}[drop]
    t=one(t,o+'.lock',n+'.lock')
    t=re.sub(re.escape(oldv)+r'(?: \((?:a2f16218|c1970a17)\))?','Metagross v0.2'+(' (7c52c5f2)' if ots else ''),t.replace("# Tyranitar v1.10's program plays through v1.9's harness","# TYRLINE") if drop=='t' else t)
    # setup line
    if drop=='s': t,k=re.subn(r'\bs14=(<a2f16218 in full>|'+S14+')',lambda m:'m02='+('<7c52c5f2 in full>' if '<' in m[1] else MC),t); assert k==1
    else: t,k=re.subn(r't110=(?:<c1970a1 in full>|[0-9a-f]{40}) t19=(<a47ea9f in full>|[0-9a-f]{40})',lambda m:'m02='+('<7c52c5f2 in full>' if '<' in m[1] else MC),t); assert k==1
    t,k=re.subn(r"^# TYRLINE.*\n",'',t,flags=re.M); assert k==(drop=='t')
    t=one(t,f'{side}=$W/{"s14" if drop=="s" else "t19"}/engine',f'{side}=$W/m02/engine'); t=one(t,f'{side}_KEY={oldname}',f'{side}_KEY=metagross')
    t=sub1(rf'^export {side}_SPEC=.*$',f'export {side}_SPEC="{mspec(ots)}"',t)
    if drop=='s': t,k=re.subn(r'^export SAL_SET=.*\n','',t,flags=re.M); assert k==1
    else: t,k=re.subn(r' TYR_TRUST=\S+','',t); assert k==1
    t=re.sub(r"every other team of (Salamence|Tyranitar)'s",lambda m:"every other team of "+('Metagross' if side=='B' else m[1])+"'s",t)
    t=t.replace("Salamence needs a processor with AMX (lscpu | grep amx_tile)","Metagross needs a processor with AMX (lscpu | grep amx_tile)").replace("(Salamence needs a processor with AMX: lscpu","(Metagross needs a processor with AMX: lscpu") if drop=='s' else t.replace("Salamence needs a processor with AMX","Both need a processor with AMX")
    if drop=='s':
        t=t.replace(" Salamence's settings are those of its salamence/docs/HANDOFF.md, with its new memory of the opponent.","").replace("# Salamence's settings are those of its salamence/docs/HANDOFF.md, with its new memory of the opponent. ","# ").replace("# Salamence's referee puts","# Metagross's referee puts")
    else: t=re.sub(r"^# TYR_TRUST: .*\n",'',t,flags=re.M); t=re.sub(r" Tyranitar's closed-ladder settings; TYR_TRUST.*$",'',t,flags=re.M)
    c="# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).\n"
    t=one(t,'[ -n "$MINUTES" ]',c+W[ots]+'[ -n "$MINUTES" ]')
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    m=open(f'results/{o}/match.json').read().replace(oldv,'Metagross v0.2'); lines=m.split('\n'); 
    for x,l in enumerate(lines):
        if f'"key": "{oldname}"' in l: lines[x]=l[:l.index('{')]+MET%(', "word": "Violet"' if side=='A' else '')+l[l.rindex('}')+1:]
        if '"note"' in l: 
            q=l.replace('and both remember the earlier games of the set','and Metagross, unlike the other, remembers nothing of the earlier games of the set').replace('and both remember earlier games','and Metagross, unlike the other, remembers no earlier games'); assert q!=l,l; lines[x]=q
    m='\n'.join(lines); json.loads(m); open(f'results/{n}/match.json','w').write(m)
