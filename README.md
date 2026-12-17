# vgc-engine

Team-building engine for **Pokémon Champions VGC — Regulation M-D** (doubles, level 50, Stat Points, Megas).

**The teams are in [`docs/TEAMS.md`](docs/TEAMS.md)** (ranked, with game plans and key calcs). The importable pastes are in [`teams/`](teams).

## What's here

| Path | Purpose |
|---|---|
| `data/` | Champions species / moves / items / abilities / learnsets / type chart, extracted from Pokémon Showdown's `champions` mod (commit in `data/SOURCE.json`) |
| `src/damage.mjs` | Gen 9 damage calculator with Champions rules (SP stat formula, Showdown's modifier order and 4096-based rounding, spread, weather, terrain, screens, Megas, abilities/items common in the format) |
| `src/spread.mjs` | Exhaustive SP spread optimizer: max an objective subject to survive / KO / outspeed benchmarks |
| `src/team.mjs` | Showdown paste import/export and Reg M-D legality checks (roster, learnsets, items, Species/Item Clause, 32/66 SP limits) |
| `src/analysis.mjs` | Team-vs-meta matchup matrix (a damage/coverage profile, not a win-rate model) |
| `meta/threats.txt` | Top-25 Reg M-D threats with usage %, sets from Pikalytics tournament data (6,240 lists, 16 Dec 2026) |
| `teams/specs.mjs` | Team definitions plus the benchmarks each spread is optimized for |

## Usage

Requires Node ≥ 20 and has no dependencies.

```bash
npm test                                   # engine tests
npm run validate                           # legality-check every team in teams/
node scripts/build-teams.mjs               # re-optimize spreads → teams/*.txt + *.benchmarks.md
node scripts/analyze.mjs teams/*.txt       # matchup tables vs meta/threats.txt
node scripts/calc.mjs teams/floette-goodstuff.txt:Floette-Eternal meta/threats.txt:Sneasler "Moonblast"
SHOWDOWN_PATH=../pokemon-showdown npm run extract   # refresh data/ from a Showdown checkout
```

`scripts/extract-data.mjs` parses Showdown's data files as text with a small object-literal parser (`src/literal-parser.mjs`); it never executes Showdown code.

## Champions mechanics modeled

- Stats at level 50: `HP = base + SP + 75`, others `floor((base + SP + 20) × nature)`; SP ≤ 32 per stat, ≤ 66 total.
- M-D balance patch: Rock Slide 95% accuracy / 20% flinch; Screech, Metal Sound, Steel Wing and Frost Breath at 100% accuracy.
- Champions abilities: Dragonize, Mega Sol, Piercing Drill, Aura Guard, Special Order and others.

## Limitations

- No battle simulation: analysis is calc-based, and meta spreads are assumed (no public SP data exists).
- Effects not modeled in the calc: Supreme Overlord, Stakeout, Water Compaction, Stamina, Berserk and similar on-hit boosts. Multi-turn effects come only from passing `boosts` or `opts`.
