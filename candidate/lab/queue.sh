#!/bin/bash
# queue.sh BIN PAIRS SEED OUTDIR < lines of  name|A|B|same or own.  N in a player is n122, SAL Salamence. Resumable.
B=$1; P=$2; SEED=$3; O=$4; mkdir -p $O; D=w/mg/metagross/teams/dev.txt
while IFS='|' read -r n a b m; do [ -z "$n" ] && continue
  a=${a//N:/w/mg/metagross/nets/metagross.bin:}; b=${b//N:/w/mg/metagross/nets/metagross.bin:}; a=${a/SAL/sal:w/mg/salamence/nets/salamence.bin}; b=${b/SAL/sal:w/mg/salamence/nets/salamence.bin}
  echo "== $n"; $B "$a" "$b" $P ${T:-4} $SEED $D $O/$n.txt ${m:-same} | sed 's|w/mg/metagross/nets/metagross.bin|N|g; s|w/mg/salamence/nets/salamence.bin|SAL|g' | tee $O/$n.out
done
echo "== queue ended"
