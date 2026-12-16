# Agent 2 status: Showdown harness

Owner: agent 2 (`harness/`, `teams/`, `docs/agent2/`). Format: `gen9championsvgc2026regmd`.
Branch: `claude/agent2-showdown-harness` (branched from agent 1's `claude/cool-planck-6y2thk`).

## Setup

```bash
# Pokémon Showdown next to this repo (the default; or set SHOWDOWN_DIR)
git clone --depth 1 https://github.com/smogon/pokemon-showdown ../smogon/pokemon-showdown
(cd ../smogon/pokemon-showdown && npm install && node build)
(cd harness && npm install)          # @smogon/calc (Champions damage calc), ws (ladder client)
(cd harness && npm test)
```

Tested against Showdown commit `6b6a5c7` (the one `data/dex.json` was extracted from) and Node 22.

## What works

| Part | File | State |
|---|---|---|
| 1. Battle runner, players, match CLI | `harness/battle.js`, `harness/players.js` | done |
| 2. Engine state export (OTS / CTS tracker) | `harness/state.js` | not started |
| 3. CTS set inference | `harness/infer.js` | not started |
| 4. Engine player + stub engine | `harness/engine_player.js` | not started |
| 5. Team generator / real teams | `teams/gen.js` | generator v1 done, real teams not collected |
| 6. Differential test runner | `harness/difftest.js` | not started |
| 7. Ladder client | `harness/ladder.js` | not started |

### 1. Battles (`harness/battle.js`)

```bash
node harness/battle.js --p1 heuristic --p2 random --games 200 --jobs 4
node harness/battle.js --p1 heuristic --p2 heuristic --games 100 --logs harness/out/hh   # one JSON per game
node harness/battle.js --p1 heuristic --p2 random --team1 teams/sample/generated.txt --team2 FILE
```

Prints W-L-T, the score with a 95% Wilson interval and the implied Elo difference. Players alternate sides each
game (`--no-swap` to keep A on p1); each game draws one team per player from the pool (default
`teams/sample/`), seeded by `--seed`, so runs are reproducible, also with `--jobs N` (worker threads).

`runBattle({seed, p1: {name, team, player}, p2})` plays one game in-process with Showdown's `Battle`; both
players are asked before either choice is applied (simultaneous moves). A rejected choice is re-asked with
`ctx.error` set (twice), then replaced by a random legal choice; rejections are counted in the result.

Players (`harness/players.js`), `--p1/--p2` names:
- `random`: uniform over legal choices per slot (`harness/lib/choices.js` enumerates them, all targets/megas).
- `heuristic`: @smogon/calc damage for every move/target, joint over both slots with overkill/KO sense, spread
  moves penalised for hitting the ally, Fake Out only on the first turn out (not into Ghosts/Inner Focus/Armor Tail/
  Psychic Terrain), Protect when threatened (never twice), Tailwind/Trick Room by speed comparison, status moves by
  simple rules, mega always, matchup-based switching and team preview. It reads only its own side, the opponent's
  open team sheet and public state; the opponent's SPs/nature are assumed to be the top usage spread.

Baseline results (teams/sample, seed 1/5): heuristic vs random 98-99%; heuristic vs heuristic 50%.

### Teams (`teams/gen.js`)

`node teams/gen.js --n 100 --seed 1` → `teams/sample/generated.txt` (Showdown teambuilder backup format: one
`=== [format] name ===` header per team). Usage-weighted species with teammate boosts, Species/Item Clause, ≤ 2 Mega
Stones, sets drawn from usage (ability, item, 4 moves, nature + SP spread), learnsets checked, every team validated
by Showdown's `TeamValidator`.

## Notes for agent 1

- In Showdown's Champions mod the stat points live in `set.evs` (0-32 each, ≤ 66 total) and pastes write them as
  `EVs: 32 HP / ...`. Stats: HP = base + SP + 75, others = (base + SP + 20) × nature (floor).
- Showdown draws a random gender at battle creation when a set has none (one PRNG call per Pokémon). The harness
  always fills genders (`fixGenders`) so the PRNG stream starts clean at team preview.

## Next

State export and the protocol tracker (step 2).
