# Track 1, second step: the strangers (written before the first counted game of it)

**NOT IN FORCE (Dec 31, 12:35 UTC).** Begun at 12:23 and stopped at 12:25, before one run was finished, because the manager's conditions had not reached me: no score exists. 20,000 games a side are too few (`LOG.md`, 12:35). A new page with new seeds takes this one's place before any counted game; seeds 910021 to 910023 aren't used again.

The ceiling closed bar 1's part and let bar 3's go on (`LOG.md`, Dec 31, 12:12). This is the part of `PAGE.md`'s real test that is played in the simulator. It comes first: it is the likeliest end and needs no port.

**The form, fixed now:** `learn`: `g3` with its own memory and its own preview, and the student's reading of replies in battle. **Filed by opponent and six**, like the memory `g3` has, since the reading that carries from six to six gained nothing. Nothing was changed in it since the ceiling. `full` is left: no gain of its own shown.

| Stage | Who | Runs a side | Games a side | Seed |
|---|---|---|---|---|
| 1 drawer | `a64`'s policy, every move drawn from it | 200 of 100 | 20,000 | 910021 |
| 2 copy | the copy of ladder players (`ladder.bin`), drawn | 200 of 100 | 20,000 | 910022 |
| 3 switcher | Metagross's search with n76 for three games, then the copy | 1,200 of 20 | 24,000, of which games 4 to 20 count (20,400) | 910023 |

- Each stage: learn less twin on the same teams, seats and first dice, one six a run, half open half closed sheets, development teams, `strangers.sh PROGRAM NETS OUT STAGE`; raw files pushed, then read once by `strangers.py OUT STAGE`.
- These players see everything on the board and don't search. They preview with their own network and draw the plan.
- The switcher's runs are short on purpose: over 100 games what the change costs would be thinned out.
- **400 fixed steps**, not 1,800: at 1,800 this takes about 60 hours and nothing would be left for Showdown. At 400 our log measured what full trust costs a drawer (-11.15). Said openly: a loss at longer searches could differ.

**Rule: in every stage the LOWER END of the 95% interval must be at least -1.** Under it: dropped, the track is over, later stages aren't played. Every stage begun is played to its end. No second form, no other steps, no more games for a result just under the line.

**Expected interval:** ± 0.7 to 0.8. So the middle has to be about -0.25 or better, and even a reading that does no harm at all would fail at least one of the three by bad luck in half to two thirds of all tries. That is the price of the page's rule and number of games; both stay, since more games would leave no time for Showdown.
**I expect:** drawer -0.8, copy -0.3, switcher -1. **Odds that all three hold: 20%.**
**After it, if they hold:** the port, and `g3` with it against `g3` on Showdown, 4,000 games a side, as `PAGE.md` says; and the two tests against fooling.
**Time:** about 20 hours on this machine; nothing else computes beside it, since previews go by the clock.

---

# In force: the page as changed, Dec 31, 12:53 UTC

**Approved by the manager (12:26 and 12:35 UTC, through the builder), before any finished run and with no score in existence.** Everything above that isn't changed here holds; where they differ, this holds.
**The stopped start:** stage 1 of the old page ran from 12:23 to 12:25 and was stopped by me before a single run was finished. Its game files are empty, so there is nothing to push but its status (`raw/strangers/stopped_910021.status`). Not counted.

**What changes, and why**
- **1,800 steps instead of 400**, as in the ceiling: the gain was measured there, and what leaning costs may also grow with longer searches.
- **80,000 games a side and player instead of 20,000**, on ten machines (the eight helpers', track 6's and mine). Reason: `LOG.md`, 12:35.
- **New seeds.** 910021 to 910023 are not used again.
- **This is the last change of size.** Whatever the scatter turns out to be, the verdict is read from these games.

| Stage, in this order | Who | Runs a side | Games a side | Seed |
|---|---|---|---|---|
| 1 drawer | `a64`'s policy, every move drawn | 800 of 100 | 80,000 | 910031 |
| 2 copy | the copy of ladder players, drawn | 800 of 100 | 80,000 | 910032 |
| 3 switcher | n76 in Metagross's search (1,800 steps) for three games, then the copy | 4,720 of 20 | 94,400, of which games 4 to 20 count: 80,240 | 910033 |

**The rule, unchanged:** the LOWER END of the 95% interval of learn less twin must be at least -1 in EACH stage. A stage is read once, when all its games are there and pushed. The first miss ends the track; the next stage isn't played. No stage is stopped early or prolonged, nobody retunes, nothing is played again near the line.
**The interval's unit is the pair of runs on the same two teams**, never the game.

- **Order:** the drawer first, because he looks most like an engine: an earlier recogniser leaned on `a64`'s drawn guess in 11% of the turns and on the copy in none. He is the likeliest killer.
- **A returning opponent here** is games in a row on one six, with an empty memory at the start, runs of 100, as in the ceiling. **The switcher's runs are 20**, because in 100 games what his change costs would be thinned out by the many games after it.
- **The twin's games aren't shared between players:** it meets every opponent in games of its own, and its memory grows out of them.
- **The learner is the ceiling's:** `src/reader.rs`, sha256 `66e53977adcd`, is the file the ceiling was played with (two commits in its history: the first, and `e918b9143` of Dec 30, 10:02, which only added a debug print as the ceiling began); `run.sh` refuses any other. Only `src/main.rs` changed: two new kinds of opponent, and `FIRST` to play a part of the runs. Steps 1,800, preview 0.3 s, one 192-weight model from nothing, as there.
- **Every machine** checks the networks, the bench and the learner by sha256, then plays 40 games at 60 steps without a clock against a checksum (`same.sum`), and refuses if one comes out differently, or if the machine isn't nine tenths idle. The program's own checksum is printed, not demanded: it can differ with the folder it is built in; the 40 games are what counts.
- **Parts:** ten equal ones, whole blocks of four runs (open, open, closed, closed), so runs that share teams and both arms stay on one machine. Equal, because the machines are of one kind; a slower one just ends later.

**Expected interval:** ± 0.40 if only the dice scatter, ± 0.69 if the runs scatter as in the ceiling. A reading that does exactly nothing holds all three stages in 100% and 54% of tries in those cases, about 90% in between (sd 7.5).
**I expect:** drawer -0.8, copy -0.3, switcher -1. **Odds that all three hold: 25%** (20% before; more games help only a harmless reading).

**Printed beside it, deciding nothing:** the first 20 games, later ones, open and closed, each machine; and the **trust by game number**: how far it leans, in what share of the runs, and in what share of the turns it plays another move than the safe one. If it fails, that tells whether it leaned too early or too long.

**Time:** measured 1.8 s a game with four at once. Drawer and copy about 8 hours each on ten machines, switcher about 10 to 11: some 27 hours, all three read on the evening of Jan 1 if they start this afternoon, a day before the manager's line.
**Command:** `bash candidate/tracks/1/run.sh STAGE PART WORKDIR [HUBW]`, full paths; read with `python3 candidate/tracks/1/strangers.py DIR STAGE`. Sizes and seeds stand in `size.txt` alone.
**Who plays what:** part 0 track 1's machine, parts 1 to 8 helpers 1 to 8, part 9 track 6's. A helper names its work folder (HUBW), whose `keep/` its branch is rebuilt from; the script refuses a folder that isn't that branch's, or one that lacks a file the branch has. ALL DONE is written only when the branch holds the same bytes as the machine.

## Jan 1: the copy stage gives way to a new form (`../port/README.md`)
- **The reason is a fault found on paper, not a score.** The learner tested here is told the opponent's exact choice after every turn. Showdown's log hides part of it. With closed sheets it can also store a move under the wrong name (`PORT.md`). A test counts only for a form we could ship.
- **No score of the copy stage was seen.** It began at 00:11 UTC; part 0 was stopped at 01:22 UTC with 1,600 twin and 900 learner games written. They stay unread on this machine, seed 910032 is not used again, and nobody reads them before the track is over.
- **The drawer is not repeated.** It was held by the form that sees everything (+0.21 ± 0.32), not by the new one. Every report must say so.
- **This departs from the order above**, which knew one form for all three stages. The manager decided it, by the builder's word. The new form first has to show its gain again (`ceil1`, `ceil2`: +3 in the middle, or the track ends), then `copy2`, then `switcher2`. The bar for the strangers stays: lower end at least -1, one look, the first miss ends the track.
- **Closed before any counted game (02:02 UTC, `LOG.md`), in both arms. Until then:** `g3`'s own guess of what kind of player it faces (`belief`) and its memory of first turns are still fed the exact choice, aims and hidden moves included (`saw` calls `observe` first). Twin and learner both get this, but the learner builds on that guess. Reported to the builder before any start.
