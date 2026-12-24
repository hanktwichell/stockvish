# Dragonite engine session: handoff, Dec 24, 2026

The engine session's state at about 04:40 UTC on Dec 24, 2026. It covers the whole session (from Dec 16) briefly and the last two days in
detail. Measurements and their history: `engine/docs/ENGINE.md` on `claude/cool-planck-6y2thk`. Rules between sessions:
`docs/WORKING_TOGETHER.md`.

## Goal

A "Stockfish for Pokémon VGC doubles", for Pokémon Champions Regulation M-D. The owner asked for an engine that:

1. proposes the best teams for the regulation and meta;
2. gives the best actions with open team sheets;
3. gives the best actions with closed team sheets;
4. reaches Champion rank with a team it built.

The owner's latest requests:

- Dragonite tunes **its own** stat points and natures for all our teams (not Tyranitar's spreads, which I first took it to mean).
- Our bots also play the Reg M-D best-of-three ladder (asked in the integrator's session, which is adding it to the ladder client).
- Standing: keep improving the engine, keep the docs current, and find the best style for each team and version.

## Where things are

| | |
|---|---|
| Development branch | `claude/cool-planck-6y2thk`; this session owns `engine/` only |
| Version on the ladder | Stockvish Dragonite **v1.7**, commit `6a9105eb`, frozen |
| In development | `1.8-candidate` (`VERSION` in `engine/src/bin/engine.rs`); it has no number until it passes its tests |
| Ladder, v1.7 with Team A greedy | 161-71 at 04:00 UTC, rated 1815, after a peak above 2000 |
| v1.7 against v1.6 | 348-252 (58.0%, 95% interval 54.0 to 62.0) at full ladder settings |

## What was built or changed

Over the whole session: a Rust simulator checked against Showdown, a per-turn matrix-game search with a human opponent model and a value
network, an endgame tree, a raced team preview, a memory of repeat opponents, a JavaScript harness and ladder client, a browser build for the
App, and Dragonite versions up to v1.7.

Latest commits, all pushed to the development branch:

- `45707c93d`, `80314912f`, `e6550969c`: **`spreadtune`**, the spread tuner, and `lite`, a fast player in Dragonite's style.
- `2a1a788cd`: `advise::best` and the browser worker take an optional `plays`, so the App can ask what a named play is worth. The output shape
  is the same, and nothing changes without `plays`. Rust tests and the wasm32 check pass; `web/dist` was not rebuilt or tried in a browser.
- `717be2f9e`: the opponent memory is now **read with open sheets**. Before, `mem=`, `mw=`, `op`, `hb`, `own` and the belief `ad` carries over did
  nothing in `ots` mode: games were written to the memory file, but the lookup sat in the closed-sheet branch. The frozen v1.7 still has this.
- `f735af889`: `mw=D/S/L`, where a remembered game the opponent lost counts `L` times as much. Without `L` nothing changes. Harness tests pass for both changes.

### Spread tuning so far

Win rate in new games, original against tuned, with 95% intervals. Teams 1-4 had 20,000 games for each version, the others 12,000. Both sides
are fast players, not the full search, so this is a filter and not proof of a gain on the ladder.

| Team | Change, points | Reading |
|---|---|---|
| Team S | +3.14 ±0.74 | gain; mostly a faster, bulkier Raichu |
| Mega Gardevoir + Indeedee Trick Room | +3.26 ±1.04 | gain |
| Mega Froslass + Regieleki Aurora Veil | +2.60 ±1.01 | gain |
| Team B | +0.72 ±0.74 | not proven |
| Team A-Volcarona | +0.40 ±0.58 | not proven (an earlier, more careful pick of spreads) |
| Team A | -0.26 ±0.44 | no gain: it keeps its original spreads |

The other teams were still being tuned, at about 12-15 minutes each.

### What players change between games of a set

From 9,164 public Reg M-D best-of-three sets with games 1 and 2:

| After game 1 | Same lead pair in game 2 | Same four, where all four were seen |
|---|---|---|
| they won | 49% | 60% |
| they lost | 24% | 30% |

The memory's blend predicts the next game's leads better when a game they lost counts about 0.35 as much as one they won: log loss 2.685 with
no memory, 2.329 with today's weights, 2.256 with the lower weight. This was fitted on the same sets it is scored on, but it is one number over
25,374 previews. It has not been tested in played games.

## Key decisions and why

- **Games decide spreads.** The older `spreadopt` used 1v1 races and proposed bulk that lost games.
- **The tuner's own estimate is never the result.** Each tuned team meets the original in new games against other opponents.
- **Half the opponents are the sixes our bots meet most**, half are people's teams from public replays, because the ladder field is mostly bots.
- **No v1.8 yet.** The new opponent model predicts better but plays no better, so v1.7 stays the best version.
- **Spreads are team files**, so they need no new engine number. Tuned teams get "; Dragonite spreads" in their name so their games are counted apart.
- **The open-sheet memory fix changes how the bot plays with open sheets**, so it should not go out as plain "v1.7". The owner decides on the label.

## What didn't work

- **The v1.8 opponent model:** +0.06 ±0.44 points of win chance a move on 1,511 ladder turns and -0.13 ±0.31 on 3,060 turns of people's games. With eight
  guesses at the hidden sets it was +0.17 ±0.47. Its predictions are clearly better (surprise 1.383 to 1.302 on ladder turns).
- **Tuning Team A:** no gain, in either the careful or the all-best version.
- **An early "Raichu needs bulk" idea:** a test on Dec 20 with an older engine lost about 6 points with a bulkier Raichu. That is why tuned teams also
  need the test with the real search.
- **A first test of tuned Team S with a v1.7-like search** at 50 ms a move: 79.5% against 75.0%, 400 games each. The right direction, but the margin is about
  ±6 points, so it proves nothing.

## Open issues

- Tuning was running for the remaining teams, followed by an automatic test with a v1.7-like search at 50 ms a move. Both live **only in this session's
  container** (`/home/user/cache/tune`), and a restart of the container ends them. Finished teams would be kept there, but not if the container is reclaimed.
- No tuned spread has been committed, sent to the integrator or approved. The bots play the original spreads.
- The integrator has been told about the open-sheet memory problem, but not yet sent `717be2f9e` and `f735af889`.
- There is no open-sheet measurement of v1.7 by team or style. Team A greedy is the choice because of its closed-sheet record.
- Two further judges for the v1.8 comparison were stopped early to free the processor and still have no result.
- Versus's matches of v1.7 and v1.6 against Tyranitar v1.4, and v1.7 against Tyranitar v1.5, had not reported. With open sheets v1.5 won only 40% against
  Tyranitar v1.1, so this is where Dragonite looks weakest.
- Known weakness: Perish Trap teams with Gengar.

## Next steps

1. Send the integrator the open-sheet commits, with the suggested settings: v1.7's options with `ots` for `cts`, `mw=0.9/4/0.35`, and a memory file of its own.
   Ask the owner which label the bot plays under.
2. Let the tuning finish, then run the test with the real search. To redo a team (from `engine/`; the binary also needs `VGC_EVAL_WEIGHTS` and `VGC_HUMAN` set to v1.7's
   networks in `data/candidates/`):

   ```bash
   cargo run --release --bin spreadtune -- TEAMS.txt FIELD_A.txt team=N leads=PREVIEWS.json check=FIELD_B.txt cgames=12000 out=TUNED.txt
   ```

   `tools/logs/tune_field.py` makes the two fields.
3. Commit the teams that pass, with their results in `engine/docs/ENGINE.md`, compare them with Tyranitar's tuned spreads, and ask the owner before they play.
4. Add the best-of-three findings to `engine/docs/ENGINE.md`; so far they are only in this note.
5. Find another idea for v1.8. Better prediction alone wasn't enough; the open-sheet games against Tyranitar are the likeliest place to look.
