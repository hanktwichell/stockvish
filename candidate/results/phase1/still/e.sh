# after trial D: real.sh part 1 without any blow, so that read_real.py can read a whole trial with both engines
S=SCRATCH; while pgrep -f "still/d.sh" > /dev/null; do sleep 3; done; cd /home/user/vgc-engine; unset THROW NODE_OPTIONS
TRY=1 SMALL=1 MG_BIN=$S/series/mgt/release/metagross-engine GAMES=3 VS=$S/vs bash candidate/tracks/port/real/real.sh 1 $S/still/wd; echo "exit $?"
