# Track 3: what the search believes that isn't so. Plan, before the first game

**Checked first, in code (no game played yet).** `g3`'s `engine/src/position.rs` is the file the brief read: `"leechseed" => m.vol.leech_seed = None`, while the tracker does send `leechseed`. So a seeded Pokémon is unseeded in every guess. By reading only, also: `gastroacid` is sent and has no arm; `magicroom` / `wonderroom` are sent in the field and not read. With open sheets `engine_player.js` makes no `Inference`, so stat points are drawn from usage every turn. **Against the idea:** an older count (`ENGINE.md`, v1.3, 14,354 ladder positions) found the only ignored field to matter was Slow Start, "that kind of bug is used up", and Dec 18 knowing whole sets was worth 3.5 points against a simple player, the inference none of them. Neither compared outcomes; no rebuild audit was found in the logs.

## What changes
Nothing in `g3` yet. **A:** a tool (in this folder): a harness script that writes, at every decision, `g3`'s own state (`harness/state.js`, its tree: `8b0896f8a` + `garchomp.patch`) with the true sets filled in, both real choices and the real outcome; a Rust program that rebuilds it (`position::from_json`) and plays the choices. Repairs, if any, go into `position.rs` (`apply_volatile`, `from_json_sampled`). **B:** told spreads through `engine_player.js` (`askEngine`), test only.

## A: ceiling (the audit)
- 500 games, `g3` against itself, 300 ms a move, half closed and half open sheets, teams: Metagross's development teams and `engine/teams/real` teams whose six all have stat points. Seeds 930000 and up (trial for faults: 939999).
- A **side-turn** (one turn seen by one side) is **off in something that matters** when, over 200 seeds and again over 2,000, the real result at the turn's end is in none: who is on the field, who fainted, status, boosts, items, field and side conditions, or HP more than 5 points of its maximum outside the range seen; or a real choice the rebuild doesn't offer. Each feature is looked at by itself. A list of fields that differ before the turn is reported beside it, to find causes.
- Counted: share of side-turns off, sorted by cause, 95% interval by games (about ± 0.2 at 0.5 in 100). Luck can put a turn outside, so each cause is read by hand before it counts.
- **Drop rule for strength:** if side-turns off from causes we can repair are **under 1 in 200 (the middle)**, A makes no strength claim and no 16,000-game match is asked for. Found faults are still written down, with a patch if small.

## B: count, then ceiling
- **Count** (no new games, the audit's open-sheet decisions on the real-team half): 20 spreads drawn as `g3` draws them against the published ones; share of turns where a drawn spread changes who moves first, or whether a move on the field knocks out (never / some rolls / always), between active Pokémon. Beside it, no rule: closed-sheet guesses holding one item twice on a side.
- If under 5 in 100 turns go wrong (the middle), B stops there.
- **Ceiling:** `candidate/match/pairs.js`, open sheets, `g3` told the true stat points against `g3`, 1 s a move, 2,000 pairs (4,000 games), real teams with full spreads, seed 930100, two games at once, machine otherwise idle. One look. Interval about ± 1.6. **Stop if the upper end is under +2** (score minus 50, in points).
- **Real test**, only after a report: `infer.js` with open sheets, held to the sheet, on against off, 4,000 games, new seed 930200. **Stop if the upper end is under +1.** The builder's 16,000-game match decides any keeping.
- Limits: tournament spreads are part of what usage lists are made of, so drawn spreads look better here than against a stranger; our spreads against ourselves only.

## What I expect
A: 0.3 to 2 side-turns in 100 off, Leech Seed the largest rebuild cause, much of the rest the simulator's or luck. Odds of at least 1 in 200 from repairable causes: 1 in 2. Odds that a repair patch takes `g3`'s place: 1 in 15. B: +0 to +1.5, odds the ceiling passes: 1 in 4; that anything from B is kept: 1 in 12.

## Added Dec 30 ~21:00, before the count (the builder's rule, set with the manager; stricter than the page above)

The ceiling was **+1.52 ± 1.49 (95%): perfect knowledge, open sheets only, not above 0 at 99%.** Before any game of the real test:
- **Count, no new games** (`audit/learned.rs`): the same open-sheet decisions of the audit where the foe's team has published spreads. Share of turns where a drawn spread gets who is faster or a knock-out wrong: **a**, drawn as `g3` draws; **b**, drawn from what `infer.js` (held to the sheet, `infer_open.patch`) has learned from what that side had seen up to that turn. **Recovered = 1 - b/a**, 95% interval by games. 100 draws a turn.
- **Rule: middle of "recovered" under one half: B stops, no games. At least one half: the 4,000 games by this page** (seed 930200; if they pass, the builder's 16,000 at 99%).
- **Ruled out**: share of turns where some foe's true stat points, sent with at least 0.1% before any evidence, are sent with under 0.1% (or not at all). 1 in 100 or more is a fault, mended before anything else.
- `infer.js` gets: our own team, the foe's sheet (no stat points in it) and our side's log up to the decision. Test: the foe's true spreads are changed in the record and everything seen is kept; what it gives must not change by one byte.
- Expected: recovered 0.2 to 0.4, so B stops. Odds of at least a half: 1 in 20.
