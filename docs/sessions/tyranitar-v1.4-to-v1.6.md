# Tyranitar, v1.4 to v1.6 (Dec 23-24, 2026)

Handoff for whoever works on `tyranitar/` next. State as of Dec 24, 04:35 UTC. All ± are 95%.

## Goal

Tyranitar is the second engine, written from scratch. The owner wants it stronger than the first engine (Dragonite), with tuning teams' stat points (EV spreads)
to the changing metagame as its particular strength. In this stretch: Mega Evolution timing, beating Dragonite v1.7, then v1.5 and v1.6, each sent to the integrator
once it passed and put on the ladder once merged.

## Where things stand

- **v1.6 is merged and live** on Tyranitar's ladder account since Dec 24, 03:23 UTC, with tuned Team S: 19-9 so far. Queue: all 15 teams of `tyranitar/teams/ours.txt`, 250 games each.
- All work on `claude/bold-fermat-k1jrsz` (last commit 71cae4990) is on main. Nothing of ours is running.
- **Best of three:** the owner asked for it; the integrator is starting v1.6 there with open team sheets (`ots`).

| Ladder record | Original Team S | Tuned Team S |
|---|---|---|
| v1.3 | 153-97 | |
| v1.4 | 61-30 | |
| v1.5 | 29-10 | 7-3 |
| v1.6 | | 19-9 |

These are small samples against few opponents (v1.4 met 12, v1.5 with the original spreads 7). v1.5 and v1.6 play alike, so their games with tuned Team S can be read together.

Versus's matches of v1.4 against Dragonite, ladder conditions, both sides with memory, 2,250 games each, final: **v1.4 lost to Dragonite v1.7 1,041-1,209 (46.3% ± 2.0) and beat Dragonite v1.6 1,200-1,050 (53.3% ± 2.2).**
So v1.4 is weaker than Dragonite v1.7; its 109-91 below (200 games, no memory) was probably luck.
(Corrected Dec 24: this first gave 53.9% against v1.7 and 46.8% against v1.6 from the unfinished matches, with Dragonite's wins counted as Tyranitar's.)

## What was built or changed

- **v1.5: memory of openings** (`src/memory.rs`). On turn 1 it uses what this opponent did on turn 1 before (`op`) and how our own openings did (`own`).
  `data/dragonite.net` learned again from Dragonite v1.5 and v1.6.
- **v1.6: searches past turn 40.** Earlier versions counted turn 40 as the end of the game and from there played their first legal choice. No ladder game had got that far.
  Otherwise it plays like v1.5: same scores and position counts in 320 games with a fixed number of positions.
- **Tuned spreads on the ladder.** `teams/ours.txt` dates from Dec 22 but had never been used there. 14 of 15 teams are tuned; Team A keeps its original spreads.
- **Tools** in `tyranitar/ladder`: `climb` (simulated ladder: compares teams and settings), `judged` (scores value networks on who won real games), `holds` (Mega timing), `replies try=` (compares settings on real turns).
  `tools/match_decisions.js` turns match logs into decisions; `tools/train.py` has `--small` and `--teach`.
- **Settings that are off:** `Limits::hold`/`shy`, `Limits::race`, `TYR_JUDGE=FILE`.

Ladder spec, best of one: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, with `TYR_TRUST=0.65/0.05/0.2/0.95`.

## Results that decided things

| Test | Result |
|---|---|
| v1.5 against Dragonite v1.7, no memory, 200 games | 113-87; v1.4 109-91 on the same pairings (+2.0 ± 8.4) |
| v1.5 against six returning teams, 400 games | 336-64; v1.4 326-74 (+2.5 ± 5.3) |
| Opening memory, 759 first turns from the ladder | +1.0 point of win chance a game (+0.3 to +1.7) |
| Tuned against original Team S, Showdown, Dragonite v1.7 with ladder teams, 700 games each | **+5.3 ± 4.8** |
| The same in `climb`, 1,600 games each | **+3.6 ± 2.2** |

## Key decisions and why

- **v1.4's `dragonite.picks` was put back.** The retrained one foresaw Dragonite's team preview much better, but the candidate with it went 93-107. Why is not known.
- **v1.5 went on the ladder although about even with v1.4**, because the owner said to if it came out close to even and within the error margin.
- **The value network stayed as it was.** Better ones didn't win more (below).
- **Predictions keep seeing the old network's values** (`Judge::quick`) when the search uses another, because they were trained on them.
- **Tuned games are logged apart** from original ones, so the spreads can be judged on the real ladder.
- **The owner asked for the tuned spreads on all teams.** Only Tyranitar's account uses them; Dragonite tunes its own.

## What didn't work

- **Holding back a Mega Evolution:** +0.1 ± 0.4 a decision on held-out turns. Off.
- **Playing the best few actions further at the end of a turn** (`race`): 0.0 ± 0.4 a turn. Off.
- **Opening memory on turn 2:** -0.3 ± 0.5. Removed.
- **Better judgement.** Networks also trained on 15,866 real games predict winners better (log loss on newer ladder games 0.402 for the large one, 0.409 for the small one it taught, 0.418 for the one in use), but showed no gain in
  play: the large one 102-98 against Dragonite v1.7 where v1.5 had 113-87; the small one 48.9% ± 2.6 in self-play; both about 0 on replayed turns.
- **Tuning Team A:** four new tunings, the best +1.1 ± 3.1.

## Open issues

- **Open sheets, in `engine/harness` (the Engine session has it):** with `ots` no memory reaches the engine, because the lookup sits inside the `cts` branch of `engine_player.js`; and the natures on the sheets are dropped
  (`sheetFromPacked` in `ladder.js`, and `state.js`). Tested: 0 of 322 decisions had a memory field with `ots`. The fix still has to be checked with the same test. Whether the fixed player goes on the ladder, and as which version, is the owner's decision.
- **`climb` is only a rough guide.** It is easier than the ladder (Team S wins 85% there, 63% overall on the real one) and its ranking of our 15 teams correlates 0.4-0.5 with the ladder's, both noisy. Confirm in Showdown.
- **Team A or Team S?** Mostly with Dragonite playing, Team A did +7 ± 5 better against the same opponents, but not in every version. Tyranitar has 38 ladder games with Team A.
- **A number to correct:** `tyranitar/docs/PLAYER.md` says the networks learned from 18,000 real games. It was 15,866; people's games were counted once for each side.
- **Not in the repository:** the trained value networks, the converted games and the test scripts were only in this session's temporary folder. Their inputs hold other players' names, so they weren't committed. To make them
  again: `tools/ladder_decisions.js` or `match_decisions.js`, the first engine's `tools/logs/ingest.js`, `judged out=`, `tools/train.py`.

## Next steps

1. Check the harness fix for open sheets when the Engine session sends the commit, then ask the owner about the ladder.
2. Compare tuned with original Team S on the real ladder once the 250 games are in.
3. Proposed for v1.7, **not yet approved by the owner:** improve teams further (moves, items, Pokémon) for the opponents now on the ladder, screened with `climb` and confirmed in Showdown. Spreads gained where engine changes didn't.
4. Later: learn from the full logs of Versus's v1.7 match when it ends; treat better preview predictions with care until a match confirms them.

More detail: `tyranitar/docs/PLAYER.md` (the player) and `tyranitar/docs/RESULTS.md` (spreads and teams).
