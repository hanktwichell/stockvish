# older.sh, sourced by play.sh and meet.sh when OLDER=1: a rehearsal of the final test's runners against older engines in the place of the four fixed opponents, which it never touches (the manager, Jan 2, 07:58: no permission needed for it). What breaks in the scripts shows here; what breaks in the four doesn't.
# Salamence v1.3 (s13) for v1.6, in bar 4 too; Dragonite v1.12 (d112); Tyranitar v1.10's program through v1.9's harness (t110, t19); Metagross v0.2 (m02). Settings as in meet.sh and ../tracks/port/decide/decide.sh. Everything else is the runners' own. Also runs on a machine without matrix tiles.
[ "$FINAL_TEST" != 1 ] || { echo "the final test has no older engines" >&2; exit 1; }
grep -q amx_tile /proc/cpuinfo || export SAL_NOTILES=1 MG_NOTILES=1
OB=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5
printf '#!/bin/bash\nexport SAL_SET=%s\nunset SAL_NET\nexec %s "$@"\n' $OB $V/s13/salamence/target/release/salamence-engine > $G/s13.sh; printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s\nexec %s "$@"\n' $BOOK $V/m02/metagross/target/release/metagross-engine > $G/m02.sh; chmod +x $G/s13.sh $G/m02.sh
# older ENGINE SHEETS: sets D (folder whose harness plays), B_SPEC, bins
older() { local w=0.9/4 t=":tp=$BOOK" N=$V/d112/engine/data/candidates; [ $2 = ots ] && w=0.9/4/0.35
  case $1 in
    sal) [ $2 = ots ] && t= || t=":bk$t"; D=s13; B_SPEC=eng:$MS:$2:pv=8000:ad:mem=MEM:mw=$w:own:op$t:path=$G/s13.sh; bins=$V/s13/salamence/target/release/salamence-engine;;
    dra) D=d112; B_SPEC="eng:$MS:$2:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=$w:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=$([ $2 = ots ] && echo greedy || echo cautious:um):te=5:op:hb$([ $2 = ots ] || echo :bk$t):own:rp=$N/reply_v17.json:ag=1:path=$V/d112/engine/target/release/engine"; bins=$V/d112/engine/target/release/engine;;
    tyr) D=t19; B_SPEC=eng:$MS:$2:pv=7500:ad:mem=MEM:mw=$w:own:op$t:path=$V/t110/tyranitar/ladder/target/release/tyranitar-engine; bins=$V/t110/tyranitar/ladder/target/release/tyranitar-engine; export TYR_TRUST=$([ $2 = ots ] && echo 0.3/0.05/0.5/0.95 || echo 0.65/0.05/0.2/0.95);;
    met) D=m02; [ $2 = ots ] && t="path=$V/m02/metagross/target/release/metagross-engine" || t="tp=$BOOK:path=$G/m02.sh"; B_SPEC=eng:$MS:$2:pv=8000:ad:$t; bins=$V/m02/metagross/target/release/metagross-engine;; esac; }
