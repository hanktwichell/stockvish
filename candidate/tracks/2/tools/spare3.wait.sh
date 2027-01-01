#!/bin/bash
# wait.sh FIRST-END [3|4]: until that job's two files are packed or its loop ends (spare3: 1296-1416, 432-472; spare4: 792-824, 1252-1296), at most 85 minutes; then commits and pushes them unopened
J=$1; N=${2:-3}; L=/root/spare$N.txt; [ $N = 3 ] && Q=spare3.start.sh || Q='j in "792 824"'; end=$(( $(date +%s) + 5100 )); f=/root/spare/spare/switcher2.$J
packed() { [ "$(grep -c "switcher2.$J\..*xz$" $L)" = 2 ]; }
while [ $(date +%s) -lt $end ] && pgrep -f "$Q" >/dev/null && ! packed; do sleep 15; done
date -u; pgrep -f "$Q" >/dev/null && echo "loop runs" || echo "LOOP ENDED"; cat $L; wc -c /root/spare/spare/err.txt; tail -1 /root/swarm/keep/status.txt; packed || { wc -l $f.*.txt 2>/dev/null; exit 0; }
cd /home/user/vgc-engine; D=candidate/tracks/2/raw/spare; cp $f.{twin,seen}.txt.xz $D/; git add $D
git commit -qm "Track 2: runs $J of switcher2, unopened

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21XdN3ytKMNZ5MUA6KG" -- $D
for i in 1 2 3 4; do git push -q origin claude/garchomp-track-2 2>&1 | grep -v remote:; [ -z "$(git log origin/claude/garchomp-track-2..HEAD --oneline)" ] && break; sleep $((2**i)); done
git status -sb | head -1; git rev-parse HEAD; sha256sum $D/switcher2.$J.*
