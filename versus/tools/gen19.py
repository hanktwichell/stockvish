# Tyranitar v1.13 and Metagross v0.3 against the newest three and each other, open and closed sheets, without AMX:
# each run.sh is put together from the lines of the earlier matches (Dragonite, Salamence, Tyranitar unchanged) and Metagross's settings
import re,os,json
H={'d115':'30ceec1c2c858c2c729b51198ab9971f480eed33','d1141':'669ed34fa3804d9d5fa88f9a904460c2aae04f43','s16':'8b0896f8ad117529aa256e08ba48906280168b40','t113':'b259b8a74de990c1cee66cba4e1f930a700ec943','m03':'54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c'}
NAME={'d115':'Dragonite v1.15','d1141':'Dragonite v1.14.1','s16':'Salamence v1.6','t113':'Tyranitar v1.13','m03':'Metagross v0.3'}
P=lambda c,f:f"+{H[c]}:engine/patches/salamence_v16_{f}.patch"
SETUP={'d115':f"d115={H['d115']} s16e={H['s16']}"+P('d115','look')+P('d115','preview_time'),'d1141':f"d1141={H['d1141']} s16d={H['s16']}"+P('d1141','look')}
line=lambda f,start:[l for l in open(f'results/{f}/run.sh') if l.startswith(start)]
def spec(f,start):
    x=line(f,'export '+start+'_SPEC='); assert len(x)==1; return x[0].split('=',1)[1].strip()
# (spec, comments and variables) of each side; closed, open
SP={('d115',0):spec('tyranitar29','A'),('d1141',1):spec('tyranitar27','A'),('s16',0):spec('salamence31','B'),('s16',1):spec('salamence29','B'),('t113',0):spec('tyranitar29','B').replace('t112','t113'),('t113',1):spec('tyranitar27','B').replace('t112','t113'),
    ('m03',0):'"eng:2000:cts:pv=8000:ad:mem=MEM:bk:own:tp=$W/book/book.json:path=$W/metagross.sh"',('m03',1):'"eng:2000:ots:pv=8000:ad:path=$W/m03/metagross/target/release/metagross-engine"'}
X={'d115':line('tyranitar29','# Dragonite v1.15 has'),'d1141':line('tyranitar27','# Dragonite v1.14.1 is'),
   's16':line('salamence31','export SAL_SET='),'t113':[line('tyranitar29','# Nothing sets TYR_TURN')[0].replace('v1.12','v1.13')]+line('tyranitar29','unset TYR_TURN')}
MGW=r"""# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1 MG_BOOK=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m03/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
"""
KEY={'d':'dragonite','s':'salamence','t':'tyranitar','m':'metagross'}
SIDE={'d':('Dragonite','#f6a53c','Orange'),'s':('Salamence','#5fa3d6','Blue'),'t':('Tyranitar','#7fa65a','Green'),'m':('Metagross','#a98fd8','Violet')}
for n,a,b,ots in [('metagross9','d1141','m03',1),('metagross10','d115','m03',0),('metagross11','s16','m03',1),('metagross12','s16','m03',0),('metagross13','m03','t113',1),('metagross14','m03','t113',0),('tyranitar30','s16','t113',1),('tyranitar31','s16','t113',0),('tyranitar32','d1141','t113',1),('tyranitar33','d115','t113',0)]:
    v=(a,b); has=lambda k:any(x[0]==k for x in v); st=' '.join(SETUP.get(x,f'{x}={H[x]}') for x in v)
    KA,KB=(KEY[x[0]] for x in v); A,B=(SIDE[x[0]][0] for x in v)
    cond=['SAL_NOTILES'] if has('s') or has('d') else []
    if has('m'): cond.append('MG_NOTILES')
    t='#!/bin/bash\n'+(f"# {NAME[a]} against {NAME[b]} in sets of three with open team sheets, as on the best-of-three ladder: every ordered pairing of the 15 teams, 3 sets each,\n# all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.\n" if ots else
      f"# {NAME[a]} against {NAME[b]} with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them\n# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.\n")
    t+=f"# run.sh W, where W was made by ../../setup.sh W {st}.\n# Two games at a time, as each keeps two cores busy: one process for every other team of {B}'s. MINUTES: stop starting games after that long; run it again to go on.\n"
    t+=f'cd "$(dirname "$0")" || exit 1\nW=$1; N=data/candidates\nexec 9>/tmp/versus-{n}.lock; flock -n 9 || {{ echo "already running"; exit 1; }}\n'
    t+=f'export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/{a}/engine B=$W/{b}/engine A_KEY={KA} B_KEY={KB} TEAMS=../teams.txt OUT=${{OUT:-.}}\n'
    if ots:
        t+="# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.\n"+f"# {A}'s referee puts the natures on the sheets, as the ladder does.\n"
    else: t+="# Those that remember the opponent do so for the whole match, one memory for each half of the pairings\n"
    trust=' TYR_TRUST='+('0.3/0.05/0.5/0.95' if ots else '0.65/0.05/0.2/0.95') if has('t') else ''
    if trust: t+="# TYR_TRUST: what Tyranitar expects of a player it doesn't know (tyranitar/docs/PLAYER.md)\n"
    t+='export '+('ROUNDS=9 SETS=3 SPLIT=2' if ots else 'ROUNDS=10 SPLIT=2')+trust+'\n'
    for x in v: t+=''.join(X.get(x,[])) if x!='s16' else ''
    t+=f'export A_SPEC={SP[a,ots]}\nexport B_SPEC={SP[b,ots]}\n'
    if has('s'): t+=''.join(X['s16'])
    if has('m'): t+=("# Metagross v0.3 (54f7c92e) has no memory with open sheets, and its default settings, as its project gave them.\n" if ots else "# Metagross v0.3 remembers returning opponents with closed sheets (past, own, recall; mem=, bk, own), with the settings of the ladder.\n"+MGW)
    t+="# Without AMX, as the ladder's machine has none: these turn it off."+(" pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages." if 'SAL_NOTILES' in cond else '')+(" Metagross's preview has the full 8 s." if has('m') else '')+'\nexport '+' '.join(c+'=1' for c in cond)+'\n'
    t+='[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))\necho ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half\n'
    os.makedirs('results/'+n,exist_ok=True); open(f'results/{n}/run.sh','w').write(t); os.chmod(f'results/{n}/run.sh',0o755)
    mem='and Metagross, unlike the other, remembers nothing of the earlier games of the set' if ots and has('m') else 'and both remember the earlier games of the set' if ots else 'and both remember earlier games'
    note=f"Played in sets of three with open team sheets, as on the best-of-three ladder: each side sees the other's items, moves and natures, {mem}. All three games are always played." if ots else f"Played with closed team sheets, as on the normal ladder: neither side sees the other's sets, spreads or picks, {mem}."
    q=lambda x,w:json.dumps({'key':KEY[x[0]],'name':SIDE[x[0]][0],'sprite':f'ani/{KEY[x[0]]}.gif','colour':SIDE[x[0]][1],'ink':'#1b2114',**({'word':SIDE[x[0]][2]} if w else {})})
    m='{"title": '+json.dumps(f'{NAME[a]} against {NAME[b]}, {"open" if ots else "closed"} sheets')+',\n "'+('sets": 3' if ots else 'rounds": true')+',\n "note": '+json.dumps(note)+',\n "a": '+q(a,1)+',\n "b": '+q(b,0)+',\n "links": [["../elo/", "Engine Elo"]]}\n'
    json.loads(m); open(f'results/{n}/match.json','w').write(m)
    if f'/results/{n}/mem' not in open('.gitignore').read(): open('.gitignore','a').write(''.join(f'/results/{n}/{x}\n' for x in ('games.jsonl','games.logs.jsonl','games.replays.jsonl','mem')))
