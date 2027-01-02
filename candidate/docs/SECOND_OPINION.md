# `g6`: `g4` with a second opinion from the wide network

Written Jan 2, 04:43 UTC, on the manager's word (04:39), before the program exists and before any game of it. **A lead, not a result of ours:** nothing here is kept until its match says so.

## Result (Jan 2, 21:25 UTC, one look): it holds
**`g6` against `g4`: 51.54 ± 0.70 [50.84, 52.24]** over 16,000 games of real Showdown at 2 s, no fault on either side. Raw: `../results/phase1/second1/`, committed unread in `f8ba32fd3c`; output: `../results/phase1/second/second1.read.txt`; counted again by other code: the same. The manager's recount decides whether it is built on.
Always beside it:
- Salamence's idea, and its candidate for v1.8 has the same change: **`g6` isn't better than the newest Salamence because of it.**
- Development teams, machines with tiles, against our own `g4`. Closed sheets alone **not shown** (50.91 ± 1.00), open sheets 52.16 ± 0.98.
- Nothing about people, or about the ladder's machine, which searches about a third as deep.

What follows below was written before the match and stays as it was.

**What it is.** A step of our search judges about 25 outcomes with the small network and then grows the tree from one position. `g6` asks the wide network `wr1` (`cb68851a`, ours, one round of self-play after `w4`) about that one position only: it writes the menus there, and its win chance counts a quarter in the position's value. It writes the menus at the root too. Salamence's session built and tested it (commits `f328b9094a`, `d0748da467`, `1a6589c981`, settings `top=wr1:t8=1:tw=0.25`).

**What is known:** 52.0 ± 0.7 over 16,000 simulator games against v1.7's own search at equal time, 1,667 steps against 1,822, leads given, development teams, both sides seeing the true position. The setting was the best of six and then of three, the 16,000 on new seeds. v1.7 is `g4`'s engine but for rounding. By the spread between its eight lots the interval is ± 0.93, not ± 0.66 (the manager, 04:40). Only printed lines are kept there, so single games can't be recounted; in our match every game is kept.

## Bad news first
1. **Our machines search three times as deep as that test.** With AMX a 2 s move has 5,500 to 6,000 steps, not 1,822. With more steps the tree finds out by itself what the second look adds, so the gain can shrink. Nobody has measured it there.
2. **Gains of the simulator shrink in Showdown.** `r8`: 51.54 in the simulator, 51.08 in Showdown on the same kind of teams, 50.78 with new teams. There the sets are guessed and a tree is shared by up to six guesses. **I expect +1.2 here, not +2** (-0.2 to +2.3).
3. **It wouldn't make Garchomp better than the newest Salamence.** Salamence's candidate for v1.8 is the same engine: v1.7, this, and the repair of forgotten turns. What `g6` gains on v1.6 and on all others is real, if it holds; the lead over Salamence's newest stays nothing.
4. **`g4` has no version of Salamence's repair of forgotten turns** (`59f7311d11`): ours was put off until after Jan 8 (log, Jan 1, 08:15; worth 0.25 to 0.47 points by an estimate). `g6` is `g4` and the second opinion and nothing else, so it lacks it too.

## The build
`PATCH=g6.patch`: `g4.patch` and Salamence's lines, word for word where our base has the same code. `search.rs` of our base and of v1.7 before the change are the same file. Settings `$BASIC:w8=1:top=FILE:t8=1:tw=0.25`. Nothing is tuned: not the share, not the rounding, not the network.

**Checks before its first counted game**
- Without `top` it plays as `g4`: recorded turns of real Showdown games at fixed steps and a fixed seed, every line of every answer; and 240 simulator games, every preview and every choice. One difference: stop.
- With `top` and no share and no menus (`tw=0:tm=0`) the same as without. Salamence's own test of it runs at every build.
- `g4`'s tests all pass.
- On a quiet machine with AMX at 2 s: steps a move of `g6` and `g4` on the same recorded positions, two and four searches at once; slowest move, preview, memory of one process. **If `g6` loses more than 20% of its steps, the match waits and the manager hears it** (Salamence measured 8.5% at 1,822 steps).
- A trial of eight games on every machine, no winner kept.
- The reader of the results, `pairs.py`, tried on invented results of this match (`match/madeup.py`).

**The go.** The manager gets one message with the patch, its difference to Salamence's lines and what these checks say, reads the patch, and then says go or not. The tools: `../second/off.sh` (recorded turns), `../second/same.sh` (whole games), `../second/cost.py` (time and memory), `../second/WHO.md` (who plays what).

## The match, `second1`
| | |
|---|---|
| **Who** | `g6` against `g4`, all else the same: networks `r8` and `aff47bdc`, settings, harness, memory |
| **Where** | real Showdown, 2 s a move, 6.8 s for the preview, 0.7 s after a refusal, two games at once |
| **Teams** | development teams; odd units closed sheets, even units open; two games a pair with the teams swapped; a memory lasts 50 pairs |
| **Games** | **16,000: 80 units of 100 pairs** (the manager proposed 8,000; see below) |
| **Seeds** | `second1` and the unit's number, never used |
| **Machines** | tracks 2, 3, 4, 5: no fixed opponent takes part, so their rule allows it |
| **Verdict** | all games, by pairs, 95%. **Goes on: lower end above 50. Else dropped.** One look, `pairs.py DIR second1 80`, when all units are committed unread; the manager recounts |

- **Faults as in the strength test:** a crash, timeout, restart or stand-in move of either side, a move over 3 s, a preview over 8 s or a break of the runner: no score until it is explained in writing. A fault of `g6` stops its road until the manager has accepted the explanation. A pair in which the machine stood still is void by the clock's record alone.
- **No second form, no more games, no other setting near the line.**
- **Not used for it:** Salamence's own match of v1.8 (against Dragonite v1.17 and Tyranitar v1.14), whose result may come earlier. It decides nothing here, whichever way it goes.

**Why 16,000.** It costs no day: the draw is at midnight, the helpers are busy with the tests against fooling until about 22:00, and four machines play 16,000 in about 14 hours.
| True gain in Showdown | passes with 8,000 | with 16,000 |
|---|---|---|
| none | 2.5% | 2.5% |
| +0.5 | 17% | 30% |
| +1.0 | 53% | 82% |
| +1.5 | 86% | 99% |
| +2.0 | 98% | 100% |

With what I expect, and how unsure I am of it, `g6` passes about 75 times in 100 with 16,000 games and about 60 with 8,000.

**If it holds:** 600 clean games against itself on each kind of machine it is to play on (their program sums go into `final/programs.txt`), then the strength test, and a fault search of its own until the freeze. Its 16,000 games in the match are the first part of that.

## What it does to the strength test
Written into [`STRENGTH_G4.md`](STRENGTH_G4.md) before the draw and before any score: **there is one draw and one test. `g6` plays it if it has held by then, otherwise `g4`.** Last start Jan 4, 15:00 UTC, as before.

## The reader on `g6`
| Check of the reader | Again on `g6`? |
|---|---|
| Its learning, bit for bit (`same.py`); the log read on Showdown (`reading.js`) | no: none of it touches the search |
| A first meeting plays as the build without it (`first.sh`), 600 clean games | **yes**, about two hours; due for the frozen program anyway |
| Gain check, strangers, copiers, changers, real test | not again: each compared the reader with its own twin on the same search. They stand as measured **on `g4`'s search**, and every sentence says so |
| The two tests against fooling, running now | stand as measured **on `g4`'s search**. **Played again on `g6` if the reader wins its deciding match** (the manager, 04:45; see below) |
| **Deciding match** | **played on `g6`: reader against twin, both with the second opinion.** That is the build that would be shipped, and the only test that decides |

**The manager's ruling (Jan 2, 04:45 UTC).** What the reader has passed on `g4` stands "as measured on `g4`'s search". Its deciding match is played on `g6`, reader against twin. If it wins that, both tests against fooling are played again on `g6`: same rules, new seeds, from Jan 5, read by Jan 7, 24:00 UTC. **Not read or not held by then: the reader is out of the Jan 8 build, and `g6` goes without it.**

**They don't compete if `g6` is read tonight.** Strength test Jan 3 from about 02:00 to 09:30, deciding match from about 11:00 to 21:30, its last start stays Jan 4, 24:00. If hours collide, the reader waits, as before. If `g6` is dropped, everything of the reader's goes on as written.

## Bar 2 with `g6`
- **The copy** must hold `g6`: the same lines in the simulator's program, shown to play as before without `top`. Its own search gets the second opinion too, otherwise it would be a weaker player than its victim. Its entry test (71.60 ± 2.42 against Metagross v0.2, needed 55) was won without it and stands all the more.
- **Its training against the victim (E1b, 24 hours):** the accepted page says it is run again if another build than `g3` or `g4` is frozen. One machine with AMX, started by Jan 4. It found nothing better against `g3`.
- **The student** holds no copy: nothing changes but its victim.
- **The odds of bar 2 don't:** under 2 in 100. The second look makes `g6` no harder to copy.
