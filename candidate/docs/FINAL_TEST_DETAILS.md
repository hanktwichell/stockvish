# The final test in detail

The page for the owner is [`FINAL_TEST.md`](FINAL_TEST.md). This file says how every bar is played and scored; the programs in [`../final/`](../final) do exactly this. **Accepted on Dec 30, with five changes accepted on Dec 31 and three additions on Jan 1** ([`DECISIONS.md`](DECISIONS.md)). Nothing is open; not frozen before Jan 8.

It runs **once**, on one frozen commit with one settings line for every part. Nothing is stopped early because it looks good or bad. If a machine breaks, its unit goes on at the first unfinished pair; no finished pair is replayed or dropped. (The one exception, a machine that stood still: "Three additions" below.) No score is printed before every game of a bar is there: the runners' status shows faults and clocks only, and `read.py` refuses missing, double or wrong units.

## Frozen before the first game
- **Tried beforehand:** the eight matches of bar 1 and four units of bar 4 were tried once before the freeze (Jan 1, 22:10 to 23:14), with 32 games of ours against the fixed opponents (and two more that were void) and 8 games of Salamence v1.6 against the simple players (trial seeds, development teams); with them 16 units of bar 3, 64 games, against the older engines and the habit players only, to see whether the programs work. Nobody looks at who won; the winners are taken out before anything is pushed (`../final/blind.py`). The final report must say so. (The manager, Jan 1, 21:32.)
- **Which build** stands in [`../final/ours.sh`](../final/ours.sh), set once at the freeze (now `g3`; `g4` if it passes its strength test): one line for the three programs that play and for the one that reads, which refuses any other build, and two builds in one bar. The program files it takes stand in [`../final/programs.txt`](../final/programs.txt). Their sums depend on folder and processor, so every machine plays from the folder in which it played clean games (helpers: `W=/root/swarm`), and before the first game of every unit `play.sh` and `meet.sh` ask `read.py` whether it will take the unit: build, program file, network, settings, opponent's commit, teams, seed, size. Found by the trial of Jan 1 (23:14): all games played well, and the reader refused them, because that folder's program had another sum.
- **Candidate:** `g3` ([`../build/README.md`](../build/README.md)): Salamence v1.6 `8b0896f8a` with `../build/garchomp.patch`; `r8` in battle (`dcc70495`, 8-bit weights), Salamence's `c128` at preview (`aff47bdc`); settings `BASIC:w8=1` as in `../final/play.sh`; 2 s a move on one core as its opponents, preview budget 6.8 s. Program files: `f1a46446`, `27b2fca6`, `a5beeec7`. Another build takes its place only by the rules of [`MEGA_SWARM.md`](MEGA_SWARM.md), all read by Jan 7.
- **Opponents,** each with its own harness and its own release's settings:

| Engine | Commit | Sheets |
|---|---|---|
| Salamence v1.6 | `8b0896f8ad117529aa256e08ba48906280168b40` | open and closed |
| Dragonite v1.14.1 | `669ed34fa3804d9d5fa88f9a904460c2aae04f43` | open |
| Dragonite v1.15 | `30ceec1c2c858c2c729b51198ab9971f480eed33` | closed |
| Tyranitar v1.13 | `b259b8a74de990c1cee66cba4e1f930a700ec943` | open and closed |
| Metagross v0.3 | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` | open and closed |

  Settings that only slow them down to the ladder's machine are left out. Later releases don't count. The four are partly one engine: Dragonite v1.14.1 plays Salamence v1.6's moves behind its own preview, so three of the eight matches are against Salamence's kind of play. On the ladder v1.14.1 also has a preview book for its own teams; no match of ours or of its project has it, since a book is of no use with other teams, so its own program never runs here and all moves come from its patched Salamence.
- **Shown whole before the first game** by [`../final/whole.py`](../final/whole.py): each release's own match script and our runner are started, and the opponent's live processes must have the same program file, arguments, folder and environment. And by [`../final/loaded.py`](../final/loaded.py): every program is built again from its release's commit and must come out the same bit for bit, and every file the opponents open in a game must be the one in that commit.
- **Nothing is trained or tuned against these versions.** What the candidate shares with them: it descends from Salamence v1.6; its networks start from Salamence's, and `r8` learned on by playing copies of itself. The strength test of Dec 29 was played against exactly this Salamence; it chose nothing and nothing was tuned on it, but its result decided that this build goes on. Older versions of the others share networks with the newer ones.
- **Showdown** `6b6a5c7b17d1d401c508083951078cb94c6a60ee`. **Seeds** `final-1-<job>-<unit>`; bar 2: 98100 and 98200.
- **Book of known teams:** `f96b90e9`, made by `versus/setup.sh`, without the final teams.
- **Teams:** 100, one for each six Pokémon that stood in no store of teams of any engine, no training pool, no locked set and no ladder game of ours; from tournaments since Dec 24, drawn once by one script on Dec 29 and kept outside the repository (sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1`; the draw: `../match/teams/draw1.json`).
- **Memories** start empty and last 50 pairs in bar 1, for both sides alike. **No engine may remember its own team lists:** a pair swaps the two teams, so that would show it the opponent's hidden team.
- **Machines:** all with AMX and VNNI; both engines of a game share one. Two games at once, nothing else beside them. Every engine is warmed up before its first clock.

## Scoring
Wins plus half the ties, 95% intervals. Every line ends in exactly one of **pass**, **fail** or **not shown**; "not shown" is not a pass. A bar passes only if all its lines do.

## 1. Beats every engine (287 machine-hours)
Eight matches on real Showdown (`play.sh`, units of 100 pairs; a pair is the same two teams with sides swapped).

| Match | Games |
|---|---|
| Salamence open, Salamence closed, Dragonite open | 20,000 each |
| Tyranitar open and closed | 8,000 each |
| Dragonite closed, Metagross open and closed | 2,000 each |

- **Pass:** lower end of the interval by pairs above 50 in all eight. **Fail:** an upper end below 50. Goal: 60 as the estimate.
- Intervals by memories (50 pairs) and by teams are printed beside it. Where one reaches 50 or below and the one by pairs doesn't, the match is reported in one sentence with both, never as a plain pass.
- Odds: [`../match/odds.py`](../match/odds.py). They assume that our edge over Salamence counts against the others too, which nobody has measured.

## 2. Hard to exploit (145 to 235 machine-hours with the entry tests, in the simulator)
All of it as in [`../final/bar2/README.md`](../final/bar2/README.md), pushed before any counted game. In short: 2 s for us, 10 s for the exploiter, real clocks.
- **E1, the copy:** holds the exact candidate, memory included, all but its dice; is told our sets with closed sheets; has to guess which two wait in the back. 20 runs of 100 games, half closed; the interval comes from the 1,000 pairs, and for a pass neither half may score above 55.
- **E2, the student:** no copy; 30 runs of 200 games in a row, half closed, learning after each game. Games 101 to 200 count; the interval comes from the 15 pairs of runs with the same two teams swapped (t with 14 degrees of freedom); the one over the 30 runs is printed beside it.
- For each: **pass** if the upper end is at most 55, **fail** if the lower end is above 55, else **not shown**.
- **Entry tests against Metagross v0.2:** each must score 55 or more in the middle, else its line reads "not shown". E2 must also have beaten its twin that never learns: done on Dec 30, +6.13 ± 3.93. **E2 passed on Dec 31: 69.57 ± 8.23 by the 30 runs, as its rule said then** (± 3.77 by the 15 pairs).
- **The second copy:** a network trained by results for 24 hours of a 4-core machine against the frozen candidate, trained before the freeze if `g3` stays the candidate, again after it if not. The better of the two copies, by 1,000 games each on development teams, plays E1's line, last of all.

## 3. Adapts (247 machine-hours, on Showdown, `meet.sh`)
The candidate against its twin, the same program and networks without memory and adaptation: same opponents, teams, sides and dice, at the same time on the same machine. The difference counts. Two intervals are made, by games and by linked games; the wider decides.
- **Returning** (`ret`, 6 units, 200 games a side each, one pair of teams throughout): Dragonite v1.8 closed, Tyranitar v1.8 open, Salamence v1.3 open, Metagross v0.2 closed, the human-like player closed and open. **Pass:** lower end above 0. A true 5 to 6 points is seen four times in five; 3 usually isn't.
- **Habits** (`hab`, 408 units of 50 games a side): four players built on Salamence v1.3: opens with Protect, never protects, never switches, attacks the weaker one; 2,550 games a side each, and 10,200 against the same player without a habit. A new name every 50 games. **Pass:** the gain against the four has its lower end above 0, **and** it is larger, lower end above 0, than the gain against the player without a habit.
- **Strangers** (`str`, 120 units of 100 games a side): a new name in every game, five opponents (Dragonite v1.8, Tyranitar v1.8, Salamence v1.3, Metagross v0.2, the human-like player). **Pass:** lower end above -2.

## 4. Plays normal (21 machine-hours, on Showdown, `meet.sh nor`)
60 units of 50 games a side against the rule-based and the human-like player of `metagross/panel2`, half with closed sheets; the candidate and Salamence v1.6 with the same teams, sides and dice. **Pass:** lower end of the difference above -3, both players together.

## 5. Real ladder: not part of this run
Needs its own yes, bot accounts and the integrator. As planned: at least 500 games each with the same team in random order over the same hours, then 250 best-of-three sets each; **pass** if the lower end of the difference is above 0. That leaves about ± 9 to 13 points, so an edge of one or two can't be shown there.

## 6. Clean
Over every game of bars 1, 3 and 4, on the candidate's side: no illegal choice, fallback, timeout or crash, no move over 3 s, no preview of 8 s or more. The worst times are listed. A choice refused for something no player could have known is listed, not counted as a fault; **every refused choice is judged by hand before any score is shown** ("Refused choices" below). Answers under 1 s are fine; their number is printed.

## Who plays what
With *n* machines, machine *k* plays units ⌊(k-1)·U/n⌋+1 to ⌊k·U/n⌋ of every job with U units, in this order: `sal-open`, `sal-closed`, `dra-open`, `dra-closed`, `tyr-open`, `tyr-closed`, `met-open`, `met-closed`, `nor`, `str`, `hab`, `ret`; then bar 2, whose runs are dealt out the same way. Bar 1 is read when bar 1 is complete, and so on; no bar waits for another, and no result changes what is played after it.

**Before the first game:** this file read by the manager as frozen; the 16,000 clean games read; every runner tried in miniature with development teams and other seeds; each machine's program file on the list (`../final/programs.txt`); the readers tried on made-up results; `whole.py` without a difference; the hashes above checked on every machine; the sums of `play.sh` and `meet.sh` with everything they use written into [`../final/runners.txt`](../final/runners.txt) (`. ours.sh; runner play; runner meet`), as the last thing at the freeze.

## Three additions for bars 1, 3, 4 and 6 (accepted on Jan 1, 20:25 UTC)
Proposed by the builder, agreed by the manager, accepted by the owner ("yes, i approve all three additions"). Found while testing the reader: our machines sometimes stand still, and nothing above said what happens then. Goals, opponents and numbers of games are unchanged. Built into `../final/` and tried on invented results (`madeup.py`); `play.sh` and `meet.sh` were tried as a whole on a machine with AMX on Jan 1 (22:10 to 23:14).
1. **The machine stands still.** A small program beside the match that knows no score (`../match/clock.py`) notes it. A game with a gap of more than one second in it is void by that record alone, whoever won, and is played again from the memories before it. Without this, a machine that sleeps for four seconds looks like a slow move of ours and bar 6 fails through nobody's fault. The number of void games, by opponent and machine, stands beside the result; if they are more than 1 in 100 of a bar's games, no score is shown until they are explained in writing, because a gap could also come from our own program starving the machine. *This one can only help us, in bar 6.*
2. **The other side breaks.** A crash, timeout, restart or stand-in move of an opponent (or of the player beside ours in bars 3 and 4) is listed, and no score is shown until all are explained in writing. Then a line passes only if it also passes without those games. *This one can only make a pass harder.*
3. **The program that plays the games breaks.** The game is played again and listed in the same way; in our player or in neither it also counts as a fault in bar 6. *Harder too.*

## Refused choices: the old count and the new one (Jan 2, 2027; the manager, 07:29 UTC)
The owner's words, accepted on Dec 31: a move refused *for something no player could have known* is listed, not counted. Our reader had been kinder than that.

| | Until Jan 2 | Since Jan 2 |
|---|---|---|
| A choice refused for something hidden, the first time | listed as a number, forgiven | listed by unit, pair, game and turn; **judged by hand** |
| The same move refused again on a later turn, though Showdown had named it | forgiven | **a fault** |
| A first refusal for something already shown: a move used or on the open sheet, a trap already named | forgiven | **a fault** |
| A refusal for something nobody could have known | forgiven | listed, not counted |
| While one refusal isn't judged | nobody noticed | **bar 6 "not decided", no score of any bar shown** |
| Three refusals in a row, after which the referee moves in the player's place | counted nowhere | a stand-in move: a fault of ours; with the other side as in "Three additions" |

It keeps to the accepted words and only makes a pass harder, so it needed no new yes; the manager told the owner.
**Why:** the fault search's third look found 8 refusals in 3 games of 43,100. Unit 621 pair 42: five, one a turn in turns 9 to 13, of which Showdown had named the later ones. Unit 2437 pair 16: two, in turns 9 and 10. Unit 424 pair 34: one, against a team of our wide pool that can't exist (a Gengar with Shadow Tag in its base form). So the 43,100 games had no fault by the old count and **two games with a fault of ours by the accepted words**. What we do about the cause: [`../told/README.md`](../told/README.md).
**How:** `read.py` names every refused choice of ours. Somebody who doesn't know who won reads the game with `final/refused.py`, which stops at the last refusal, and writes *known* or *unknown* and why into `final/refused.txt`. The manager checks the page before `read.py` runs again.

**Which harness played** (the same day): the repair changes the harness and not the program, so a program's sum no longer says it all. Every unit's `match.json` holds a second sum for each side, over everything its player can load from its own folder (`match/harness.py`); the expected ones stand, written by hand, in `match/harness.txt`. `play.sh` and `meet.sh` ask before the first game of every unit, `read.py` again. The same in the strength test and the reader's deciding match.

## A repair during the test, and stops from outside (written Jan 1, 23:25 UTC, asked for by the manager)
**One runner.** Before the first game of every unit `play.sh` and `meet.sh` ask the reader whether it takes the unit; since the freeze that includes their own sum in `runners.txt`. So a machine on another commit plays nothing.

**PROPOSAL, not in force until the owner says yes** (the manager, Jan 1, 23:35 UTC): what follows loosens "one frozen commit" and gives the manager a decision in the final test that the owner hasn't given. The manager is asking. **Until then every repair of a runner's file during the test goes to the owner before any further game.** What only tightens or shows stands already: the question about the runner's sum above, and the list of stops from outside below.

**If a file of the runner must be repaired in the middle of the test:**
1. Only if the test can't go on without it: the runner stops or breaks by itself, or doesn't do what this page says. Never because of a result; nobody has seen one.
2. Everything stops before the next unit. The builder writes cause, repair and commit into the log and shows with a made-up case that the old file fails and the new one doesn't. The manager reads the diff of the repair and runs the made-up case itself. Then **the manager decides**, before any further game.
3. The repair touches the program that plays the games, never our build, an opponent, networks, settings, teams, seeds, sizes, lines or the reader's rules. If one of those would have to change, or if the fault can have changed the course, the result or the counting of a game already played, **the owner decides** what happens to those units.
4. Otherwise **every finished unit stands as it was played**, whatever its result will be. The unit in progress goes on at its first unfinished pair or game with the new file. Nothing finished is played again.
5. The new sum gets a second line in `runners.txt` with commit, first unit and reason. The reader then takes both, says so above the result, and the final report says it too.

A program file of our build that isn't on `programs.txt` (a new machine or processor) goes the same way: added only before that machine's first game, reason in the log, told to the manager.

**Stopped from outside** (machine restarted, all killed): the unfinished pair or game is played again, as the test says since it was accepted. New is only that `read.py` lists every such start beside the result, by match, unit, pair or arm and machine, for bar 1 with who had won the first game of a pair whose second was cut off. It stops nothing and changes no line.

## Against strong humans (needs the owner's yes, not part of this run)
Ten invited players with a proven record (top cut at a regional or better, or the ladder's top 100) who know they face a bot, ten best-of-three sets each with open sheets, on two different days, after studying 20 of its games. In half the sets the player picks both teams. 100 sets give about ± 10 points: a true 60% is shown only half the time, a true 65% nearly nine times in ten. Reported by player and by day, not as a pass line.
