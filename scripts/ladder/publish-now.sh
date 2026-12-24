cd /home/user/vgc-engine

node ladder/record.js /tmp/claude-0/s/101101452924/scratchpad/ladder/games >/dev/null
git add ladder; git diff --cached --quiet && exit 0
git commit -q -m "Ladder: results update" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_012Cc21WUrJ4VMAR48UmsLGY"
git push -q origin main && git push -q origin main:claude/gifted-goldberg-pftqj9
