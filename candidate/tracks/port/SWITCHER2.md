# Stage `switcher2`: who plays what

Written Jan 1, 13:49 UTC, before its first game; the reason for the split is speed alone. 4,720 runs of 20 games in both arms, seed and sizes in [`size.txt`](size.txt), rule in [`README.md`](README.md). Speeds measured in `copy2`, minutes for 16 runs, parts 0 to 9: 82, 101, 101, 96, 110, 115, 102, 90, 102, 112; a free machine 95. Expected: all parts done after 10.3 h (`python3 split.py 1.39 95 82 101 101 96 110 115 102 90 102 112`).

**Nobody reads a score before all ten parts say ALL DONE; then track 1 reads once, the builder recounts, the manager recounts.**

## The ten parts
Each machine plays its whole part with the program of the stage; the spare runs below are put into its two files before it gets there, and its program skips them. If it has begun such runs itself, its own count, and the spare ones are left out unopened.

1. Pause the fault search: `touch` the stop file, wait for "cleanh: STOPPED". Nothing else may compute beside the games.
2. Detached (`setsid nohup`), in the worktree at `f78fcbf9c`, as for `copy2`, with your part K:
   - track 1 (part 0): `bash candidate/tracks/port/run.sh switcher2 0 /root/t1port`
   - helper K (part K): `bash candidate/tracks/port/run.sh switcher2 K /root/t1port /root/swarm`
   - track 6 (part 9): `bash candidate/tracks/port/run.sh switcher2 9 /root/t1port`
3. After a restart of the machine: the same command again; look at least every two hours whether it still runs. Messages to the builder only if it fails, when spare runs were added, and once at ALL DONE. Then back to the fault search.

## The spare runs
| machine | order | for part | on | runs | wanted after the start |
|---|---|---|---|---|---|
| track 2 | 1 | 1 | helper 1 | 824 to 943 (120) | by 7.6 h (planned 3.3 h) |
| track 2 | 2 | 2 | helper 2 | 1296 to 1415 (120) | by 7.6 h (planned 6.6 h) |
| track 2 | 3 | 0 | track 1 | 432 to 471 (40) | by 8.2 h (planned 7.7 h) |
| track 3 | 1 | 6 | helper 6 | 3180 to 3303 (124) | by 7.7 h (planned 3.4 h) |
| track 3 | 2 | 4 | helper 4 | 2208 to 2359 (152) | by 8.3 h (planned 7.6 h) |
| track 4 | 1 | 8 | helper 8 | 4124 to 4247 (124) | by 7.7 h (planned 3.4 h) |
| track 4 | 2 | 9 | track 6 | 4564 to 4719 (156) | by 8.5 h (planned 7.7 h) |
| track 5 | 1 | 5 | helper 5 | 2668 to 2831 (164) | by 8.7 h (planned 4.5 h) |
| track 5 | 2 | 7 | helper 7 | 3696 to 3775 (80) | by 9.1 h (planned 6.7 h) |
| track 5 | 3 | 3 | helper 3 | 1784 to 1887 (104) | by 9.7 h (planned 9.6 h) |

1. Pause the fault search as above.
2. Worktrees, if they aren't there: `git fetch origin claude/garchomp-track-1 claude/youthful-thompson-ap1qo2`, `git worktree add --detach /root/t1 f78fcbf9c`, `git worktree add --detach /root/hand bdad724950`. (Corrected 13:53, found by track 2: first `d93e453d81` stood here, whose `spare.sh` ignores `CHUNK`; the games are the same, only slower.)
3. Your jobs one after the other, in one detached program (END is the last run plus one):

   - track 2: `setsid nohup bash -c 'for j in "824 944" "1296 1416" "432 472"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done' > /root/spare3.txt 2>&1 &`
   - track 3: `setsid nohup bash -c 'for j in "3180 3304" "2208 2360"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done' > /root/spare3.txt 2>&1 &`
   - track 4: `setsid nohup bash -c 'for j in "4124 4248" "4564 4720"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done' > /root/spare3.txt 2>&1 &`
   - track 5: `setsid nohup bash -c 'for j in "2668 2832" "3696 3776" "1784 1888"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done' > /root/spare3.txt 2>&1 &`

   "same program ..." must come at the start of each job, else it stops: then send the last 20 lines.
4. After EACH job ("ALL PLAYED"): its two `.xz` files from `/root/spare/spare/` unopened into `candidate/tracks/N/raw/spare/` on your branch (N your track), commit, push, and send the builder the commit and the two sha256. The next job runs on meanwhile; packing and pushing may run beside it, nothing else. Look at least every hour and a half.
5. After a restart of the machine: the same loop again from the job that was cut (finished runs are skipped; leave out jobs already sent).
6. After the last job back to the fault search.

## Added at 18:25 on Jan 1, after the start: the builder's side (no rule changes)
- **A spare job comes in** (commit and two sha256 from a track): `bash candidate/tracks/port/watch/spare_check.sh TRACK COMMIT switcher2 FIRST END 20 DIR` here; then this order to the machine that plays the part (K its part, N the track, END the last run plus one), while its program runs:

      set -e; mkdir -p /root/spare && cd "$(git rev-parse --show-toplevel)"
      git fetch -q origin claude/youthful-thompson-ap1qo2 && git show FETCH_HEAD:candidate/tracks/port/spare_add.py > /root/spare/spare_add.py
      git fetch -q origin claude/garchomp-track-N
      for a in twin seen; do git show COMMIT:candidate/tracks/N/raw/spare/switcher2.FIRST-END.$a.txt.xz > /root/spare/$a.xz; done
      echo "SHA_TWIN  /root/spare/twin.xz
      SHA_SEEN  /root/spare/seen.xz" | sed 's/^ *//' | sha256sum -c -
      for a in twin seen; do python3 /root/spare/spare_add.py /root/spare/$a.xz /root/t1port/switcher2/switcher2.K.$a.txt FIRST END 20; done

  Twice "added N games", N = 20 (END - FIRST). If it refuses, nothing is changed and the builder is told; if only one arm was added, at once.
- **Every hour each machine sends its unfinished games** ([`hourly.sh`](hourly.sh), since 18:18), in its checkout: helpers `ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "/root/t1port/switcher2/switcher2.K.*" > /root/hourly.txt 2>&1 < /dev/null &`, tracks 1 and 6 with `track:N` instead of `hub:/root/swarm` and without `ME`, tracks 2 to 5 with `track:N` and the files of their spare jobs in `/root/spare/spare/` and `/root/spare3.txt`. What has arrived: `bash candidate/tracks/port/watch/copies.sh`.
- **A machine is lost:** on another one with AMX, set up as above, unpack its last `hourly.switcher2.K.{twin,seen}.txt.xz` to `/root/t1port/switcher2/switcher2.K.{twin,seen}.txt` and start its command; finished games are skipped.
- **All ten ALL DONE:** `bash candidate/tracks/port/watch/gather.sh switcher2 DIR`; track 1 reads once from its own copy of the ten parts, committed unread before.
