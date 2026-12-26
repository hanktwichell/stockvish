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

## Result, Dec 25 (stopped early: the swarm was cut to two sessions)

Data: 100,000 fresh self-play games by the main network n108 with the farms' settings (1,027,268 positions, 2% held out),
written in this crate's record format. Two networks were fine-tuned from the published n108 for 3,000 steps each (batch 1,024,
constant rate 3e-4, same seed and batches): the control never sees the new facts, the rich one does.

| | control | rich |
|---|---|---|
| held-out choice loss | 1.2224 | 1.2220 |
| held-out value loss | 0.3561 | 0.3559 |

In the simulator, development teams, same fours, both sides' sets open:
- rich against control, priors alone: **50.1% ± 0.6 (20,000 games)**
- rich against control, 100 search steps each: **51.3% ± 3.5 (600 games)**
- against n108 itself, priors alone: rich 49.4% ± 0.6, control 49.4% ± 0.6 (20,000 games each)

**Verdict: no gain shown from the richer options when fine-tuning the trained network.** Its tokens already carry damage and
speed, and three epochs at a low rate hardly moved the choice loss either way. A gain under 1 point in priors-only play is ruled
out; in searched play anything within ±3.5 is still open.

Not finished: the same pair trained from nothing (4,000 steps, one cycle to 2e-3) was stopped at step 400. There the rich network
was learning the choices faster (running choice loss 1.494 against 1.519 at step 400, 1.669 against 1.705 at step 200; value loss
equal). So the facts do carry something a young network has not worked out; whether that lasts to convergence is untested.
Also untested: a network trained on its own self-play with the rich options over many rounds, and the cost at equal time
(options cost 17.6 us against 14.2 us a position, on policy nodes only).

## Result of the pair trained from nothing, Dec 26

Same 1,027,268 positions, 4,000 steps each (batch 1,024, one cycle to 2e-3, same seed and batches), on the lead's tip 45f6d377e
(merged; the first 16 facts still equal `src/feat.rs`'s, and the berry difference is gone there: 0 of 25,462 pairs).

| held out | plain | rich |
|---|---|---|
| choice loss at step 500 / 1,000 / 2,000 / 3,000 / 4,000 | 1.4713 / 1.4108 / 1.3589 / 1.3343 / 1.3289 | 1.4560 / 1.4033 / 1.3516 / 1.3290 / 1.3235 |
| value loss at 4,000 (turns 0-1) | 0.3766 (0.5986) | 0.3760 (0.5934) |

In the simulator, development teams, same fours, both sides' sets open, rich against plain:
- **400 search steps each, floor=1: 50.1% ± 2.8 (800 games)**
- priors alone: 50.6% ± 0.6 (20,000 games), and on a second seed 50.5% ± 0.4 (40,000 games)

**Verdict: the richer options make the first guesses a little better (about half a point in priors-only play, shown on 60,000
games; choice loss lower by 0.005 all the way to the end, so it is not only a faster start), and nothing of it is seen once the
search runs.** Together with the fine-tuned pair: not worth a change of the main network's inputs or a retraining for it. What is
still open is only a network that makes its own self-play with these options over many rounds.

To resume: networks, logs and the three scripts are in `/mnt/project-files/metagross/exp/` (`ftr`/`ftb` and `scr`/`scb` .bin and .pt, the starting
weights `n108-init.avg`, `gen.sh`, `ft.sh`, `sc.sh`). The self-play files (11.6 GB) are not in the shared folder; `gen.sh` writes them again from
fixed seeds in about 35 minutes, and `sc.sh b --base` / `sc.sh r` run the from-nothing pair (paths inside are `/home/user/xd`).

## Second question, Dec 26: self-play in which both sides play the likeliest choice

The engine now plays the search's likeliest choice (floor=1), but every network learned from games where both sides drew from the
whole strategy (`take(.., 0.0, ..)` in `src/bin/gen.rs`, plus 3% random moves). New in `src/bin/gen.rs`, off by default:
`greedy=P` (after the first `gfrom` decisions, default 1, and the turns of `open`, each side plays the likeliest choice with
chance P). With the option off the generator's output is unchanged, byte for byte (60 games, one thread).

Matched pair: n122 generated 100,000 games each way at steps=128 (`full=0.25 td=0.8 open=3 openp=0.5 hnet=human.bin`), same seeds
and so the same teams and previews: `m` the old way (1,027,998 positions, 9.0 turns a game), `q` with `greedy=0.9` (1,091,821
positions, 9.5 turns). The published n122 was fine-tuned on each for 3,000 steps (batch 1,024, constant 3e-4, same seed):
`train/train.py --main`. Held out, each on its own kind of games: value loss 0.3541 (m) and 0.3863 (q), choices 1.2296 and 1.2339.

Simulator, development teams, same fours, both sides' sets open, 400 steps each, floor=1, 800 games each:
- trained on likeliest-move games against trained on drawn games: **47.8% ± 3.0**
- trained on likeliest-move games against n122: **50.6% ± 2.9**
- trained on drawn games against n122: **50.2% ± 2.7**

**Verdict: no gain shown from training on likeliest-move self-play; the direct match leans the other way (not shown either).**
Neither fine-tune moved n122. Limits: one round of 100,000 games by a fixed network and 3,000 steps, not a loop in which the
network's own likeliest-move games feed it for many rounds.

Files: `fm`/`fq` (.bin, .pt, logs), `res2.txt`, `gen2.sh`, `ft2.sh`, `m2.sh` in `/mnt/project-files/metagross/exp/`.

## Third question, Dec 26 (PARTIAL: development was stopped after the first of four matches)

Does the exploiter thread's best responder (`metagross/exploit`, tuned only against our own n122 at floor=1, where it scores
57.5% ± 1.9) also beat Salamence, which plays its likeliest move too? `src/bin/xsal.rs` is `exploit`'s arena with Salamence's
simulator player added. The responder's make-up is frozen as tuned (`k=6:pk=3:leaf=8:mine=6`); its own search and its copy of
n122 run at the match's 400 steps instead of the 100 it was tuned at. Nothing was tuned on these games.

    target/release/xsal br:../data/n122.bin:v.steps=400:v.floor=1:k=6:pk=3:steps=400:leaf=8:mine=6 \
        sal:../../salamence/nets/salamence.bin:steps=400 300 4 62 ../teams/dev.txt OUT.jsonl same

- **Seed 62, 600 games, development teams, same fours: 47.5% ± 3.1.** The copy's likeliest answer was Salamence's real choice in
  30% of 4,256 decisions (43% against n122 itself). n122 at floor=1 without the responder reads 49.7% ± 2.4 over both seeds.
- **Reading so far: a copy of our own engine does not predict Salamence well enough to answer it; no gain, and nothing
  suggests one.** One seed of the two asked for.
- Not run: seed 63 (the other 600 games), and the responder against n122 with the default draw and against n122 at floor=1
  (400 steps, 600 games each). To resume: `/mnt/project-files/metagross/exp/run.sh NAME B SEED PAIRS` (paths inside are this
  machine's); the seed 62 pairs are in `sal62.jsonl` there, about 40 minutes a 600-game match on four cores.
