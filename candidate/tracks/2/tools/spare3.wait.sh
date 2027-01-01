#!/bin/bash
# wait.sh FIRST-END: until that job's two files are packed or the loop ends, at most 85 minutes; then commits and pushes them unopened
J=$1; end=$(( $(date +%s) + 5100 )); f=/root/spare/spare/switcher2.$J
packed() { [ "$(grep -c "switcher2.$J\..*xz$" /root/spare3.txt)" = 2 ]; }
while [ $(date +%s) -lt $end ] && pgrep -f spare3.start.sh >/dev/null && ! packed; do sleep 15; done
date -u; pgrep -f spare3.start.sh >/dev/null && echo "loop runs" || echo "LOOP ENDED"; cat /root/spare3.txt; wc -c /root/spare/spare/err.txt; tail -1 /root/swarm/keep/status.txt; packed || { wc -l $f.*.txt 2>/dev/null; exit 0; }
cd /home/user/vgc-engine; D=candidate/tracks/2/raw/spare; cp $f.{twin,seen}.txt.xz $D/; git add $D
git commit -qm "Track 2: runs $J of switcher2, unopened

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21XdN3ytKMNZ5MUA6KG"
for i in 1 2 3 4; do git push -q origin claude/garchomp-track-2 2>&1 | grep -v remote:; [ -z "$(git log origin/claude/garchomp-track-2..HEAD --oneline)" ] && break; sleep $((2**i)); done
git status -sb | head -1; git rev-parse HEAD; sha256sum $D/switcher2.$J.*
