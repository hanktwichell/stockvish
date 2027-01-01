# chk.sh STAGE SINCE: all machines, builder's commits, ladder
date -u; cd /home/user/stockvish; git fetch -q --no-tags origin +claude/youthful-thompson-ap1qo2:refs/remotes/origin/bld $(for n in 1 2 3 4 5 6 7 8; do echo +claude/garchomp-helper-$n:refs/remotes/origin/gh$n; done) $(for n in 1 2 3 4 5 6; do echo +claude/garchomp-track-$n:refs/remotes/origin/gt$n; done); git log origin/bld --since="$2" --format='%h %cd %s' --date=format-local:'%H:%M'
for n in 1 2 3 4 5 6 7 8; do echo "h$n $(git show origin/gh$n:swarm/$1.$n.status 2>/dev/null| tail -1)"; done
for n in 1 2 3 4 5 6; do echo "t$n $(git log origin/gt$n -1 --format='%cd %s' --date=format-local:'%H:%M')"; done
git show origin/gt1:candidate/tracks/1/raw/strangers/$1.0.status 2>/dev/null|tail -1; git show origin/gt6:candidate/tracks/1/raw/strangers/$1.9.status 2>/dev/null|tail -1
for n in 2 3 4 5; do git ls-tree -r --name-only origin/gt$n | grep "raw/spare/$1.*seen"; done
bash "$(git rev-parse --show-toplevel)/garchomp-manager/checks/snap.sh" 2>&1 | tail -2 | cut -c1-420
