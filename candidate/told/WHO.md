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

## The sealing test showed nothing; a better one (Jan 2, 11:50 UTC)
**What happened.** Helper 7, 11:22: 90 games, 811 decisions, 153 of them with a seal in force on our right-hand Pokémon, and **not one refusal**. By the rule above that is not SEAL HOLDS. Nothing went wrong either: no fault, slowest move 2,257 ms, preview 6,917 ms.
**Why, checked here:** at full time the program has its book of teams, and the test's teams come from the same pool. In 90 of 90 games the book holds the sealing Pokémon's very set, so our program knows what is sealed and never tries it. The quick test of 07:21 had no book. In the two games of the fault search the guess was wrong; that is the case the repair is for.
**The better test:** the same, but the sealing Pokémon has Imprison and three moves that no list of its team shows, and ours has the same three (`WRONG=1` in `seal.js`, now the default of `tiles.sh`). Tried here quickly (300 ms, no tiles, book and memory as in a match, 90 games each):

| | first refusals | the same move again |
|---|---|---|
| as ordered this morning, repaired harness | 0 | 0 |
| two unknown moves: old harness / repaired | 52 / 43 | 3 / 0 |
| three unknown moves: old harness / repaired | 66 / 55 | 3 / 0 |

**Rule, before any of its games at full time; it counts only with the manager's yes.** Helpers 1, 3, 4, 5 and 7, which wait for the others anyway, 90 games each, 450 in all (`tiles.sh /root/swarm /root/seal2 90 FROM`, FROM 0, 90, 180, 270, 360), about 16 minutes. **It holds if** all five say SEAL HOLDS, with at least 100 first refusals together: the same move never refused twice in a game, nothing else refused, no stand-in, illegal move, crash or timeout, no move over 3 s, no preview over 8 s. The old harness would show about 15 repeats in as many games (6 in 180 here). If one fails, the strength test is played without the repair. No third version of this test.

    git fetch -q origin claude/youthful-thompson-ap1qo2
    git -C /root/st checkout -q --detach COMMIT
    cd /root/st && setsid nohup bash candidate/told/tiles.sh /root/swarm /root/seal2 90 FROM > /root/seal2.txt 2>&1 < /dev/null &

Report: the whole of `/root/seal2/seal.txt` and the last line of `/root/seal2.txt`.

## Result of the second form: FAILS (read once, Jan 2, 12:06 UTC)
450 games, 724 decisions under a seal, 242 first refusals, **the same move again never**, nothing else refused, no stand-in, illegal move, crash or timeout, slowest move 2,301 ms. **But two previews over 8 s on helper 4** (8,218 and 8,233 ms). By the rule the strength test is played without the repair. Likely the program's start on a machine that had booted 28 seconds before: `seal.js` has no warm-up. Not proven. What has to hold for the repair to be in the frozen build all the same: [`../docs/DECISIONS.md`](../docs/DECISIONS.md), Jan 2, 12:08. Raw and output: `../results/phase1/told/seal2/`.
