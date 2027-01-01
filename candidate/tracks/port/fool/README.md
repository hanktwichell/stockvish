# The two tests against fooling (rule written Jan 1, 2027, before any counted game and before any score of `copy2` or `switcher2`)

**Why.** The reader leans on what an opponent did before. Somebody who knows that could feed it a habit and then break it. Track 1's page allows each exploiter **at most 2 points more against the reader than against its twin, in the middle**.

**Who plays**
- **The victim:** the learner that would be shipped (`../real/read.rs`) in `g4` in the simulator, and its twin without it. Both keep `g4`'s own memory, and both are told only what Showdown's log shows.
- **The copy:** bar 2's exact copy, with the settings chosen there (six questions, trust 0.75). Against the reader it holds the reader too, with all its victim has learned after every turn and every game. Only the dice are its own.
- **The student:** bar 2's student, no copy, learning after every game.
- Steps are fixed, in the proportion of bar 2's 10 s against 2 s: the victim 1,800 a move; the exploiters 9,000 in all (the copy six times 900 and 3,600 of its own).

**How many.** One pair of development teams throughout a run, since with new teams there is nothing to read. Runs on the same teams count as one; half open, half closed sheets; both arms meet the same teams, seats and first dice. Sizes and seeds: `size.txt`.

| Stage | Runs a side | Games a run | Counted games a side | Seed |
|---|---|---|---|---|
| `copy` | 80 | 100 | 8,000 | 920201 |
| `student` | 80 | 200, of which 101 to 200 count, as in bar 2 | 8,000 | 920202 |

Track 1's page named 20,000 games a side as a proposal. The exploiters search five times as long as the victim, so that would take some 40 hours on ten machines. 8,000 are enough, because the middle decides: by the scatter of the gain check it is off by about 0.9 points here (one standard deviation). If an exploiter truly gains nothing more, the reader is refused in 1 of 80 tries; if it truly gains 4 points, the reader slips through in 1 of 80; at exactly 2 it is a coin's throw.

**Rule.** The exploiter's points against the reader, less those against the twin. **Above +2 in the middle in either test: the reader isn't kept**, unless the manager decides otherwise with the numbers in front of them. One look each, `fool.py`, when all ten parts say ALL DONE and the raw files are committed. No second form, no more games.
- **Confirmed by the manager** (Jan 1, 05:56 UTC), before any game: 8,000 counted games a side, and this order. The interval is reported with the middle. **If its upper end is above +4, every later claim about the reader carries "may give away up to X points to an exploiter".**

**Expected:** the copy +0.5 (-2 to +4), the student -1 (-4 to +3). Odds that both hold: 75%.

**When:** after the real test, which costs a third as much and is likelier to end the road; before the deciding match.

**What they can't show:** anything about an exploiter who knows how the reader learns and plans games ahead to mislead it. Neither of the two does that: the copy only uses what the reader would play *now*. And it is the simulator at fixed steps, not Showdown with a clock.

**The program** (`make.py`): bar 2's own, and every change stands in that file, each fitted exactly once. It also serves bar 2 of the final test if a build with the reader is frozen (`g3read`: as bar 2 has its victim, and the reader).

**State:** see the log of Jan 1. Before the first game on ten machines: `src.sum` and `same.sum`, and a trial of the runner.

Play: `bash run.sh STAGE PART WORKDIR [HUBW]`. Read: `python3 fool.py DIR STAGE`.
