# For the integrator: Stockvish Salamence

## v1.1
- **Build it from commit `58886938b`, "Salamence 1.1"**, not from a later one or from main: that source made the program that was tested (sha256 `0b6be9ec2d2f8b853d8aa00d0aa88bffbf8873f26adb9d3140267c70944a3956` on the machine it was tested on). Network and settings are v1.0's.
- Against v1.0 on the same 1,200 games, Dragonite v1.7 and Tyranitar v1.6: 660 wins against 653, +0.6 ± 3.6 points. **Not shown to be stronger.** The reason to take it is the corrections: sleep, four damage estimates, and both faults below.
- The commit after it makes no difference by itself. It lets Salamence's sleep and the shared code's (`2f5ff905d`) live together; without it sleep would be shortened twice once both are on main.
- Memory of opponents (`mem=FILE` in the player spec): +2.7 [-2.4, +7.8] against Dragonite v1.7, so off. On the ladder that file would hold players' names: it must stay out of the repository.

## v1.0
- `salamence/` on this branch, network `nets/salamence.bin` (sha256 `718ef566b22bdb42e38eeb5b409ed161097985e55d0f5fc9d855b63fb6ab5ee8`). Settings: `floor=1:pfloor=1`, which are the defaults.
- Merged on main as `a23de0de` and on the ladder since December 24 (`ladder/RESULTS.md`).
- Unprepared, 600 games each: 65.5% against Dragonite v1.5, 61.7% v1.6, 54.8% v1.7; 60.2% against Tyranitar v1.2, 61.0% v1.3, 54.0% v1.6. The target of 65% against each isn't met; intervals are in the README.

## Known faults of v1.0, both in what the engines share, both corrected in v1.1
- **Figy Berry**: a set with one ends in "unknown item figyberry" (`engine/src/position.rs`, `item_id`), and the harness plays its fallback. Three times in the 3,600 games, once to Tyranitar.
- **Revival Blessing**: when the user's side has to pick who comes back, the engine isn't told that the switch is a revival, so Showdown refuses the choice and the harness turns to its fallback. Two games in the 3,600, one of them Dragonite v1.6's. The fallback is refused as well: `benchIndices` in `engine/harness/lib/choices.js` never offers a fainted Pokémon.

## Build and run
1. `cd salamence && RUSTFLAGS="-C target-cpu=native" cargo build --release`, **on the machine that will play**. The program picks up the
   processor's matrix tiles (AMX) by itself, but the rest is fixed at build time.
2. Harness player: `eng:2000:cts:pv=8000:ad:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`. No `mem=` (see above): it keeps nothing between games.
3. One core a game, about 60 MB. No GPU. At 2,000 ms a move the slowest answer in the matches here was about 2.2 s, and 8.5 s at the preview:
   for a hard limit of 8 s at the preview use `pv=7400`.

## Before the ladder
- It only knows Reg M-D.
- One engine process a game.
- Declining open sheets, turning on the timer and everything else around a live game is the harness's and the client's job; nothing here does it.
- On a processor without AMX the network is several times slower. 500 ms here was level with 2,000 ms, so 2 s leaves room, but play a few hundred games with `match/sal.sh` on the new machine first.
- It always takes the likeliest choice of its mix. That scored best against engines; people who see it often could learn it. `floor=0.2` plays the mix instead, dropping only choices it gives less than 20%.

## Against a known engine
`SAL_SET="floor=1:pfloor=1:people=nets/vs-dragonite.bin:ph=0.98:pe=0:ps=0:cap=0.5"` leans on a model of Dragonite v1.5's choices;
`nets/vs-tyranitar.bin` with `cap=0.9` on Tyranitar v1.2's. Neither helped in the final match (736 wins against 738 without, in the same 1,200 games), so there is no reason to use them.
