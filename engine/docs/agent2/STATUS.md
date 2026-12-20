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
| 4. Engine player + stub engine | `harness/engine_player.js`, `harness/stub_engine.js` | done |
| 5. Team generator / real teams | `teams/gen.js`, `teams/collect_real.js`, `teams/real/` | done (61 real teams) |
| 6. Differential test runner | `harness/difftest.js`, `docs/agent2/RNG.md` | done |
| 7. Ladder client | `harness/ladder.js` | done; tested on a local Showdown server only, **not run on the live ladder** |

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
- `heuristic-log`: the same heuristic on the request and the protocol log only (no `Battle` object), which is what
  it gets on a server (`ctx.battle` is null there and it switches to this by itself). `heuristic-cts`: the same
  without the opponent's sheet: revealed moves, item and ability, the rest from usage (`guessSheet`), also at team
  preview. The engine player's fallback uses this on the ladder.

Baseline results (teams/sample, seed 1/5): heuristic vs random 98-99%; heuristic vs heuristic 50%. On real teams
(400 games each, vs `heuristic`): `heuristic-log` 50.5% [45.6, 55.4], `heuristic-cts` 48.8% [43.9, 53.6].
`harness/test/players.test.js` compares the log snapshot with the `Battle` one at every decision of 12 games.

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
  Fake Out availability, protect counter, Taunt/Encore/Yawn/Perish durations, choice lock, sleep/toxic counters,
  and move locks (charge turn, recharge, Outrage-style rampage; also on crafted Outrage/Thrash/Petal Dance/Raging
  Fury/Hyper Beam teams, since the sample teams have none).
- A forme change (Mega Evolution, Stance Change...) ends Protean / Soak type changes, and switching out clears the
  last move, as in Showdown (found by the log-snapshot comparison above).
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
- Move locks, for both sides (new; the engine ignores them so far, see the requests below):
  - `twoturnmove:MOVE`: charged on the previous turn (Electro Shot, Solar Beam, Meteor Beam, Phantom Force, Fly,
    Dig...), so this turn it must use MOVE; Showdown's `twoturnmove`.
  - `mustrecharge`: must recharge this turn (Hyper Beam, Giga Impact...).
  - `lockedmove:MOVE:USES`: locked into Outrage / Thrash / Petal Dance / Raging Fury after USES uses (1 or 2). The
    lock lasts 2 or 3 uses (50/50); after 2 uses without the `[fatigue]` confusion message it is a 3-use lock, except
    when that confusion would have been blocked silently (Own Tempo, Misty Terrain, Safeguard, already confused), where
    it ends with probability 1/2. Our own locks are exact (read from the request).
  For our own side the request's `options` already show a lock as a single `move 1` choice per locked slot.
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
- Reg M-D newcomers have no usage data (the stats are Reg M-C). For them the prior is agent 1's guessed set
  (`data/synth_sets.json`) held loosely: ability 60%, item 35% (the rest generic items), spread 30% (the rest
  background), each guessed move ~55%, plus support moves and strong STAB/coverage from the species' learnset. If the
  guess holds a Mega Stone, the Mega forme is a variant (60%). Tested on newcomer teams whose sets differ from the
  guesses (`harness/test/infer.test.js`).
- A revealed item, ability or Mega forme keeps only the particles that agree with it.
- Evidence, read only from the protocol log via the tracker: reveals and Item Clause; **damage rolls** in both
  directions (exact HP loss on our side, public HP% on theirs) against @smogon/calc for every hypothesis (with the
  field: weather and Cloud Nine, terrain, screens, Helping Hand, Fairy Aura, an ally's Friend Guard, and types
  changed in battle, e.g. by Protean); **speed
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

On 100 games between the real tournament teams (`teams/real/`, heuristic and random players), whose sets are
further from the usage stats:

| | prior | posterior |
|---|---|---|
| P(true item) | 0.50 | 0.81 |
| P(true ability) | 0.88 | 0.91 |
| P(exact true nature + SP spread) | 0.08 | 0.17 |
| mean \|E[Speed] − true Speed\| | 8.7 | 7.0 |
| mean P(true move) | 0.71 | 0.77 |

`harness/test/infer.test.js` plays fresh games (generated and real teams) and checks that reveals become certain,
sets are well formed, and that evidence never cuts the true item, ability or spread by more than 1000× against the
prior. Every inference bug found so far violated that last check (a calc mismatch rules the truth out), so it is the
regression guard; `INFER_REAL_GAMES=150` runs a longer sweep on the real teams.

**Damage calc vs Showdown** (`harness/test/damage.test.js`): every damage likelihood the inference evaluates for the
opponent's true set must contain the damage Showdown dealt. @smogon/calc 0.12.0's Champions mechanics leave out
Assault Vest, Choice Band / Specs, Transistor, Dragon's Maw and Champions' 2× Toxic Boost (all legal here; an
Assault Vest holder took 2/3 of the calc's damage). `harness/lib/calc.js` compiles that calc module from its own
source plus the gen 9 lines into the require cache before the calc loads (node_modules untouched; `CALC_PATCH=0`
turns it off). With that and the field fixes above: 0 misses in about 7,200 checks over 500 games on the real,
generated and sample teams (`DAMAGE_GAMES=N` per team directory). The heuristic player uses the same calc, so it
now sees these items too.

### 4. Engine player (`harness/engine_player.js`, `harness/stub_engine.js`)

```bash
cargo build --release                                            # target/release/engine
node harness/battle.js --p1 engine:200 --p2 heuristic --games 50 --jobs 4
node harness/battle.js --p1 engine-cts:200:t2 --p2 heuristic --games 50   # CTS, harness inference, 2 threads
node harness/battle.js --p1 stub-cts --p2 random --games 20      # the stub engine: random legal answers
ENGINE_DEBUG=1 node harness/battle.js --p1 engine:100 --p2 heuristic --games 20   # print every fallback
```

Spec `KIND[:OPT]...`, KIND `engine` | `eng` | `stub` (+ `-cts`); options: `N` movetime in ms (default 1000, team
preview gets 3×), `ots` | `cts`, `tN` threads, `dN` determinizations (`go ... dets N`), `noinfer` (CTS without
`harness/infer.js`), `fb=random` fallback player (default heuristic), `path=FILE` binary (default `$VGC_ENGINE`, else
`target/release/engine`), `slack=MS` extra time before a timeout (default 5000), and for the stub
`fault=crash|hang|illegal|garbage|slow@N` (fail at decision N). It accepts the same specs as
`tools/engine_player.js` and adds:
- CTS inference: in `cts` mode the state carries `sets`, `moveProbs`, `itemProbs`, `abilityProbs` from
  `harness/infer.js` (fed the same protocol lines as the tracker).
- Each decision is `position` + `go` (or `teampreview`) followed by `isready`, and the answer is everything up to
  `readyok`, so the `policy` line printed after `bestmove` is never lost or read as the next answer.
- The answer is checked against the request's legal options per slot before Showdown sees it. A slot with a single
  legal option (a locked move, recharge, an empty slot's `pass`) takes it and is counted as `corrected`; any other
  illegal slot, a timeout, a crash or an `info error` without a `bestmove` goes to the fallback player (keeping
  the engine's legal slot if the joint choice stays legal). A dead or hung engine is killed and restarted for
  the next decision.
- `stats` per player (decisions, engine, fallbacks, illegal, corrected, rejected, errors, timeouts, crashes,
  restarts, time), printed by `battle.js` after a match.

`stub_engine.js` speaks the protocol with random legal answers from `options`, checks every state against the
schema (`info error schema: ...`), and injects faults on request. `harness/test/engine_player.test.js`: legality
cases (locks, forced switches with too few Pokémon left, one Mega, team preview), whole stub matches in OTS and
CTS with zero fallbacks and zero schema errors, each fault mode handled, and a real-engine smoke match when the
binary is built.

Results (engine built from `ea23a50`, 100 ms per decision, vs the heuristic player): OTS 18-12, CTS 14-16 (30 games
each, ~0.2 s per decision), 590 decisions, all from the engine (no fallbacks, no corrections).

An `ots` engine whose game has no opponent sheet (on a server, when open team sheets were not agreed) plays that
game as `cts`.

Forced switches: Showdown requires exactly min(Pokémon left, slots to fill) switches. When fewer Pokémon are left
than slots, `options` now lists `pass` next to the switches for each forced slot, and a joint choice must pick
exactly that many switches (`jointOk` in `harness/lib/choices.js`).

### 5. Teams (`teams/`)

All team files use Showdown's teambuilder backup format (one `=== [format] name ===` header per team), load with
`harness/lib/teams.js` and pass Showdown's `TeamValidator` for the format.

- `teams/real/`: **61 real tournament teams** with sources (`teams/real/SOURCES.md`: player, event, date, placing,
  record, PokéPaste and MetaVGC links). `lasvegas-regional-2026-12.txt` is the top 50 of the Las Vegas Regional
  (2026-12-05, Reg M-D, places 1-51, 12-2 to 9-3); `online-2026-12.txt` is 11 online-tournament teams with 4+ wins.
  The 366 sets match MetaVGC's own data. 19 sets have no stat points because their pastes have none (kept as
  0 SP; treat those spreads as unknown).
- `teams/collect_real.js` collects them: it reads MetaVGC listings (`https://metavgc.com/teams/tournaments`,
  `.../teams/featured/regulation-md`), fetches each PokéPaste, translates in-game export names (`Arcanine [Hisuian
  Form]`, `Indeedee [Female]`, `Basculegion-Male`, Tauros breeds, Maushold `Family of Four`), turns a written Mega
  forme into the base forme with its stone, validates, and writes the paste file and its table in SOURCES.md.
  It needs network access to metavgc.com and pokepast.es:
  `node teams/collect_real.js --out teams/real/FILE.txt --sources teams/real/SOURCES.md [--min-wins 4] URL`.
- `teams/gen.js`: usage-weighted generator. Species with teammate boosts, Species / Item Clause, ≤ 2 Mega Stones;
  ability, item, 4 moves and nature + SP spread from usage, learnsets checked, and moves fitted to the item (no
  status moves with Assault Vest or a Choice item, Band / Specs prefer their category, Power Herb gets a charge
  move, Throat Spray a sound move). `node teams/gen.js --n 100 --seed 1 --out FILE`.
  - `teams/generated/usage-v2.txt`: 100 teams from the current generator.
  - `teams/sample/generated.txt`: the first generator's output, kept unchanged as the engine's fixed
    training/benchmark set. 26 of its sets carry status moves on a Choice Scarf; usage-v2 and the real teams have none.

### 6. Differential tests (`harness/difftest.js`, `docs/agent2/RNG.md`)

```bash
node harness/difftest.js SPEC.json [--rng 0.5]                 # a spec (or JSON lines of specs) -> states
node harness/difftest.js --play 20 --rng 0.5 > out.jsonl        # random-choice games; each is also a spec
node harness/difftest.js --replay out.jsonl                      # replays them and checks every state
target/release/difftrace teams/sample/generated.txt 40 7 0.5 | node harness/difftest.js --trace
node harness/difftest.js --calls 300 --md                       # PRNG call sites with counts (RNG.md)
```

- Spec: `{"rng": 0 | 0.5 | 0.999 | "seed", "seed": ..., "teams": [paste | packed | sets, ...], "preview":
  ["team 1234", "team 2143"], "choices": [["move 1 1, move 2 2", "move 1, switch 3"], [null, "switch 4"], ...]}`.
  One `choices` entry per decision: a turn, or a mid-turn / end-of-turn switch (null for the side that waits).
  agent 1's difftrace `steps` are accepted too. A choice Showdown rejects, or a missing one, ends the run with
  an `error` line naming each side's request.
- Output: a `start` line, one `step` line per decision with `choices`, `state` and the step's protocol `log`
  (exact HP), then `end`. `state` has every field of `tools/difftest.js`'s `sdState`, so the two compare
  directly, plus weather / terrain / pseudo-weather / side-condition turns, each side's request and forced
  switches, and per Pokémon ability, sleep turns or toxic stage, volatiles with durations and move PP.
- RNG modes: `battle.prng` is replaced before the battle is created. In the fixed modes `random(n)` = floor(f·n),
  `random(m, n)` = m + floor(f·(n−m)), `randomChance(a, b)` = `random(b) < a`, `sample(x)` = `x[random(len)]`,
  `shuffle` = no-op, and `--shuffle fy` gives Showdown's Fisher-Yates with that random instead. `seed` is the real
  PRNG. Each call then depends only on its arguments, so the call order doesn't matter.
  `docs/agent2/RNG.md` lists every call site in this format with the ranges it asks for, the counts from 600
  games, what each common call returns at f = 0 / 0.5 / 0.999, and the calls that are easy to miss (the
  `sample(foes)` behind every spread move and every retarget, speed-tie lists, queue inserts, genders).
- `--trace` replays agent 1's `difftrace` JSON lines and compares on the fields their states carry (Pokémon
  matched by set species). Speed ties default to Fisher-Yates there, because that's what `difftrace` does today.
  On 40 games per f from `teams/sample/generated.txt` (seed 7): 24/40 identical to the end at f = 0, 26/40 at
  0.5 and 24/40 at 0.999 (`tools/difftest.js`: 24, 23, 23). Most differences are HP and boosts; one is
  Basculegion poisoned on switch-in in Showdown but not in the engine (f = 0, game 18, step 9).
- `harness/test/difftest.test.js`: the PRNG semantics, played games replaying to identical states at each f,
  f = 0 never missing, f = 0.999 never critting with every roll at 85%, bad specs reported, and difftrace
  round trips.
- `runBattle` (`harness/battle.js`) now takes `prng` (any PRNG object) and `onStep({battle, step, choices})`.

### 7. Ladder client (`harness/ladder.js`)

**Not run on the live server.** It connects only to `localhost` / `127.0.0.1` unless given `--live` *and*
`SHOWDOWN_LIVE=1`; use those only once the owner says so. Credentials come from the environment only
(`SHOWDOWN_USER`, `SHOWDOWN_PASS`; no password flag).

```bash
# a local Showdown server for testing (in a copy of the checkout, so the reference stays clean):
cp -al ../smogon/pokemon-showdown /tmp/ps-local && cd /tmp/ps-local && rm config/config.js
cp config/config-example.js config/config.js
# in config/config.js: exports.noguestsecurity = true (log in without a password);
# exports.noipchecks = true (ladder search pairs two clients from one machine)
node pokemon-showdown start --skip-build 8000

SHOWDOWN_USER=BotA node harness/ladder.js --player engine-cts:1000 --team teams/real/online-2026-12.txt \
  --team-index 0 --search --games 10 --logs harness/out/ladder
SHOWDOWN_USER=BotB node harness/ladder.js --player heuristic --team FILE --search --games 10
SHOWDOWN_USER=BotA node harness/ladder.js --player engine:500 --team FILE --challenge BotB --games 5
SHOWDOWN_USER=BotB node harness/ladder.js --player heuristic --team FILE --accept BotA --games 5
# live, once approved: SHOWDOWN_USER=... SHOWDOWN_PASS=... SHOWDOWN_LIVE=1 node harness/ladder.js --main --live ...
```

- Login: `|challstr|` → `act=login` POST to `play.pokemonshowdown.com/action.php` with the password (or
  `act=getassertion` without one) → `/trn NAME,0,ASSERTION`. A local server with `noguestsecurity` takes an empty
  assertion. Then `/utm` with the packed team and `/search FORMAT`, `/challenge USER, FORMAT`, or `/accept USER`
  when a `/challenge FORMAT` PM comes in (only this exact format: the Bo3 variant is a different format id).
- Players get the same `ctx` as in `battle.js` except `battle: null`: `log()` is the room's battle lines (chat and
  UI lines removed), `team` our sets, `oppSheet` the opponent's sheet when both agreed to open team sheets (we
  accept by default; `--ots reject|ignore`) and `|showteam|` came, else `[]`. At team preview it waits up to
  `--ots-wait` (15 s) for the opponent's answer.
- Showdown's servers send a request before the log lines of the turn it belongs to; a local BattleStream sends them
  after. The client answers a move request once a new `|turn|` line is in, team preview after `|teampreview`, and a
  forced switch after the lines that follow it (the order is detected per game at team preview). `--settle` (3 s)
  is a backstop that answers anyway.
- Rejected choices: re-asked with `ctx.error`, then a random legal choice, then `default`. Challenges are spaced
  11 s apart (the server cancels faster ones). Finished games: one line each, W-L-T with a 95% interval at the end,
  and `--logs DIR` writes `ROOM.json` (result, sides, ratings, choices, rejected choices, the battle lines and the
  raw room lines).
- Tested on a local Showdown server (commit `6b6a5c7`): challenge/accept and ladder search between two clients,
  open team sheets accepted and rejected, the heuristic, the stub and the Rust engine (5 games, 39 decisions, all
  from the engine, no fallbacks). `harness/test/ladder.test.js` runs the client against a fake server that drives
  an in-process `BattleStream`: request-before-log ordering (each move decision sees its own `|turn|`), sheets
  accepted / rejected / unanswered, invalid choices retried, the stub engine, and the live guard (refuses before
  opening a connection).
- For live play the machine needs `sim3.psim.us` and `play.pokemonshowdown.com` (not allowed in the cloud sessions
  so far). Node's `ws` and `fetch` do not read `HTTPS_PROXY`; behind a proxy they need an agent.

## Notes for agent 1

- In Showdown's Champions mod the stat points live in `set.evs` (0-32 each, ≤ 66 total) and pastes write them as
  `EVs: 32 HP / ...`. Stats: HP = base + SP + 75, others = (base + SP + 20) × nature (floor).
- Showdown draws a random gender at battle creation when a set has none (one PRNG call per Pokémon). The harness
  always fills genders (`fixGenders`) so the PRNG stream starts clean at team preview.
- If anything of yours checks damage against `@smogon/calc` (Champions mechanics, `Generations.get(0)`): that calc
  ignores Assault Vest, Choice Band / Specs, Transistor, Dragon's Maw and Champions' 2× Toxic Boost. Showdown
  applies all of them. `harness/lib/calc.js` has a patched copy (see section 3).
- Real teams for benchmarks: `teams/real/` (61 teams); `teams/generated/usage-v2.txt` is a cleaner generated set
  than `teams/sample/generated.txt` (no status moves on Choice / Assault Vest holders).
- **Speed ties under the fixed RNG.** The spec makes `shuffle` a no-op, and `FixedRng::shuffles()` returns false,
  but `src/sim/mod.rs` `speed_sort` never asks it: it always runs Fisher-Yates with `rng.range`. That matches
  `tools/difftest.js` (which overrides only `random`, so Showdown's shuffle still runs) and differs from the spec
  at f = 0.5 and 0.999. `harness/difftest.js` does both (`--shuffle none|fy`). Please pick one; if it is the
  no-op, make `speed_sort` skip the shuffle when `!cx.rng.shuffles()` and run `--trace --shuffle none`.
- `tools/difftest.js` reads a side's request after applying the other side's choice in the same step. When p1's
  mid-turn switch (U-turn, Flip Turn, Parting Shot) runs the rest of the turn, p2's new end-of-turn switch request
  shows up and is flagged "Showdown wants a switch from p2, we don't" (f = 0 game 18 step 5 above).
  `harness/difftest.js --trace` reads both requests first, as `runBattle` does.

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

Requests:
- **Parse the move-lock volatiles** (see Conventions). `mustrecharge` and `lockedmove:MOVE` are parsed now
  (`dc49503`); still open: `twoturnmove:MOVE` and the `USES` count of `lockedmove` (after 2 uses, a lock that did
  not end is a 3-use lock). For the opponent they are the only source: a locked opponent slot can do one thing.
- **Restrict our slots to `options`.** With older states (before these volatiles) the engine answered e.g.
  `move 3 1` for a slot whose only option was `move 1` (the second turn of Electro Shot), about once per 370
  decisions; the harness now corrects such slots, but the search should not spend simulations on them.
- `tools/engine_player.js` can be retired in favour of `harness/engine_player.js` (same specs, plus the above). I
  have not touched it.

## Next

All seven parts are in. Open:
- Live ladder play: waiting for the owner's go-ahead (and an account in `SHOWDOWN_USER` / `SHOWDOWN_PASS`).
- The requests to agent 1 above (move-lock volatiles, `options`, the speed-tie shuffle choice).
- Inference: spreads are the weak part (top-1 spread right 17-27% of the time on real teams); more real teams with
  published spreads would help the prior.
