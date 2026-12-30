# Track 6: deeper cells in the plan table (written Dec 30, before the first game)

**Checked against code and log.** In v1.6 with `g3`'s settings (`main.rs` `Table::preview`, `preview.rs`), `c128` fills all 8,100 starts, then the likeliest cells are searched again: 40 steps, menus of 12, `p.steps = 40`. A 6.8 s preview here makes 86 to 132 such searches (8 previews, open sheets). Nobody has changed their depth. (The tree's own `salamence/` is not v1.6.) One trap: a search also stops at `p.time`, 100 ms in the shipped preview, so more steps need a longer limit.

**Why the three entries don't settle it.** *4 s against 0.3 s of preview* (51.7 ± 4.0) and *"170 quick searches leave +0.0"* change **how many** cells get a 40-step search, and the calculation takes those values as the truth. *24 true games a plan* (-0.27 ± 0.67) picked among at most four plans the preview had already listed; a deeper table can list others. *Rehearsal* used games with no search. **Against:** on turn-by-turn positions 100 steps already repaired nearly all that 13 times as many did (another 10%), and the room looks small.

**What changes.** Nothing in `g3`. `deep.rs` calls `preview::preview` with the steps as an argument.

**Ceiling test.** `bash candidate/tracks/6/run.sh W`. A = `g3` with **400** steps a preview search, B = `g3` (**40**). Both 100 searches (no clock; `g3`'s own count), so A has about eight times the preview time. Both 1,822 steps a move, `r8`, open sheets, development teams, no memory. **4,000 games** (2,000 pairs, seats and teams swapped), seed 960001, this machine. Read once: `read.py play ceiling.txt`, A's score with a 95% interval by pairs, expected ± 1.3.
**Drop rule:** A's score **in the middle** under **51.0**: stop.
**Limit of this ceiling:** depth only. A deep search is still weighted as a shallow one (`KERN`, fitted on 40 steps), and the number of cells stays 100.

**Real test** (only if the ceiling passes). `g3` against itself at equal preview time: A with 160 steps and as many searches as take `g3`'s 6.8 s (counted before, then fixed), B as it is. 16,000 games, 1,822 steps a move, new seeds from 960100. **Lower end** of the 95% interval above 50: goes on to the builder's second match. Before shipping, `main.rs` needs the longer `p.time`.

**Beside it** (no games): how often two previews of one position, other dice, name the same four and leads: 500 pairings at 40 steps (seed 960002), 200 at 400 (960003). Described only; decides nothing.

**Expected:** +0.3 for A. **Odds:** ceiling passes 1 in 8; anything kept 1 in 20. **Time:** about 26 hours in all.

Trial seeds used: 960000 (timing, no games), 969999 (8 games, faults and cost, score not read).
