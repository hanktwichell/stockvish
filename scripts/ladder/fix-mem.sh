#!/usr/bin/env bash
# fix-mem.sh [--dry]   Corrects items in the bots' live opponent memories that an opponent only got by a swap (Trick), as the owner approved on Dec 25, 2026
# ("yes, correct them all now", and again when new ones appear). The changes are worked out on copies; then only those items are set in the live files, in one step.
# Bots reread a memory when it changes, so nothing has to stop. HARNESS: a checkout's engine/harness with fix-items. Backups and a log: $S/mem-fix/ (names inside: local only).
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; H=${HARNESS:-/home/user/vgc-engine/engine/harness}; D=$S/mem-fix/$(date -u +%m%d-%H%M%S); mkdir -p $D; chmod 700 $S/mem-fix
export SHOWDOWN_DIR=$S/ps NODE_NO_WARNINGS=1
run() { f=$1; n=$(echo "${f#$S/}" | tr / _); [ -f "$f" ] || return; cp "$f" $D/$n; cp "$f" $D/$n.fixed
  nice -n 19 node $H/opp_memory.js fix-items $D/$n.fixed $S/games $S/bo3/games > $D/$n.changes || { echo "$n: failed, not touched"; return; }
  node -e '
const fs=require("fs"),[,live,was,now,dry]=process.argv,r=f=>JSON.parse(fs.readFileSync(f,"utf8"));const A=r(was),B=r(now),ch=[];
for(const k in A)for(const s in A[k].sets||{}){const a=A[k].sets[s].item,b=B[k].sets[s].item;if(a!==b)ch.push([k,s,a,b])}
let done=0,left=0;for(let t=0;t<20&&ch.length&&!dry;t++){const m0=fs.statSync(live).mtimeMs,L=r(live);done=left=0;for(const[k,s,a,b]of ch){const q=L[k]&&L[k].sets[s];if(q&&q.item===a){q.item=b;done++}else left++}
 const tmp=live+".fix"+process.pid;fs.writeFileSync(tmp,JSON.stringify(L));if(fs.statSync(live).mtimeMs===m0){fs.renameSync(tmp,live);break}fs.unlinkSync(tmp);done=-1}
console.log(live.split("/").slice(-2).join("/")+": "+ch.length+" wrong, corrected "+done+(left?", changed meanwhile "+left:""))' "$f" $D/$n $D/$n.fixed ${1:+$DRY}; }
[ "$1" = --dry ] && DRY=dry; [ $# -gt 0 ] && shift
L="$S/mem-v1.8.json $S/mem-tyranitar-v1.8.json $S/mem-v1.5.json $S/mem-salamence-v1.2.json $S/bo3/mem-v1.8.json $S/bo3/mem-tyranitar-v1.8.json $S/bo3/mem-salamence-v1.2.json"
i=0; for f in $L; do run $f & i=$((i+1)); [ $((i%2)) = 0 ] && wait; done; wait
echo "at $(date -u +%H:%M:%S) UTC; backups in $D"
