# The Struggle we didn't expect (Dec 29; written on paper during the strength test, not compiled, not tested)

**Fault:** strength test, unit 46, pair 77, second game, turn 10, our side. The request listed only Struggle; the engine answered `move 1 1`.

**Cause** (code shared with Salamence v1.6, `8b0896f8a`):
1. As long as a Pokémon can choose, Showdown's request lists its moves with the uses left, and `engine/harness/state.js` takes those numbers. A request with Struggle lists only Struggle, without numbers. Then our own count is used, from the log (`tracker.js`, `on_move`): one for each use.
2. That count leaves out the second use a foe's Pressure costs. Draco Meteor has eight; seven uses, one at a Sneasler with Pressure, make eight. We counted one left.
3. The engine finds no choice that fits the request, tries its two repairs (a wrong lock, a wrong seal), neither helps, and it plays from all choices it thinks legal, without the request.

**Repair** (`struggle.patch`, on `salamence/src/main.rs` only): a third step after those two. If still nothing fits and a slot's only option is a move without a target, that Pokémon has no move left; then Struggle fits, and a partner's choice is searched knowing it. It is reached only where the engine had no fitting choice at all, so every other turn takes the same path as before. Test: `a_struggle_we_did_not_expect` (alone; with a partner; and with a right count).

**The harder version: a wrong count while other moves are left**
- Our Pokémon on the field: can't happen, the numbers come from the request.
- Ours on the bench, and all of theirs: it can. The count is then one too high for each use that Pressure doubled.
- What it does: the network only looks at whether a move has none left; the search takes uses off as it plays on. So it matters only when a move is really used up or about to be: we may count on a benched Pokémon's empty move, or fear a move they no longer have. Most moves have eight uses or more, so it takes a long game against Pressure. How often: not counted.
- The repair would be in `tracker.js` (one more for each foe with a known Pressure among the targets, as `sim/moves.rs` does). It isn't in this patch: it changes numbers in turns where moves are left, which the manager's condition excludes. My advice: tell Salamence, take it with the next change of base.

**Conditions set by the manager (15:27 UTC, before any score is known):** the strength test's result belongs to the build that played, `0afe0c6af`. It counts for the repaired build only if (1) the repair touches nothing but a forced Struggle or a move without uses left, (2) the test fails without it and passes with it, (3) with a fixed number of steps old and new give the same answers in at least 1,000 recorded turns where no move is used up. Otherwise the repaired build needs a strength test of its own. The 4,000 clean games start again either way.
