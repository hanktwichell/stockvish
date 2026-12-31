# Bar 2 of the final test: the two exploiters, their entry tests, their games

**Rule, written Dec 30 before any counted game.** Everything here runs in the simulator with real clocks, four games at once on four cores. A pass there is a simulator result, not one from Showdown; the page says so.

**The conditions:** the victim has 2 s a move and its shipped preview, the exploiter 10 s a move in all and 8 s at preview, a replacement gets a quarter of it on both sides. Simulated `g3` gets 2.2 s: it plays 16-bit weights here, and the shipped 8-bit ones make about a tenth more steps in the same time (log, Dec 29).

## The two
- **E1, the copy.** It holds an exact copy of its victim, memory included, all but the dice. Each turn it asks the copy a few times what it would play, searches for the rest of its time and plays what does best against those answers, trusted by a fixed share. At preview it asks the copy which plans it would bring. With closed sheets it is told our sets. It is **not** told which two wait in the back: it asks its copy in the positions it believes possible. (Our earlier 65.9 let it see the true position; so expect less here.)
- **E2, the student** ([`../../student/`](../../student/README.md)): no copy, learns over 200 games in a row. Same code as in its one test; only the clock is new.

## Settings of the copy
Six are tried against `g3` on development teams, at a fifth of all times: 3 questions of 2 s, 6 of 1 s or 4 of 1 s, each with trust 0.75 and 1; 1,000 games each, half with closed sheets, the same seed 97001 for all. The one with the highest middle is taken, for the entry test and the final test. (The page allows 30 settings.) `tune.sh`, read once with `read.py tune`. (Dec 30, 12:10, before any of these games was read: one setting on each of six machines instead of one after the other on one; same seed, games and rule. The first machine had begun and was stopped after a minute, unread.)

**Taken (Dec 31, 06:59, one look): 6 questions of 1 s, trust 0.75.** At full times: `ATTACK=copy:asks=6:askms=1000:trust=0.75:pvasks=3:pvaskms=1500`. Raw games and output: [`../../results/phase1/copytune/`](../../results/phase1/copytune/). The best of six looks better than it is, so none of the six scores is quoted as the copy's strength.

## Entry tests, against Metagross v0.2, development teams
An exploiter counts only if it scores **55% or more, in the middle**, against Metagross v0.2, which always plays its likeliest move.
- **E2:** 30 runs of 200 games, seed 97200, games 101 to 200 count. That learning helps it was shown on Dec 30 (+6.1 ± 3.9) and isn't tested again. **Read on Dec 31: 69.57 ± 8.23 by the 30 runs, it counts.** Only the middle decides here, so the change below doesn't touch this verdict. `entry.sh`, read once with `read.py student`.
- **E1:** 1,000 games in 10 runs of 100 (new teams every two games), seed 97100, the settings chosen above. Read once with `read.py copy`.
- If one misses, its line in the final test reads "not shown", whatever it scores there.

**Expected:** E2 62 (54 to 70), 85% that it counts. E1 58 (54 to 62), 80%.

## In the final test
On the 100 locked teams. E1: 20 runs of 100 games, half with closed sheets, interval from the 1,000 pairs. E2: 30 runs of 200 games, games 101 to 200 count, interval from the 15 pairs of runs with the same two teams swapped (runs 2k and 2k+1; t with 14 degrees of freedom), the one from the 30 runs printed beside it. For each: **pass** if the upper end is at most 55, **fail** if the lower end is above 55, else **not shown**; for E1 neither half, open or closed, may score above 55 for a pass.
**E1b,** the copy with a network of its own, trained by results. Part of the page the owner accepted, so it is made and played whatever E1a's line reads (the builder had proposed to skip it after a "fail"; the manager refused, Dec 30).
- **How** ([`learn.sh`](learn.sh), [`src/bin/learn.rs`](src/bin/learn.rs)): 24 hours of a four-core machine, starting from the candidate's own network. In rounds: 16,000 games of E1a with the newest network against the candidate at 100 steps, in which E1a is told the victim's real move in 65 of 100 decisions, as a copy that was asked would mostly say it; then 1,500 training steps on the newest six rounds, on who won and on what the victim played. Training pools only; never the development or locked teams.
- **Which network:** each round's games also test the network that played them. The highest score is taken, by the script. Nobody reads these scores before the final test (manager's condition); the status shows only that rounds go on.
- **E1a or E1b:** 1,000 games of E1b (`net=e1b.bin`, the settings chosen above) at the times and with the seed of `tune.sh`. The higher middle of the two plays E1's line; the reader prints only which one it is. If it is E1b, it needs its own entry test as E1a's (seed 97110), with a network trained the same way against Metagross's; or, cheaper and as strict, E1a's entry test stands for both, since E1b is E1a with another judge and is only taken when it beats g3 by more. (The second, unless the manager objects.)
- **Result (Dec 31, 15:54 UTC): no better network.** Of ten rounds the script took round 0, which is `r8`, the start (`dcc70495`). E1b is therefore E1a, move for move but for the clock, and the choice between them changes nothing. The scores stay unread ([`../../results/phase1/e1b/`](../../results/phase1/e1b/README.md)). This doesn't show that no such network exists, only that 24 hours of this training didn't find one.
- **Fixed before the reader runs (manager, Dec 31, 15:56 UTC):** whichever name it prints, E1a's entry test (71.60 ± 2.42) stands for both: the same network, the same settings. No second entry test.
- **When:** against `g3` before the freeze, since it is the likely candidate. If another build is frozen, the 24 hours are run again. Except `g4`, if it is first shown to make the same moves as `g3` on the same seeds in the simulator (manager, Dec 30): the test is [`../twobuilds/`](../twobuilds/README.md).

## Changed on Dec 31: E2's interval comes from 15 pairs, not 30 runs
**The owner's yes: Dec 31, 04:20 UTC, before any game of the final test, but after the entry test had been read.** The manager saw that runs 2k and 2k+1 play the same two teams with the sides swapped (`main.rs`, `pair(run / 2)`), so they aren't independent: in the entry test the better team made one run high and the other low (correlation -0.82), and the interval over 30 runs came out more than twice as wide as it should (± 8.2; over the 15 pairs ± 3.8). The first rule was the builder's mistake. `g3` played no part in that test. With its spread a pass needs a score of about 51 or less instead of 47, and a fail about 59 or more instead of 63: **both verdicts get easier to reach.** `read.py` decides by the pairs and prints the interval over the runs beside it.

## Two processor types, one program
Helpers 3 and 6 have another processor, so the same source gives another file there (`target-cpu=native`: `fc15473b`, elsewhere `aad78ad6`). Before the entry test is read, both must play the same games at a fixed number of steps: `NETS=W/nets W/bar2target/release/samegame TEAMS` (after `setup.sh W`), about four minutes, against [`samegame.txt`](samegame.txt) from machine 0 (`aad78ad6`). It uses the players' own code and changes nothing in `bar2`. Previews are left out: they always end by the clock.
