#!/bin/bash
# second.wait.sh: watches the match second1 until a unit line isn't "0 with a fault", FAILED, the end, or 115 minutes; then copies the unit files UNOPENED to the branch and pushes. Shows no score (the status has none).
S=/root/swarm/keep/status.txt; B=$(cat /root/second.seen 2>/dev/null || grep -c . $S); end=$(( $(date +%s) + 6900 ))
while [ $(date +%s) -lt $end ] && pgrep -f '^bash candidate/match/pairs.sh /root/swarm none second1' > /dev/null; do tail -n +$((B+1)) $S | grep second1 | grep ': unit ' | grep -qv ', 0 with a fault' && break; sleep 20; done
date -u; pgrep -f '^bash candidate/match/pairs.sh /root/swarm none second1' > /dev/null && echo running || echo "NOT RUNNING"; tail -n +$((B+1)) $S; grep -c . $S > /root/second.seen; tail -3 /root/swarm/second1.txt; df -h /root | tail -1
cd /home/user/vgc-engine && [ "$(git branch --show-current)" = claude/garchomp-track-2 ] || exit 1
D=candidate/tracks/2/raw/second1; mkdir -p $D; cp -n /root/swarm/keep/second1.*.txz $D/ 2>/dev/null; [ -z "$(ls $D)" ] && { echo "no unit yet"; exit 0; }
git add $D; git diff --cached --quiet -- $D && { echo "nothing new"; exit 0; }
git commit -qm "Track 2: match second1, $(ls $D | grep -c txz) of 20 units so far, files unopened

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21XdN3ytKMNZ5MUA6KG" -- $D
for i in 1 2 3 4; do git push -q origin claude/garchomp-track-2 2>&1 | grep -v remote:; [ -z "$(git log origin/claude/garchomp-track-2..HEAD --oneline)" ] && break; sleep $((2**i)); done; git status -sb | head -1; git log -1 --format='%H %s'
