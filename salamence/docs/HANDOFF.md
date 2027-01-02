# For the integrator: Stockvish Salamence

## v1.8
- **Build it from commit `1a6589c98`** (`1a6589c9813421bed2e62a8bb2466cf81ac30fce`), not from the tip or from main: that source made the program that was tested (sha256 `1e05a35cfbea845c105afd52533d759b642a9114ec07175fb7d6559450f967f7` on the machine it was tested on; the folder it is built in changes the sum). It is the program you timed on January 2. Use the harness of the same commit.
- **Settings: v1.7's and `:top=wide:t8=1:tw=0.25`**:
  - `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:w8=battle:top=wide:t8=1:tw=0.25"`; **`$SAL_NET` not set**
  - player line, memory file and `pv=7200` as v1.7
  - keep the folder it was built in: networks and habits are found from there
- New: a second opinion. The wide network `nets/v18-wide.bin` (sha256 `cb68851a...`, made by Garchomp's side, their `wr1`) looks at the one position each growth step expands; its win chance is mixed into the searched value with a share of 0.25.
- New: the turn before a replacement is no longer forgotten (`59f7311d1`; found by Garchomp's builder), so the engine learns from it about the opponent.
- **Without AVX-512 VNNI** both 8-bit networks use ordinary weights, and the second opinion then costs more steps. Not tested.
- Results: in the simulator, at equal time, 52.0% +- 0.7 against v1.7's search (16,000 games). In Showdown without AMX, against Dragonite v1.17 and Tyranitar v1.14, 2,400 games at 1 s a move and 4 s of preview: 1,286 wins, v1.7 1,227 on the same games, **+2.5 [-0.0, +4.9] points**.
- No illegal answer, crash or time-out in the 2,400 games. Slowest at those settings: move 1.35 s, preview 4.3 s. On the ladder machine (yours, January 2): moves at most 2.03 s, previews 7.21 s, at least 184 searches.
- To check there before any game: as v1.7, the preview's info line should end in `judge both`.
- **Best of three, open sheets**: against v1.7 at half time (1 s, 2.5 s previews) 1,013 of 2,000 sets, **50.6% +- 1.8**, no faults: passed by the rule, level with v1.7. Settings as v1.7's there, and `:top=wide:t8=1:tw=0.25`.
- Not tested: people.

## v1.7
- **Build it from commit `a8775b4bb`** (`a8775b4bbb6901786c6681964bb8af6df2a9ae80`), not from the tip or from main: that source made the program that was tested (sha256 `b42c12f9b069e629b1aa52a742d7e4da0b5b1ad86141311d34853cac39d31e3b` on the machine it was tested on; the folder it is built in changes the sum). It is the program you timed on December 31. Use the harness of the same commit: some of the repairs are in it.
- **Settings: v1.6's and `:w8=battle`**:
  - `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:w8=battle"`; **`$SAL_NET` not set**
  - player line, memory file and `pv=7200` as v1.6
  - keep the folder it was built in: networks and habits are found from there
- **8 bits need AVX-512 VNNI.** On a processor without it (a restart can move the machine to another one) the program uses the ordinary weights by itself. The network has the shape of v1.6's, so it should then be about as fast as v1.6; v1.7 can go on playing. Not tested separately.
- New: battle network `nets/v17-battle.bin` (sha256 `dcc70495...`), made by Garchomp's builder with eight more rounds of self-play from ours; Dragonite's repairs `c9e44f272` and `87560e141` (Leech Seed, Glaive Rush, Destiny Bond, binding moves, Curse, Protect after Baton Pass; HP at the middle of its percentage, formes changed in battle, Mega's Trace); Garchomp's repair of two rare illegal answers.
- Results without AMX: battle network against v1.6's in the simulator 51.5% +- 0.65 (16,000 games). In Showdown against Dragonite v1.15 and Tyranitar v1.13, 2,400 games at 1 s a move and 4 s of preview: 1,345 wins, v1.6 1,339 on the same games, +0.3 +- 2.6 points, **which does not show it to be stronger.** By the rule set beforehand (at least as many wins, no fault of its own) it passes.
- No illegal answer, crash or time-out in the 2,400 games. Slowest at those settings: move 1.4 s, preview 4.3 s. On the ladder machine (yours, December 31): previews at most 7.35 s, median 72.5 searches.
- To check there before any game: as v1.6, the preview's info line should end in `judge both`.
- **Best of three, open sheets**: against v1.6 at half time (1 s, 2.5 s previews) 1,091 of 2,000 sets, **54.5% +- 1.9**, no faults: stronger than v1.6 head to head. Settings as v1.6's there, and `:w8=battle`.
- Not tested: people.

## v1.6
- **Build it from commit `8b0896f8a`**, not from the tip or from main: that source made the program that was tested (sha256 `6f7ea2d67a5246ec18272791fb784fcfff9c4a14edcab554db53cce6af69806b` on the machine it was tested on; the folder it is built in changes the sum).
- **For machines without AMX, such as the ladder's.** Same two networks as v1.5 (sums below), and one more setting, `pvgrid=1`:
  - `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1"`; **`$SAL_NET` not set**
  - player, memory file and `pv=7200` as v1.4
  - keep the folder it was built in: the networks, `nets/ladder.bin` and `nets/habit.json` are found from there
- With AMX leave `pvgrid=1` out. It then plays v1.5's preview and networks, and is v1.5 with the repairs below.
- **To check on the ladder machine before any game**: at the preview the info line should end in `judge both`. `judge battle` means the machine was too slow for the wide network and it plays without it. This commit was timed there on December 28: `judge both` in 47 of 48 previews, median 39 searches (12-63), 7.2-7.4 s with start-up.
- Results without AMX: against v1.4 in the simulator 52.9% +- 1.5 at 28 searches to 45, 55.5% +- 1.4 at 15 to 35. In Showdown against Dragonite v1.12 and Tyranitar v1.12, 1,200 games: 698 wins, v1.4 679 on the same games, +1.6 +- 3.7 points, **which alone does not show it to be stronger.**
- Those 1,200 games were played by `823bb98dc`, which gave two illegal answers in one of them. `8b0896f8a` adds only the repair, which acts when none of the engine's choices is one the request allows. It played 400 more such games without a fault (239 won).
- Repaired, both older than v1.6 (v1.4 has them too):
  - a Zoroark of ours beside the Pokémon it is disguised as (v1.5's illegal answer)
  - every move we have left sealed by Imprison: Showdown still lists them for the last active Pokémon, the engine answered Struggle and the harness fell back. It cost nothing, since Showdown makes it Struggle anyway. Six such positions, caught in real games: v1.4 gives the illegal answer in all six, `8b0896f8a` in none.
- Slowest move 2.4 s, slowest preview 8.3 s at `pv=8000`; 7200 was not played in a match.
- Not tested: people, best of three with open sheets, Dragonite v1.13.

## v1.5
- **Kept off the ladder** (December 27): it needs AMX to have time for its preview, and the ladder machine has none. The switch was stopped before it took effect. Use v1.6 there.
- **Build it from commit `79534031b`**, not from the tip or from main: that source made the program that was tested (sha256 `0fd0431d8a52e5c44c430ad76765711d5c9d2d100539f59165778beec6f6b25b` on the machine it was tested on; the folder it is built in changes the sum). Later commits hold documents, results and v1.6's unfinished work.
- **Two new networks and one new setting (`pvnet=own`), or it plays as something untested:**
  - `salamence/nets/v15-battle.bin` (sha256 `46a47ab693b508e1b9360b57335503a60ff9013268de551b2bafe6f3c75bb050`), now the default network. **`$SAL_NET` must not be set**, or must point to this file: `nets/salamence.bin` is still v1.4's
  - `salamence/nets/v15-preview.bin` (sha256 `aff47bdcae883605ced02d1a5b97aec56da1e6cf89dfba33d7b7db116b26cfb7`), a wider one, for team preview only
  - both are found from the folder the program was built in, as `nets/ladder.bin` and `nets/habit.json` are: keep that folder
  - environment: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`
  - player: as v1.4, `eng:2000:cts:pv=7200:ad:mem=FILE:by=salamence:mw=0.9/8@0.8:own:op:bk:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`
- `FILE`: as v1.4, the memory shared by all our bots.
- On freshly drawn locked teams, 1,200 games against Dragonite v1.9 and Tyranitar v1.10: 733 wins, v1.4 715 on the same games, +1.5 [-2.0, +5.0] points: **that match alone does not show it to be stronger.** In the simulator it beats v1.4 with 53.4% +- 1.5 (3,600 games).
- **Known fault: one illegal answer in the 1,200 games** (`move 4, move 4`; the harness played its fallback, the game was lost). It takes a Zoroark on our own team, disguised as a Pokémon that stands beside it. Neither ladder team (Snow, Fake Out) has one. **Don't play v1.5 with a team that has a Zoroark.** v1.4 has the same fault. The owner was told of it and approved the switch on December 27.
- Slowest move 2.4 s, slowest preview 9.1 s at `pv=8000`, which is why the ladder plays `pv=7200`; 7200 was not played in a match.
- Not tested: people, best of three with open sheets, Dragonite v1.12 and later, Tyranitar v1.11 and later, main's harness after `69a46be70`.

## v1.4
- **Build it from commit `a2f16218e`**: that source made the program that was tested (sha256 `19e8c658acccef5e4c9af39da1f8858582ae81dfa5e327bf73320475ea7464fc` on the machine it was tested on; the folder it is built in changes the sum). Later commits on the branch change documents and results, or are the next version's. The harness it was tested with is main's as merged there.
- **One new file and new settings, or it plays as v1.3:**
  - `salamence/nets/habit.json` (sha256 `71f3b2e9907cf989db386759cb5e7520527fd257e01bb32275315888a4686ff2`), beside v1.3's `nets/ladder.bin`; both are found from the folder the program was built in: keep that folder, or give `habit=` and `people=` their full paths
  - environment: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9"`
  - player: `eng:2000:cts:pv=7200:ad:mem=FILE:by=salamence:mw=0.9/8@0.8:own:op:bk:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`
- `FILE`: **the memory shared by all our bots**, the one Dragonite v1.9 uses; the owner agreed to it on December 26. `by=salamence` is needed: with it Salamence's plans are judged by its own results only. Add the games of Salamence's own rounds first, so that nothing it learned is lost: `node engine/harness/opp_memory.js build FILE FOLDER_OF_GAME_FILES`; games already in it are skipped. It holds players' names: never in the repository.
- Against v1.3 on the same 1,200 games, Dragonite v1.7 and Tyranitar v1.6: 744 wins against 747, -0.2 [-3.8, +3.3] points. **Level against engines**; the change is for ladder opponents, and only the ladder can tell. Those games had each side's own memory of the match, not a shared one.
- The shared memory was tried by itself with a file of 18,764 public ladder games (anonymous ids, 1,009 opponents with their teams, 15 MB, built in 11 s): 24 games against stand-ins for the 12 best known, two programs on one file and a third adding 300 games meanwhile. No fault, no game lost, slowest move 2.2 s, preview 7.5 s at `pv=7200`, saving a game 0.4 s.
- Not tested: people, best of three with open sheets, Dragonite v1.8 and v1.9, Tyranitar v1.9 and v1.10.

## v1.3
- **Build it from commit `c281c1019`**: that source made the program that was tested (sha256 `ead23bb7f5062ad018065265636d05948c5acbe54ab337b1094170fc95a64cc8` on the machine it was tested on; the folder it is built in changes the sum). Later commits on the branch change documents and results, or are the next version's.
- **One new file and new settings, or it plays as v1.2:**
  - `salamence/nets/ladder.bin` (sha256 `851586849386045741b6eebdc0e87e2029c5b4fbfcadc4b049b1526aaa611100`), found from the folder the program was built in: keep that folder, or give `people=` its full path
  - environment: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5"`
  - player: as v1.2, `eng:2000:cts:pv=7200:ad:mem=FILE:mw=0.9/4:own:op:bk:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`
- `FILE`: v1.2's own memory file goes on. Not the shared one: that is for v1.4, once tested.
- Against v1.2 on the same 1,200 games, Dragonite v1.7 and Tyranitar v1.6: 747 wins against 719, +2.3 [-1.3, +6.0] points. **Not shown to be stronger against engines**; the change is for ladder opponents, and only the ladder can tell.
- The first preview after the program starts is the slowest: 9.0 s once and 8.5 s once in 1,200 games at `pv=8000`, all others under 8.3 s. `pv=7200` was not played in a match.
- Not tested: people, best of three with open sheets, Dragonite v1.8 and v1.9, Tyranitar v1.9 and v1.10, several games at once on one memory file.

## v1.2
- **Build it from commit `975289046`**: that source made the program that was tested (sha256 `dcfd8849e737b556f9725fb92c1e84cea39365a975119d687753002d3e2ffe28` on the machine it was tested on). Later commits on the branch change documents and results only. The network is v1.0's.
- **It needs new settings, or it plays without what makes it stronger:**
  - environment: `SAL_SET="floor=1:pfloor=1:learn=1"`
  - player: `eng:2000:cts:pv=7200:ad:mem=FILE:mw=0.9/4:own:op:bk:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`
- `FILE`: one memory file for the account, kept between sessions, started empty. **It holds players' names: never in the repository.** It should be Salamence's own: `own` is about how its plans did, not another engine's.
- `pv=7200`: at `pv=8000` the slowest preview in 1,200 games was 8.7 s. 7200 was not played in a match.
- Against v1.1 on the same 1,200 games, Dragonite v1.7 and Tyranitar v1.6: 719 wins against 660, +4.9 [+1.3, +8.5] points. v1.1 played those without memory. Where the same two teams met 60 times: 153 of 240 against 112.
- Not tested: people, the older four engines, Dragonite v1.8 and Tyranitar v1.9, several games at once on one memory file.
- The licence line in `Cargo.toml` and `panel/Cargo.toml` is now AGPL-3.0-only.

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
2. Harness player: `eng:2000:cts:pv=8000:ad:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`. That is v1.0 and v1.1, which keep nothing between games; v1.2's is above.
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
