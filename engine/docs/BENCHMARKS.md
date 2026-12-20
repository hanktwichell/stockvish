# Benchmarks: how the engine compares

What can be measured against other VGC agents, how we measure it, and where we stand (agent 1, Dec 20). The engine's
internal measurements (self-play, team builds, priors) are in `docs/ENGINE.md`; this page is the outside view.

## Other agents (Dec 2026)

Read from their papers and READMEs on Dec 20. None of them can be run here as published: weights are withheld or
unpublished, or the format differs.

| Agent | Format | Reported results | Code / weights |
|---|---|---|---|
| PokaiTrainer (arXiv 2608.29197) | Champions Reg M-B, open sheets, Bo3 | 59% of 150 Bo3 sets on Showdown's ladder (field about 1320), 63.6% of games in private challenges | not released; checkpoints withheld while the format is played |
| Nolelle/pokemon-vgc-ai | Champions **Reg M-D**, closed sheets, Bo1 (our format) | ladder 38-22 (63.3%), peak 1456; offline on unseen M-D teams: **95.0% vs MaxBasePower, 93.0% vs SimpleHeuristics**, 80% vs a 2-ply search | code public; weights apparently not |
| philmantatsky/VGC-Pokemon-Showdown-AI | Champions Reg M-B | first 100 ladder games 55-45, peak 1365 | MIT; weights unconfirmed |
| VGC-Bench (arXiv 2506.10326) | Gen 9 VGC, open sheets (Scarlet/Violet) | cross-play between its own agents; 5/5 vs an intermediate human, 2/5 vs an advanced one | MIT, models on Hugging Face |
| One Agent, Many Teams (arXiv 2612.12357) | Reg G (Scarlet/Violet) | 55-56% vs SimpleHeuristics, 66% vs MaxBasePower; 2-12 vs humans | not stated |
| joebuzz-22/pokemon-vgc-battle-ai | Champions Reg M-C | human move prediction: top-1 22.7% of about 100 legal choices a turn | not published |

Ladder ratings aren't comparable across these (different regulations, Bo1 against Bo3, different months), and
self-reported. The comparable yardsticks are poke-env's two scripted players, which several of them report against.

## Against the reference players (poke-env's MaxBasePower and SimpleHeuristics)

`src/search/baselines.rs` ports poke-env's `MaxBasePowerPlayer` and `SimpleHeuristicsPlayer` (doubles branch, its
master of Dec 2026) rule for rule: no Mega Evolution, random team preview, its ties and its quirks. Specs `mbp` and
`sh` in our arena; in real Showdown the engine plays them with `VGC_PLAYER` (`tools/sd_arena.js --p2
eng:player=sh`). Sanity: SimpleHeuristics beats MaxBasePower 72% and both beat random (90.5%, 96.5%), as in the
literature.

The match: real Showdown (`tools/sd_arena.js`), closed team sheets for the engine (`eng:150:cts`: it sees only what
a player sees and guesses the rest from the meta), 150 ms a decision on a loaded machine, teams drawn from 2,345
held-out Reg M-D ladder teams (`ladder_test`, not used for anything else), each pair of games with the teams swapped.

| Opponent | Engine | Nolelle (reported) |
|---|---|---|
| SimpleHeuristics | **94.5%** (189-11, CI 90.4-96.9) | 93.0% |
| MaxBasePower | **97.0%** (194-6, CI 93.6-98.6) | 95.0% |

Ahead of the only same-format agent on both, but inside the noise; their protocol (whose team, how many games) isn't
the same as ours. Reproduce: `node tools/sd_arena.js --p1 eng:150:cts --p2 eng:player=sh --games 200 --teams
LADDER_TEST_TEAMS --seed 11`.

## Predicting players' choices

The human model (`search::human`) predicts what a ladder player will click. On 370 held-out Reg M-D ladder games
(8,128 Pokémon choices, 3,733 side-turns with about 99 legal joint choices each; `logacts IN OUT --score`):

| Model | Log loss a Pokémon | Top-1 a Pokémon | Top-1 joint (both Pokémon) |
|---|---|---|---|
| fitted on Reg M-A/M-B (the default until now) | 1.738 | 33.9% | 15.2% |
| refitted on 17,213 Reg M-D games | 1.725 | 34.6% | 15.3% |
| the same with species and move embeddings | **1.685** | **36.3%** | **17.4%** |

joebuzz-22 reports 22.7% joint top-1 on Reg M-C. Their test set and definition may differ (unpublished), so it is
not a like-for-like comparison, but it is ahead of ours and it is the one number here where another agent leads.

Repeatability (Dec 20): the same review with seeds 1, 2 and 3 (1.5 s, 4 threads, on a machine shared with other
runs) gives top-1 30.3%, 32.4% and 29.7% on the winner's side, and two runs name the same best choice in 72-76%
of the 333 side-turns (76-80% ignoring targets; 92% where the search's mix gives the played choice over 0.95, 70%
elsewhere). So a single run's top-1 carries about 2 points of search noise beside the sample's.

### The shared set: engine and App side by side

The 30 games of `bench/shared_regmd_30.txt` (the App's definitions, `bench/README.md`). Top-1 is the whole turn's
choice; "considered" is how often the played choice was among the ones the analyser scored at all.

| Analyser | Sheets | Side | Top-1 | Top-3 | Considered | Per-Pokémon | Time a turn |
|---|---|---|---|---|---|---|---|
| engine (search 1.5 s, 4 threads) | open | winner | **30.3%** | **49.7%** | - | **48.9%** | 1.5 s |
| engine (search 1.5 s, 4 threads) | open | both | 26.7% | 46.8% | - | 45.2% | 1.5 s |
| App (its own analyser) | open | both | 17.6% | 34.0% | 76.6% | 39.5% | 3.0 s |
| App (its own analyser) | closed | both | 20.7% | 42.0% | 80.9% | 42.7% | 5.5 s |

The App's figures are its own report (Dec 20), not rerun here. The engine leads on every shared column at half the
time a turn. `review --json` doesn't report "considered", so that column is blank for the engine.

## Game review

`review` (and `tools/review.py`, and the web page in `web/`) values every choice in a logged game. Is that value
right? On the same 370 held-out games (357 reviewed; search 500 ms a side-turn, current value network):

- **Win chance is calibrated.** Of positions it gave player 1 40-50%, player 1 won 49%; 60-70%: 68%; 90-100%: 95%;
  0-10%: 6%.
- **Winners make fewer costly choices.** The winner lost 7.0 points of win chance a turn on average, the loser 8.9;
  the winner made a blunder (15+ points) on 16.3% of turns, the loser on 22.0%.
- **Where it is wrong.** Endgames with Reg M-D's new Megas: a 2v1 against Mega Froslass in snow, where the review
  called a double Protect a 35-point blunder, plays out (200 games, `examples/probe.rs`) at 33.5% for the double
  Protect against 22% for the attack it recommended. The value network was trained on Reg M-A/M-B: retraining it on
  Reg M-D positions is under way.

## What would settle "best"

1. **Head to head with Nolelle's agent** (same format): their code runs a public-ladder client and a local mode;
   running third-party code needs the owner's go-ahead, and their weights look unpublished (their heuristic mode
   runs without them).
2. **Live ladder record** with a fixed team, as PokaiTrainer and Nolelle report: needs the owner's account and
   go-ahead (a bot on the rated ladder may break Showdown's rules; the owner playing with `advise.py` doesn't).
3. **VGC-Bench's published agents** (open weights): a Scarlet/Violet format, so it needs their teams in our
   simulator or Showdown's, and loading their checkpoints (pickled) needs the owner's go-ahead.
