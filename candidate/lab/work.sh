#!/bin/bash
# work.sh CORE BIN PAIRS SEED OUTDIR JOBS: one worker of several. Each takes the next line `name|A|B|same or own[|pairs[|seed]]` nobody has taken. N in a player is n122, SAL Salamence.
c=$1; B=$2; P=$3; SEED=$4; O=$5; mkdir -p $O/taken; D=w/mg/metagross/teams/dev.txt
while :; do got=
  while IFS='|' read -r n a b m p sd; do [ -z "$n" ] && continue; mkdir $O/taken/$n 2>/dev/null && { got=1; break; }; done < $6
  [ -z "$got" ] && break
  a=${a//N:/w/mg/metagross/nets/metagross.bin:}; b=${b//N:/w/mg/metagross/nets/metagross.bin:}; a=${a/SAL/sal:w/mg/salamence/nets/salamence.bin}; b=${b/SAL/sal:w/mg/salamence/nets/salamence.bin}
  READS=1 taskset -c $c $B "$a" "$b" ${p:-$P} 1 ${sd:-$SEED} $D $O/$n.txt ${m:-same} | sed 's|w/mg/metagross/nets/metagross.bin|N|g; s|w/mg/salamence/nets/salamence.bin|SAL|g' > $O/$n.out
  echo "$(date -u +%H:%M) $(python3 score.py $O/$n.txt)"
done
