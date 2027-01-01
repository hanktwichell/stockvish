#!/bin/bash
# copies the unit files unopened to the branch and pushes
cd /home/user/vgc-engine && [ "$(git branch --show-current)" = claude/garchomp-track-2 ] || exit 1
D=candidate/tracks/2/raw/cleanh; mkdir -p $D; cp -n /root/swarm/keep/cleanh.*.txz $D/ 2>/dev/null; git add $D; git diff --cached --quiet && { echo "nothing new"; exit 0; }
git commit -qm "Track 2: fault search cleanh, $(ls $D | grep -c 'cleanh\.[0-9]*\.txz') units so far, files unopened

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21XdN3ytKMNZ5MUA6KG"
for i in 1 2 3 4; do git push -q origin claude/garchomp-track-2 2>&1 | grep -v remote:; [ -z "$(git log origin/claude/garchomp-track-2..HEAD --oneline)" ] && break; sleep $((2**i)); done; git status -sb | head -1; git log -1 --format='%H %s'
