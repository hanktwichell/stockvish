# Experiment: richer facts on each option

Question (swarm piece 7): does Metagross's network choose better when each option carries more facts? The main network's options
carry 16 (`src/feat.rs`); here they carry 40. Nothing in `src/` or `train/` is changed: this folder is its own crate with a copy of
`feat.rs`, `net.rs`, `rec.rs`, `gen`, `arena`, `netcheck` and of `train/model.py`, `train.py`, `check.py`. The search, the preview
and the players are Metagross's own, handed this crate's judge (`src/lib.rs`).

## The new facts (`src/feat.rs`, numbers 16 to 39 of an option)

A move aimed at one opponent:
- 16 the target's HP left after the hit (middle roll, share of its full HP); 30 its HP now
- 17 the share of the sixteen damage rolls that knock it out; 18 the same times the move's accuracy
- 19 the target holds a Focus Sash at full HP
- 20 this move lands before the target acts (speed, Trick Room, and this move's priority)
- 21 the target acts first and its best hit knocks the user out; 22 the target's best hit on the user; 23 its partner's
- 24 the target used a protecting move last turn; 25 it has a protecting move it can use
- 26 the partner's best hit on the same target; 27 the two hits together knock it out
- 28 a damaging move that does nothing here
A move that hits both opponents: 16/31 and 17/32 for the two targets, 18, 20, 24, 25 as means, 28.
Every move: 29 Fake Out or First Impression after the first turn; 33 the chance that a protecting move works (1, 1/3, 1/9 ...);
34 how many of the opponents on the field knock the user out; 35 their best hits on it together.
A switch: 34 and 35 for the Pokémon coming in; 36/37 its best hit on each opponent; 38/39 whether it acts before each.

The knock-out chance asks the simulator for every roll only when the middle roll is near the target's HP (`ko_chance`).

## Checks (`target/release/xcheck ../teams/dev.txt 300 7`)

- Tokens, field, legal choices and the first 16 facts equal `src/feat.rs`'s, number for number, on 2,999 positions from both views.
- Knock-out chance against all sixteen rolls on 77,942 move-target pairs: 8 differ, all where the damage table itself is off (below).
- Cost with options: 17.6 us a position against 14.2 us (value-only evaluations, most of a search, are untouched).
- Rust against PyTorch (`train/check.py`): 1e-6 in win chance, 1e-5 in option scores.
- A main network copied into the wider option head with zero weights on the new facts plays as the main network: 49.5% ± 1.0 (6,000 games, priors only).

Found on the way, in `src/feat.rs` too: `damage_table` asks its questions about the four Pokémon on the field on one shared scratch
copy, and `get_damage` changes that copy (a resist berry is used up by the first question, so later moves of the same type look
unhalved). 26 of 77,942 pairs differ from a fresh copy. Left as it is here, so that the first 16 facts stay those of the main network.

## How to run

    cargo build --release                      # in metagross/exp
    target/release/gen NET TEAMS OUT.rec GAMES THREADS SEED steps=32 full=0.25 ...   # NET: a main network, or x:FILE for one of this crate
    python3 train/train.py OUT STEPS FILE... --init MAIN_OR_EXP.pt --const --lr 3e-4 --lam 0.6 [--base]
    target/release/arena mgx:RICH.bin:steps=100 mgx:BASE.bin:steps=100 300 4 1 ../teams/dev.txt same

`--base` is the control: the same network, batches and steps, never shown the new facts.
