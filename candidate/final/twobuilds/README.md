# Do g3 and g4 play the same games in the simulator?
**Why.** Bar 2 is played in the simulator. E1b's 24 hours were trained against `g3`; if `g4` is frozen, they count for it only if both are the same player there (manager's rule, Dec 30 and Dec 31, 15:56 UTC). Otherwise 24 hours against `g4` have to start by Jan 4.

**Rule, written before the test (Dec 31).** 240 games, 24 runs of 10 in a row, half open and half closed, the candidate learning between games as in bar 2, against the student; development teams. No clock: 300 steps a move, 40 searches of 40 steps a preview. The victim is built three times: `g3`; `g4`, that is with every line of `g4.patch` outside the tests that the simulator's program could hold; and `trap`, in which the two functions those lines start from stop the program when they are called. **Shown** only if the checksums of every preview and every move are the same in all 24 runs for all three, and a control (`g3` with 304 steps instead of 300) gives another one. One differing move, or a trap that springs: **not shown**, and the manager is told at once.

**The lines that differ.** The Salamence part of `g4.patch` and its `engine_player.js` are the same as in `g3`'s `garchomp.patch`. What is left:

| File | What it is | In the simulator |
|---|---|---|
| `engine/harness/state.js`, `tracker.js`, two tests | JavaScript that follows a Showdown battle | no JavaScript runs there |
| `engine/src/position.rs`: `from_json_sampled`, `apply_volatile`, and `hp_shown_as` and `link_sources`, which only the first calls | builds a position from the message of that JavaScript | the simulator holds the position itself; the trap tests that neither is called |
| `engine/src/position.rs`: tests | tests | not in the program |

The simulator's victim is `../bar2/src/reader.rs` on the bench's engine, for `g3` as for `g4`: neither is the ladder's program. So this can show that E1b's training counts for `g4` as much as for `g3`, not that the two play alike in Showdown. There they differ, on purpose; that match read 50.29 ± 0.69.

**Expected:** the same games, 98 in 100.

**Result (Dec 31, 18:20 UTC, read once): shown.** `g3`, `g4` and the trap played the same 240 games, every preview and all 2,701 pairs of choices (`bad632e27d9c1246`); no trap sprang; the control played others (`8724a982d8872fc1`). In 8 of the games a Leech Seed, a binding move, a Curse or a Destiny Bond was in place, so what `g4` reads better did come up. E1b's training counts for `g4` as for `g3`: no second 24 hours. Output: [`../../results/phase1/twobuilds/`](../../results/phase1/twobuilds/).

`bash run.sh REPO W NETS`
