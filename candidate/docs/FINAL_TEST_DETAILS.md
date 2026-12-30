# The final test in detail (sixth version, Dec 30)

The page for the owner is [`FINAL_TEST.md`](FINAL_TEST.md): odds, recommendation, what differs from the brief. This file says how every bar is played and scored. The two are meant to agree; if something here still contradicts the page, it is a mistake to be mended before the owner is asked.

Only the owner can accept or change this. Places where I propose something other than his brief are marked **owner's choice**. Needed: the owner's yes by January 7, before the candidate is frozen.
It runs **once**, on one frozen commit with one settings line for every part. Nothing is stopped early because it looks good or bad. If a machine or harness breaks, the broken shard is resumed at the first unfinished pair; no finished pair is replayed or dropped.

## Frozen before the first game
- **Candidate**: one commit, one settings line, 2 s a move on one core (as its opponents), preview budget 6.8 s. As of today `g3` ([`../build/README.md`](../build/README.md)): Salamence v1.6 `8b0896f8a` with our patch, the battle network `r8` (`dcc70495`, 8-bit weights), Salamence's preview network `c128` (`aff47bdc`), settings `$BASIC:w8=1` of `../match/pairs.sh`. A stronger battle network from the wide rounds takes `r8`'s place only if its Showdown check, clean games and a strength test at 99% on new teams are all read by Jan 7.
- **Opponents**, each with its own release's settings:

| Engine | Commit, as of Dec 30 | Sheets |
|---|---|---|
| Salamence v1.6 | `8b0896f8ad117529aa256e08ba48906280168b40` | open and closed |
| Dragonite v1.14.1 | `669ed34fa3804d9d5fa88f9a904460c2aae04f43` | open |
| Dragonite v1.15 | `30ceec1c2c858c2c729b51198ab9971f480eed33` | closed |
| Tyranitar v1.12 | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | open and closed |
| Metagross v0.3 | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` | open and closed |

- **Which versions are "the latest"**: the newest version of each engine on the day the test is accepted; Dragonite plays v1.15 where its project uses it (closed sheets) and v1.14.1 with open ones. A later release does not replace them (**owner's choice**).
  - **The four are partly one engine.** Dragonite v1.14.1 plays Salamence v1.6's moves behind its own preview. So three of the eight matches of bar 1 (four with v1.14.1 on closed sheets) would be against Salamence's kind of play, and passing them says less than "beats four engines" sounds.
- **Nothing is trained or tuned against these versions.** Said plainly, what the candidate shares with them:
  - It is built from Salamence v1.6, so it descends from an engine it is tested against. A win there says it improved on its parent.
  - Its networks start from Salamence's `c64` and `c128`, which play inside Salamence v1.6, and `r8` learned on by playing copies of itself (no games, moves or answers of another engine). In that sense it has practised against v1.6's own judge of positions: "never trained against those exact versions" is met for the engine but not for its networks. Salamence's session agreed to it.
  - The strength test of Dec 29 was played against exactly this Salamence v1.6. It chose nothing and nothing was tuned on it, but its result decided that this build goes on. It is the one exception to "met only in the final test".
  - Older versions of the others share networks with the newer ones, so developing against older versions is weaker protection than it sounds.
- **Ladder games played during development never count as evidence here.**
- **Showdown** `6b6a5c7b17d1d401c508083951078cb94c6a60ee`. **Seeds** `final-1-<match>-<shard>`.
- **Books of known teams** are the ones made by `versus/setup.sh`, without the final teams.
- **Teams**: 100, one for each six Pokémon that stood in no store of teams of any engine, no training pool, no locked set and no ladder game of ours; from tournaments since Dec 24, drawn once by one script on Dec 29 and locked away outside the repository (sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1`; how to repeat the draw: `../match/teams/draw1.json`). An engine released after Dec 29 is asked to name its team sources.
  - The verdict is about these 100 teams. The interval by pairs leaves out what other teams would have changed; in the strength test, leaving out any one of 75 teams moved the score between 50.67 and 50.93.
- **Memories** start empty and last 50 pairs, for both sides alike. **No engine may remember its own team lists**: a pair swaps the two teams, so that would show it the opponent's hidden team in most closed games.

## Scoring
Wins plus half the ties; 95% interval from the pairs. A second interval that allows for teams (variance components, not a plain bootstrap, which is 1.7 times too wide) is printed beside it. Every line ends in exactly one of **pass**, **fail** or **not shown**; "not shown" is not a pass.

## 1. Beats every engine (56, 182 or 245 machine-hours)
Eight matches, four engines with closed and open sheets, on real Showdown, 2 s a move, every engine warmed up before its first clock.

| | Games a match | In all |
|---|---|---|
| As written | 2,000 | 16,000 |
| A | 20,000 against Salamence with each kind of sheets, 2,000 in the other six | 52,000 |
| B (**owner's choice**, recommended) | as A, and 20,000 against Dragonite with open sheets | 70,000 |

- **Pass**: lower end of the 95% interval by pairs above 50% in all eight. **Fail**: any upper end below 50%. Otherwise **not shown**. Goal: 60% as the estimate.
- The number of games is fixed before the first one; there is one look, at the end.
- 2,000 games give about ± 1.9 points, 20,000 about ± 0.6 (from our own Showdown matches: ± 0.97 with 8,000). Odds: the page and [`../match/odds.py`](../match/odds.py).
- All eight passed, in 100 tries, if our true edge over Salamence were exactly (and counted in full against the others):

| | 0.3 | 0.8 | 1.2 | 2.0 | 3.0 |
|---|---|---|---|---|---|
| As written | 0 | 0 | 2 | 16 | 60 |
| A | 0 | 14 | 35 | 59 | 82 |
| B | 1 | 33 | 71 | 91 | 99 |

- Fifty pairs share a memory, so the interval by memories is printed beside it. If the two disagree, both stand in the same sentence.

## 2. Hard to exploit (about 145 to 235 machine-hours, with tuning the exploiters and E2's entry test)
The candidate plays at its shipped 2 s a move; an exploiter may use 10 s on one core.
- **E1, the copy**: holds the exact candidate, everything but its dice. The better of two, chosen on development teams, plays 500 pairs with open and 500 with closed sheets in the simulator. With closed sheets it is told our sets, because somebody who studies us would know them:
  (a) asks its copy 6 times a turn and at preview, and answers that (`metagross/exploit`, at most 30 settings tried);
  (b) a network trained by results against the frozen candidate for 24 hours of a 4-core machine (at 100 search steps; at full time a day gives too few games to learn from).
- **E2, the student**: no copy. It meets the candidate 200 games in a row, both keep their memories, and it may spend 60 s of one core after each game refitting its model of the candidate and choosing among eight ways of playing. Thirty runs, half with closed sheets. Games 101 to 200 count. The games of a run are linked, so the interval comes from the 30 run scores, not from 3,000 games.
- E1 is judged on all 1,000 pairs, both halves are printed, and neither half may score above 55%. For each exploiter: **pass** if the upper end is at most 55%, **fail** if the lower end is above 55%, else **not shown**. A true 52.5% passes about two times in three for E1, and one time in two to four in five for E2, depending on how much the runs differ.
- An exploiter counts only if it first scores 55% or more against Metagross v0.2, which always plays its likeliest move. (E1a scored 57.5% ± 1.9 at 100 search steps with open sheets; it still has to do so under these conditions.) E1 meets this if either of its two versions does. E2 has to meet it itself, and the builder makes it by Jan 6, on older engines only (built Dec 30, not tested yet: [`../student/`](../student/README.md)). **Added on Dec 30, after this page went to the owner:** E2 must also beat its own twin that never learns, lower end above 0; with five times our thinking time it could reach 55 without learning anything, and a deeper player is no student. This condition can only turn a "pass" of E2's line into "not shown", never the other way round. If it can't, its line reads **not shown**, never pass, and so does bar 2. That is the likeliest ending of this bar as written (**owner's choice**: keep it so, or let E1 alone decide).

## 3. Adapts (about 15 machine-hours)
The candidate against its own twin, the same commit with memory and adaptation off, against the same opponents, teams and seeds. The difference counts.
- **Returning opponents**: six older engines and human-like players, each met 200 times with the same six teams, 1,200 games a side. **Habits**: eight players with one fixed habit each, listed before the freeze, 100 games each, 800 a side. **Pass**: lower end above 0 in both. A true gain of 5 to 6 points is seen four times in five; 3 points usually is not.
  - **Two faults in the habit half, found on Dec 27. Owner's choice:**
    1. The habit players we have are weak: an engine that reads nothing beats them 95 times in 100. So at most 5 points are left to win, and 800 games a side can't show so little.
    2. A bot could pass without reading any habit, just by learning how weak that player is. Our own reader did exactly that: +0.9 ± 0.6 against the eight with a habit, +1.9 ± 1.3 against the same player without one.
    - **Repair I propose, both parts together:** the habits are laid over a strong player (one of the older engines), and the bar is passed only if the gain against the eight has its lower end above 0 **and** is larger, lower end above 0, than the gain against the same strong player without a habit.
    - **Cost:** to see a true 2.5 points on both four times in five takes about 41,000 games (10,200 for each of: eight habits and no habit, with and without adapting). In the simulator at 100 steps that is one to two machine-hours; at a second a move about 65; on Showdown about 155. I propose the simulator, under the same proof as for strangers below (same code, same moves). **Tried on Dec 30:** twelve players built from Salamence v1.3 and tried against it only, never with the candidate or its twin. By the rule written beforehand ([`../habit/README.md`](../habit/README.md)) **four count, not eight**: 1 opens with Protect, 2 never protects, 4 never switches, 8 attacks the weaker one. The builder stopped there, as the rule says. **Proposal, owner's choice:** the four with 2,550 games each instead of eight with 1,275; same total, same pass line. It speaks for fewer kinds of habit, and it was proposed after seeing these results.
- **Strangers**: every memory wiped before every game, 12,000 games a side in the simulator at 100 steps. **Pass**: lower end above -2 points. A twin that loses nothing then passes nine times in ten; with 2,000 games it would pass one time in three. This is the one decision taken in the simulator (**owner's choice**: his brief wants decisions from Showdown at full time). It counts only if the shipped memory and adaptation code runs there unchanged, shown by feeding 100 finished Showdown games through both and getting the same memory and the same moves. If that fails, it is played on Showdown: 3,000 games a side, margin -4, about 25 more hours.

## 4. Plays normal (about 15 machine-hours)
The human-like and the rule-based players of `metagross/panel2` on Showdown (not its older engines, which the brief doesn't ask for): 3,000 games for the candidate and the same 3,000 for the best engine of the four, named at the freeze. **Pass**: lower end of the difference above -3 points. (**Owner's choice**: "at least as good" taken word for word fails an exactly equal candidate half the time, however many games are played.)

## 5. Real ladder (needs the owner's yes, bot accounts, the integrator)
The candidate and our best engine with the same team on two bot accounts over the same hours, in an order drawn at random: at least 500 games each, then at least 250 best-of-three sets each. Reported raw, and against what the opponents' ratings predict, with intervals grouped by opponent. Today Salamence and Dragonite v1.9 play 11 to 15 ladder games an hour (Tyranitar 19, Metagross 51), so this takes 2 to 4 days with both accounts running side by side.
- **Pass**: lower end above 0. **Honest warning**: a handful of opponents supply most games, so 500 games leave about ±9 points for each engine and ±9 to ±13 on the difference. Even a candidate ten points better passes only about half the time. Showing 3 points would take about 9,000 to 19,000 games each.

## 6. Clean
Over every game above, on the candidate's side: no illegal choice, fallback, timeout or crash. A choice refused for something no player could see (a hidden trapping ability) is listed, not counted. Every move answered in 1 to 3 s and every preview under 8 s at the engine; the worst times are listed.

## Hours and order
Before the ladder about 235 to 325 machine-hours as written, 360 to 450 with A, 425 to 515 with B: on nine machines 1.1 to 1.5, 1.7 to 2.1 or 2.0 to 2.4 days of pure playing. Frozen on January 8, B is over about January 11, and the ladder's 2 to 4 days then end around the 15th. All machines must have the same kind of processor with AMX and VNNI; both engines of a game always share one. Before it, not part of it: 4,100 clean games of the frozen build. Order: the matches of part 1, every machine playing some of each; then parts 2 to 4, the exploiters last. A failed attempt uses up its teams: a second try needs new events, and says that it is the second.

## Against strong humans (needs the owner's yes)
Ten invited players with a proven record (top cut at a regional or better, or the ladder's top 100) who know they face a bot, ten best-of-three sets each with open sheets, on two different days, after studying 20 of its games. In half the sets the player picks both teams. 100 sets give about ±10 points: a true 60% is shown only half the time, a true 65% nearly nine times in ten. It is reported by player and by day, not as a pass line.
