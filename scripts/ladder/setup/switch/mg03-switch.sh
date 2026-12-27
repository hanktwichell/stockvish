#!/usr/bin/env bash
# Metagross moves to v0.3 on the normal ladder between two games; best of three stays on v0.2
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishmetagross; V=/home/user/vgc-engine/ladder/versions.json; [ -x $S/metagross-v0.3/engine.sh ] || exit 2
touch $S/STOP-$B
while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done
mv $S/STOP-$B $S/used-stop-$B-03
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
flock $S/publish.lock node $S/mg03-setup.js && flock $S/publish.lock node $S/ace-next.js $B || { echo "not switched"; exit 1; }
flock $S/publish.lock node -e 'const fs=require("fs"),f=process.argv[1],d=JSON.parse(fs.readFileSync(f));d.versions.find(v=>v.version==="metagross-0.2").end=null;fs.writeFileSync(f+".tmp",JSON.stringify(d,null,1)+"\n");fs.renameSync(f+".tmp",f)' $V   # v0.2 goes on in best of three
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
sleep 1; echo "SWITCHED $(date -u +%T)"
