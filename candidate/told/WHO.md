# The repaired harness with tiles: who plays what (Jan 2)

The manager's conditions 2 and 3 ([`../docs/DECISIONS.md`](../docs/DECISIONS.md), Jan 2, 07:29). **In the gap between `copy` and `student`, as soon as a helper's part of `copy` says ALL DONE and its files are on its branch.** Nothing else may compute beside it.

| Machine | `cleanu`, 100 games a unit | then |
|---|---|---|
| helpers 1 to 6, 8 | unit K (the helper's number) | |
| helper 7 | unit 7 | `tiles.sh`, 90 games against the player that seals |

**Rule, written before any of these games.** 800 games of `g4` with `told.patch` against itself, two seconds a move, the teams and recordings of the fault search (600 were asked for; the two more are there because two more machines are free). Both sides are the same, so there is no score.
- **It holds if** no game has a fault (illegal or stand-in move of ours or the referee's, timeout, crash, a break of the runner, a move over 3 s, a preview over 8 s) and no choice is refused twice in one game for the same reason. Read once with `clean.py DIR cleanu 8` when all eight units are there. A first refusal is read by hand and listed.
- **The sealing test holds if** `tiles.sh` says SEAL HOLDS: at least one first refusal (so the test bites), the same move never again, nothing else refused, no stand-in, illegal move, crash or timeout, nothing too slow.
- **If either fails, the strength test is played without the repair** and bar 6 is reported as it then is.

    git fetch -q origin claude/youthful-thompson-ap1qo2
    git -C /root/st checkout -q --detach COMMIT
    cd /root/st && bash candidate/match/pairs.sh /root/swarm claude/garchomp-helper-K cleanu K K

It changes `/root/swarm/vs/g4` where it stands: the harness, not the program, whose sum must stay that of [`../final/programs.txt`](../final/programs.txt). Helper 7 afterwards, 20 minutes:

    cd /root/st && bash candidate/told/tiles.sh /root/swarm /root/seal

Report: the line "starts ... programs", the unit's last line, and from helper 7 the whole of `/root/seal/seal.txt` and the last line of `tiles.sh`.
