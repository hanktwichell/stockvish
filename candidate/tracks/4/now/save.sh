#!/bin/bash
# save.sh search | match | spare FIRST-END: puts finished files unopened on claude/garchomp-track-4 and checks that they arrived. Called with TRAIL = the closing lines every commit of a session needs.
# search: new units (and recordings) of cleanh from W/keep and the status lines; match: the same for second1; spare: the two packed files of a finished spare job.
set -e; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; ME=claude/garchomp-track-4; [ "$(git branch --show-current)" = $ME ] || { echo "wrong branch"; exit 1; }; R=candidate/tracks/4/raw; W=${W:-/root/swarm}
case ${1:?} in
  search) D=$R/cleanh; mkdir -p $D; for f in $W/keep/cleanh.*.txz; do cmp -s $f $D/${f##*/} || cp $f $D/; done; n=$(ls $D | grep -v rec | grep -c txz); M="Raw games of job cleanh, $n units from 2201 on, unopened"
    if [ -s $R/status.txt ]; then sort -u -s $R/status.txt $W/keep/status.txt > $R/status.new; mv $R/status.new $R/status.txt; else sort -u $W/keep/status.txt > $R/status.txt; fi; F="$D $R/status.txt";;
  match) D=$R/second1; mkdir -p $D; for f in $W/keep/second1.*.txz; do cmp -s $f $D/${f##*/} || cp $f $D/; done; n=$(ls $D | grep -c txz); M="Raw games of job second1, $n units from 41 on, unopened"; grep second1 $W/keep/status.txt > $R/second1.status.txt; F="$D $R/second1.status.txt";;
  spare) D=$R/spare; mkdir -p $D; for a in twin seen; do cp /root/spare/spare/switcher2.${2:?}.$a.txt.xz $D/; done; M="Spare runs $2 of switcher2, both arms, unopened"; F=$D; sha256sum $D/switcher2.$2.*;;
  *) exit 1;; esac
for f in $D/*.t*z $D/*.xz; do [ ! -e $f ] || xz -t $f; done
git add $F; git diff --cached --quiet -- $F && { echo "nothing new"; exit; }; git commit -qm "$M${TRAIL:+

$TRAIL}" -- $F; git push -q origin HEAD:refs/heads/$ME 2>&1 | grep -v '^remote:' || true
[ "$(git ls-remote origin refs/heads/$ME | cut -f1)" = "$(git rev-parse HEAD)" ] && echo "on $ME: $(git log -1 --format='%H %s')" || { echo "NOT SENT"; exit 1; }
