# What could be worth 1.5 points or more against strangers (paper, Dec 31)

Asked for by the manager, without the January 7 limit. Nothing was played for this page. Numbers marked * are my reckoning, not measurements.

**Bad news first: I know of nothing that our own numbers let reach 1.5 points against strangers who hold the same teams.** Idea 1 is the only one not ruled out, at about 1 in 6. A check of about 50 machine-hours could rule it out.

*Corrected at 10:10 UTC after a measurement (`lab/share.py`): I had made idea 1 look too weak and its check too easy.*

| | What | Reachable | Odds of 1.5 or more | Cost if it survives its check |
|---|---|---|---|---|
| **1** | A judge taught by about 20 times more games | about +1.4 on Showdown (0 to +3)* | 1 in 6* | 900 machine-hours, about two weeks* |
| **2** | A team chosen for this bot by a far wider screen | +2 (-2 to +5) on the ladder*, **0 in bars 1 to 4** | 1 in 8* | 100 machine-hours, then 250 to 500 ladder games* |
| **3** | Knowing within the first game what kind of player this is | under +1* | 1 in 25* | 110 machine-hours* |

## 1. A judge taught by far more games
- **Why the failures don't rule it out:** they were small steps (four more rounds, two wide rounds, other targets, a teacher). Much more data paid each time: eight times the games gave 51.5 ± 0.45 in quick games, `r8` over `c64` gave 51.54 ± 0.65 at one second.
- **Against it:** the two wide rounds together gave only 50.52 ± 0.64, and each round taught less than the one before.
- **Reach, measured since:** five times the games (`c64` to `r8`) took away 12% [4, 19] of the judge's squared error inside a search, and won 1.54 ± 0.65 in the simulator, 0.78 ± 0.68 on Showdown with fresh teams. At the same pace 20 times more would take 21% and win about 1.75 times as much: **+1.4 on Showdown.** It needs the wide network, because the narrow one looked full, and that one is slower.
- **The check: how much would a perfect judge win?** `candidate/judge/README.md` has the rule. Quick games name the best of three moves on 2,000 turns; where that isn't ours, both are played out in about 240,000 new games. **Drop if the middle is under 7.2 points a game** (1.5 divided by those 21%). About 50 machine-hours on the track machines. I expect 4 (1 to 9); 1 in 5 that it survives.

## 2. A team chosen for this bot
- **Why the failures don't rule it out:** our tests give both sides the same teams, so they can't see it. On the ladder, one engine with two teams differed by 105 ± 72, 182 ± 88 and 240 ± 92 rating points (`ladder/docs/STATE.md` on main).
- **Against it:** those were worse teams than ours. Looking for a better one than Team S has failed since (N2 +0.9 ± 3.3, the last retuning +0.5 ± 0.9, four long runs whose gains vanished on fresh games).
- **The check:** screen 6,522 tournament teams with this bot against the 60 ladder teams, then the best three and today's `d-00` on new seeds at one second, 8,000 games each. **Drop if the best isn't +3 over `d-00` with the lower end above 0.** About 95 machine-hours*; I expect +2, 1 in 4 that it survives.
- **It would help every one of the owner's bots.** It wouldn't make Garchomp better than Salamence, which can play the same team. It is also the Teams project's field.

## 3. What kind of player is this?
- **Why the failures don't rule it out:** knowing a habit from the first turn was worth +7.35 ± 1.14. What failed was leaning on a guess.
- **Against it:** the reader we tried could lean in only 13 to 23% of the turns of a *first* game against engines. Leaning in every turn gained 3.84 ± 1.08 against one engine, so that is under +1*. Leaning on a copy of people cost 10.9, on a player who draws their moves 11.2.
- **Checked and closed (Dec 31, 12:13):** track 1's `told` arm, a reading fitted beforehand on 1,500 other games against the very engine, gave **-0.38 ± 1.66** over 6,000 games a side; its rule asked for +2 in the middle. It guessed unseen replies a little better (first guess right 34 to 35% instead of 31 to 32%), and that brought nothing. Shown against two engines at 1,800 steps a move only; it says nothing about people.

## Looked at and left out
- **Better guesses at hidden sets:** the next step up in what we know added nothing (53.7 against 54.2).
- **Not pretending the guess is true:** 49.3 ± 2.4 at full depth.
- **Longer or wider search, exact endgames, tidier dice:** all causes together +0.72 ± 0.46.
- **Choosing the four better:** 24 true games a plan found nothing among the plans we list. Searching the preview's table ten times as deep gave 50.30 ± 1.35 (track 6).
- **More human games:** no larger set was found.
- **Averaging our four engines' moves** (the integrator's test, points a turn on judged positions): 0.45 ± 0.31 better than the best single engine of its day, then 0.62 ± 0.31 worse than the next one. Four engines are also too slow for one core.

## What I would do
**Only the check of idea 1**, approved by the manager for the track machines; the fault search keeps its helpers. Idea 2 only if the owner cares more about the ladder than about beating Salamence. Nothing here can enter the build frozen on January 8.
