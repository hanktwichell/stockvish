# The two tests against fooling (rule written Jan 1, 2027, before any counted game and before any score of `copy2` or `switcher2`)

**Why.** The reader leans on what an opponent did before. Somebody who knows that could feed it a habit and then break it. Track 1's page allows each exploiter **at most 2 points more against the reader than against its twin, in the middle**.

**Who plays**
- **The victim:** the learner that would be shipped (`../real/read.rs`) in `g4` in the simulator, and its twin without it. Both keep `g4`'s own memory, and both are told only what Showdown's log shows.
- **The copy:** bar 2's exact copy, with the settings chosen there (six questions, trust 0.75). Against the reader it holds the reader too, with all its victim has learned after every turn and every game. Only the dice are its own. What it has learned is never told to it: its victim's own state is put in its place, and the program can check before every question that both are the same, byte for byte (`CHECK=1`, used in the small games that `run.sh` plays first).
- **The student:** bar 2's student, no copy, learning after every game. As in bar 2 it is told its victim's exact choice after every turn, which no opponent on Showdown sees: that makes it stronger than a real one.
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

**`copy`, read on Jan 2, 14:31:** +1.88 ± 1.42 [+0.45, +3.30], holds by 0.12; a real loss. Recounted by the manager. Always said together with the reader's gain: "An opponent who owns an exact copy of it gains 1.9 ± 1.4 points more; the limit set beforehand was 2."

**Belief for `student`, written after `copy`'s score and before `student`'s first game (Jan 2, 14:38):** 0 (-3 to +3.5), up from -1, because `copy` came out 1.4 above its belief. Odds of holding: 82%. Why not worse: the student has no access to what the reader learned, its counted games are 101 to 200, and `copy`'s loss sat in games 1 to 25. Why not better: it is told its victim's exact choice after every turn, and the reader is a habit one can learn. Nothing in the reader is changed by what `copy` showed.

**When:** after the real test, which costs a third as much and is likelier to end the road; before the deciding match.

**What they can't show:** anything about an exploiter who knows how the reader learns and plans games ahead to mislead it. Neither of the two does that: the copy only uses what the reader would play *now*. And it is the simulator at fixed steps, not Showdown with a clock.
- The learner keeps the turns of the last 100 games only; its trust in itself and its counts of kinds of replies rest on all games. So the copy's 100 games never meet that limit, the student's second hundred does.

**The program** (`make.py`): bar 2's own, and every change stands in that file, each fitted exactly once. It also serves bar 2 of the final test if a build with the reader is frozen (`g3read`: as bar 2 has its victim, and the reader).

**Checked** (Jan 1): with bar 2's victim (`g3`) the program plays bar 2's own games: 80 of 80 with the student, 80 of 80 with the copy. First meetings with and without the reader are the same in 240 of 240 games. Copy and victim have learned the same before every question of 20 games; a program made wrong on purpose is caught. `same.sum` was made on a machine with AMX (track 4's), and the speed measured there: 47 seconds a game with four at once, in either stage and arm.

Play: `bash run.sh STAGE PART WORKDIR [HUBW]`. Read: `python3 fool.py DIR STAGE`. Beside it, every hour, a copy of the unfinished games to the machine's own branch ([`../hourly.sh`](../hourly.sh)): `ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "WORKDIR/fool/STAGE/STAGE.K.*" > /root/hourly.txt 2>&1 < /dev/null &`; tracks 1 and 6 with `track:N` and without `ME`. Steps are fixed here, so a machine that stands still changes no search; only a preview can lose time.
