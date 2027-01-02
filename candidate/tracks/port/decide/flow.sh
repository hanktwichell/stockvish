#!/bin/bash
# flow.sh DIR: the two Showdown runners (../real/real.sh and decide.sh) from their first run to ALL DONE without an engine: a stand-in for `node` writes rows of 100 games a run, two minutes, hardly any computing. DIR: an empty folder; a GitHub of its own stands in it, nothing leaves the machine.
# Tried: a track's branch and a helper's (hub.py), a void game in both arms, a program that breaks once, runs without either, a pair left to another machine, everything killed and started again, the change from one engine to the other, and that the branch holds every file. Left out of the copies: setup, build, the sums of programs and networks, AMX, the idle check.
# Jan 1, 2027: decide.sh ended without a word after the first run without a void game (`f=($(ls ...))` under set -e); found by track 3 with real games.
set -e; D=${1:?}; [[ $D = /* ]]; mkdir -p $D; [ -z "$(ls $D)" ] || { echo "$D isn't empty"; exit 1; }; R=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); mkdir -p $D/bin $D/hub/keep; git init -q --bare $D/hub.git; git init -q -b claude/garchomp-track-1 $D/repo; cd $D/repo; git config user.name x; git config user.email x@x
mkdir -p candidate/tracks/port candidate/build candidate/match candidate/lab/swarm; cp -r $R/candidate/tracks/port/{decide,real} candidate/tracks/port/; cp $R/candidate/match/{clock.py,died.py} candidate/match/; cp $R/candidate/build/g[57]*.patch candidate/build/; cp $R/candidate/match/refused.js candidate/match/; echo 'print("h1 h2")' > candidate/match/harness.py; echo 'import sys; sys.exit(sys.argv[1] != "check")' > candidate/tracks/port/decide/read_decide.py; cp $R/candidate/lab/swarm/hub.py candidate/lab/swarm/
python3 - <<'E'
for p, off, new in (('decide/decide.sh', ('if ! grep -q amx_tile', '[ -s $B ] && [ -x $DRA ]', 'echo "f96b90e9', 'PATCH=$BUILD.patch', 'TOP=; [', 'idle()'), {'L=$W/nets': 'L=$W/nets; mkdir -p $L $(dirname $T/$G/salamence/target/release/x) $(dirname $DRA) $(dirname $TYR); [ "$SECOND" != 1 ] || { echo d > $L/wr1.bin; TOP=:top=$L/wr1.bin; }; echo a > $T/$G/salamence/target/release/salamence-engine; echo b > $DRA; echo c > $TYR'}),
                    ('real/real.sh', ('if ! grep -q amx_tile', 'echo "f96b90e9', 'PATCH=g5.patch', 'get swarm/r8.bin', 'idle()'), {'T=${VS:-$W/vs}; [ -s $T/book': 'T=${VS:-$W/vs}', 'N=$W/nets': 'N=$W/nets; mkdir -p $N $T/g5/salamence/target/release; echo a > $T/g5/salamence/target/release/salamence-engine'})):
    p = 'candidate/tracks/port/' + p; L = open(p).read().split('\n'); assert all(sum(l.startswith(k) for l in L) == 1 for k in (*off, *new)), p
    L = [next((v for k, v in new.items() if l.startswith(k)), l) for l in L if not l.startswith(off)]; L = [l[:l.index('D=$T/d112')] if l.startswith('BASIC=') and 'D=$T/d112' in l else l for l in L]; open(p, 'w').write('\n'.join(L))
E
cat > $D/bin/node <<'E'
#!/usr/bin/env python3
import sys, os, json, time
run, arm = int(sys.argv[2]), sys.argv[3]; O = os.environ['OUT']; f, b = f'{O}/{arm}.{run}.jsonl', f'{O}/begun.{arm}.{run}.jsonl'; n = len(open(f).read().splitlines()) if os.path.exists(f) else 0
def w(p, x): open(p, 'a').write(json.dumps(x) + '\n')
w(b, dict(run=run, g='warm-up', arm=arm)); print('warm-up', file=sys.stderr); k = sum('warm' in l for l in open(b))
for g in range(n, int(os.environ['GAMES'])):
    w(b, dict(run=run, g=g, arm=arm)); time.sleep(float(os.environ.get('NAP', '0.02')))
    if (run % 4, g, k) == (0, 10, 1): w(f'{O}/void.{arm}.{run}.jsonl', dict(run=run, g=g)); sys.exit(75)
    if (run % 4, g, k, arm) == (2, 5, 1, 'read'): sys.exit(1)
    w(f, dict(run=run, g=g, arm=arm, clock=os.environ['CLOCK'].split('/')[-1], trust=os.environ.get('TYR_TRUST'), seed=os.environ['SEED'], foe=os.environ['FOE'].split('/')[-2]))
E
chmod +x $D/bin/node; export PATH=$D/bin:$PATH PAUSE=2; cat /dev/null > $D/out.txt; git add -A; git commit -qm start; git remote add origin $D/hub.git; git push -q origin HEAD:refs/heads/claude/garchomp-track-1 2>> $D/out.txt; git checkout -q -b claude/garchomp-track-3; git push -q origin HEAD 2>> $D/out.txt
echo first > $D/hub/keep/status.txt; echo older > $D/hub/keep/older.txt; python3 candidate/lab/swarm/hub.py $D/hub $D/repo claude/garchomp-helper-4 claude/garchomp-helper-4 status hello
# go NAME BRANCH FOLDER FILES COMMAND...: plays; for helpers it is killed after 5 s and started again
go() { local n=$1 b=$2 p=$3 w=$4 g; shift 4; case $b in *helper*) NAP=0.06 setsid bash "$@" >> $D/out.txt 2>&1 & g=$!; sleep 5; kill -9 -- -$g; wait $g 2>/dev/null || true; sleep 1;; *) git checkout -q $b;; esac
  timeout 300 bash "$@" > $D/last.txt 2>&1 || true; cat $D/last.txt >> $D/out.txt; git fetch -q origin +refs/heads/$b:refs/look/b 2>> $D/out.txt; h=$(git ls-tree -r --name-only refs/look/b -- $p/ | wc -l); grep -q "ALL DONE" $D/last.txt && [ $h = $w ] && echo "right: $n" || { echo "WRONG: $n, $h files on the branch, wanted $w: $(tail -2 $D/last.txt | tr '\n' ' ')"; bad=1; }; }
bad=0; P=candidate/tracks/port
go "real test, track, part 0" claude/garchomp-track-1 candidate/tracks/1/raw/real 21 $P/real/real.sh 0 $D/r0        # 4 runs x 4 files, void in both arms of the first, clock, errors, status
export ZERO=3; go "real test, part 0 on track 3 (ZERO=3)" claude/garchomp-track-3 candidate/tracks/1/raw/real 21 $P/real/real.sh 0 $D/r03; unset ZERO
git checkout -q claude/garchomp-track-3; bash $P/real/real.sh 0 $D/r0x > $D/last.txt 2>&1 || true; grep -q "part 0 is played on claude/garchomp-track-1" $D/last.txt && echo "right: without ZERO it refuses there" || { echo "WRONG: without ZERO track 3 plays part 0"; bad=1; }
go "deciding match, track, pairs 0 1 40 41" claude/garchomp-track-3 candidate/tracks/3/raw/decide 43 $P/decide/decide.sh track:3 $D/d3 - 0 1 40 41      # two engines x (4 runs x 4 files, 2 void, 2 clocks, errors), status
go "real test, helper, part 4, killed once" claude/garchomp-helper-4 swarm 23 $P/real/real.sh 4 $D/r4 $D/hub      # as part 0, and the two files it held before
mkdir -p $D/d4; touch $D/d4/skip.42; go "deciding match, helper, pairs 3 43, 42 left out, killed once" claude/garchomp-helper-4 swarm 44 $P/decide/decide.sh helper:4 $D/d4 $D/hub 3 42 43      # 23, two engines x (2 runs x 4 files, clock, errors), status
python3 - $D <<'E' || bad=1
import sys, json, glob
want = {'dra': {('940101', 'd112', None)}, 'tyr': {('940102', 't19', '0.3/0.05/0.5/0.95'), ('940102', 't19', '0.65/0.05/0.2/0.95')}}
for d in ('d3', 'd4'):
    for f in glob.glob(f'{sys.argv[1]}/{d}/decide/*/[tr]*.*.jsonl'):
        e, n = f.split('/')[-2:]; r = [json.loads(l) for l in open(f)]; k = int(n.split('.')[1]); x = {(a['seed'], a['foe'], a['trust']) for a in r}
        if [a['g'] for a in r] != list(range(100)) or len(x) > 1 or not x <= want[e] or {a['clock'] for a in r} != {f'clock.{k // 2}.jsonl'} or (e == 'tyr' and ('0.3/' in str(x)) != (k // 2 % 2 == 0)): print('WRONG rows:', f, x); sys.exit(1)
print('right: every run has games 0 to 99 once, its own seed, engine, settings and clock')
E
[ $bad = 0 ] && echo "ALL AS IT MUST" || { echo "see $D/out.txt"; exit 1; }
