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
| 2. Engine state export (OTS / CTS tracker) | `harness/state.js`, `harness/tracker.js` | done |
| 3. CTS set inference | `harness/infer.js` | done |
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

### 2. State export (`harness/state.js`, `harness/tracker.js`)

```bash
node harness/battle.js --p1 heuristic --p2 random --games 5 --logs harness/out/g
node harness/state.js harness/out/g/game0000.json --side p1 --mode cts [--turn 3] [--pretty]   # one state per decision
```

`buildState({request, tracker, side, mode, team, oppSheet})` returns the ARCHITECTURE.md state for one decision.
`StateBuilder(ctx, mode)` is the per-game helper players use (feeds `ctx.log()` into a tracker).

- `tracker.js` rebuilds the battle from one side's protocol lines only (never Showdown's objects): HP (own exact,
  opponent as Champions' public `floor(100*hp/maxhp)`, min 1), status and sleep/toxic counters, boosts (incl. Psych
  Up, Baton Pass, Haze, White Herb...), volatiles, field and side conditions with durations, Ally Switch, megas,
  forme changes, Illusion, and reveals of moves/items/abilities (from `[from] item:`/`[from] ability:` tags,
  `-item`, `-enditem`, `-mega`, Frisk, Trace...). It also emits structured events (move order, per-hit damage
  with crit/effectiveness/spread flags) for inference.
- Verified against Showdown's internal state at every decision of 2,000+ random and heuristic games
  (`harness/test/tracker.test.js`; `TRACKER_SWEEP=600 TRACKER_SEED=20000 node --test --test-name-pattern=sweep
  test/tracker.test.js` for a big sweep): weather/terrain/Trick Room/Tailwind/screen durations, HP, status, boosts,
  Fake Out availability, protect counter, Taunt/Encore/Yawn/Perish durations, choice lock, sleep/toxic counters.
- OTS: opponent species/ability/item/moves from the sheet (item loss/changes from the log win); no SP/nature.
  CTS: only what the log revealed (`item: "?"` until seen, `ability: ""` unless revealed or the species has a single
  ability, e.g. a Mega). Tested: no CTS state ever contains an unrevealed move/item (`harness/test/state.test.js`).

Conventions (please mirror in the engine):
- Durations (`weatherTurns`, `terrainTurns`, `trickRoom`, `gravity`, side conditions, `taunt:N`, `encore:N:move`,
  `yawn:N`, `perishsong:N`, `disable:N:move`) are **Showdown's remaining `duration` at decision time**: the effect is
  still active for N more end-of-turn residuals (Tailwind used on turn 3 reads 3 at turn 4 and ends after turn 6;
  `perishsong:3` faints at the end of the third turn from now). Rock / Light Clay / Terrain Extender durations use
  the setter's item when known (own team, OTS sheet, or revealed); in CTS an unrevealed item counts as no item.
- `confusion:N` = turns **elapsed** since confused (the real duration is random). `statusTurns`: sleep = number of
  turns already spent asleep (Champions sleep lasts 2 turns with p=1/3, 3 with p=2/3); toxic = Showdown's stage.
- `protect_count:N` = consecutive successful Protect/Detect/... uses including Wide Guard and Quick Guard (they feed
  Showdown's counter too), reset by a failed protect and by Feint/Phantom Force breaking it. Next success chance is
  1/3^min(N,6).
- `fakeoutused` = the pokemon has taken a move action since it came in (Showdown `activeMoveActions > 0`, which also
  counts confusion self-hits and being fully paralysed/asleep), so Fake Out / First Impression fail.
- `substitute:HP` for our own pokemon (HP when created); just `substitute` for the opponent (HP unknown).
- Opponent `hpPercent` is the public value; derive HP as `floor`-consistent: hp in [p, p+1) % of max HP.
- Opponent `pokemon` always lists the 6 from team preview (preview order) with `revealed` and `brought` (probability
  it was brought: 1 if seen, else uniform over the remaining picks unless inference says otherwise).

### 3. CTS set inference (`harness/infer.js`)

```bash
node harness/infer.js harness/out/hh/game0000.json --side p1     # beliefs about p2's six vs the truth
node harness/infer.js --eval harness/out/hh                       # accuracy over a directory of game logs
node harness/state.js harness/out/hh/game0000.json --side p1 --mode cts --infer   # states with "sets"
```

`new Inference({side, team})`, then `feed(line)` for each line of our side's protocol view and `forState()` for an
array aligned with the opponent's team-preview order: `{brought, sets, moveProbs, itemProbs, abilityProbs}`.

- Belief per opponent Pokémon: ~1-3k weighted particles over (base forme or Mega, ability, item, nature + SP
  spread) from `data/usage.json` (variant by raw count, the rest by usage frequency), plus ~50 background spreads
  around the usage ones (usage lists cover only 30-85% of spreads). Moves: revealed ones plus usage frequencies for
  the free slots.
- Evidence, read only from the protocol log via the tracker: reveals and Item Clause; **damage rolls** in both
  directions (exact HP loss on our side, public HP% on theirs) against @smogon/calc for every hypothesis; **speed
  order** of same-priority moves (snapshotting speeds when the earlier mon acts, since Showdown re-sorts the queue
  after every action); negative evidence (items that would already have activated, no Leftovers / Life Orb /
  Rocky Helmet message, Choice lock, Assault Vest, missing switch-in announcements, not mega evolving).
- Cost: ~0.15 s per game side in total, worst single line 37 ms, `forState()` 8 ms.

Accuracy on 200 self-played games (heuristic and random players, every revealed opponent Pokémon, both sides):

| | prior | posterior |
|---|---|---|
| P(true item) | 0.46 | 0.77 (0.54 on items never revealed, from 0.37) |
| P(true ability) | 0.91 | 0.94 |
| P(exact true nature + SP spread) | 0.11 | 0.27 |
| mean \|E[Speed] − true Speed\| | 8.8 | 5.5 |
| mean P(true move) | 0.65 | 0.73 |

`harness/test/infer.test.js` plays fresh games and checks that reveals become certain, sets are well formed, and
that evidence never cuts the true item, ability or spread by more than 1000× against the prior. Every inference bug
found so far violated that last check (a calc mismatch rules the truth out), so it is the regression guard. The
teams come from the usage generator, so this measures consistency more than real-world accuracy: real players
use more off-usage spreads, for which the background spreads are the fallback.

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

## Interface notes / requests for agent 1

The state JSON carries a few fields beyond the ARCHITECTURE schema; all optional, safe to ignore:
- `"options": [[...], [...]]`: per active slot, every legal Showdown choice string for this request (targets, mega,
  switches; `pass` for empty slots). Lets the engine skip re-deriving legality; the stub engine uses it.
- `"forceSwitch": [bool, bool]` on `"switch"` requests: which slots must be replaced. **Needed**: without it a switch
  request does not say which slot is empty.
- `"midTurn": true`, `"lastChoice"` and per-active-pokemon `"acted": bool` on switch requests in the middle of a
  turn (U-turn, Volt Switch, Flip Turn, Parting Shot, Eject Button/Pack, Emergency Exit). The rest of that turn
  still runs after the switch: `acted` says who already moved, `lastChoice` is our own choice for the turn; the
  opponent's remaining actions are unknown. Single-turn volatiles (`protect`, `helpinghand`, `followme`,
  `ragepowder`, `wideguard`...) only appear in mid-turn states.
- Opponent pokemon: `"brought"` (probability), `"ppUsed": {move: n}`, and in CTS mode with inference:
  - `"sets": [{w, species, ability, item, moves, nature, sp}]`: the top 8 weighted complete sets (weights sum
    to 1) for determinization. `species` is the forme the set implies (`charizardmegay` when the belief is that it
    holds the stone and has not evolved yet), `nature` is an id, `sp` the six stat points.
  - `"moveProbs"`, `"itemProbs"`, `"abilityProbs"`: `{id: P}` marginals (P ≥ 0.005), for sampling beyond the top
    8 or for move ordering. Revealed moves have P = 1.
  The top-k sets condense a belief with thousands of hypotheses. If the search wants more diversity, ask: I can
  add `"samples": N` (draws from the full posterior) or a larger k.
- `"pickedSize": 4` on team preview.

## Next

Engine player and stub engine (step 4): spawn `target/release/vgc-engine`, speak the ARCHITECTURE protocol, and
test against a stub that answers with random legal choices from `options`.
