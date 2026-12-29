# The final test in detail (fifth version, Dec 27)

**Read [`FINAL_TEST.md`](FINAL_TEST.md) first.** It is the page for the owner, newer than this file. Where the two differ (opponents and versions, the candidate and what it is built from, teams, odds, dates), that page counts; how each bar is played and scored stands here.

**What is new in this version:** the newest engines (Tyranitar v1.12, Dragonite v1.12), Salamence v1.5's missed release, how much the four engines now share, what our networks learn from, and the days it takes on three machines, which is what we have. No bar was made easier or harder. Needed: the owner's yes by January 7, before the candidate is frozen.

Only the owner can accept or change this. Places where I propose something other than his brief are marked **owner's choice**.
It runs **once**, on one frozen commit with one settings line for every part. Nothing is stopped early because it looks good or bad. If a machine or harness breaks, the broken shard is resumed at the first unfinished pair; no finished pair is replayed or dropped.

## Frozen before the first game
- **Candidate**: one commit, one network, one settings line, 2 s a move on one core (as its opponents), preview budget 6.8 s (with a budget of 8.0 s Salamence took up to 9.0 s on the first preview after a start). 3 s only if that is frozen too; it adds about 27 machine-hours.
- **Opponents**, each with its own release's settings:

| Engine | Commit, as of Dec 27 | Settings from |
|---|---|---|
| Dragonite v1.12 (listed, not yet on the ladder) | `c4dcef458b26f68b84c15c54fca088e4c74f5567` | its release; its first round against the others is running |
| Tyranitar v1.12 (since Dec 27) | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | its release: v1.11's settings between engines, new only on the ladder |
| Salamence v1.4 | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `candidate/match/base.sh` |
| Metagross v0.3 (since Dec 27) | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` | its release: v0.2 with a memory of opponents |

- **Which versions are "the latest"**: the newest version of each engine in `ladder/versions.json` on `main` on the day this file is accepted (Metagross itself is not on `main`). A later release does not replace it (**owner's choice**). All four projects go on working, so the table will change once more. **Every release raises bar 1**: Tyranitar v1.11 did 4 to 6 points better against Salamence v1.4 than v1.10 had, and is level with it with open sheets (50.4 ± 2.2 for Salamence).
  - **Salamence v1.5 is not on the list.** It beat v1.4 (733 of 1,200, 61.1%) but gave one illegal answer, so by its own rule it did not pass. It or a v1.6 may be the newest on the day.
  - **The four are becoming one engine.** Dragonite's session plans a v1.13 that plays Salamence v1.4's moves behind Dragonite's own preview. If that is released, four of the eight matches of bar 1 are against Salamence's play, and passing them says less than "beats four engines" sounds.
- **Nothing is trained or tuned against these versions.** Said plainly, what the candidate shares with them:
  - It is built from Salamence v1.4 with the two networks of v1.5, so it descends from an engine it is tested against. A win there says it improved on its parent.
  - Its networks start from Salamence's `c64` and `c128`, the two networks inside Salamence v1.5, and learn on from there by playing copies of themselves (self-play only: no games, moves or answers of another engine). In that sense it has practised against v1.5's own judge of positions. **If v1.5 is the opponent, "never trained against those exact versions" is met for the engine but not for its networks.** The owner should know this before saying yes. Salamence's session agreed to it. Starting from nothing would avoid it and cost days we don't have.
  - Older versions of the others share networks with the newer ones (Dragonite v1.8 and v1.9 all four), so developing against older versions is weaker protection than it sounds.
- **What development may use**: older versions. The frozen versions are met only in the final test. A change to the base is judged one switch on against off, both sides with an older version's settings (Salamence v1.3's), and with the newest settings only checked for breaking nothing. The base match (Salamence v1.4 against Metagross v0.2) only picks the base. A health check of a build plays older versions; it can only stop a broken build, and nothing is changed because of its score.
- **Ladder games played during development never count as evidence here**, and every team met in them is taken off the untouched list.
- **Showdown** `6b6a5c7b17d1d401c508083951078cb94c6a60ee`. **Seeds** `final-1-<match>-<shard>`.
- **Metagross's book** of known teams (`MG_BOOK`) and the others' are the one made by `versus/setup.sh`, without the final teams.
- **Teams**: a new list, taken on the day of the freeze from tournaments after Dec 25: one team for each six Pokémon that stands in no store of teams of any engine, no training pool, no locked set and no ladder game of ours; made by one script, at least 100 teams, its sha256 committed before the first game. The strength test against Salamence in the days before gets other teams, and the final's are set aside first.
  - Counted on Dec 27: 148 such sixes since Dec 24, about 85 of them from Dec 26 on (`candidate/lab/fresh.py`). By Jan 7 I expect 250 to 450. An engine frozen on Dec 27 can't have seen them; one released later might, and is then asked to name its team sources.
  - `metagross/teams/final.txt` (sha256 `c0e25c40d50130577e882184e30e9a773808dc6c742f7490b03f6382b603c174`) is **not** untouched, as I first wrote. Of its 125 sixes, two have been met by Dragonite, 19 were listed at events before Dec 23, and ten were in public replays of Dec 23 that a network may have learned from. Counted together that is 20 teams with a match or a listing before Dec 23, and 28 with the Dec 23 replays. It is the fallback: 97 teams without all 28, or 105 without the 20.
- **Memories** start empty and last 50 pairs, for both sides alike. **No engine may remember its own team lists**: a pair swaps the two teams, so that would show it the opponent's hidden team in most closed games.

## Scoring
Wins plus half the ties; 95% interval from the pairs. A second interval that allows for teams (variance components, not a plain bootstrap, which is 1.7 times too wide) is printed beside it. Every line ends in exactly one of **pass**, **fail** or **not shown**; "not shown" is not a pass.

## 1. Beats every engine (about 61 machine-hours)
Eight matches, four engines with closed and open sheets, 1,000 pairs (2,000 games) each, on real Showdown.
- **Pass**: lower end above 50% in all eight. **Fail**: any upper end below 50%. Goal: 60% as the estimate.
- 2,000 games give ±2.0 to 2.1 points. Passing all eight nine times in ten needs a true 54.2 to 54.5% against every one. At a true 53% it passes about one time in five, at 52% almost never.

## 2. Hard to exploit (about 145 to 235 machine-hours, with tuning the exploiters and E2's entry test)
The candidate plays at its shipped 2 s a move; an exploiter may use 10 s on one core.
- **E1, the copy**: holds the exact candidate, everything but its dice. The better of two, chosen on development teams, plays 500 pairs with open and 500 with closed sheets in the simulator. With closed sheets it is told our sets, because somebody who studies us would know them:
  (a) asks its copy 6 times a turn and at preview, and answers that (`metagross/exploit`, at most 30 settings tried);
  (b) a network trained by results against the frozen candidate for 24 hours of a 4-core machine (at 100 search steps; at full time a day gives too few games to learn from).
- **E2, the student**: no copy. It meets the candidate 200 games in a row, both keep their memories, and it may spend 60 s of one core after each game refitting its model of the candidate and choosing among eight ways of playing. Thirty runs, half with closed sheets. Games 101 to 200 count. The games of a run are linked, so the interval comes from the 30 run scores, not from 3,000 games.
- E1 is judged on all 1,000 pairs, both halves are printed, and neither half may score above 55%. For each exploiter: **pass** if the upper end is at most 55%, **fail** if the lower end is above 55%, else **not shown**. A true 52.5% passes about two times in three for E1, and one time in two to four in five for E2, depending on how much the runs differ.
- An exploiter counts only if it first scores 55% or more against Metagross v0.2, which always plays its likeliest move. (E1a scored 57.5% ± 1.9 at 100 search steps with open sheets; it still has to do so under these conditions.) E1 meets this if either of its two versions does. E2 has to meet it itself, and nobody has built such a student yet. If it can't, its line reads **not shown**, never pass, and so does bar 2. That is the likeliest ending of this bar as written (**owner's choice**: keep it so, or let E1 alone decide).

## 3. Adapts (about 15 machine-hours)
The candidate against its own twin, the same commit with memory and adaptation off, against the same opponents, teams and seeds. The difference counts.
- **Returning opponents**: six older engines and human-like players, each met 200 times with the same six teams, 1,200 games a side. **Habits**: eight players with one fixed habit each, listed before the freeze, 100 games each, 800 a side. **Pass**: lower end above 0 in both. A true gain of 5 to 6 points is seen four times in five; 3 points usually is not.
  - **Two faults in the habit half, found on Dec 27. Owner's choice:**
    1. The habit players we have are weak: an engine that reads nothing beats them 95 times in 100. So at most 5 points are left to win, and 800 games a side can't show so little.
    2. A bot could pass without reading any habit, just by learning how weak that player is. Our own reader did exactly that: +0.9 ± 0.6 against the eight with a habit, +1.9 ± 1.3 against the same player without one.
    - **Repair I propose, both parts together:** the habits are laid over a strong player (one of the older engines), and the bar is passed only if the gain against the eight has its lower end above 0 **and** is larger, lower end above 0, than the gain against the same strong player without a habit.
    - **Cost:** to see a true 2.5 points on both four times in five takes about 41,000 games (10,200 for each of: eight habits and no habit, with and without adapting). In the simulator at 100 steps that is one to two machine-hours; at a second a move about 65; on Showdown about 155. I propose the simulator, under the same proof as for strangers below (same code, same moves). Building the strong habit players: about half a day, before the freeze.
- **Strangers**: every memory wiped before every game, 12,000 games a side in the simulator at 100 steps. **Pass**: lower end above -2 points. A twin that loses nothing then passes nine times in ten; with 2,000 games it would pass one time in three. This is the one decision taken in the simulator (**owner's choice**: his brief wants decisions from Showdown at full time). It counts only if the shipped memory and adaptation code runs there unchanged, shown by feeding 100 finished Showdown games through both and getting the same memory and the same moves. If that fails, it is played on Showdown: 3,000 games a side, margin -4, about 25 more hours.

## 4. Plays normal (about 15 machine-hours)
The human-like and the rule-based players of `metagross/panel2` on Showdown (not its older engines, which the brief doesn't ask for): 3,000 games for the candidate and the same 3,000 for the best engine of the four, named at the freeze. **Pass**: lower end of the difference above -3 points. (**Owner's choice**: "at least as good" taken word for word fails an exactly equal candidate half the time, however many games are played.)

## 5. Real ladder (needs the owner's yes, bot accounts, the integrator)
The candidate and our best engine with the same team on two bot accounts over the same hours, in an order drawn at random: at least 500 games each, then at least 250 best-of-three sets each. Reported raw, and against what the opponents' ratings predict, with intervals grouped by opponent. Today Salamence and Dragonite v1.9 play 11 to 15 ladder games an hour (Tyranitar 19, Metagross 51), so this takes 2 to 4 days with both accounts running side by side.
- **Pass**: lower end above 0. **Honest warning**: a handful of opponents supply most games, so 500 games leave about ±9 points for each engine and ±9 to ±13 on the difference. Even a candidate ten points better passes only about half the time. Showing 3 points would take about 9,000 to 19,000 games each.

## 6. Clean
Over every game above, on the candidate's side: no illegal choice, fallback, timeout or crash. A choice refused for something no player could see (a hidden trapping ability) is listed, not counted. Every move answered in 1 to 3 s and every preview under 8 s at the engine; the worst times are listed.

## Hours and order
About **240 to 330 machine-hours before the ladder**: 3.5 to 4.6 days on the three machines we have, 1.1 to 1.5 on nine (six more helpers need the owner's yes), 10 to 14 on one. Frozen on January 8, the three machines finish on January 12 or 13, and the ladder's 2 to 4 days then end around or after the 14th. All must have the same kind of processor (one of the first four cloud machines didn't); a match stays on machines of one kind, and both engines of a game always share one. Order: a clean run of 100 games; the four closest matches of part 1; the rest; the exploiters last. A failed attempt uses up its team list: a second try needs new events, and says that it is the second.

## Against strong humans (needs the owner's yes)
Ten invited players with a proven record (top cut at a regional or better, or the ladder's top 100) who know they face a bot, ten best-of-three sets each with open sheets, on two different days, after studying 20 of its games. In half the sets the player picks both teams. 100 sets give about ±10 points: a true 60% is shown only half the time, a true 65% nearly nine times in ten. It is reported by player and by day, not as a pass line.
