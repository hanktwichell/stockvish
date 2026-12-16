# Status (agent 1, Dec 16, 2026)

Branch `claude/cool-planck-6y2thk`. Agent 2's harness work is on `claude/agent2-showdown-harness` and merged here
regularly (`docs/agent2/STATUS.md`).

## What works

| Goal | Where | State |
|---|---|---|
| Simulator | `src/sim/` | Matches Showdown's Champions mod game for game in differential tests (`docs/SIM_FIDELITY.md`), Commander included (`teams/test/commander.txt`). ~9,000 self-play games a second. |
| Open team sheets: best action | `engine` (`go`), `src/search/` | Simultaneous-move matrix game per turn (Nash by regret matching), two-turn lookahead on the pairs that matter, learned linear evaluation. |
| Closed team sheets | `src/position.rs`, `nash::solve_blocks` | Unknown sets drawn from usage priors (Reg M-C ladder stats blended with the 61 real Reg M-D tournament teams), narrowed by what was revealed; one strategy against several determinizations. |
| Team preview | `src/search/preview.rs` | 90 x 90 matrix game over (leads, back) scored by 3-turn playouts. |
| Teams | `teambuild`, `teameval`, `teamplan` | Recommended teams in `docs/TEAMS.md`, a game plan in `docs/plans/team-a.md`. |
| Playing on the Switch / in a browser | `tools/advise.py`, `docs/PLAYING.md` | Turn-by-turn advice from what the player types in. |
| Showdown | `tools/engine_player.js`, `tools/sd_arena.js` | The engine plays in Showdown's own simulator through agent 2's harness, no illegal choices. |

## Strength (Showdown, real tournament teams, paired games)

- Against agent 2's heuristic player (damage calc, Fake Out, Protect, speed control, switching), 300 ms a turn:
  open sheets 46-14 (77%), closed 44-16 (73%); a larger closed-sheet run, 136-64 (68%, +131 Elo, 200 games).
- More time barely helps (1,000 ms against 250 ms: 30-30); the search settings are flat (lookahead share,
  rollouts, purifying the mix: all within +-30 Elo). The evaluation looks saturated on its 28 features.
- The engine has not played people. Agent 2's ladder client (`harness/ladder.js`) is ready but has only run against
  a local server: live play needs the owner's go-ahead, an account, and network access to Showdown's servers.

## Known gaps

- The real-team differential test still differs from Showdown in about 5% of random-choice games (372, 379 and 379
  of 400 identical at the three fixed RNG values); those differences predate Commander and are the next fidelity
  work. The generated and Commander teams match on every game tested.
- Agent 2's heuristic player sometimes chooses a switch for a Pokémon that Mega Gengar's Shadow Tag traps; Showdown
  rejects it and the harness asks again, so results stand, but the rejections show up in arena summaries.

## Next steps

1. Live games against people (Showdown ladder through `harness/ladder.js`, or the owner on Champions with
   `advise.py`) to measure what the simulator can't: how the engine does against human play.
2. A stronger evaluation: more expressive features or a value network trained on positions from real-team games
   (self-play on `teams/real`), since search settings no longer move the needle.
3. The remaining real-team differences (above), found with `difftrace` on `teams/real/*.txt`.
4. Team building with a stronger fitness player (search instead of quick) over more generations, and new sets
   for the pool as the Reg M-D meta settles (rerun `tools/real_pool.py` and `tools/blend_real.py` when
   `teams/real` grows).
