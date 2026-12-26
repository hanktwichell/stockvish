# VGC engine: architecture and interfaces

Target format: **[Gen 9 Champions] VGC 2026 Reg M-D** (`gen9championsvgc2026regmd`): doubles, bring 6 pick 4,
level 50, Mega Evolution, no Terastallization, Champions stat points (HP = base + SP + 75, other = base + SP + 20,
nature x1.1/x0.9; at most 32 SP per stat, 66 in all), Champions status rules (full paralysis 1/8, sleep 2-3 turns,
freeze thaws by turn 3). Pokémon Showdown (smogon/pokemon-showdown, `data/mods/champions`) is the reference for every
mechanic.

## Goals

1. Propose the best teams for the current regulation and meta.
2. Best actions with open team sheets (OTS: everything known but stat points).
3. Best actions with closed team sheets (CTS: sets inferred from usage stats and what has been revealed).
4. Strength to reach Champion rank in Pokémon Champions with a team the engine built.
   The engine can't drive the Switch game: strength is measured on Showdown's Champions VGC format and the engine
   advises a human turn by turn.

## Layout

| Path | Owner | What |
|---|---|---|
| `src/` | agent 1 | Rust engine: dex, fast simulator, search (simultaneous-move MCTS), evaluation, CLI/protocol |
| `data/dex.json` | `tools/extract_dex.js` | Showdown's resolved data for the format (species, moves, items, abilities, learnsets, types) |
| `data/usage_chaos.json` | `tools/usage.py` | Smogon chaos stats → per-species distributions (abilities, items, moves, spreads, teammates) |
| `data/usage.json` | `tools/blend_real.py` | The chaos stats blended with the real tournament teams in `teams/real` and the ladder teams in `teams/ladder`: the engine's priors |
| `data/eval_weights.json` | `train_eval` | The learned evaluation's weights (`src/search/features.rs`'s features) |
| `data/synth_sets.json` | `tools/synth_sets.js` | Heuristic sets for Pokémon with no usage data |
| `harness/` | agent 2 | Node: Showdown battle runner, state export, CTS tracker/inference, baselines, diff tests, ladder client |
| `teams/` | agent 2 (`real`, `generated`, `sample`), agent 1 (`ladder`, `pool`, `built`, `recommended.txt`) | Teams in Showdown paste format: real tournament teams, Reg M-D ladder teams from Bo3 replays, generated usage teams, the builder's set pool, built and recommended teams |

## Engine state JSON (the interface between harness and engine)

The harness hands the engine one JSON object per decision (one line on stdin, protocol below). Names are Showdown
IDs (lowercase, no spaces: `toID`). Fields marked *opt* may be omitted.

```json
{
  "format": "gen9championsvgc2026regmd",
  "request": "move",               // "teampreview" | "move" | "switch" (forced replacement after a faint / U-turn)
  "side": 0,                       // which side the engine plays (0 = p1, 1 = p2)
  "turn": 3,
  "field": {
    "weather": "sunnyday", "weatherTurns": 3,          // "" | sunnyday | raindance | sandstorm | snowscape
    "terrain": "grassyterrain", "terrainTurns": 4,     // "" | electric|grassy|misty|psychicterrain
    "trickRoom": 2, "gravity": 0                       // turns left, 0 = off
  },
  "sides": [
    {
      "conditions": { "tailwind": 3, "reflect": 0, "lightscreen": 0, "auroraveil": 0 },  // turns left
      "megaUsed": false,
      "pokemon": [                  // team order as Showdown has it (the brought 4 after team preview; 6 before)
        {
          "species": "incineroar",  // current species/forme (e.g. charizardmegay once mega evolved)
          "baseSpecies": "incineroar",
          "ability": "intimidate",  // "" = unknown (CTS)
          "item": "sitrusberry",    // "" = none/consumed, "?" = unknown (CTS)
          "moves": ["fakeout","partingshot","flareblitz","protect"],   // known moves; CTS: only revealed ones
          "pp": [8,16,16,8],        // opt
          "nature": "careful",      // opt; unknown → engine guesses from usage
          "sp": {"hp":32,"atk":0,"def":14,"spa":0,"spd":20,"spe":0},   // opt (unknown for the opponent)
          "hp": 166, "maxhp": 202,  // for the opponent, hp may be given as a percentage with "hpPercent": 82
          "status": "",             // "" | brn | par | slp | frz | psn | tox
          "statusTurns": 0,         // sleep turns elapsed / toxic counter
          "boosts": {"atk":-1},     // non-zero only
          "active": 0,              // 0 or 1 = field slot, null = bench
          "fainted": false,
          "volatiles": ["protect_count:1", "encore:2:fakeout", "taunt:2", "substitute:40", "confusion:2",
                        "choicelock:flareblitz", "fakeoutused", "helpinghand", "followme", "yawn:1", "perishsong:2"],
          // also: "allyswitch_count:N" (turns in a row), "timesattacked:N" (hits since it came in, Rage Fist), "flinch",
          // "newitem" (item swapped onto it since its last move: no Choice lock from it)
          "acted": true,            // only at a switch in the middle of a turn: whether it has moved this turn. The engine
                                    // plays the rest of the turn; without it the turn ends at the switch
          "revealed": true          // CTS: whether this pokemon has been seen (brought); unrevealed → engine samples
        }
      ]
    },
    { "...": "opponent side, same shape" }
  ],
  "lastChoice": "move 1 2, move 3", // only mid-turn: what we chose this turn (our partner may still have to move)
  "setters": {"weather": [1, 2]},   // opt: weather, terrain or screen -> [side, index in its list] of a setter whose item is
                                    // unknown; 3 turns more in the guesses that give it the item for 8 turns
  "cts": false                      // true → unknown fields are inferred, not taken as given
}
```

## Engine protocol (UCI-like, line based, stdin/stdout)

```
> vgc                                 < id name Stockvish Dragonite v... / vgcok
> position <state JSON on one line>
> go movetime 2000 [threads 4] [dets K]  < info sims .. rows .. cols .. dets .. value 0.62 time ..
                                      < bestmove move 1 2, move 3 -1 mega   (Showdown choice syntax)
                                      < policy [{"choice":"move 1 2, move 3 -1","p":0.71}, ...]  (mixed strategy)
> teampreview <state JSON>            < bestmove team 1234 ... (bring 4, first two lead)
> quit
```

Choices use Showdown's own choice syntax (`move N TARGET [mega]`, `switch N`, `team ABCD`), so the harness passes
`bestmove` straight to `battle.choose`.
