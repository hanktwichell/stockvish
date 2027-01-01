#!/usr/bin/env bash
# Tyranitar moves to v1.12 on both ladders, each between two games. Used stop files are kept under another name.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishtyranitar; [ -x $S/tyranitar-v1.12/tyranitar-engine ] || exit 2
normal() {
  grep -q 'TYR_TRUST=0.9/0.02/0.05/0.95' $S/ace.sh || { echo 'ace.sh: settings not set'; return 1; }
  touch $S/STOP-$B
  while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done
  mv $S/STOP-$B $S/used-stop-$B
  flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
  flock $S/publish.lock node $S/t112-setup.js n fb5280ef8 && flock $S/publish.lock node $S/ace-next.js $B || { echo "normal: not switched"; return 1; }
  flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
  setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
  sleep 1; echo "normal ladder moved $(date -u +%T)"
}
bo3() {
  touch $S/STOP-$B-bo3
  while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do sleep 2; done
  mv $S/STOP-$B-bo3 $S/used-stop-$B-bo3
  sed 's/tyranitar-1\.11"/tyranitar-1.12"/; s#/tyranitar-v1\.11/#/tyranitar-v1.12/#; s#"trust": "0.3/0.05/0.5/0.95"#"trust": "0.9/0.02/0.05/0.95",\n "ladder": "open"#' $S/bo3/$B.json > $S/bo3/$B.json.tmp && mv $S/bo3/$B.json.tmp $S/bo3/$B.json
  flock $S/publish.lock node $S/t112-setup.js b fb5280ef8 || echo "bo3: note not written"
  CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
  sleep 1; echo "best of three moved $(date -u +%T)"
}
normal & bo3 & wait
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1; echo SWITCHED
