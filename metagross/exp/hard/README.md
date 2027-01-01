# Small trial: self-play started from the positions where we lose to Salamence

Started 2026-12-29. **Question:** n122 stopped gaining from ordinary self-play. Does self-play that begins where its own win chance fell in games
lost to Salamence make a stronger network?

**What is kept from the games with Salamence:** the positions only (`panel/src/bin/hard.rs`). No move, value or result of either engine is
learned from; every label comes from Metagross's own self-play from there. Teams: `data/train_teams.txt`, rebuilt by `teams.py` (9,550 teams, none
with the six species of a development or final-test team).

**Two arms, both from n122, 2,500 steps, about equal numbers of positions:** *aimed* = 50,000 ordinary games + 75,000 games from the kept positions;
*plain* = the same 50,000 + 50,000 more ordinary ones. Recipe of the last networks (32 steps, full=0.25, td=0.8, human-like openings).

**Matches** (simulator, open sets, 100 steps a move, likeliest move, development teams, same fours): aimed against plain 4,000 games; aimed and plain
against n122, 2,000 each; all three against Salamence, 2,000 each on the same pairs.

**Rule, written before any result:**
- *Promising*: aimed beats plain and n122, both 95% ranges above 50%. Then a larger run, and Showdown at full time.
- *Dropped*: the upper end against plain is under 51.5%, or aimed does not reach 50% against n122.
- *Anything else*: open; one repeat on new games and seeds, then decided on both together.
- The Salamence matches are for information; they do not decide.

Run: `exp/hard/run.sh` from `metagross/` (stages already done are skipped); output in `data/hard/` (not in the repository).

## First run (Dec 29)

8,000 games with Salamence (ours 51.1%), 5,854 positions kept. Aimed against plain **50.6% ± 1.3** (4,000 games), aimed against n122 **50.8% ± 1.9**
(2,000). By the rule: *open*, so one repeat.
For information, 2,000 games each: plain against n122 49.9% ± 1.8; against Salamence v1.1's network and search aimed 49.6% ± 1.8, plain 48.8% ± 1.9,
n122 50.9% ± 1.8: no sign that the aimed network does better where it was aimed.

## The repeat (written before it started)

Everything anew with other seeds: harvest, self-play, training, matches: `exp/hard/run.sh data/hard2 1000`. Decided on the games of both runs
together (aimed against plain 8,000, aimed against n122 4,000): *promising* only if both 95% ranges are above 50%; **otherwise dropped**. No third run.

## Result (Dec 29): dropped

| | first run | repeat | both |
|---|---|---|---|
| aimed against plain | 50.6% ± 1.3 | 49.6% ± 1.3 | **50.1% ± 0.9** (8,000 games) |
| aimed against n122 | 50.8% ± 1.9 | 49.6% ± 1.8 | **50.2% ± 1.3** (4,000) |

Neither range is above 50%: dropped, no third run. The repeat was stopped by hand after these two
matches; its four matches for information (plain against n122, the three against Salamence) were not played.
