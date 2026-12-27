cd /home/user/vgc-engine
bash /tmp/claude-0/s/101101452924/scratchpad/ladder/snapshot-setup.sh

node ladder/record.js /tmp/claude-0/s/101101452924/scratchpad/ladder/games >/dev/null
git add ladder scripts/ladder/setup; git diff --cached --quiet || git commit -q -m "Ladder: results update" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_012Cc21WUrJ4VMAR48UmsLGY"
bash /tmp/claude-0/s/101101452924/scratchpad/ladder/sync-main.sh
