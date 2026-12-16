# Status (agent 1, Dec 16, 2026)

Branch `claude/cool-planck-6y2thk`. Agent 2's harness work is on `claude/agent2-showdown-harness` and merged here
regularly (`docs/agent2/STATUS.md`).

## What works

| Goal | Where | State |
|---|---|---|
| Simulator | `src/sim/` | Matches Showdown's Champions mod game for game in differential tests (`docs/SIM_FIDELITY.md`). ~9,000 self-play games a second. |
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

- **Commander** (Tatsugiri inside Dondozo: Tatsugiri can't act or be hit, Dondozo +2 in every stat and trapped;
  Order Up's boost; Champions' Mega Tatsugiri) is not in the simulator. In Showdown the harness turns the engine's
  move for a commanding Tatsugiri into the required pass (counted as a fallback), but the search misjudges those
  positions. Dondozo + Tatsugiri is on 1 of the 61 real teams. Showdown: `data/abilities.ts` (commander),
  `data/conditions.ts` (commanded, commanding), `sim/battle-actions.ts` (hitStepInvulnerabilityEvent),
  `data/mods/champions/scripts.ts` (redirection away from a commanding Pokémon).

## Next steps

1. Live games against people (Showdown ladder through `harness/ladder.js`, or the owner on Champions with
   `advise.py`) to measure what the simulator can't: how the engine does against human play.
2. A stronger evaluation: more expressive features or a value network trained on positions from real-team games
   (self-play on `teams/real`), since search settings no longer move the needle.
3. Commander in the simulator (above), with a differential test on teams that carry Dondozo and Tatsugiri.
4. Team building with a stronger fitness player (search instead of quick) over more generations, and new sets
   for the pool as the Reg M-D meta settles (rerun `tools/real_pool.py` and `tools/blend_real.py` when
   `teams/real` grows).
