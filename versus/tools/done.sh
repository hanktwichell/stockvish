#!/bin/bash
# done.sh NAME NOTES TITLE open|closed: README bullet in $S/bullet.md goes before the last round's section; links, commit, push, page check
cd /home/user/vgc-engine/versus; S=/tmp/claude-0/s/749515523639/scratchpad; [ "$4" = open ] && H='## Sets of three' || H='## Round by round'
python3 $S/putin.py $S/r.md $2 "$H" results/$1/RESULTS.md || exit 1
python3 - <<P || exit 1
S='/tmp/claude-0/s/749515523639/scratchpad/'
t=open('README.md').read();a="\n## Dragonite v1.17 against the newest versions, closed sheets, without AMX\n" if "$1" in ("metagross25","metagross26","metagross27") else "\n## Salamence v1.7 against the newest versions, without AMX\n" if "$1" in ("salamence34","tyranitar42","metagross24") else "\n## Tyranitar v1.14 against the newest versions, without AMX\n" if "$1" in ("tyranitar38","metagross20","tyranitar39","metagross21") else "\n## Dragonite v1.16 against the newest versions, without AMX\n" if "$1" in ("salamence32","salamence33","tyranitar40","tyranitar41","metagross22","metagross23") else "\n## Metagross v0.4 against the newest versions, closed sheets, without AMX\n" if "$1" in ("tyranitar34","tyranitar35","tyranitar36","tyranitar37","metagross18","metagross19") else "\n## Tyranitar v1.13 and Metagross v0.3 against the newest versions, without AMX\n" if "$1" in ("metagross15","metagross16","metagross17") else "\n## Dragonite v1.15 against Salamence v1.6 and Tyranitar v1.12, without AMX\n" if "$1" in ("tyranitar30","tyranitar31","tyranitar32","tyranitar33") or "$1" in ["metagross%d"%x for x in range(9,15)] else "\n## Dragonite v1.14.1 against Salamence v1.6 and Tyranitar v1.12, without AMX\n" if "$1" in ("tyranitar29","salamence31") else "\n## Dragonite v1.14 against Salamence v1.5 and Tyranitar v1.12\n" if "$1" in ("tyranitar27","tyranitar28","salamence29","salamence30") else "\n## Dragonite v1.13, Salamence v1.5 and Tyranitar v1.12\n" if "$1" in ("tyranitar25","tyranitar26","salamence27","salamence28") else "\n## Tyranitar v1.12, Dragonite v1.12 and Salamence v1.4\n" if "$1" in ("tyranitar21","tyranitar22","tyranitar23","tyranitar24","salamence25","salamence26") else "\n## Tyranitar v1.11 against Dragonite v1.9 and Salamence v1.4\n" if "$1" in ("tyranitar17","tyranitar18","tyranitar19","tyranitar20","salamence23","salamence24") else "\n## Salamence v1.4 against Dragonite v1.9 and Tyranitar v1.10\n" if "$1" in ["metagross%d"%x for x in range(1,9)] else "\n## Metagross v0.2 against Dragonite v1.9, Salamence v1.4 and Tyranitar v1.10\n";assert t.count(a)==1
b=open(S+'bullet.md').read(); prev=t[:t.index(a)].rstrip('\n').split('\n')[-1]
open('README.md','w').write(t.replace(a,b+a))
P
python3 $S/relink.py; git add -A .; git commit -qm "Versus: $3

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21WvDnHApJk7EsvzbvR" && git push -q origin HEAD:claude/optimistic-fermi-8y2jab 2>&1 | grep -v remote; git status -sb | head -3
sed "s/\[.salamence5.,.salamence6.,.elo.\]/['$1']/" $S/chk6.js > $S/chk7.js
(cd .. && exec python3 -m http.server 8931 >/dev/null 2>&1) & P=$!; sleep 1; cd $S && timeout 90 node chk7.js; kill $P
