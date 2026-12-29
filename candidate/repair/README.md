# Two faults of the strength test: the request leaves a move open or shut that we think otherwise (Dec 29)

Written on paper during the test, compiled and tested after it (below, "What came out"). Both are in code shared with Salamence v1.6 (`8b0896f8a`), and either side can have them. `open_moves.patch` holds both repairs.

## 1. The Struggle we didn't expect (our side)

**Fault:** strength test, unit 46, pair 77, second game, turn 10, our side. The request listed only Struggle; the engine answered `move 1 1`.

**Cause** (code shared with Salamence v1.6, `8b0896f8a`):
1. As long as a Pokémon can choose, Showdown's request lists its moves with the uses left, and `engine/harness/state.js` takes those numbers. A request with Struggle lists only Struggle, without numbers. Then our own count is used, from the log (`tracker.js`, `on_move`): one for each use.
2. That count leaves out the second use a foe's Pressure costs. Draco Meteor has eight; seven uses, one at a Sneasler with Pressure, make eight. We counted one left.
3. The engine finds no choice that fits the request, tries its two repairs (a wrong lock, a wrong seal), neither helps, and it plays from all choices it thinks legal, without the request.

**Repair** (`salamence/src/main.rs` only): a third step after those two. If still nothing fits and a slot's only option is a move without a target, that Pokémon has no move left; then Struggle fits, and a partner's choice is searched knowing it. It is reached only where the engine had no fitting choice at all, so every other turn takes the same path as before. Test: `a_struggle_we_did_not_expect` (alone; with a partner; and with a right count).

**The harder version: a wrong count while other moves are left**
- Our Pokémon on the field: can't happen, the numbers come from the request.
- Ours on the bench, and all of theirs: it can. The count is then one too high for each use that Pressure doubled.
- What it does: the network only looks at whether a move has none left; the search takes uses off as it plays on. So it matters only when a move is really used up or about to be: we may count on a benched Pokémon's empty move, or fear a move they no longer have. Most moves have eight uses or more, so it takes a long game against Pressure. How often: not counted.
- The repair would be in `tracker.js` (one more for each foe with a known Pressure among the targets, as `sim/moves.rs` does). It isn't in this patch: it changes numbers in turns where moves are left, which the manager's condition excludes. My advice: tell Salamence, take it with the next change of base.

## 2. The encored Hammer after a Struggle (Salamence's side)

**Fault:** unit 74, pair 17, first game, turn 10, open sheets. Their Tinkaton, under Encore on Gigaton Hammer, had struggled the turn before; now the Hammer was its only choice (`move 2` and a target). The engine answered `move 1` (Struggle): illegal. The harness's stand-in chose `move 2 2`; the partner's move stayed as the engine wanted.

**Cause:** `engine/src/position.rs` notes an encored move as the last one used, over what the log says (Struggle). Gigaton Hammer can't be used twice in a row, so the engine thinks it shut. The repair for wrong locks (`relock`) opens locks, but not this.

**Repair** (`unbar`, a step of its own after the old mending): a move that can't be used twice in a row and that the request leaves open is no longer taken for the last one used. Test: `an_encored_hammer_after_a_struggle` (also with an unexpected Struggle beside it).

My first version sat inside `relock`. That also runs in turns the old build mends well by itself, and could have changed an answer there; the manager saw it. Now both repairs run only where the old build finds nothing that fits (it says "odd"), and if neither helps, the position is left as the old build leaves it.

## Conditions

Set by the manager at 15:27 UTC, condition 1 reworded at 16:16, before any score is known. The strength test's result belongs to the build that played, `0afe0c6af`. It counts for the repaired build only if
1. the repaired program can act differently only in turns where the old one found no choice that fits the request (its answer says "odd");
2. each of the two tests fails without its own repair and passes with it;
3. with the same seed and a fixed number of steps, old and new give the same answers in at least 1,000 recorded turns, and also in every turn marked "mended" but not "odd" that can be found in the clean games' logs or the recorded positions (their number is to be reported).

Otherwise the repaired build needs a strength test of its own. The 4,000 clean games start again either way.

With the test's result comes one more line, only described: the verdict without the pairs that had a fault on either side. The verdict itself stays as the rule says; if the two disagree, both go in one sentence.

## What came out (Dec 29, 22:53 UTC)

1. By the code: `unbar` and `starve` stand behind "nothing fits" after the old mending, the case the old build calls "odd".
2. Six tests pass; without `starve` only its test fails, without `unbar` only its test fails.
3. `same.py`, 200 steps, eight recordings of 50 pairs of our own games ([`same.txt`](../results/phase1/repair/same.txt)):
   - **as recorded:** 8,618 turns (7,970 searched, 648 with one choice) and 808 previews, none differs. No turn was mended or odd by itself, so the clean games gave no such turn;
   - **bent on purpose:** 6,571 mended turns, 513 others and 2 odd ones. Both odd turns differ, as they should. **In one of the eight files 680 mended turns, 11 plain ones and 85 previews differ too, all after its odd turn (turn 119).** Reason: both programs draw from one random stream through all games; in that turn the repaired one had a single choice and didn't search, so every later draw shifted. With turn 119 left out for both, nothing in that file differs (790 mended, 11 plain, 43 with one choice, 101 previews). In the other file with an odd turn both searched, and nothing after it differs.
- So: identical in every turn except the odd ones and what the shifted draws do after them; in play a shifted draw is just another draw.
- Limits: one machine's program (base `2b208792`), our network `r8` for battle and preview (not `c128` at preview), one preview search, a fixed number of steps.
- **Manager's ruling (22:57 UTC, after the score was known): the strength result counts for `g3`.** To be quoted as: "won by `0afe0c6af`; carried over to `g3`, whose second repair condition was met except for shifted random draws after one odd turn, judged after the score".
