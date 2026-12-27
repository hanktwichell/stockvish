# sync.sh "message": copy finished lever tests into the repository, commit, merge main, push
S=/tmp/claude-0/s/078040111694/scratchpad; cd /home/user/vgc-engine; R=candidate/results/phase1
for o in $S/runs/p2/*.out $S/runs/p4/*.out $S/runs/p5/*.out; do d=$(dirname $o); [ -s $o ] || continue; n=$(basename $o .out); for e in out txt; do sed "s|$S/||g" $d/$n.$e > $R/$n.$e; done; done
git add candidate; git diff --cached --quiet && { echo "nothing new"; exit; }
git commit -q -F - <<M
$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21XYDz7tqqmuCY71YFC
M
git fetch -q origin main && git merge -q --no-edit origin/main; for k in 1 2 3; do git push -q origin claude/youthful-thompson-ap1qo2 2>/dev/null && break; sleep 4; done; git fetch -q origin claude/youthful-thompson-ap1qo2; git status -sb | head -2; git log -2 --format='%h %s'
