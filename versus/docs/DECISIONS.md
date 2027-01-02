# Versus: decisions

New entries go at the end. An entry that is overturned gets a new one that names it. Dates are 2026; "by" a date means it is recorded then
and the day it was decided is not. Where no reason is written, none was given.

## Owner

| No. | Date | Decision | Why, evidence |
|---|---|---|---|
| 1 | by Dec 24 | 10 games for every pairing of teams; none skipped, even once a set is decided | It also keeps the comparison between matches clean |
| 2 | by Dec 24 | Live pages updated every 5 minutes with the real games | reason not given |
| 3 | by Dec 24 | Use as many cloud machines as needed; matches run at the same time, in new cloud sessions | reason not given |
| 4 | date not recorded | Keep matching the most recent versions of each engine | reason not given |
| 5 | date not recorded (first such matches set up Dec 24) | Run closed-sheet battles as well as open ones for the top engines | reason not given |
| 6 | Dec 24 | The results page links only battles between current versions; older pages stay at their addresses | reason not given |
| 7 | date not recorded (in the Elo page by Dec 24) | A separate Elo row for every version, never combined | reason not given |
| 8 | Dec 23 | Numbering: a new design gets the next whole number, an improvement the next 0.1 | reason not given. Full rule in `docs/WORKING_TOGETHER.md` |
| 9 | Dec 26-27 | Metagross v0.2 matches against Dragonite, Salamence, Tyranitar v1.10 and Tyranitar v1.11, though it is a candidate | reason not given |
| 10 | by Dec 24 | Send the owner a message with each final score | reason not given |
| 11 | by Dec 24 | Dragonite v1.7 against Tyranitar v1.5, in place of a Dragonite v1.8 that did not exist yet | Its candidate had not beaten v1.7 in its own tests at the time |

## Session

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 12 | by Dec 24 | Matches are played under ladder conditions (Showdown's simulator, hidden information, each engine through its own harness) | From Tyranitar v1.2 on it could guess hidden sets; open-team scores can't be compared with these | Open teams in one simulator, as in the first match |
| 13 | by Dec 24 | Memories last the whole match, one for each half of the pairings; they start empty | These versions learn from earlier games. It overstates what memory is worth compared with the ladder | |
| 14 | by Dec 24 | One machine a match, two games at a time | A game keeps about two cores busy and engines think for a fixed time, so more load would weaken them | |
| 15 | Dec 25 (agreed with the integrator) | From Dragonite v1.8 on, only closed-sheet matches count toward the Elo | The ladder is played closed, and open sheets change who wins (Salamence does 6 to 10 points better with them) | Counting open-sheet matches |
| 16 | Dec 26 | Tyranitar v1.10 plays through v1.9's harness | As in its own test; its commit's harness has Dragonite v1.9's changes, which aren't its own | |
| 17 | Dec 27 | Tyranitar v1.11 plays through its own commit's harness | Its session asked. Differences from v1.10's results may partly come from the harness | |
| 18 | Dec 26 | Salamence v1.3 was not matched | v1.4 followed within hours | |
| 19 | date not recorded | A page's title names the side in seat A first | reason not given | |

## Integrator

| No. | Date | Decision | Why, evidence |
|---|---|---|---|
| 20 | Dec 26 | The Elo fit halves a step that does not lower the cost (commit `b2a43e854`) | The fit did not always settle: Tyranitar v1.10 had come out about 120 points too low |

## Session, the round with Dragonite v1.12 and Tyranitar v1.12

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 21 | Dec 27 | Dragonite v1.12's opening book (`book=`) is left out of matches | Its session said it does nothing with our 15 teams | |
| 22 | Dec 27 | The new round uses Dragonite v1.12 before its ladder round | It is frozen | Playing Tyranitar v1.12 against Dragonite v1.9 |

## Session, the round with Dragonite v1.13 and Salamence v1.5

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 23 | Dec 28 | Salamence v1.5 is matched although it isn't on the ladder | Its session says it is finished and the version worth matching on machines with AMX, and v1.6 would play about like it there | |
| 24 | Dec 28 | No Salamence v1.6 matches now | On our machines, which have AMX, v1.6 runs without `pvgrid=1` and would repeat v1.5's results; its session agrees. v1.6 with `pvgrid=1` on a machine without AMX is possible later, but Dragonite v1.13 needs AMX for its moves | Matching v1.6 on AMX machines |

## Session, the round with Dragonite v1.14

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 25 | Dec 28 | Dragonite v1.14 is matched against Salamence v1.5 and Tyranitar v1.12, open and closed, before it is on the ladder; its match against v1.13 isn't repeated here | The owner's standing request to match the newest versions (4). Its own session played 1,000 games of v1.14 against v1.13 | Repeating v1.14 against v1.13 |
| 26 | Dec 28 | Dragonite v1.14's four matches are left running, although its session asked to hold them and v1.14 will not go on the ladder | The owner asked not to skip or cut short battles (see 1). The owner was asked whether to stop them; no answer yet. The Dragonite session agrees finishing is no loss | Holding or stopping the matches |

## Session, the round with Dragonite v1.14.1

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 27 | Dec 28 | Dragonite v1.14.1 is matched without AMX, against Salamence v1.6 and Tyranitar v1.12. For v1.6 this replaces 24's "no matches now". Salamence v1.6 against Tyranitar v1.12 without AMX isn't planned for now (reason not given) | v1.14.1 is made for the ladder machine, which has no AMX; v1.6 is the Salamence version for such machines | Matching it against Salamence v1.5 |
| 28 | Dec 29 | Dragonite v1.14's matches are played to the end. Closes the open point in 26 | The owner: "keep cooking, tell me when it's done" | Stopping them |
| 29 | Dec 29 | Dragonite v1.14's four matches are taken out of the pages' link lists (`tools/relink.py`); their pages stay at their addresses | v1.14.1 is the newer version | |

## Session, the round with Dragonite v1.15

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 30 | Dec 29 | Dragonite v1.15 is matched against Salamence v1.6 and Tyranitar v1.12, started without asking, without AMX, as v1.14.1's closed matches were | The owner's standing request to keep battling the newest versions (4). Same conditions give pairing-by-pairing comparisons with `salamence30` and `tyranitar28` | |
| 31 | Dec 29 | v1.15 is matched with closed sheets only | Its session made it for closed sheets only; with open sheets v1.14.1 stays newest | Matches with open sheets |
| 32 | Dec 29 | Salamence v1.6 against Tyranitar v1.12, "not planned for now" in 27, is now proposed to the owner (with Metagross v0.3 against the newest three; eight matches). Not decided: none starts without a yes | They have never played, and v1.6 is on both ladders since Dec 29 | |
| 33 | Dec 29 | Both v1.15 matches play Dragonite with `style=cautious`, not `greedy` (`00ae799ab`); match sessions that had begun start from 0. The memory setting stays the matches' `mw=0.9/4`, not the ladder's `0.9/8@0.8`, and the result notes say so | The Dragonite session asked: v1.15 chooses its own moves, so the style counts, and it was tested with cautious. Why `mw` stays: reason not given | `style=greedy`, as first set up |
| 34 | Dec 29 | The owner's "keep cooking, tell me when it's done" (also quoted in 28) is not taken as a yes to the eight matches proposed in 32; they stay unstarted | Why it was not taken as a yes: reason not given | Starting the eight matches |
| 35 | Dec 29 | v1.14.1's closed-sheet matches (`salamence30`, `tyranitar28`) are taken out of the pages' link lists; its open-sheet ones stay | v1.15 is the newer version with closed sheets; with open sheets v1.14.1 stays newest (31) | |

## Session and owner, the round with Metagross v0.3

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 36 | Dec 30 | The eight matches proposed in 32 are played (`metagross9`-`14`, `tyranitar30`, `31`; started 01:44 UTC). Closes 32 and 34 | The owner: "yes, start all eight matches". They are the last pairs of current versions that had not met | |
| 37 | Dec 30 | All eight are played without AMX, Salamence's program with `pn=35`; Metagross's preview has no cap (its full 8 s) | The ladder's machine has no AMX; `pn=35` is a little under what it usually manages. Why Metagross's preview is not capped: reason not given | |
| 38 | Dec 30 | Metagross v0.3 plays closed sheets with its ladder memory settings (book: the match's), and open sheets with default settings and no memory, although its project has not tested it with open sheets and the best-of-three ladder still has v0.2 | Settings as its project gave them; v0.3's memory is for closed sheets only. Why v0.3 and not v0.2 with open sheets: reason not given | |

## Session, Tyranitar v1.13

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 39 | Dec 30 | Tyranitar v1.13 takes v1.12's place in the running matches (`metagross13`, `14`, `tyranitar30`, `31`), and two are added against Dragonite (`tyranitar32` v1.14.1 open, `tyranitar33` v1.15 closed): ten matches (`d2ff661b9`, started 01:52 UTC). The four sessions set up for v1.12 were archived, with no games and nothing pushed. Changes the list in 36. Decided by the Versus session; the owner was being told at the time | v1.13 became final at 01:42 UTC; the owner's standing request to keep battling the newest versions (4) | Playing v1.12 in those matches |
| 40 | Dec 30 | Gives the reasons 37 and 38 lacked: Metagross's preview has no cap, and v0.3 is also played with open sheets | Its program has no search cap like `pn=`. The owner approved "Metagross v0.3 ... each with open and closed sheets" | |
| 41 | Dec 30 | Tyranitar v1.12's matches are taken out of the pages' link lists (`tools/relink.py`); their pages stay at their addresses | v1.13 replaced v1.12 | |

## Session, Metagross v0.4

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 42 | Dec 30 | Metagross v0.4 is matched with closed sheets against Dragonite v1.15, Salamence v1.6 and Tyranitar v1.13, without AMX (`metagross15` to `17`; started 17:14 UTC), under the conditions of `metagross10`, `12`, `14`, with its ladder setting `pk=0.5` | The owner's standing request to match each newest version (4). Same conditions give pairing-by-pairing comparisons with v0.3 | |
| 43 | Dec 30 | No open-sheet matches for v0.4. The owner is told and can ask for them | With open sheets it plays as v0.3 did but for the Imprison repair, and the ladder keeps v0.2 for best of three | Open-sheet matches of v0.4 |

## Session, the round with Tyranitar v1.14

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 44 | Dec 31 | Tyranitar v1.14 is matched without AMX against Salamence v1.6 (open and closed sheets), Dragonite v1.14.1 (open) and v1.15 (closed), Metagross v0.3 (open) and v0.4 (closed): `tyranitar34` to `37`, `metagross18`, `19`, with v1.13's match settings; started 04:02 UTC | The owner's standing request to match each newest version (4). Same conditions give pairing-by-pairing comparisons with v1.13. v1.14 is final per its session; the owner allowed it although it missed one of its conditions | |
| 45 | Dec 31 | With open sheets Metagross v0.3 plays against v1.14, not v0.4 | With open sheets they differ only by an Imprison repair, and this keeps the comparison with `metagross13` clean | v0.4 with open sheets |

## Session, the round with Dragonite v1.16

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 46 | Dec 31 | Dragonite v1.16 is matched with closed sheets only, against Tyranitar v1.14 and Metagross v0.4, 2,250 games each, without AMX (`tyranitar38`, `metagross20`; set up in `9c97f4d7d`, started about 07:00 UTC). It replaces v1.15 in the closed-sheet links. All games are played, with no early reading | v1.16 is final, for closed sheets only for now; matching each newest version is the owner's standing request (4). Compared pairing by pairing with v1.15's `tyranitar37` and `metagross15` | |
| 47 | Dec 31 | v1.16's match against Salamence (to be `salamence32`) waits for Salamence's v1.7 result, due about 13:10 to 13:30 UTC. If the candidate `a8775b4bb` passes, it is played as v1.7; otherwise v1.6 (`8b0896f8a`) | Which version is Salamence's newest depends on that result | Starting it now |
| 48 | Dec 31 | Dragonite v1.16 is also matched with open sheets, against Tyranitar v1.14 and Metagross v0.3, 2,025 games each in sets of three, without AMX (`tyranitar39`, `metagross21`; set up in `fbe53e1c5`). This overturns the "closed sheets only" of 46. v1.14.1's matches leave the current links | v1.16 passed its own open-sheet match (621-579 against v1.14.1) and plays best of three since 09:48 UTC, so it is the newest for open sheets too; the owner's standing request (4). Compared pairing by pairing with `tyranitar36` and `metagross9` | |
| 49 | Dec 31 | v1.16's matches against Salamence are played with open sheets (`salamence33`) as well as closed (`salamence32`), both after Salamence's v1.7 result. This adds to 47 | As in 47 and 48 | |
| 50 | Dec 31 | Salamence v1.7 (`a8775b4bb`, final 13:26 UTC) is current in place of v1.6 and is matched against the newest three with open and closed sheets, without AMX: `salamence32`, `33` (Dragonite v1.16), `tyranitar40`, `41` (Tyranitar v1.14), `metagross22` (v0.3, open, as in 45), `metagross23` (v0.4, closed); set up in `e8880fbe3`, sessions created 13:34 UTC. Settles the "if it passes" of 47 and 49 | The owner's standing order to match each newest version (4). Its own test: level with v1.6 (+0.3 ± 2.6 points). Compared pairing by pairing with `salamence30`, `29`, `tyranitar34`, `35`, `metagross11`, `16` | |
| 51 | Dec 31 | Salamence v1.7's use with open sheets here depends on its own open-sheet test on Salamence's side (due about 18:00 UTC): if it fails, v1.6 stays the current open-sheet version and the open-sheet links go back to its matches. Qualifies 50 | Salamence keeps best of three on v1.6 until v1.7 passes that test (its D78: v1.7 has not been tried with open sheets in sets) | |
| 52 | Dec 31 | Closes the condition in 51: Salamence v1.7 (`a8775b4bb`) is current with open sheets too. The open-sheet links stay on its matches, and the plan to go back to v1.6's is dropped | It passed its own best-of-three test against v1.6 (Salamence's state file: 1,091 of 2,000 sets, 54.5% ± 1.9), and the integrator put it on best of three at 18:15 UTC in v1.6's place | Going back to v1.6's open-sheet matches |

## Session, the round with Dragonite v1.17

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 53 | Dec 31 | Dragonite v1.17 (`9b7b26e7`: v1.16 with `lshare=0.6`, same mover) is the newest version for closed sheets. If it passes its own open-sheet match against v1.16 (1,200 games, bar 600), it is also matched here with open sheets | Final per its session: 618-582 against v1.16. Its open-sheet match was still running (due about 22:15 UTC). The bar is Dragonite's own rule | |
| 54 | Dec 31 | v1.17 is matched at once with closed sheets against Salamence v1.7, Tyranitar v1.14 and Metagross v0.4, 2,250 games each, without AMX, on new machines (`salamence34`, `tyranitar42`, `metagross24`; set up in `19d007302`, sessions created 19:24 UTC). v1.16's running matches go on. Decided by the Versus session under the owner's standing order | The owner's standing order to match each newest version (4). Compared pairing by pairing with `salamence32`, `tyranitar38`, `metagross20` | |
| 55 | Dec 31 | Closes the condition in 53: Dragonite v1.17 gets no open-sheet matches here and plays closed sheets only. v1.16 stays the open-sheet and best-of-three version, and the open-sheet links stay on its matches (`tyranitar39`, `metagross21`, `salamence33`). v1.17's three closed-sheet matches go on | It did not pass its own open-sheet match against v1.16 at Dragonite's session: 595-605, bar 600 of 1,200, set beforehand (reported 21:55 UTC). README corrected in `9cb1c3fbf` | Open-sheet matches of v1.17 |

## Session, the round with Metagross v0.5

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 56 | Jan 1 | Metagross v0.5 (`0d18ce28`) is matched with closed sheets only, against Dragonite v1.17, Salamence v1.7 and Tyranitar v1.14, 2,250 games each (`metagross25` to `27`; set up in `fe2622bb1c`, started about 04:44 UTC), with its network named in `MG_NET` and v0.4's `MG_SET` without `pk=0.5`. v0.3 stays our open-sheet Metagross | On the normal ladder since 04:29 UTC; the owner's standing order to match each newest version (4). It was not tested with open sheets. Compared pairing by pairing with `metagross24`, `23`, `19`; a difference within its ± is "no clear change" | Open-sheet matches of v0.5 |
| 57 | Jan 1 | Matches stay without AMX, although the ladder's machine has had AMX since its change at 19:56-20:17 UTC Dec 31 (integrator, PR 3). The notes of the last rounds' `RESULTS.md` now say the ladder lacked it until Dec 31. A working choice of the Versus session; the owner is being told | So that scores compare with the earlier rounds | Playing this round with AMX |

## Session, the round with Metagross v0.5.1

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 58 | Jan 1 | Metagross v0.5.1 (`8b60c72b`) is matched with closed sheets only, against Dragonite v1.17, Salamence v1.7 and Tyranitar v1.14, 2,250 games each, without AMX (`metagross28` to `30`; set up in `a1ba19dad6`, started about 19:00 UTC). It is played although the integrator suggested skipping it if our matches had no memory. Compared pairing by pairing with `metagross25` to `27`; a difference within its ± is "no clear change". Decided by the Versus session | Closed-sheet matches here do keep an opponent memory, so they can show v0.5.1's one change (`open=1` with `op`: on turn 1 it partly expects what a returning opponent did from the same leads). It replaced v0.5 on the normal ladder at 18:44 UTC; the owner's standing order (4) | Skipping v0.5.1; open-sheet matches (the change is for closed sheets only) |

## Session, the round with Metagross v0.6

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 59 | Jan 2 | Metagross v0.6 (`5a9042b7`: v0.5.1's code with network `q900.bin`) is matched with closed sheets only, against Dragonite v1.17, Salamence v1.7 and Tyranitar v1.14, 2,250 games each, without AMX (`metagross31` to `33`; set up in `c523448316`, started about 04:26 UTC). Compared pairing by pairing with `metagross28` to `30`; a difference within its ± is "no clear change". Started by the Versus session under the owner's standing order | It is the newest Metagross (passed the integrator's checks at 04:13 UTC); the owner's standing order to match each newest version (4) | |

## Session, the round with Salamence v1.8

| No. | Date | Decision | Why, evidence | Rejected |
|---|---|---|---|---|
| 60 | Jan 2 | Salamence v1.8 (`1a6589c9`) is matched with closed sheets only, against Dragonite v1.17, Tyranitar v1.14 and Metagross v0.6, 2,250 games each, without AMX (`salamence35`, `tyranitar43`, `metagross34`; set up in `c4ce2e7416`, started about 14:15 UTC), with v1.7's `SAL_SET` plus `top=wide:t8=1:tw=0.25` and `pn=35`. v1.7 stays our open-sheet Salamence. Compared pairing by pairing with `salamence34`, `tyranitar41`, `metagross32`; a change within its margin is within chance | v1.8 became final for closed sheets, best of one: its own Showdown test gave +2.5 points [-0.0, +4.9] over v1.7. It is not tested with open sheets. The owner's standing order to match each newest version (4) | Open-sheet matches of v1.8 before its project has tested it there |
| 61 | Jan 2 | Salamence v1.8 (`1a6589c9`) is current with open sheets too and is matched in sets of three against Dragonite v1.16, Tyranitar v1.14 and Metagross v0.3, 675 sets (2,025 games) each, without AMX (`salamence36`, `tyranitar44`, `metagross35`; set up in `776b9ed3fe`, started about 18:25 UTC). This overturns 60's "v1.7 stays our open-sheet Salamence". Compared pairing by pairing with `salamence33`, `tyranitar40`, `metagross22`; a change within its margin is within chance; not in the Elo | Salamence's project tested v1.8 with open sheets, best of three, against v1.7: 1,013 of 2,000 sets, 50.6% ± 1.8, passed by its rule (no gain shown). The owner's standing order to match the newest versions (4) | |
